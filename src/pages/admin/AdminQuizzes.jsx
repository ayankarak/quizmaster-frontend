import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  BookOpen,
  Trash2,
  Pencil,
  RefreshCw,
} from "lucide-react";

import QuizService from "../../services/quiz.service";

function AdminQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await QuizService.getMyQuizzes();

      // Supports either { data: [...] } or { data: { quizzes: [...] } }
      const quizList = Array.isArray(response.data)
        ? response.data
        : response.data?.quizzes || [];

      setQuizzes(quizList);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load quizzes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((quiz) => {
      const matchesSearch =
        quiz.title?.toLowerCase().includes(search.toLowerCase()) ||
        quiz.category?.toLowerCase().includes(search.toLowerCase());

      const matchesDifficulty =
        difficulty === "ALL" || quiz.difficulty === difficulty;

      const matchesStatus =
        status === "ALL" || quiz.status === status;

      return matchesSearch && matchesDifficulty && matchesStatus;
    });
  }, [quizzes, search, difficulty, status]);

  const handleDelete = async (quiz) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${quiz.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(quiz.id);
      await QuizService.deleteQuiz(quiz.id);

      setQuizzes((previous) =>
        previous.filter((item) => item.id !== quiz.id)
      );
    } catch (err) {
      alert(
        err.response?.data?.message || "Failed to delete quiz."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const statusStyle = {
    DRAFT: "bg-amber-100 text-amber-700",
    PUBLISHED: "bg-emerald-100 text-emerald-700",
    UNPUBLISHED: "bg-slate-100 text-slate-600",
  };

  const difficultyStyle = {
    EASY: "text-emerald-600",
    MEDIUM: "text-amber-600",
    HARD: "text-rose-600",
  };

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Quiz Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage, review and organize your quizzes.
          </p>
        </div>

        <Link
          to="/admin/generate"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          <Plus size={18} />
          Create Quiz
        </Link>
      </div>

      {/* Quiz count */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-600">
            <BookOpen size={22} />
          </div>
          <div>
            <p className="text-sm text-slate-500">Total Quizzes</p>
            <h2 className="text-2xl font-bold text-slate-900">
              {quizzes.length}
            </h2>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Search by quiz title or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-violet-500"
          />
        </div>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="ALL">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="UNPUBLISHED">Unpublished</option>
        </select>

        <button
          onClick={fetchQuizzes}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* Quiz table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            Loading quizzes...
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-sm text-rose-600">{error}</p>
            <button
              onClick={fetchQuizzes}
              className="mt-4 text-sm font-semibold text-violet-600"
            >
              Try again
            </button>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="p-12 text-center">
            <BookOpen
              size={36}
              className="mx-auto text-slate-300"
            />
            <h3 className="mt-4 font-semibold text-slate-800">
              No quizzes found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your filters or create a new quiz.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-4 font-semibold">Quiz</th>
                  <th className="px-6 py-4 font-semibold">Difficulty</th>
                  <th className="px-6 py-4 font-semibold">Duration</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredQuizzes.map((quiz) => (
                  <tr
                    key={quiz.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-6 py-5">
                      <p className="font-semibold text-slate-800">
                        {quiz.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {quiz.category || "Uncategorized"}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`text-sm font-semibold ${
                          difficultyStyle[quiz.difficulty] ||
                          "text-slate-600"
                        }`}
                      >
                        {quiz.difficulty || "—"}
                      </span>
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {quiz.duration ?? "—"}
                      {quiz.duration != null ? " min" : ""}
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusStyle[quiz.status] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {quiz.status || "UNKNOWN"}
                      </span>
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/admin/quizzes/${quiz.id}/edit`}
                          title="Edit quiz"
                          className="rounded-lg p-2 text-slate-500 hover:bg-violet-50 hover:text-violet-600"
                        >
                          <Pencil size={17} />
                        </Link>

                        <button
                          onClick={() => handleDelete(quiz)}
                          disabled={deletingId === quiz.id}
                          title="Delete quiz"
                          className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminQuizzes;