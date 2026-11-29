
function AdminDashboard() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Dashboard Overview
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Manage your quizzes, students and platform activity.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8">
        <h2 className="text-lg font-semibold text-slate-800">
          Welcome to Admin Dashboard
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Your platform management workspace is ready.
        </p>
      </div>
    </div>
  );
}

export default AdminDashboard;
