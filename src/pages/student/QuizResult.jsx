import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { animate, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Compass,
  EyeOff,
  Flag,
  History,
  LoaderCircle,
  RotateCcw,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";

import AttemptService from "../../services/attempt.service";
import {
  getErrorDetails,
  getErrorMessage,
  getErrorStatus,
} from "../../utils/apiError";
import {
  DIFFICULTY_STYLES,
  formatDateTime,
  formatDifficulty,
  formatDuration,
  formatPercentage,
} from "../../utils/format";
import {
  ATTEMPT_STATUS,
  STATUS_LABELS,
  attemptPath,
} from "../../utils/attemptStatus";

const OPTION_KEYS = ["A", "B", "C", "D"];

function QuizResult() {
  const { attemptId } = useParams();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { message, inProgressQuizId }
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchResult = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await AttemptService.getAttemptResult(attemptId);

        if (!cancelled) setResult(response.data);
      } catch (err) {
        if (cancelled) return;

        const details = getErrorDetails(err);

        setError({
          message: getErrorMessage(err, "Unable to load your quiz result."),
          // The quiz is still running: offer to go back to it
          inProgressQuizId:
            getErrorStatus(err) === 409 &&
            details?.code === "ATTEMPT_IN_PROGRESS"
              ? details.quizId
              : null,
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchResult();

    return () => {
      cancelled = true;
    };
  }, [attemptId, reloadKey]);

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-96 items-center justify-center gap-3 text-slate-500"
      >
        <LoaderCircle className="animate-spin" size={22} />
        Loading your result...
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <AlertCircle className="mx-auto text-red-500" size={36} />
        <h2 className="mt-4 text-xl font-bold text-slate-900">
          {error?.inProgressQuizId ? "Quiz still in progress" : "Result unavailable"}
        </h2>
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error?.message || "Your result could not be found."}
        </p>

        <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
          {error?.inProgressQuizId ? (
            <Link
              to={attemptPath(error.inProgressQuizId)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <RotateCcw size={17} />
              Resume Quiz
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Try again
            </button>
          )}

          <Link
            to="/student/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <ResultView result={result} />;
}

function ResultView({ result }) {
  const reduceMotion = useReducedMotion();
  const [filter, setFilter] = useState("all");

  const passed = result.passed === true;
  const expired = result.status === ATTEMPT_STATUS.EXPIRED;

  const review = result.questions ?? [];
  const reviewCounts = {
    all: review.length,
    correct: review.filter((q) => q.earnedMarks > 0).length,
    incorrect: review.filter(
      (q) => q.selectedAnswer !== null && q.earnedMarks === 0
    ).length,
    unanswered: review.filter((q) => q.selectedAnswer === null).length,
  };
  const visibleReview = review.filter((q) => {
    if (filter === "correct") return q.earnedMarks > 0;
    if (filter === "incorrect")
      return q.selectedAnswer !== null && q.earnedMarks === 0;
    if (filter === "unanswered") return q.selectedAnswer === null;
    return true;
  });

  const fadeUp = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.4, delay },
        };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Hero */}
      <motion.section
        {...fadeUp(0)}
        className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-7 text-white shadow-lg shadow-indigo-200/60 sm:p-10"
      >
        <div className="flex flex-col items-center gap-8 md:flex-row md:justify-between">
          <div className="text-center md:text-left">
            <p className="text-sm font-medium text-indigo-100">
              {result.quizTitle}
            </p>

            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              {passed ? "Congratulations!" : "Keep practising!"}
            </h1>

            <p className="mt-3 max-w-md text-indigo-100">
              {passed
                ? "You have successfully passed this quiz."
                : "You did not reach the passing marks this time."}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${
                  passed ? "bg-green-500 text-white" : "bg-amber-400 text-amber-950"
                }`}
              >
                {passed ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                {passed ? "PASSED" : "NOT PASSED"}
              </span>

              <span className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold">
                {STATUS_LABELS[result.status] ?? result.status}
              </span>
            </div>

            {expired && (
              <p className="mt-4 flex items-center justify-center gap-2 text-sm text-indigo-100 md:justify-start">
                <Clock3 size={16} />
                Your time ran out, so the answers saved so far were scored.
              </p>
            )}
          </div>

          <ScoreRing
            score={result.score}
            totalMarks={result.totalMarks}
            percentage={result.percentage}
            reduceMotion={reduceMotion}
          />
        </div>
      </motion.section>

      {/* Performance cards */}
      <motion.section
        {...fadeUp(0.08)}
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        <StatCard
          icon={<Target size={21} />}
          label="Percentage"
          value={formatPercentage(result.percentage)}
          color="indigo"
        />
        <StatCard
          icon={<CheckCircle2 size={21} />}
          label="Correct"
          value={result.correctAnswers}
          color="green"
        />
        <StatCard
          icon={<XCircle size={21} />}
          label="Incorrect"
          value={result.incorrectAnswers}
          color="red"
        />
        <StatCard
          icon={<BookOpen size={21} />}
          label="Unanswered"
          value={result.unanswered}
          color="amber"
        />
      </motion.section>

      {/* Attempt summary */}
      <motion.section
        {...fadeUp(0.16)}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <h2 className="text-xl font-bold text-slate-900">Attempt Summary</h2>

        <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <SummaryItem
            icon={<Trophy size={19} />}
            label="Score"
            value={`${result.score} / ${result.totalMarks}`}
          />
          <SummaryItem
            icon={<Flag size={19} />}
            label="Passing Marks"
            value={result.passingMarks ?? "—"}
          />
          <SummaryItem
            icon={<CheckCircle2 size={19} />}
            label="Attempt Status"
            value={STATUS_LABELS[result.status] ?? result.status}
          />
          <SummaryItem
            icon={<CalendarClock size={19} />}
            label="Submitted"
            value={formatDateTime(result.submittedAt)}
          />
          <SummaryItem
            icon={<Clock3 size={19} />}
            label="Time Taken"
            value={
              result.timeTakenSeconds !== null &&
              result.timeTakenSeconds !== undefined
                ? `${formatDuration(result.timeTakenSeconds)} of ${result.durationMinutes} min`
                : "—"
            }
          />
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <BookOpen size={19} />
            </div>
            <div>
              <dt className="text-xs text-slate-500">Quiz</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                {result.category}
                {result.difficulty && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      DIFFICULTY_STYLES[result.difficulty] ?? ""
                    }`}
                  >
                    {formatDifficulty(result.difficulty)}
                  </span>
                )}
              </dd>
            </div>
          </div>
        </dl>
      </motion.section>

      {/* Answer review */}
      {result.showAnswers && review.length > 0 ? (
        <motion.section
          {...fadeUp(0.24)}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold text-slate-900">Answer Review</h2>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter questions">
              {[
                ["all", "All"],
                ["correct", "Correct"],
                ["incorrect", "Incorrect"],
                ["unanswered", "Unanswered"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filter === key
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label} ({reviewCounts[key]})
                </button>
              ))}
            </div>
          </div>

          <ol className="mt-6 space-y-5">
            {visibleReview.map((question) => (
              <ReviewCard key={question.questionId} question={question} />
            ))}
          </ol>

          {visibleReview.length === 0 && (
            <p className="mt-6 text-center text-sm text-slate-500">
              No questions match this filter.
            </p>
          )}
        </motion.section>
      ) : (
        <motion.section
          {...fadeUp(0.24)}
          className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm"
        >
          <EyeOff size={20} className="mt-0.5 shrink-0 text-slate-400" />
          <p>
            Correct answers and explanations are not shown for this quiz.
          </p>
        </motion.section>
      )}

      {/* Actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Link
          to="/student/dashboard"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <ArrowLeft size={17} />
          Back to Student Dashboard
        </Link>

        <Link
          to="/student/quizzes"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Compass size={17} />
          Explore More Quizzes
        </Link>

        <Link
          to="/student/attempts"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <History size={17} />
          View My Attempts
        </Link>
      </div>
    </div>
  );
}

function ScoreRing({ score, totalMarks, percentage, reduceMotion }) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const fraction = Math.min(Math.max(percentage / 100, 0), 1);

  const [animatedScore, setAnimatedScore] = useState(0);

  // Count the score up once; skipped for people who prefer reduced motion
  useEffect(() => {
    if (reduceMotion) return undefined;

    const controls = animate(0, score, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (value) => setAnimatedScore(Math.round(value)),
    });

    return () => controls.stop();
  }, [score, reduceMotion]);

  const displayScore = reduceMotion ? score : animatedScore;

  return (
    <div
      className="relative h-48 w-48 shrink-0"
      role="img"
      aria-label={`Score ${score} out of ${totalMarks}, ${formatPercentage(percentage)}`}
    >
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="14"
        />
        <motion.circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="white"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{
            strokeDashoffset: reduceMotion
              ? circumference * (1 - fraction)
              : circumference,
          }}
          animate={{ strokeDashoffset: circumference * (1 - fraction) }}
          transition={{ duration: reduceMotion ? 0 : 1.1, ease: "easeOut" }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-5xl font-extrabold leading-none">
          {displayScore}
          <span className="text-2xl font-semibold text-indigo-200">
            /{totalMarks}
          </span>
        </p>
        <p className="mt-2 text-sm font-semibold text-indigo-100">
          {formatPercentage(percentage)}
        </p>
      </div>
    </div>
  );
}

function ReviewCard({ question }) {
  const unanswered = question.selectedAnswer === null;
  const correct = question.earnedMarks > 0;

  const badge = unanswered
    ? "bg-amber-50 text-amber-700"
    : correct
      ? "bg-green-50 text-green-700"
      : "bg-red-50 text-red-700";

  return (
    <li className="rounded-xl border border-slate-200 p-5">
      <div className="flex items-start justify-between gap-4">
        <p className="font-semibold leading-7 text-slate-900">
          <span className="mr-2 text-indigo-600">
            Q{question.questionNumber}.
          </span>
          {question.questionText}
        </p>

        <span
          className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${badge}`}
        >
          {question.earnedMarks}/{question.marks}{" "}
          {question.marks === 1 ? "mark" : "marks"}
        </span>
      </div>

      <ul className="mt-4 space-y-2">
        {OPTION_KEYS.map((key) => {
          const isCorrect = key === question.correctAnswer;
          const isSelected = key === question.selectedAnswer;

          let style = "border-slate-200 bg-white text-slate-700";
          if (isCorrect) style = "border-green-300 bg-green-50 text-green-900";
          else if (isSelected) style = "border-red-300 bg-red-50 text-red-900";

          return (
            <li
              key={key}
              className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${style}`}
            >
              <span className="font-bold">{key}.</span>
              <span className="flex-1">{question.options?.[key]}</span>
              {isSelected && (
                <span className="shrink-0 text-xs font-semibold">
                  Your answer
                </span>
              )}
              {isCorrect && (
                <span className="shrink-0 text-xs font-semibold">
                  Correct answer
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {unanswered && (
        <p className="mt-3 text-sm font-medium text-amber-700">
          You did not answer this question.
        </p>
      )}

      {question.explanation && (
        <div className="mt-4 rounded-lg bg-indigo-50 p-4 text-sm leading-6 text-indigo-900">
          <p className="font-semibold">Explanation</p>
          <p className="mt-1">{question.explanation}</p>
        </div>
      )}
    </li>
  );
}

function StatCard({ icon, label, value, color }) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`inline-flex rounded-xl p-3 ${styles[color]}`}>
        {icon}
      </div>

      <p className="mt-4 text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function SummaryItem({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
        {icon}
      </div>

      <div>
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
      </div>
    </div>
  );
}

export default QuizResult;
