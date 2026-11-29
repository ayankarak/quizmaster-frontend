
import { useEffect, useState } from "react";
import {
  Users,
  BookOpen,
  Globe,
  ClipboardList,
  Sparkles,
  Plus,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";

import AdminService from "../../services/admin.service";
import StatCard from "../../components/admin/StatCard";
import WeeklyAttemptsChart from "../../components/admin/WeeklyAttemptsChart";
import RecentActivity from "../../components/admin/RecentActivity";

function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await AdminService.getDashboard();
      setDashboard(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const stats = [
    {
      title: "Total Students",
      value: dashboard?.totalStudents ?? 0,
      description: "Registered student accounts",
      icon: Users,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Total Quizzes",
      value: dashboard?.totalQuizzes ?? 0,
      description: "All created quizzes",
      icon: BookOpen,
      color: "bg-violet-50 text-violet-600",
    },
    {
      title: "Published Quizzes",
      value: dashboard?.publishedQuizzes ?? 0,
      description: "Available to students",
      icon: Globe,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Total Attempts",
      value: dashboard?.totalAttempts ?? 0,
      description: "Quiz attempts completed",
      icon: ClipboardList,
      color: "bg-orange-50 text-orange-600",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Overview
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor your QuizMaster platform.
          </p>
        </div>

        <button
          onClick={fetchDashboard}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Quick actions */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-violet-700 to-indigo-700 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Sparkles size={20} />
            <span className="text-sm font-semibold text-violet-200">
              AI POWERED QUIZ CREATION
            </span>
          </div>

          <h2 className="text-xl font-bold">
            Create your next quiz with AI
          </h2>

          <p className="mt-2 max-w-xl text-sm text-violet-100">
            Generate questions, review them and publish quizzes for students.
          </p>
        </div>

        <Link
          to="/admin/generate"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-700 transition hover:bg-violet-50"
        >
          Generate Quiz
          <ArrowRight size={17} />
        </Link>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">{error}</p>

          <button
            onClick={fetchDashboard}
            className="text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Platform Statistics
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>
      </section>

      {/* Average score */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-medium text-slate-500">
          Average Student Score
        </p>

        <div className="mt-3 flex items-end gap-2">
          <h2 className="text-3xl font-bold text-slate-900">
            {dashboard?.averageScore != null
              ? `${Number(dashboard.averageScore).toFixed(1)}%`
              : "--"}
          </h2>
        </div>

        <p className="mt-2 text-xs text-slate-500">
          Average score across completed quiz attempts
        </p>
      </section>

      {/* Analytics and activity */}
      <section className="grid gap-5 xl:grid-cols-2">
        <WeeklyAttemptsChart
          data={dashboard?.weeklyAttempts || []}
        />

        <RecentActivity
          activities={dashboard?.recentActivity || []}
        />
      </section>

      {/* Loading indicator */}
      {loading && (
        <p className="text-center text-sm text-slate-400">
          Loading dashboard data...
        </p>
      )}
    </div>
  );
}

export default AdminDashboard;
