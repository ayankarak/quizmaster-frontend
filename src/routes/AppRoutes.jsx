import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

import AdminDashboard from "../pages/admin/AdminDashboard";
import StudentDashboard from "../pages/student/StudentDashboard";

import ProtectedRoute from "./ProtectedRoute";
import DashboardLayout from "../components/layout/DashboardLayout";
import AdminQuizzes from "../pages/admin/AdminQuizzes";
import GenerateQuiz from "../pages/admin/GenerateQuiz";
import EditQuiz from "../pages/admin/EditQuiz";
import ExploreQuizzes from "../pages/student/ExploreQuizzes";
import QuizDetails from "../pages/student/QuizDetails";
import QuizAttempt from "../pages/student/QuizAttempt";
import QuizResult from "../pages/student/QuizResult";
import MyAttempts from "../pages/student/MyAttempts";

function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-slate-600">Loading QuizMaster...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <Navigate
      to={
        user.role === "ADMIN"
          ? "/admin/dashboard"
          : "/student/dashboard"
      }
      replace
    />
  );
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Admin routes */}
        <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
          <Route
            path="/admin"
            element={<DashboardLayout role="ADMIN" />}
          >
            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />
            <Route path="quizzes" element={<AdminQuizzes />} />
            <Route path="generate" element={<GenerateQuiz />} />
            <Route path="quizzes/:quizId/edit" element={<EditQuiz />} />
          </Route>
        </Route>

        {/* Student routes */}
        <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
          <Route
            path="/student"
            element={<DashboardLayout role="STUDENT" />}
          >
            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="quizzes" element={<ExploreQuizzes />} />
            <Route path="quizzes/:quizId" element={<QuizDetails />} />
            <Route path="quizzes/:quizId/attempt" element={<QuizAttempt />} />
            <Route path="attempts" element={<MyAttempts />} />
            <Route path="attempts/:attemptId/result" element={<QuizResult />} />
          </Route>
        </Route>

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
