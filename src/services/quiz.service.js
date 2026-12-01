
import api from "./api";

const QuizService = {
  // Admin APIs
  async getMyQuizzes() {
    const response = await api.get("/quizzes/my-quizzes");
    return response.data;
  },

  async getQuizById(quizId) {
    const response = await api.get(`/quizzes/${quizId}`);
    return response.data;
  },

  async updateQuiz(quizId, quizData) {
    const response = await api.patch(`/quizzes/${quizId}`, quizData);
    return response.data;
  },

  async deleteQuiz(quizId) {
    const response = await api.delete(`/quizzes/${quizId}`);
    return response.data;
  },

  async generateQuiz(generationData) {
    const response = await api.post("/quizzes/generate", generationData);
    return response.data;
  },

  async createQuiz(quizData) {
    const response = await api.post("/quizzes", quizData);
    return response.data;
  },

  async updateQuestion(quizId, questionId, questionData) {
    const response = await api.patch(
      `/questions/${quizId}/${questionId}`,
      questionData
    );
    return response.data;
  },

  async deleteQuestion(quizId, questionId) {
    const response = await api.delete(
      `/questions/${quizId}/${questionId}`
    );
    return response.data;
  },

  // Student APIs
  async getPublishedQuizzes(filters = {}) {
    const response = await api.get("/quizzes/published", {
      params: filters,
    });
    return response.data;
  },

  async getPublishedQuizById(quizId) {
    const response = await api.get(`/quizzes/published/${quizId}`);
    return response.data;
  },
};

export default QuizService;
