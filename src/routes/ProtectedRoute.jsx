
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        Loading QuizMaster...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const dashboard =
      user.role === "ADMIN"
        ? "/admin/dashboard"
        : "/student/dashboard";

    return <Navigate to={dashboard} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
