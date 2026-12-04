import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Save,
  Send,
} from "lucide-react";

import AttemptService from "../../services/attempt.service";

const OPTION_KEYS = ["A", "B", "C", "D"];

// One in-flight start request per quiz. React Strict Mode runs effects twice
// in development; sharing the promise means the backend is called only once.
const startRequests = new Map();

function startOnce(quizId) {
  if (!startRequests.has(quizId)) {
    const request = AttemptService.startAttempt(quizId).finally(() => {
      setTimeout(() => startRequests.delete(quizId), 0);
    });
    startRequests.set(quizId, request);
  }

  return startRequests.get(quizId);
}

const formatTime = (ms) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value) => String(value).padStart(2, "0");

  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
};

// "Marked for review" is a browser-side convenience, kept across refreshes
const readMarked = (attemptId) => {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(`quizmaster_marked_${attemptId}`) || "[]"
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const getErrorMessage = (err, fallback) =>
  err.response?.data?.message || fallback;

function QuizAttempt() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [remainingMs, setRemainingMs] = useState(null);
  const [saveState, setSaveState] = useState("idle"); // idle|saving|saved|error

  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const clockOffsetRef = useRef(0);
  const answersRef = useRef({});
  const lastSavedRef = useRef("{}");
  const submitLockRef = useRef(false);
  const autoSubmitTriggeredRef = useRef(false);

  const resultPath = (attemptId) =>
    `/student/attempts/${attemptId}/result`;

  // 1. Create the attempt, or resume the running one (backend decides)
  useEffect(() => {
    let cancelled = false;

    startOnce(quizId)
      .then((response) => {
        if (cancelled) return;

        const data = response.data;
        const savedAnswers = data.answers || {};

        clockOffsetRef.current =
          new Date(data.serverTime).getTime() - Date.now();

        answersRef.current = savedAnswers;
        lastSavedRef.current = JSON.stringify(savedAnswers);

        setAttempt(data);
        setAnswers(savedAnswers);
        setMarked(readMarked(data.attemptId));
        setCurrentIndex(0);
        setStatus("ready");
      })
      .catch((err) => {
        if (cancelled) return;

        // Already submitted / expired: go straight to the result
        const attemptId = err.response?.data?.data?.attemptId;
        if (err.response?.status === 409 && attemptId) {
          navigate(resultPath(attemptId), { replace: true });
          return;
        }

        setLoadError(
          getErrorMessage(err, "Unable to start the quiz. Please try again.")
        );
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [quizId, navigate, reloadKey]);

  // 2. Countdown driven by the backend's expiresAt
  useEffect(() => {
    if (!attempt) return undefined;

    const expiresAt = new Date(attempt.expiresAt).getTime();
    const tick = () =>
      setRemainingMs(
        Math.max(0, expiresAt - (Date.now() + clockOffsetRef.current))
      );

    tick();
    const timer = setInterval(tick, 500);

    return () => clearInterval(timer);
  }, [attempt]);

  // 3. Submit (manual or automatic)
  const submitQuiz = useCallback(async () => {
    if (!attempt || submitLockRef.current) return;

    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError("");

    try {
      await AttemptService.submitAttempt(
        attempt.attemptId,
        answersRef.current
      );
      navigate(resultPath(attempt.attemptId), { replace: true });
    } catch (err) {
      // Attempt was already finalized elsewhere (e.g. expired on resume)
      if (
        err.response?.status === 400 &&
        /already ended/i.test(err.response?.data?.message || "")
      ) {
        navigate(resultPath(attempt.attemptId), { replace: true });
        return;
      }

      submitLockRef.current = false;
      setSubmitting(false);
      setSubmitError(
        getErrorMessage(err, "Could not submit the quiz. Please try again.")
      );
    }
  }, [attempt, navigate]);

  // 4. Auto-submit when time runs out
  useEffect(() => {
    if (
      remainingMs === 0 &&
      attempt &&
      !autoSubmitTriggeredRef.current
    ) {
      autoSubmitTriggeredRef.current = true;
      setShowConfirm(false);
      submitQuiz();
    }
  }, [remainingMs, attempt, submitQuiz]);

  // 5. Autosave (debounced)
  useEffect(() => {
    if (!attempt || submitting) return undefined;

    const snapshot = JSON.stringify(answers);
    if (snapshot === lastSavedRef.current) return undefined;

    const timer = setTimeout(async () => {
      setSaveState("saving");

      try {
        await AttemptService.saveAnswers(attempt.attemptId, answers);
        lastSavedRef.current = snapshot;
        setSaveState("saved");
      } catch {
        // Answers are still sent in full when the quiz is submitted
        setSaveState("error");
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [answers, attempt, submitting]);

  const questions = useMemo(() => attempt?.questions ?? [], [attempt]);
  const currentQuestion = questions[currentIndex];

  const isAnswered = useCallback(
    (question) => {
      const value = answers[String(question.questionId)];
      return value !== undefined && value !== null;
    },
    [answers]
  );

  const answeredCount = useMemo(
    () => questions.filter(isAnswered).length,
    [questions, isAnswered]
  );
  const markedCount = marked.filter((id) =>
    questions.some((q) => q.questionId === id)
  ).length;

  const selectAnswer = (questionId, option) => {
    const next = { ...answersRef.current, [String(questionId)]: option };
    answersRef.current = next;
    setAnswers(next);
  };

  const toggleMarked = (questionId) => {
    setMarked((previous) => {
      const next = previous.includes(questionId)
        ? previous.filter((id) => id !== questionId)
        : [...previous, questionId];

      try {
        sessionStorage.setItem(
          `quizmaster_marked_${attempt.attemptId}`,
          JSON.stringify(next)
        );
      } catch {
        // Marking is a convenience only
      }

      return next;
    });
  };

  // ---------- Loading / error ----------
  if (status === "loading") {
    return (
      <div className="flex min-h-96 items-center justify-center gap-3 text-slate-500">
        <LoaderCircle className="animate-spin" size={22} />
        Preparing your quiz...
      </div>
    );
  }

  if (status === "error" || !attempt || !currentQuestion) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <AlertCircle className="mx-auto text-red-500" size={36} />

        <h2 className="mt-4 text-xl font-bold text-slate-900">
          Unable to start quiz
        </h2>

        <p className="mt-2 text-sm text-red-600">
          {loadError || "This quiz could not be loaded."}
        </p>

        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setLoadError("");
              setReloadKey((key) => key + 1);
            }}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Try again
          </button>

          <Link
            to={`/student/quizzes/${quizId}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Back to quiz
          </Link>
        </div>
      </div>
    );
  }

  // ---------- Attempt UI ----------
  const selected = answers[String(currentQuestion.questionId)] ?? null;
  const isMarked = marked.includes(currentQuestion.questionId);
  const isLast = currentIndex === questions.length - 1;
  const lowTime = remainingMs !== null && remainingMs <= 60 * 1000;

  const saveLabel = {
    idle: "Answers save automatically",
    saving: "Saving...",
    saved: "All answers saved",
    error: "Save failed - will retry on next change",
  }[saveState];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-slate-900">
            {attempt.title}
          </h1>
          <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <Save size={14} />
            {saveLabel}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 font-mono text-lg font-bold ${
              lowTime
                ? "bg-red-50 text-red-600"
                : "bg-indigo-50 text-indigo-700"
            }`}
            aria-label="Time remaining"
          >
            <Clock3 size={19} />
            {remainingMs === null ? "--:--" : formatTime(remainingMs)}
          </div>

          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
          >
            <Send size={16} />
            Submit Quiz
          </button>
        </div>
      </section>

      {submitError && !showConfirm && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{submitError}</span>
          <button
            type="button"
            onClick={submitQuiz}
            className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
          >
            Retry submit
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* Question */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-indigo-600">
              Question {currentIndex + 1} of {questions.length}
            </p>

            <button
              type="button"
              onClick={() => toggleMarked(currentQuestion.questionId)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                isMarked
                  ? "border-amber-300 bg-amber-50 text-amber-700"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Bookmark size={14} />
              {isMarked ? "Marked for review" : "Mark for review"}
            </button>
          </div>

          <h2 className="mt-5 text-lg font-semibold leading-8 text-slate-900 sm:text-xl">
            {currentQuestion.questionText}
          </h2>

          <div className="mt-6 space-y-3" role="radiogroup">
            {OPTION_KEYS.map((key) => {
              const checked = selected === key;

              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  disabled={submitting}
                  onClick={() =>
                    selectAnswer(currentQuestion.questionId, key)
                  }
                  className={`flex w-full items-start gap-4 rounded-xl border p-4 text-left transition ${
                    checked
                      ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                      : "border-slate-200 hover:border-indigo-300 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                      checked
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {key}
                  </span>

                  <span className="pt-1 text-sm leading-6 text-slate-800">
                    {currentQuestion.options?.[key]}
                  </span>
                </button>
              );
            })}
          </div>

          {selected && (
            <button
              type="button"
              onClick={() =>
                selectAnswer(currentQuestion.questionId, null)
              }
              className="mt-3 text-xs font-medium text-slate-500 underline hover:text-slate-700"
            >
              Clear answer
            </button>
          )}

          {/* Navigation: Submit stays reachable on every question */}
          <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => setCurrentIndex((index) => index - 1)}
              disabled={currentIndex === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
            >
              <ArrowLeft size={17} />
              Previous
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
              >
                <Send size={17} />
                Submit Quiz
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCurrentIndex((index) => index + 1)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Next
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </section>

        {/* Question navigator */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
          <h3 className="font-bold text-slate-900">Question Navigator</h3>
          <p className="mt-1 text-xs text-slate-500">
            {answeredCount} answered, {questions.length - answeredCount}{" "}
            unanswered
          </p>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((question, index) => {
              const answered = isAnswered(question);
              const flagged = marked.includes(question.questionId);
              const current = index === currentIndex;

              let style =
                "border-slate-200 bg-white text-slate-600 hover:bg-slate-50";
              if (answered)
                style = "border-green-500 bg-green-500 text-white";
              if (flagged)
                style = "border-amber-400 bg-amber-400 text-white";

              return (
                <button
                  key={question.questionId}
                  type="button"
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`Go to question ${index + 1}${
                    answered ? ", answered" : ", unanswered"
                  }${flagged ? ", marked for review" : ""}`}
                  aria-current={current ? "true" : undefined}
                  className={`h-10 rounded-lg border text-sm font-semibold transition ${style} ${
                    current ? "ring-2 ring-indigo-600 ring-offset-2" : ""
                  }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-2 text-xs text-slate-600">
            <Legend color="bg-green-500" label="Answered" />
            <Legend color="bg-white border border-slate-300" label="Unanswered" />
            <Legend color="bg-amber-400" label="Marked for review" />
            <Legend
              color="bg-white ring-2 ring-indigo-600"
              label="Current question"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={submitting}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
          >
            <Send size={16} />
            Submit Quiz
          </button>
        </aside>
      </div>

      {/* Submission confirmation */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          onKeyDown={(event) => {
            if (event.key === "Escape" && !submitting) {
              setShowConfirm(false);
            }
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2
              id="submit-dialog-title"
              className="text-xl font-bold text-slate-900"
            >
              Submit your quiz?
            </h2>

            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <p className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-green-600" />
                {answeredCount} of {questions.length} questions answered
              </p>

              {questions.length - answeredCount > 0 && (
                <p className="flex items-center gap-2 text-amber-700">
                  <AlertCircle size={16} />
                  {questions.length - answeredCount} unanswered
                </p>
              )}

              {markedCount > 0 && (
                <p className="flex items-center gap-2 text-amber-700">
                  <Bookmark size={16} />
                  {markedCount} marked for review
                </p>
              )}
            </div>

            <p className="mt-4 text-sm text-slate-500">
              You cannot change your answers or retake this quiz after
              submitting.
            </p>

            {submitError && (
              <p role="alert" className="mt-3 text-sm text-red-600">
                {submitError}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                disabled={submitting}
                autoFocus
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Keep working
              </button>

              <button
                type="button"
                onClick={submitQuiz}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <LoaderCircle className="animate-spin" size={16} />
                    Submitting...
                  </>
                ) : (
                  "Yes, submit"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block h-3.5 w-3.5 rounded ${color}`} />
      {label}
    </div>
  );
}

export default QuizAttempt;
