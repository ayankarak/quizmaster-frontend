import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Clock3,
  Trophy,
  CheckCircle2,
  AlertCircle,
  Play,
} from "lucide-react";

import QuizService from "../../services/quiz.service";

function QuizDetails() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await QuizService.getPublishedQuizById(quizId);
        setQuiz(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load quiz details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId]);

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center text-slate-500">
        Loading quiz details...
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <AlertCircle className="mx-auto text-red-500" size={36} />
        <h2 className="mt-4 text-xl font-bold text-slate-800">
          Quiz unavailable
        </h2>
        <p className="mt-2 text-sm text-red-600">
          {error || "This quiz could not be found."}
        </p>
        <Link
          to="/student/quizzes"
          className="mt-5 inline-flex rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  const totalQuestions = quiz.totalQuestions ?? quiz.questions?.length ?? 0;

  const difficultyStyles = {
    EASY: "bg-green-50 text-green-700",
    MEDIUM: "bg-amber-50 text-amber-700",
    HARD: "bg-red-50 text-red-700",
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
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

            <span className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold">
              {quiz.difficulty}
            </span>
          </div>

          <h1 className="mt-6 text-3xl font-bold sm:text-4xl">
            {quiz.title}
          </h1>

          <p className="mt-4 max-w-2xl leading-7 text-indigo-100">
            {quiz.description || "Test your knowledge with this quiz."}
          </p>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-4 p-6">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <BookOpen size={22} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Questions</p>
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
                {quiz.duration} minutes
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

      {/* Instructions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-xl font-bold text-slate-900">
          Before you begin
        </h2>

        <div className="mt-6 space-y-4">
          {[
            `This quiz contains ${totalQuestions} questions.`,
            `You will have ${quiz.duration} minutes to complete it.`,
            "Each question carries one mark.",
            "Read each question carefully before selecting an answer.",
            "Review your answers before submitting the quiz.",
          ].map((instruction, index) => (
            <div key={index} className="flex items-start gap-3">
              <CheckCircle2
                size={19}
                className="mt-0.5 shrink-0 text-green-500"
              />
              <p className="text-sm leading-6 text-slate-600">
                {instruction}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-7 rounded-xl bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle
              size={20}
              className="mt-0.5 shrink-0 text-amber-600"
            />
            <p className="text-sm leading-6 text-amber-800">
              Make sure you have enough uninterrupted time before starting.
              Your attempt will be subject to the platform's attempt rules.
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            navigate(`/student/quizzes/${quiz.id}/attempt`)
          }
          disabled={totalQuestions === 0}
          className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-4 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          <Play size={18} />
          Start Quiz
        </button>
      </section>
    </div>
  );
}

export default QuizDetails;
