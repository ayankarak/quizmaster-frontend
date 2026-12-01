import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  WandSparkles,
  LoaderCircle,
  Save,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from "lucide-react";

import QuizService from "../../services/quiz.service";

const initialForm = {
  topic: "",
  category: "",
  difficulty: "EASY",
  questionCount: 5,
};

function GenerateQuiz() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [quizTitle, setQuizTitle] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(10);
  const [passingMarks, setPassingMarks] = useState(3);
  const [showAnswers, setShowAnswers] = useState(true);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        name === "questionCount" ? Number(value) : value,
    }));
  };

  const handleGenerate = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");
    setQuestions([]);

    if (!form.topic.trim() || !form.category.trim()) {
      setError("Please enter both a topic and a category.");
      return;
    }

    try {
      setLoading(true);

      const response = await QuizService.generateQuiz(form);

      // Expected response: { success: true, data: { questions: [] } }
      const generatedQuestions = response.data?.questions;

      if (
        !Array.isArray(generatedQuestions) ||
        generatedQuestions.length === 0
      ) {
        throw new Error("Gemini did not return any questions.");
      }

      setQuestions(generatedQuestions);
      setQuizTitle(`${form.topic} Quiz`);
      setPassingMarks(Math.min(3, generatedQuestions.length));
      setSuccess(
        `${generatedQuestions.length} questions generated successfully!`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to generate questions."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuestionChange = (questionIndex, field, value) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex
          ? { ...question, [field]: value }
          : question
      )
    );
  };

  const handleOptionChange = (questionIndex, optionKey, value) => {
    setQuestions((previous) =>
      previous.map((question, index) =>
        index === questionIndex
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

  const handleDeleteQuestion = (questionIndex) => {
    setQuestions((previous) =>
      previous.filter((_, index) => index !== questionIndex)
    );
  };

  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (!quizTitle.trim()) {
      setError("Please enter a quiz title.");
      return;
    }

    if (questions.length === 0) {
      setError("Your quiz must contain at least one question.");
      return;
    }

    if (
      !Number.isInteger(Number(passingMarks)) ||
      Number(passingMarks) < 1 ||
      Number(passingMarks) > questions.length
    ) {
      setError(
        `Passing marks must be between 1 and ${questions.length}.`
      );
      return;
    }

    if (!Number.isInteger(Number(duration)) || Number(duration) < 1) {
      setError("Duration must be at least 1 minute.");
      return;
    }

    try {
      setSaving(true);

      await QuizService.createQuiz({
        title: quizTitle.trim(),
        description: description.trim(),
        category: form.category.trim(),
        difficulty: form.difficulty,
        duration: Number(duration),
        passingMarks: Number(passingMarks),
        showAnswers,
        questions,
      });

      navigate("/admin/quizzes", {
        state: { message: "Quiz saved successfully as a draft." },
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to save the quiz."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-7">
      {/* Heading */}
      <div>
        <div className="flex items-center gap-2 text-violet-600">
          <Sparkles size={20} />
          <span className="text-sm font-semibold">
            GEMINI AI QUIZ GENERATOR
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Generate a New Quiz
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Create questions with AI, review them and save your quiz.
        </p>
      </div>

      {/* Generator form */}
      <form
        onSubmit={handleGenerate}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Quiz Configuration
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Tell Gemini what kind of questions you want.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Topic
            </label>
            <input
              name="topic"
              value={form.topic}
              onChange={handleChange}
              placeholder="e.g. JavaScript Fundamentals"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Category
            </label>
            <input
              name="category"
              value={form.category}
              onChange={handleChange}
              placeholder="e.g. Web Development"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Difficulty
            </label>
            <select
              name="difficulty"
              value={form.difficulty}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Number of Questions
            </label>
            <select
              name="questionCount"
              value={form.questionCount}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              {[5, 10, 15, 20].map((count) => (
                <option key={count} value={count}>
                  {count} Questions
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <>
              <LoaderCircle className="animate-spin" size={19} />
              Generating Questions...
            </>
          ) : (
            <>
              <WandSparkles size={19} />
              Generate with Gemini AI
            </>
          )}
        </button>
      </form>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} />
          {success}
        </div>
      )}

      {/* Generated questions */}
      {questions.length > 0 && (
        <div className="space-y-5">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Review Generated Questions
              </h2>
              <p className="text-sm text-slate-500">
                You can edit questions and options before saving.
              </p>
            </div>

            <span className="w-fit rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-700">
              {questions.length} Questions
            </span>
          </div>

          {/* Quiz settings */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-slate-900">
              Quiz Details
            </h3>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Quiz Title
              </label>
              <input
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Write a short description of this quiz..."
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Passing Marks (out of {questions.length})
                </label>
                <input
                  type="number"
                  min="1"
                  max={questions.length}
                  value={passingMarks}
                  onChange={(e) => setPassingMarks(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={showAnswers}
                onChange={(e) => setShowAnswers(e.target.checked)}
                className="h-4 w-4 accent-violet-600"
              />
              Allow students to see correct answers after attempting
            </label>
          </div>

          {/* Questions list */}
          {questions.map((question, index) => (
            <div
              key={index}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-slate-900">
                  Question {index + 1}
                </h3>

                <button
                  type="button"
                  onClick={() => handleDeleteQuestion(index)}
                  className="text-sm font-medium text-rose-600 hover:text-rose-700"
                >
                  Delete question
                </button>
              </div>

              <textarea
                value={question.questionText || ""}
                onChange={(e) =>
                  handleQuestionChange(
                    index,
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
                        handleOptionChange(index, key, e.target.value)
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
                        index,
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
                        index,
                        "explanation",
                        e.target.value
                      )
                    }
                    placeholder="Explain the correct answer"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-500"
                  />
                </div>
              </div>
            </div>
          ))}

          {/* Save */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-violet-200 bg-violet-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <BookOpen className="text-violet-600" size={24} />
              <div>
                <p className="font-semibold text-slate-900">
                  Ready to save your quiz?
                </p>
                <p className="text-sm text-slate-600">
                  {questions.length} marks total · Saved as Draft
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}
              {saving ? "Saving..." : "Save as Draft"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default GenerateQuiz;