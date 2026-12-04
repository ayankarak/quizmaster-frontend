import api from "./api";

const AttemptService = {
  // Start a new attempt
  async startAttempt(quizId) {
    const response = await api.post(
      `/attempts/quizzes/${quizId}/start`
    );
    return response.data;
  },

  // Resume an existing attempt
  async resumeAttempt(attemptId) {
    const response = await api.get(
      `/attempts/${attemptId}/resume`
    );
    return response.data;
  },

  // Autosave answers
  async saveAnswers(attemptId, answers) {
    const response = await api.patch(
      `/attempts/${attemptId}/answers`,
      { answers }
    );
    return response.data;
  },

  // Submit attempt
  async submitAttempt(attemptId, answers) {
    const response = await api.post(
      `/attempts/${attemptId}/submit`,
      { answers }
    );
    return response.data;
  },

  // Get attempt result
  async getAttemptResult(attemptId) {
    const response = await api.get(
      `/attempts/${attemptId}/result`
    );
    return response.data;
  },

  // Get student's attempt history
  async getMyAttempts() {
    const response = await api.get("/attempts/my-attempts");
    return response.data;
  },
};

export default AttemptService;
