
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Target,
  Clock3,
  BookOpen,
  ArrowLeft,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import AttemptService from "../../services/attempt.service";

function QuizResult() {
  const { attemptId } = useParams();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchResult = async () => {
      try {
        setLoading(true);
        setError("");

        const response =
          await AttemptService.getAttemptResult(attemptId);

        if (!cancelled) {
          setResult(response.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "Unable to load your quiz result."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchResult();

    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center gap-3 text-slate-500">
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
          Result unavailable
        </h2>
        <p className="mt-2 text-sm text-red-600">
          {error || "Your result could not be found."}
        </p>
        <Link
          to="/student/dashboard"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  // Adapt these fields if your result DTO uses different names.
  const score = Number(result.score ?? 0);
  const totalMarks = Number(result.totalMarks ?? 0);
  const percentage =
    totalMarks > 0
      ? Math.round((score / totalMarks) * 100)
      : 0;

  const passed =
    result.passed ??
    (score >= Number(result.passingMarks ?? 0));

  const correctAnswers = Number(result.correctAnswers ?? 0);
  const incorrectAnswers = Number(result.incorrectAnswers ?? 0);
  const unanswered = Number(result.unanswered ?? 0);

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${minutes}m ${remainingSeconds}s`;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      {/* Result banner */}
      <section
        className={`overflow-hidden rounded-3xl border p-8 text-center shadow-sm sm:p-12 ${
          passed
            ? "border-green-200 bg-gradient-to-br from-green-50 to-emerald-100"
            : "border-amber-200 bg-gradient-to-br from-amber-50 to-orange-100"
        }`}
      >
        <div
          className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl ${
            passed
              ? "bg-green-600 text-white"
              : "bg-amber-500 text-white"
          }`}
        >
          {passed ? <Trophy size={38} /> : <Target size={38} />}
        </div>

        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-slate-500">
          Quiz completed
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
          {passed ? "Congratulations!" : "Keep Practising!"}
        </h1>

        <p className="mt-3 text-slate-600">
          {passed
            ? "You have successfully passed this quiz."
            : "You did not reach the passing marks this time."}
        </p>

        <div className="mt-8">
          <p className="text-sm font-medium text-slate-500">
            Your Score
          </p>

          <p className="mt-2 text-5xl font-extrabold text-slate-900 sm:text-6xl">
            {score}
            <span className="text-3xl text-slate-400">
              {" "}/ {totalMarks}
            </span>
          </p>

          <p className="mt-3 text-lg font-semibold text-indigo-700">
            {percentage}% Score
          </p>
        </div>

        <div className="mx-auto mt-7 h-3 max-w-md overflow-hidden rounded-full bg-white/80">
          <div
            className={`h-full rounded-full transition-all ${
              passed ? "bg-green-600" : "bg-amber-500"
            }`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>

        <span
          className={`mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold ${
            passed
              ? "bg-green-600 text-white"
              : "bg-amber-500 text-white"
          }`}
        >
          {passed ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
          {passed ? "PASSED" : "NOT PASSED"}
        </span>
      </section>

      {/* Performance cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Target size={21} />}
          label="Percentage"
          value={`${percentage}%`}
          color="indigo"
        />

        <StatCard
          icon={<CheckCircle2 size={21} />}
          label="Correct Answers"
          value={correctAnswers}
          color="green"
        />

        <StatCard
          icon={<XCircle size={21} />}
          label="Incorrect Answers"
          value={incorrectAnswers}
          color="red"
        />

        <StatCard
          icon={<BookOpen size={21} />}
          label="Unanswered"
          value={unanswered}
          color="amber"
        />
      </section>

      {/* Attempt information */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">
          Attempt Summary
        </h2>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <SummaryItem
            icon={<BookOpen size={19} />}
            label="Total Marks"
            value={totalMarks}
          />

          <SummaryItem
            icon={<Target size={19} />}
            label="Passing Marks"
            value={result.passingMarks ?? "—"}
          />

          <SummaryItem
            icon={<Clock3 size={19} />}
            label="Time Taken"
            value={
              result.timeTakenSeconds != null
                ? formatDuration(result.timeTakenSeconds)
                : "—"
            }
          />

          <SummaryItem
            icon={<CheckCircle2 size={19} />}
            label="Attempt Status"
            value={result.status ?? "SUBMITTED"}
          />
        </div>
      </section>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          to="/student/dashboard"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <Link
          to="/student/quizzes"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Explore More Quizzes
        </Link>
      </div>
    </div>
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
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-1 font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

export default QuizResult;
