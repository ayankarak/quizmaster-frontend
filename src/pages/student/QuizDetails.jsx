import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Trophy,
  FileText,
} from "lucide-react";

import QuizService from "../../services/quiz.service";
import AttemptService from "../../services/attempt.service";
import { getErrorMessage } from "../../utils/apiError";
import { DIFFICULTY_STYLES, formatDateTime } from "../../utils/format";
import {
  ATTEMPT_STATUS,
  attemptPath,
  isFinished,
  resultPath,
} from "../../utils/attemptStatus";

// What the main button does, decided only by the status the backend reports
const BUTTONS = {
  NOT_STARTED: { label: "Start Quiz", busy: "Starting...", Icon: Play },
  [ATTEMPT_STATUS.IN_PROGRESS]: {
    label: "Resume Quiz",
    busy: "Resuming...",
    Icon: RotateCcw,
  },
  [ATTEMPT_STATUS.SUBMITTED]: {
    label: "View Result",
    busy: "Opening result...",
    Icon: FileText,
  },
  [ATTEMPT_STATUS.EXPIRED]: {
    label: "View Result",
    busy: "Opening result...",
    Icon: FileText,
  },
};

function QuizDetails() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null); // { attemptId, status, expiresAt }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [starting, setStarting] = useState(false);
  const [actionError, setActionError] = useState("");
  const startLockRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");

      // The quiz and the student's attempt status are independent: a quiz
      // that was unpublished after the student started must still be
      // resumable / viewable.
      const [quizResult, statusResult] = await Promise.allSettled([
        QuizService.getPublishedQuizById(quizId),
        AttemptService.getQuizAttemptStatus(quizId),
      ]);

      if (cancelled) return;

      const attemptStatus =
        statusResult.status === "fulfilled" ? statusResult.value.data : null;

      if (quizResult.status === "fulfilled") {
        setQuiz(quizResult.value.data);
      } else {
        setQuiz(null);

        // No quiz page, but an existing attempt can still be opened
        if (!attemptStatus?.attemptId) {
          setError(
            getErrorMessage(
              quizResult.reason,
              "Unable to load quiz details."
            )
          );
        }
      }

      if (statusResult.status === "rejected" && quizResult.status === "fulfilled") {
        // Without the attempt status the button could be wrong. Fail loudly.
        setError(
          getErrorMessage(
            statusResult.reason,
            "Unable to check your attempt status."
          )
        );
      }

      setAttempt(attemptStatus);
      setLoading(false);
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [quizId, reloadKey]);

  const status = attempt?.status ?? "NOT_STARTED";

  const handleMainAction = async () => {
    if (startLockRef.current) return;

    // Finished attempts open the existing result: the quiz is never shown again
    if (isFinished(status) && attempt?.attemptId) {
      navigate(resultPath(attempt.attemptId));
      return;
    }

    startLockRef.current = true;
    setStarting(true);
    setActionError("");

    try {
      // Creates the attempt, or returns the running / finished one
      const response = await AttemptService.startAttempt(quizId);
      const session = response.data;

      if (session.status === ATTEMPT_STATUS.IN_PROGRESS) {
        navigate(attemptPath(quizId));
      } else {
        navigate(resultPath(session.attemptId), { replace: true });
      }
    } catch (err) {
      startLockRef.current = false;
      setStarting(false);
      setActionError(
        getErrorMessage(err, "Unable to start the quiz. Please try again.")
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          Loading quiz details...
        </div>
      </div>
    );
  }

  if (error || (!quiz && !attempt?.attemptId)) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <AlertCircle className="mx-auto text-red-500" size={36} />

        <h2 className="mt-4 text-xl font-bold text-slate-800">
          Quiz unavailable
        </h2>

        <p role="alert" className="mt-2 text-sm text-red-600">
          {error || "This quiz could not be found."}
        </p>

        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Try again
          </button>

          <Link
            to="/student/quizzes"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  const button = BUTTONS[status] ?? BUTTONS.NOT_STARTED;
  const ButtonIcon = button.Icon;

  // Quiz was unpublished after the student started: show only the action
  if (!quiz) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">
          This quiz is no longer listed
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          You can still open your existing attempt.
        </p>
        <button
          type="button"
          onClick={handleMainAction}
          disabled={starting}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {starting ? (
            <LoaderCircle size={18} className="animate-spin" />
          ) : (
            <ButtonIcon size={18} />
          )}
          {starting ? button.busy : button.label}
        </button>
        {actionError && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {actionError}
          </p>
        )}
      </div>
    );
  }

  const totalQuestions = quiz.totalQuestions ?? 0;
  const duration = quiz.durationMinutes ?? totalQuestions * 4;
  const cannotStart = status === "NOT_STARTED" && totalQuestions === 0;

  const instructions = [
    `This quiz contains ${totalQuestions} questions.`,
    `You will have ${duration} minutes to complete the quiz.`,
    "Each question carries one mark.",
    "Your answers are saved automatically.",
    "You can navigate between questions before submitting.",
    "You can submit the quiz before the timer expires.",
    "You are allowed only one attempt for this quiz.",
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Back navigation */}
      <Link
        to="/student/quizzes"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
      >
        <ArrowLeft size={17} />
        Back to Explore Quizzes
      </Link>

      {/* Quiz overview */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-7 text-white sm:p-10">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold">
              {quiz.category}
            </span>

            <span
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                DIFFICULTY_STYLES[quiz.difficulty] || "bg-white/15 text-white"
              }`}
            >
              {quiz.difficulty}
            </span>
          </div>

          <h1 className="mt-6 text-3xl font-bold sm:text-4xl">
            {quiz.title}
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-indigo-100">
            {quiz.description ||
              "Test your knowledge and challenge yourself with this quiz."}
          </p>

          <div className="mt-6 flex items-center gap-2 text-sm text-indigo-100">
            <ShieldCheck size={18} />
            One attempt per student
          </div>
        </div>

        {/* Quiz statistics */}
        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-4 p-6">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <BookOpen size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500">Total Questions</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {totalQuestions}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-6">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
              <Clock3 size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500">Duration</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {duration} minutes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-6">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
              <Trophy size={22} />
            </div>

            <div>
              <p className="text-sm text-slate-500">Passing Marks</p>
              <p className="mt-1 text-xl font-bold text-slate-900">
                {quiz.passingMarks}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Instructions and action */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Before you begin
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Please read these instructions carefully before starting.
          </p>
        </div>

        <ul className="mt-6 space-y-4">
          {instructions.map((instruction) => (
            <li key={instruction} className="flex items-start gap-3">
              <CheckCircle2
                size={19}
                className="mt-0.5 shrink-0 text-green-500"
              />
              <p className="text-sm leading-6 text-slate-600">
                {instruction}
              </p>
            </li>
          ))}
        </ul>

        {/* Existing attempt notice */}
        {status === ATTEMPT_STATUS.IN_PROGRESS && (
          <div className="mt-7 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
            <p className="font-semibold">You have an attempt in progress.</p>
            <p className="mt-1 text-indigo-800">
              Your saved answers will be restored and the original timer keeps
              running
              {attempt?.expiresAt
                ? ` until ${formatDateTime(attempt.expiresAt)}`
                : ""}
              .
            </p>
          </div>
        )}

        {isFinished(status) && (
          <div className="mt-7 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">
            <p className="font-semibold">
              {status === ATTEMPT_STATUS.EXPIRED
                ? "Your attempt ended because the time ran out."
                : "You have already submitted this quiz."}
            </p>
            <p className="mt-1 text-green-800">
              Each quiz can be attempted only once. You can review your
              result.
            </p>
          </div>
        )}

        {status === "NOT_STARTED" && (
          <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={20}
                className="mt-0.5 shrink-0 text-amber-600"
              />

              <div>
                <p className="text-sm font-semibold text-amber-900">
                  Important reminder
                </p>

                <p className="mt-1 text-sm leading-6 text-amber-800">
                  Your timer starts when you click Start Quiz. Your answers
                  are saved automatically, but you must submit your attempt
                  before the time expires. Once submitted, you cannot retake
                  this quiz.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action button */}
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleMainAction}
            disabled={starting || cannotStart}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-4 font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {starting ? (
              <LoaderCircle size={18} className="animate-spin" />
            ) : (
              <ButtonIcon size={18} />
            )}
            {starting ? button.busy : button.label}
          </button>

          <p className="text-center text-xs text-slate-500 sm:text-left">
            {cannotStart
              ? "This quiz has no questions yet."
              : status === "NOT_STARTED"
                ? "Make sure you have enough uninterrupted time."
                : ""}
          </p>
        </div>

        {actionError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {actionError}
          </p>
        )}
      </section>
    </div>
  );
}

export default QuizDetails;
