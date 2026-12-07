import api from "./api";

// Every call returns the backend envelope: { success, message, data }.
//
// start / resume share one payload (data):
//   { attemptId, quizId, status, created, startedAt, expiresAt, serverTime, ... }
//   status === "IN_PROGRESS" also includes: title, durationMinutes,
//   totalMarks, answers, questions.
//   status === "SUBMITTED" | "EXPIRED" means: open the result page.
const AttemptService = {
  // Create the student's attempt, or resume / report the existing one
  async startAttempt(quizId) {
    const response = await api.post(`/attempts/quizzes/${quizId}/start`);
    return response.data;
  },

  // { quizId, attemptId | null, status: NOT_STARTED | IN_PROGRESS | SUBMITTED | EXPIRED }
  async getQuizAttemptStatus(quizId) {
    const response = await api.get(`/attempts/quizzes/${quizId}/status`);
    return response.data;
  },

  // Resume an existing attempt by ID (same payload as startAttempt)
  async resumeAttempt(attemptId) {
    const response = await api.get(`/attempts/${attemptId}/resume`);
    return response.data;
  },

  // Autosave answers
  async saveAnswers(attemptId, answers) {
    const response = await api.patch(`/attempts/${attemptId}/answers`, {
      answers,
    });
    return response.data;
  },

  // Submit attempt
  async submitAttempt(attemptId, answers) {
    const response = await api.post(`/attempts/${attemptId}/submit`, {
      answers,
    });
    return response.data;
  },

  // Get attempt result
  async getAttemptResult(attemptId) {
    const response = await api.get(`/attempts/${attemptId}/result`);
    return response.data;
  },

  // Get student's attempt history
  async getMyAttempts() {
    const response = await api.get("/attempts/my-attempts");
    return response.data;
  },
};

export default AttemptService;
