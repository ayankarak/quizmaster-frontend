import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock3,
  Compass,
  History,
  LoaderCircle,
  Percent,
  RefreshCw,
  Rocket,
  XCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import AttemptService from "../../services/attempt.service";
import QuizService from "../../services/quiz.service";
import { getErrorMessage } from "../../utils/apiError";
import {
  DIFFICULTY_STYLES,
  formatDate,
  formatDifficulty,
  formatPercentage,
} from "../../utils/format";
import {
  ATTEMPT_STATUS,
  buildAttemptMap,
  getQuizAction,
  isFinished,
  attemptPath,
} from "../../utils/attemptStatus";
import StatusPill from "../../components/student/StatusPill";

const AVAILABLE_QUIZ_COUNT = 3;
const RECENT_ACTIVITY_COUNT = 5;

function StudentDashboard() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();

  const [attempts, setAttempts] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [attemptsError, setAttemptsError] = useState("");
  const [quizzesError, setQuizzesError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);

    // Each section loads independently, so one failure does not blank the page
    const [attemptsResult, quizzesResult] = await Promise.allSettled([
      AttemptService.getMyAttempts(),
      QuizService.getPublishedQuizzes(),
    ]);

    if (attemptsResult.status === "fulfilled") {
      setAttempts(attemptsResult.value.data || []);
      setAttemptsError("");
    } else {
      setAttemptsError(
        getErrorMessage(attemptsResult.reason, "Unable to load your attempts.")
      );
    }

    if (quizzesResult.status === "fulfilled") {
      setQuizzes(quizzesResult.value.data || []);
      setQuizzesError("");
    } else {
      setQuizzesError(
        getErrorMessage(quizzesResult.reason, "Unable to load quizzes.")
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // All numbers below are derived from the student's real attempt history
  const stats = useMemo(() => {
    const finished = attempts.filter((a) => isFinished(a.status));
    const passedCount = finished.filter((a) => a.passed === true).length;
    const failedCount = finished.filter((a) => a.passed === false).length;
    const average = finished.length
      ? finished.reduce((sum, a) => sum + a.percentage, 0) / finished.length
      : null;

    return {
      finished,
      attempted: finished.length,
      passed: passedCount,
      failed: failedCount,
      average,
      inProgress: attempts.find(
        (a) => a.status === ATTEMPT_STATUS.IN_PROGRESS
      ),
    };
  }, [attempts]);

  const attemptByQuiz = useMemo(() => buildAttemptMap(attempts), [attempts]);

  const trendData = useMemo(
    () =>
      [...stats.finished]
        .sort(
          (a, b) =>
            new Date(a.submittedAt ?? a.startedAt) -
            new Date(b.submittedAt ?? b.startedAt)
        )
        .map((attempt, index) => ({
          name: `#${index + 1}`,
          title: attempt.quizTitle,
          percentage: attempt.percentage,
          date: formatDate(attempt.submittedAt),
        })),
    [stats.finished]
  );

  const pieData = [
    { name: "Passed", value: stats.passed, color: "#16a34a" },
    { name: "Not passed", value: stats.failed, color: "#f59e0b" },
  ].filter((slice) => slice.value > 0);

  // Quizzes not attempted yet come first
  const availableQuizzes = useMemo(
    () =>
      [...quizzes]
        .sort(
          (a, b) =>
            Number(Boolean(attemptByQuiz[a.id])) -
            Number(Boolean(attemptByQuiz[b.id]))
        )
        .slice(0, AVAILABLE_QUIZ_COUNT),
    [quizzes, attemptByQuiz]
  );

  const recent = attempts.slice(0, RECENT_ACTIVITY_COUNT);

  const section = (delay) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.35, delay },
        };

  if (loading) {
    return (
      <div
        role="status"
        className="flex min-h-96 items-center justify-center gap-3 text-slate-500"
      >
        <LoaderCircle className="animate-spin" size={22} />
        Loading your dashboard...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome */}
      <motion.section
        {...section(0)}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-7 text-white shadow-lg shadow-indigo-200/60 sm:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-32 h-56 w-56 rounded-full bg-violet-400/20 blur-3xl"
        />

        <div className="relative max-w-2xl">
          <p className="text-sm font-medium text-indigo-100">
            Student Dashboard
          </p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Welcome back{user?.firstName ? `, ${user.firstName}` : ""}!
          </h1>
          <p className="mt-3 leading-7 text-indigo-100">
            Practise with timed quizzes, see exactly where you stand, and keep
            building your knowledge one attempt at a time.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/student/quizzes"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              <Compass size={18} />
              Explore Quizzes
            </Link>

            {stats.inProgress && (
              <Link
                to={attemptPath(stats.inProgress.quizId)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/15 px-6 py-3 text-sm font-semibold text-white ring-1 ring-white/30 transition hover:bg-white/25"
              >
                <Clock3 size={18} />
                Resume “{stats.inProgress.quizTitle}”
              </Link>
            )}
          </div>
        </div>
      </motion.section>

      {/* Statistics */}
      <motion.section {...section(0.06)} aria-label="Statistics">
        {attemptsError ? (
          <SectionError message={attemptsError} onRetry={load} />
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              icon={<BookOpen size={21} />}
              label="Quizzes attempted"
              value={stats.attempted}
              hint={
                stats.inProgress ? "1 more in progress" : "Completed quizzes"
              }
              color="indigo"
            />
            <StatCard
              icon={<CheckCircle2 size={21} />}
              label="Quizzes passed"
              value={stats.passed}
              color="green"
            />
            <StatCard
              icon={<XCircle size={21} />}
              label="Quizzes failed"
              value={stats.failed}
              color="amber"
            />
            <StatCard
              icon={<Percent size={21} />}
              label="Average score"
              value={
                stats.average === null ? "—" : formatPercentage(stats.average)
              }
              hint={stats.average === null ? "No completed quizzes yet" : undefined}
              color="violet"
            />
          </div>
        )}
      </motion.section>

      {/* Performance */}
      {!attemptsError && (
        <motion.section
          {...section(0.12)}
          className="grid gap-6 lg:grid-cols-3"
          aria-label="Performance overview"
        >
          <Card className="lg:col-span-2" title="Score trend" subtitle="Percentage per completed quiz, oldest to newest">
            {trendData.length >= 2 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: "#64748b" }} tickLine={false} axisLine={false} />
                    <Tooltip content={<TrendTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fill="url(#trendFill)"
                      isAnimationActive={!reduceMotion}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart
                message={
                  stats.attempted === 0
                    ? "Complete a quiz to start tracking your scores."
                    : "Complete at least two quizzes to see your score trend."
                }
              />
            )}
          </Card>

          <Card title="Passed vs not passed" subtitle="Across completed quizzes">
            {pieData.length > 0 ? (
              <div>
                <div className="relative h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={76}
                        paddingAngle={pieData.length > 1 ? 3 : 0}
                        isAnimationActive={!reduceMotion}
                      >
                        {pieData.map((slice) => (
                          <Cell key={slice.name} fill={slice.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-2xl font-bold text-slate-900">
                      {Math.round((stats.passed / stats.attempted) * 100)}%
                    </p>
                    <p className="text-xs text-slate-500">pass rate</p>
                  </div>
                </div>

                <ul className="mt-2 flex justify-center gap-5 text-sm text-slate-600">
                  {pieData.map((slice) => (
                    <li key={slice.name} className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: slice.color }} />
                      {slice.name}: {slice.value}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <EmptyChart message="No completed quizzes yet." />
            )}
          </Card>
        </motion.section>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Recent activity */}
        <motion.section {...section(0.18)} className="xl:col-span-2" aria-label="Recent activity">
          <Card
            title="Recent activity"
            subtitle="Your latest quiz attempts"
            action={
              attempts.length > RECENT_ACTIVITY_COUNT && (
                <Link to="/student/attempts" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                  View all <ArrowRight size={15} />
                </Link>
              )
            }
          >
            {attemptsError ? (
              <SectionError message={attemptsError} onRetry={load} />
            ) : recent.length === 0 ? (
              <div className="py-10 text-center">
                <History className="mx-auto text-slate-300" size={34} />
                <p className="mt-3 text-sm text-slate-500">
                  You have not attempted any quiz yet.
                </p>
                <Link to="/student/quizzes" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                  <Rocket size={16} /> Take your first quiz
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map((attempt) => {
                  const action = getQuizAction(attempt.quizId, attempt);
                  const inProgress = attempt.status === ATTEMPT_STATUS.IN_PROGRESS;

                  return (
                    <li key={attempt.attemptId} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate font-semibold text-slate-900">
                            {attempt.quizTitle}
                          </p>
                          <StatusPill attempt={attempt} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          {attempt.category && <span>{attempt.category}</span>}
                          {attempt.difficulty && (
                            <span className={`rounded px-1.5 py-0.5 font-semibold ${DIFFICULTY_STYLES[attempt.difficulty] ?? ""}`}>
                              {formatDifficulty(attempt.difficulty)}
                            </span>
                          )}
                          <span>{formatDate(inProgress ? attempt.startedAt : attempt.submittedAt)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-5 sm:justify-end">
                        {!inProgress && (
                          <p className="text-right text-sm">
                            <span className="font-bold text-slate-900">
                              {attempt.score}/{attempt.totalMarks}
                            </span>
                            <span className="ml-2 text-slate-500">
                              {formatPercentage(attempt.percentage)}
                            </span>
                          </p>
                        )}
                        <Link
                          to={action.to}
                          className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          {action.label}
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </motion.section>

        {/* Quick actions */}
        <motion.section {...section(0.22)} aria-label="Quick actions">
          <Card title="Quick actions">
            <div className="space-y-3">
              <QuickAction to="/student/quizzes" icon={<Compass size={19} />} label="Explore Quizzes" description="Browse all published quizzes" />
              <QuickAction to="/student/attempts" icon={<History size={19} />} label="My Attempts" description="Review every result" />
            </div>
          </Card>
        </motion.section>
      </div>

      {/* Available quizzes */}
      <motion.section {...section(0.26)} aria-label="Available quizzes">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Available quizzes</h2>
            <p className="mt-1 text-sm text-slate-500">Pick up where you left off, or try something new.</p>
          </div>
          <Link to="/student/quizzes" className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            See all <ArrowRight size={15} />
          </Link>
        </div>

        {quizzesError ? (
          <SectionError message={quizzesError} onRetry={load} />
        ) : availableQuizzes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <BookOpen className="mx-auto text-slate-300" size={34} />
            <p className="mt-3 text-sm text-slate-500">
              No quizzes are published yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {availableQuizzes.map((quiz) => {
              const action = getQuizAction(quiz.id, attemptByQuiz[quiz.id]);

              return (
                <article key={quiz.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                      {quiz.category}
                    </span>
                    <span className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${DIFFICULTY_STYLES[quiz.difficulty] ?? ""}`}>
                      {formatDifficulty(quiz.difficulty)}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-slate-900">{quiz.title}</h3>

                  <div className="mt-4 flex items-center gap-5 border-t border-slate-100 pt-4 text-sm text-slate-500">
                    <span className="flex items-center gap-2"><BookOpen size={16} />{quiz.totalQuestions} questions</span>
                    <span className="flex items-center gap-2"><Clock3 size={16} />{quiz.durationMinutes} min</span>
                  </div>

                  <Link
                    to={action.to}
                    className={`mt-5 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      action.primary
                        ? "bg-indigo-600 text-white hover:bg-indigo-700"
                        : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {action.label}
                    <ArrowRight size={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </motion.section>
    </div>
  );
}

function Card({ title, subtitle, action, className = "", children }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

function StatCard({ icon, label, value, hint, color }) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className={`inline-flex rounded-xl p-3 ${styles[color]}`}>{icon}</div>
      <p className="mt-4 text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function QuickAction({ to, icon, label, description }) {
  return (
    <Link to={to} className="group flex items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/40">
      <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-slate-900">{label}</p>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      <ArrowRight size={17} className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
    </Link>
  );
}

function EmptyChart({ message }) {
  return (
    <div className="flex h-48 flex-col items-center justify-center rounded-xl bg-slate-50 px-6 text-center">
      <BarChart3 className="text-slate-300" size={32} />
      <p className="mt-3 text-sm text-slate-500">{message}</p>
    </div>
  );
}

function SectionError({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
      <AlertCircle className="text-red-500" size={28} />
      <p role="alert" className="text-sm text-red-600">{message}</p>
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700">
        <RefreshCw size={15} /> Try again
      </button>
    </div>
  );
}

function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;

  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-lg">
      <p className="font-semibold text-slate-900">{point.title}</p>
      <p className="mt-1 text-indigo-600">{formatPercentage(point.percentage)}</p>
      <p className="text-xs text-slate-500">{point.date}</p>
    </div>
  );
}

export default StudentDashboard;
