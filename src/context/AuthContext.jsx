
import { createContext,useContext, useEffect, useState, } from "react";

import AuthService from "../services/auth.service";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session when the application starts
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("quizmaster_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await AuthService.getMe();
        setUser(response.data);
      } catch (error) {
        localStorage.removeItem("quizmaster_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // The API client reports an expired / invalid token: end the session so
  // ProtectedRoute sends the user back to the login page.
  useEffect(() => {
    const handleUnauthorized = () => setUser(null);

    window.addEventListener("quizmaster:unauthorized", handleUnauthorized);

    return () =>
      window.removeEventListener(
        "quizmaster:unauthorized",
        handleUnauthorized
      );
  }, []);

  // Login
  const login = async (credentials) => {
    const response = await AuthService.login(credentials);

    const { user, token } = response.data;

    localStorage.setItem("quizmaster_token", token);
    setUser(user);

    return user;
  };

  // Register student
  const register = async (userData) => {
    const response = await AuthService.register(userData);
    return response.data;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("quizmaster_token");
    setUser(null);
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
