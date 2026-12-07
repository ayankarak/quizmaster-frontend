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
import {
  getErrorDetails,
  getErrorMessage,
  isAttemptEndedError,
  isTransientError,
} from "../../utils/apiError";
import {
  ATTEMPT_STATUS,
  quizPath,
  resultPath,
} from "../../utils/attemptStatus";

const OPTION_KEYS = ["A", "B", "C", "D"];

const AUTOSAVE_DELAY_MS = 500;
const AUTOSAVE_RETRY_MS = 4000;
const AUTO_SUBMIT_TRIES = 4;
const AUTO_SUBMIT_RETRY_MS = 2000;

// One in-flight start request per quiz. React Strict Mode runs effects twice
// in development; sharing the promise means the backend is called only once.
// "Start" is create-or-resume, so it is also safe on a page refresh.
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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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
const markedKey = (attemptId) => `quizmaster_marked_${attemptId}`;

const readMarked = (attemptId) => {
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(markedKey(attemptId)) || "[]"
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

function QuizAttempt() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [phase, setPhase] = useState("loading"); // loading | ready | error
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

  // Latest values for async code (timers, saves, submit) without stale closures
  const answersRef = useRef({});
  const lastSavedRef = useRef("{}");
  const attemptIdRef = useRef(null);
  const clockOffsetRef = useRef(0);
  const saveChainRef = useRef(Promise.resolve());
  const retryTimerRef = useRef(null);
  const submitLockRef = useRef(false);
  const autoSubmitStartedRef = useRef(false);
  const leavingRef = useRef(false);
  const flushSaveRef = useRef(null);

  const goToResult = useCallback(
    (attemptId) => {
      leavingRef.current = true;
      navigate(resultPath(attemptId), { replace: true });
    },
    [navigate]
  );

  // ---------------------------------------------------------------------
  // 1. Create the attempt, or resume the running one (the backend decides)
  // ---------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;

    startOnce(quizId)
      .then((response) => {
        if (cancelled) return;

        const session = response.data;

        // Already submitted or expired: never show the questions again
        if (session.status !== ATTEMPT_STATUS.IN_PROGRESS) {
          goToResult(session.attemptId);
          return;
        }

        const savedAnswers = session.answers || {};

        // Align the local clock with the server's, so the countdown is
        // driven by the backend's expiresAt and not by local time.
        clockOffsetRef.current =
          new Date(session.serverTime).getTime() - Date.now();

        attemptIdRef.current = session.attemptId;
        answersRef.current = savedAnswers;
        lastSavedRef.current = JSON.stringify(savedAnswers);

        setAttempt(session);
        setAnswers(savedAnswers);
        setMarked(readMarked(session.attemptId));
        setCurrentIndex(0);
        setPhase("ready");
      })
      .catch((err) => {
        if (cancelled) return;

        setLoadError(
          getErrorMessage(err, "Unable to start the quiz. Please try again.")
        );
        setPhase("error");
      });

    return () => {
      cancelled = true;
    };
  }, [quizId, goToResult, reloadKey]);

  // ---------------------------------------------------------------------
  // 2. Autosave: one request at a time, always sending the newest answers
  // ---------------------------------------------------------------------
  const flushSave = useCallback(() => {
    saveChainRef.current = saveChainRef.current.then(async () => {
      const attemptId = attemptIdRef.current;
      if (!attemptId || leavingRef.current) return;

      const snapshot = JSON.stringify(answersRef.current);
      if (snapshot === lastSavedRef.current) return;

      setSaveState("saving");

      try {
        await AttemptService.saveAnswers(attemptId, answersRef.current);
        lastSavedRef.current = snapshot;
        setSaveState("saved");
      } catch (err) {
        // The attempt ended (time ran out): the server already finalized it
        if (isAttemptEndedError(err)) {
          goToResult(getErrorDetails(err)?.attemptId ?? attemptId);
          return;
        }

        setSaveState("error");

        // Try again shortly; answers are also sent in full on submit
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(
          () => flushSaveRef.current?.(),
          AUTOSAVE_RETRY_MS
        );
      }
    });

    return saveChainRef.current;
  }, [goToResult]);

  // Lets the retry timer call the latest flushSave
  useEffect(() => {
    flushSaveRef.current = flushSave;
  }, [flushSave]);

  // Debounced autosave whenever the answers change
  useEffect(() => {
    if (phase !== "ready" || submitting) return undefined;

    if (JSON.stringify(answers) === lastSavedRef.current) return undefined;

    const timer = setTimeout(flushSave, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [answers, phase, submitting, flushSave]);

  // Leaving the page inside the app (sidebar, back button): send any answers
  // that are still waiting for the autosave debounce, then stop the retry timer.
  useEffect(
    () => () => {
      clearTimeout(retryTimerRef.current);
      flushSaveRef.current?.();
    },
    []
  );

  // Warn before closing the tab while answers are not saved yet
  useEffect(() => {
    const warnIfUnsaved = (event) => {
      if (
        !leavingRef.current &&
        JSON.stringify(answersRef.current) !== lastSavedRef.current
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", warnIfUnsaved);
    return () => window.removeEventListener("beforeunload", warnIfUnsaved);
  }, []);

  // ---------------------------------------------------------------------
  // 3. Submit (manual or automatic)
  // ---------------------------------------------------------------------
  const submitQuiz = useCallback(
    async ({ auto = false } = {}) => {
      const attemptId = attemptIdRef.current;
      if (!attemptId || submitLockRef.current) return;

      submitLockRef.current = true;
      setSubmitting(true);
      setSubmitError("");
      clearTimeout(retryTimerRef.current);

      try {
        // Let any autosave that is already running finish first, so it can
        // never land after (and be confused with) the final submission.
        await saveChainRef.current;

        const tries = auto ? AUTO_SUBMIT_TRIES : 1;

        for (let attemptNumber = 1; ; attemptNumber += 1) {
          try {
            // The full, latest answers are always sent with the submission
            await AttemptService.submitAttempt(attemptId, answersRef.current);
            break;
          } catch (err) {
            if (isAttemptEndedError(err)) break;

            if (attemptNumber < tries && isTransientError(err)) {
              await sleep(AUTO_SUBMIT_RETRY_MS);
              continue;
            }

            throw err;
          }
        }

        goToResult(attemptId);
      } catch (err) {
        // Time is up and the server could not be reached: the backend
        // finalizes the attempt from the saved answers when the result is
        // requested, so the student is not left stuck on a dead quiz.
        if (auto) {
          goToResult(attemptId);
          return;
        }

        submitLockRef.current = false;
        setSubmitting(false);
        setSubmitError(
          getErrorMessage(err, "Could not submit the quiz. Please try again.")
        );
      }
    },
    [goToResult]
  );

  // ---------------------------------------------------------------------
  // 4. Countdown driven by the backend's expiresAt
  // ---------------------------------------------------------------------
  useEffect(() => {
    if (!attempt) return undefined;

    const expiresAt = new Date(attempt.expiresAt).getTime();
    const tick = () =>
      setRemainingMs(
        Math.max(0, expiresAt - (Date.now() + clockOffsetRef.current))
      );

    tick();
    const timer = setInterval(tick, 250);

    // Background tabs throttle timers: re-check as soon as the tab is back
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [attempt]);

  // Auto-submit exactly once when the time runs out
  useEffect(() => {
    if (
      remainingMs === 0 &&
      attempt &&
      !autoSubmitStartedRef.current
    ) {
      autoSubmitStartedRef.current = true;
      setShowConfirm(false);
      submitQuiz({ auto: true });
    }
  }, [remainingMs, attempt, submitQuiz]);

  // ---------------------------------------------------------------------
  // Derived data and handlers
  // ---------------------------------------------------------------------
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
    questions.some((question) => question.questionId === id)
  ).length;

  const selectAnswer = (questionId, option) => {
    if (submitLockRef.current) return;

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
          markedKey(attempt.attemptId),
          JSON.stringify(next)
        );
      } catch {
        // Marking is a convenience only
      }

      return next;
    });
  };

  // ---------- Loading / error / empty ----------
  if (phase === "loading") {
    return (
      <div
        role="status"
        className="flex min-h-96 items-center justify-center gap-3 text-slate-500"
      >
        <LoaderCircle className="animate-spin" size={22} />
        Preparing your quiz...
      </div>
    );
  }

  if (phase === "error" || !attempt || !currentQuestion) {
    const isEmpty = phase === "ready" && attempt && questions.length === 0;

    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <AlertCircle className="mx-auto text-red-500" size={36} />

        <h2 className="mt-4 text-xl font-bold text-slate-900">
          {isEmpty ? "No questions found" : "Unable to start quiz"}
        </h2>

        <p role="alert" className="mt-2 text-sm text-red-600">
          {isEmpty
            ? "This attempt has no questions. Please contact your instructor."
            : loadError || "This quiz could not be loaded."}
        </p>

        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          {!isEmpty && (
            <button
              type="button"
              onClick={() => {
                setPhase("loading");
                setLoadError("");
                setReloadKey((key) => key + 1);
              }}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
            >
              Try again
            </button>
          )}

          <Link
            to={quizPath(quizId)}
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
    error: "Save failed - retrying automatically",
  }[saveState];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-slate-900">
            {attempt.title}
          </h1>
          <p
            aria-live="polite"
            className={`mt-1 flex items-center gap-2 text-xs ${
              saveState === "error" ? "text-red-600" : "text-slate-500"
            }`}
          >
            <Save size={14} />
            {saveLabel}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="timer"
            aria-label="Time remaining"
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 font-mono text-lg font-bold ${
              lowTime
                ? "bg-red-50 text-red-600"
                : "bg-indigo-50 text-indigo-700"
            }`}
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

      {submitting && remainingMs === 0 && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-800"
        >
          <LoaderCircle className="animate-spin" size={18} />
          Time is up. Submitting your answers...
        </div>
      )}

      {submitError && !showConfirm && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{submitError}</span>
          <button
            type="button"
            onClick={() => submitQuiz()}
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
              aria-pressed={isMarked}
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

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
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
              onClick={() => selectAnswer(currentQuestion.questionId, null)}
              disabled={submitting}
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
            {markedCount > 0 ? `, ${markedCount} marked` : ""}
          </p>

          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((question, index) => {
              const answered = isAnswered(question);
              const flagged = marked.includes(question.questionId);
              const current = index === currentIndex;

              let style =
                "border-slate-200 bg-white text-slate-600 hover:bg-slate-50";
              if (answered) style = "border-green-500 bg-green-500 text-white";
              if (flagged) style = "border-amber-400 bg-amber-400 text-white";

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
                onClick={() => submitQuiz()}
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
