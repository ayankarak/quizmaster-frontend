
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Sparkles,
  Users,
  Trophy,
  History,
  Settings,
  GraduationCap,
  X,
} from "lucide-react";

const adminLinks = [
  { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { name: "My Quizzes", path: "/admin/quizzes", icon: BookOpen },
  { name: "AI Generator", path: "/admin/generate", icon: Sparkles },
  { name: "Students", path: "/admin/students", icon: Users },
  { name: "Leaderboard", path: "/admin/leaderboard", icon: Trophy },
];

const studentLinks = [
  { name: "Dashboard", path: "/student/dashboard", icon: LayoutDashboard },
  { name: "Explore Quizzes", path: "/student/quizzes", icon: BookOpen },
  { name: "My Attempts", path: "/student/attempts", icon: History },
  { name: "Leaderboard", path: "/student/leaderboard", icon: Trophy },
];

function Sidebar({ role, open, onClose }) {
  const isAdmin = role === "ADMIN";
  const links = isAdmin ? adminLinks : studentLinks;

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800 bg-slate-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-800 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
              <GraduationCap size={23} />
            </div>

            <span className="text-xl font-bold">
              Quiz<span className="text-violet-400">Master</span>
            </span>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        <div className="px-5 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            {isAdmin ? "Administration" : "Learning"}
          </p>

          <nav className="space-y-2">
            {links.map(({ name, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-violet-600 text-white shadow-lg shadow-violet-900/30"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {name}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-800 p-5">
          <div className="flex items-center gap-3 rounded-xl bg-slate-900 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500/20 text-sm font-bold text-violet-300">
              {isAdmin ? "A" : "S"}
            </div>

            <div>
              <p className="text-sm font-semibold text-white">
                {isAdmin ? "Admin Panel" : "Student Panel"}
              </p>
              <p className="text-xs text-slate-500">
                QuizMaster Account
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
