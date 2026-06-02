import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 flex items-center justify-between rounded-3xl border border-white/70 bg-white/80 px-6 py-4 shadow-panel backdrop-blur">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-700">
          Inventory Demand System
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900">
          {user?.role === "admin" ? "Admin Dashboard" : "User Dashboard"}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-sm font-semibold text-slate-900">{user?.name || "Admin"}</p>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{user?.role || "user"}</p>
          <p className="text-xs text-slate-500">{user?.email}</p>
        </div>
        <Link
          to="/profile"
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          Profile
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default Navbar;
