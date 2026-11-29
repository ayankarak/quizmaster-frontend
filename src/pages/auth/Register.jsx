
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { GraduationCap, User, Mail, Lock } from "lucide-react";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(formData);
      navigate("/login", {
        state: { message: "Account created! Please sign in." },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600">
            <GraduationCap size={30} className="text-white" />
          </div>

          <h1 className="text-3xl font-bold text-white">
            Join Quiz<span className="text-violet-500">Master</span>
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Create your student account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          {[
            { name: "firstName", label: "First name", icon: User },
            { name: "lastName", label: "Last name", icon: User },
            { name: "email", label: "Email address", icon: Mail },
            { name: "password", label: "Password", icon: Lock },
          ].map(({ name, label, icon: Icon }) => (
            <div key={name}>
              <label className="mb-2 block text-sm text-slate-300">
                {label}
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 px-4">
                <Icon size={18} className="text-slate-400" />

                <input
                  type={
                    name === "password"
                      ? "password"
                      : name === "email"
                        ? "email"
                        : "text"
                  }
                  name={name}
                  value={formData[name]}
                  onChange={handleChange}
                  placeholder={`Enter ${label.toLowerCase()}`}
                  minLength={name === "password" ? 8 : undefined}
                  required
                  className="w-full bg-transparent py-3 text-white outline-none placeholder:text-slate-500"
                />
              </div>
            </div>
          ))}

          {error && (
            <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-violet-600 py-3 font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-violet-400 hover:text-violet-300"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
