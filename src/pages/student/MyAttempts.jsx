import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Compass,
  History,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import AttemptService from "../../services/attempt.service";
import { getErrorMessage } from "../../utils/apiError";
import {
  DIFFICULTY_STYLES,
  formatDateTime,
  formatDifficulty,
  formatPercentage,
} from "../../utils/format";
import { ATTEMPT_STATUS, getQuizAction } from "../../utils/attemptStatus";
import StatusPill from "../../components/student/StatusPill";

const FILTERS = [
  ["all", "All"],
  ["passed", "Passed"],
  ["failed", "Failed"],
  ["in_progress", "In progress"],
];

function MyAttempts() {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await AttemptService.getMyAttempts();
      setAttempts(response.data || []);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load your attempts."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () =>
      attempts.filter((attempt) => {
        if (filter === "passed") return attempt.passed === true;
        if (filter === "failed") return attempt.passed === false;
        if (filter === "in_progress")
          return attempt.status === ATTEMPT_STATUS.IN_PROGRESS;
        return true;
      }),
    [attempts, filter]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
          Your history
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">My Attempts</h1>
        <p className="mt-2 text-slate-500">
          Every quiz you have started, with its result.
        </p>
      </div>

      {loading ? (
        <div
          role="status"
          className="flex items-center justify-center gap-3 py-20 text-slate-500"
        >
          <LoaderCircle className="animate-spin" size={22} />
          Loading your attempts...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <AlertCircle className="mx-auto text-red-500" size={32} />
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
          <button
            type="button"
            onClick={load}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      ) : attempts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <History className="mx-auto text-slate-400" size={36} />
          <h2 className="mt-4 text-lg font-semibold text-slate-800">
            No attempts yet
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Take your first quiz and your results will appear here.
          </p>
          <Link
            to="/student/quizzes"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Compass size={17} />
            Explore Quizzes
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter attempts">
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                aria-pressed={filter === key}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  filter === key
                    ? "bg-indigo-600 text-white"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No attempts match this filter.
            </p>
          ) : (
            <ul className="space-y-4">
              {visible.map((attempt) => {
                const action = getQuizAction(attempt.quizId, attempt);
                const inProgress =
                  attempt.status === ATTEMPT_STATUS.IN_PROGRESS;

                return (
                  <li
                    key={attempt.attemptId}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-lg font-bold text-slate-900">
                          {attempt.quizTitle}
                        </h2>
                        <StatusPill attempt={attempt} />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                        {attempt.category && <span>{attempt.category}</span>}
                        {attempt.difficulty && (
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                              DIFFICULTY_STYLES[attempt.difficulty] ?? ""
                            }`}
                          >
                            {formatDifficulty(attempt.difficulty)}
                          </span>
                        )}
                        <span>
                          {inProgress
                            ? `Started ${formatDateTime(attempt.startedAt)}`
                            : formatDateTime(attempt.submittedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-6 md:justify-end">
                      {!inProgress && (
                        <div className="text-right">
                          <p className="text-xl font-bold text-slate-900">
                            {attempt.score}
                            <span className="text-sm font-medium text-slate-400">
                              {" "}
                              / {attempt.totalMarks}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatPercentage(attempt.percentage)}
                          </p>
                        </div>
                      )}

                      <Link
                        to={action.to}
                        className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                          action.primary
                            ? "bg-indigo-600 text-white hover:bg-indigo-700"
                            : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {action.label}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

export default MyAttempts;
