
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  BookOpen,
  Clock3,
  ArrowRight,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";

import QuizService from "../../services/quiz.service";
import AttemptService from "../../services/attempt.service";
import { buildAttemptMap, getQuizAction } from "../../utils/attemptStatus";

function ExploreQuizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptByQuiz, setAttemptByQuiz] = useState({});

  // The student's attempts decide each card's button (View / Resume / Result).
  // If this fails the cards still work and simply link to the quiz page.
  useEffect(() => {
    AttemptService.getMyAttempts()
      .then((response) => setAttemptByQuiz(buildAttemptMap(response.data)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        setLoading(true);
        setError("");

        const filters = {
          ...(search.trim() && { search: search.trim() }),
          ...(category && { category }),
          ...(difficulty && { difficulty }),
        };

        const response = await QuizService.getPublishedQuizzes(filters);
        setQuizzes(response.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load quizzes."
        );
      } finally {
        setLoading(false);
      }
    };

    const timeout = setTimeout(fetchQuizzes, 350);

    return () => clearTimeout(timeout);
  }, [search, category, difficulty]);

  const resetFilters = () => {
    setSearch("");
    setCategory("");
    setDifficulty("");
  };

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
          Learning Library
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Explore Quizzes
        </h1>

        <p className="mt-2 text-slate-500">
          Discover quizzes, test your knowledge, and track your progress.
        </p>
      </div>

      {/* Search and filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="relative flex-1">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quizzes by title or topic..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">All Difficulties</option>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>

            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <button
              onClick={resetFilters}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Quiz results */}
      <div>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Available Quizzes
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {quizzes.length} quizzes found
            </p>
          </div>

          <SlidersHorizontal className="text-slate-400" size={20} />
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-500">
            Loading quizzes...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-red-600">
            {error}
          </div>
        ) : quizzes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <BookOpen className="mx-auto text-slate-400" size={36} />
            <h3 className="mt-4 text-lg font-semibold text-slate-800">
              No quizzes found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {quizzes.map((quiz) => (
              <article
                key={quiz.id}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                    {quiz.category}
                  </span>

                  <span
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      quiz.difficulty === "EASY"
                        ? "bg-green-50 text-green-700"
                        : quiz.difficulty === "MEDIUM"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {quiz.difficulty}
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {quiz.title}
                </h3>

                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                  {quiz.description || "Test your knowledge with this quiz."}
                </p>

                <div className="mt-5 flex items-center gap-5 border-t border-slate-100 pt-4 text-sm text-slate-500">
                  <span className="flex items-center gap-2">
                    <BookOpen size={16} />
                    {quiz.totalQuestions ?? "—"} questions
                  </span>

                  <span className="flex items-center gap-2">
                    <Clock3 size={16} />
                    {quiz.durationMinutes ?? quiz.duration} min
                  </span>
                </div>

                {(() => {
                  const action = getQuizAction(quiz.id, attemptByQuiz[quiz.id]);

                  return (
                    <Link
                      to={action.to}
                      className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                        action.primary
                          ? "bg-indigo-600 text-white hover:bg-indigo-700"
                          : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {action.label}
                      <ArrowRight size={17} />
                    </Link>
                  );
                })()}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ExploreQuizzes;
