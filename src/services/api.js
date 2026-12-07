
import axios from "axios";

const TOKEN_KEY = "quizmaster_token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to requests automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// An expired or invalid token on a protected request ends the session.
// (Failed logins are also 401, so the auth endpoints are left alone.)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthRequest =
      url.includes("/auth/login") || url.includes("/auth/register");

    if (
      error.response?.status === 401 &&
      !isAuthRequest &&
      localStorage.getItem(TOKEN_KEY)
    ) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event("quizmaster:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export default api;
