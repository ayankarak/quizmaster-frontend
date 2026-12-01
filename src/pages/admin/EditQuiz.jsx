import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Trash2,
  LoaderCircle,
  BookOpen,
  AlertCircle,
} from "lucide-react";

import QuizService from "../../services/quiz.service";

function EditQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingDetails, setSavingDetails] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(null);
  const [deletingQuestion, setDeletingQuestion] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch quiz details
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await QuizService.getQuizById(quizId);

        // Supports { data: quiz } and { data: { quiz } }
        const quizData = response.data?.quiz || response.data;

        if (!quizData || !quizData.id) {
          throw new Error("Quiz data not found.");
        }

        setQuiz({
          title: quizData.title || "",
          description: quizData.description || "",
          category: quizData.category || "",
          difficulty: quizData.difficulty || "EASY",
          duration: quizData.duration ?? 10,
          passingMarks: quizData.passingMarks ?? 1,
          showAnswers: quizData.showAnswers ?? true,
          status: quizData.status || "DRAFT",
        });

        setQuestions(quizData.questions || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Failed to load quiz."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId]);

  const handleQuizChange = (event) => {
    const { name, value, type, checked } = event.target;

    setQuiz((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleQuestionChange = (questionId, field, value) => {
    setQuestions((previous) =>
      previous.map((question) =>
        question.id === questionId
          ? { ...question, [field]: value }
          : question
      )
    );
  };

  const handleOptionChange = (questionId, optionKey, value) => {
    setQuestions((previous) =>
      previous.map((question) =>
        question.id === questionId
          ? {
              ...question,
              options: {
                ...question.options,
                [optionKey]: value,
              },
            }
          : question
      )
    );
  };

  // Save quiz information
  const handleSaveDetails = async () => {
    setError("");
    setMessage("");

    if (!quiz.title.trim() || !quiz.category.trim()) {
      setError("Title and category are required.");
      return;
    }

    if (
      !Number.isInteger(Number(quiz.duration)) ||
      Number(quiz.duration) < 1
    ) {
      setError("Duration must be at least 1 minute.");
      return;
    }

    if (
      !Number.isInteger(Number(quiz.passingMarks)) ||
      Number(quiz.passingMarks) < 1
    ) {
      setError("Passing marks must be a positive number.");
      return;
    }

    try {
      setSavingDetails(true);

      await QuizService.updateQuiz(quizId, {
        ...quiz,
        duration: Number(quiz.duration),
        passingMarks: Number(quiz.passingMarks),
      });

      setMessage("Quiz details updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update quiz details."
      );
    } finally {
      setSavingDetails(false);
    }
  };

  // Save an individual question
  const handleSaveQuestion = async (question) => {
    setError("");
    setMessage("");

    if (!question.questionText?.trim()) {
      setError("Question text cannot be empty.");
      return;
    }

    if (
      !["A", "B", "C", "D"].includes(question.correctAnswer)
    ) {
      setError("Please select a valid correct answer.");
      return;
    }

    try {
      setSavingQuestion(question.id);

      await QuizService.updateQuestion(
        quizId,
        question.id,
        {
          questionText: question.questionText,
          options: question.options,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation || "",
        }
      );

      setMessage(`Question ${question.questionNumber} updated.`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update question."
      );
    } finally {
      setSavingQuestion(null);
    }
  };

  // Delete an individual question
  const handleDeleteQuestion = async (question) => {
    if (questions.length <= 1) {
      setError("A quiz must contain at least one question.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this question?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      setDeletingQuestion(question.id);

      await QuizService.deleteQuestion(quizId, question.id);

      setQuestions((previous) =>
        previous.filter((item) => item.id !== question.id)
      );

      setMessage("Question deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to delete question."
      );
    } finally {
      setDeletingQuestion(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-60 items-center justify-center gap-3 text-slate-500">
        <LoaderCircle className="animate-spin" />
        Loading quiz...
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <p className="text-rose-600">
          {error || "Quiz not found."}
        </p>

        <button
          onClick={() => navigate("/admin/quizzes")}
          className="mt-4 font-semibold text-violet-600"
        >
          Back to quizzes
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/admin/quizzes")}
          className="mb-4 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-violet-600"
        >
          <ArrowLeft size={17} />
          Back to quizzes
        </button>

        <h1 className="text-2xl font-bold text-slate-900">
          Edit Quiz
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Update quiz information and manage its questions.
        </p>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {/* Quiz information */}
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <BookOpen className="text-violet-600" size={22} />
          <h2 className="text-lg font-semibold text-slate-900">
            Quiz Information
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Quiz Title
            </label>
            <input
              name="title"
              value={quiz.title}
              onChange={handleQuizChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              name="description"
              value={quiz.description}
              onChange={handleQuizChange}
              rows={3}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Category
            </label>
            <input
              name="category"
              value={quiz.category}
              onChange={handleQuizChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Difficulty
            </label>
            <select
              name="difficulty"
              value={quiz.difficulty}
              onChange={handleQuizChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Duration (minutes)
            </label>
            <input
              type="number"
              min="1"
              name="duration"
              value={quiz.duration}
              onChange={handleQuizChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Passing Marks
            </label>
            <input
              type="number"
              min="1"
              name="passingMarks"
              value={quiz.passingMarks}
              onChange={handleQuizChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Publication Status
            </label>
            <select
              name="status"
              value={quiz.status}
              onChange={handleQuizChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
              <option value="UNPUBLISHED">Unpublished</option>
            </select>
          </div>

          <label className="flex items-center gap-3 self-center text-sm text-slate-700">
            <input
              type="checkbox"
              name="showAnswers"
              checked={quiz.showAnswers}
              onChange={handleQuizChange}
              className="h-4 w-4 accent-violet-600"
            />
            Show answers after attempting
          </label>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-5">
          <button
            onClick={handleSaveDetails}
            disabled={savingDetails}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {savingDetails ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}
            Save Quiz Details
          </button>
        </div>
      </section>

      {/* Questions */}
      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Questions
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {questions.length} questions · 1 mark each
            </p>
          </div>
        </div>

        {questions.map((question, index) => (
          <div
            key={question.id}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">
                Question {index + 1}
              </h3>

              <button
                onClick={() => handleDeleteQuestion(question)}
                disabled={deletingQuestion === question.id}
                className="flex items-center gap-2 text-sm font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
              >
                {deletingQuestion === question.id ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Delete
              </button>
            </div>

            <textarea
              value={question.questionText || ""}
              onChange={(e) =>
                handleQuestionChange(
                  question.id,
                  "questionText",
                  e.target.value
                )
              }
              rows={2}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              {["A", "B", "C", "D"].map((key) => (
                <div key={key}>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    OPTION {key}
                  </label>
                  <input
                    value={question.options?.[key] || ""}
                    onChange={(e) =>
                      handleOptionChange(
                        question.id,
                        key,
                        e.target.value
                      )
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-500">
                  CORRECT ANSWER
                </label>
                <select
                  value={question.correctAnswer || "A"}
                  onChange={(e) =>
                    handleQuestionChange(
                      question.id,
                      "correctAnswer",
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
                >
                  {["A", "B", "C", "D"].map((key) => (
                    <option key={key} value={key}>
                      Option {key}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-500">
                  EXPLANATION
                </label>
                <input
                  value={question.explanation || ""}
                  onChange={(e) =>
                    handleQuestionChange(
                      question.id,
                      "explanation",
                      e.target.value
                    )
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                onClick={() => handleSaveQuestion(question)}
                disabled={savingQuestion === question.id}
                className="flex items-center gap-2 rounded-lg border border-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50 disabled:opacity-50"
              >
                {savingQuestion === question.id ? (
                  <LoaderCircle size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                Save Question
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export default EditQuiz;