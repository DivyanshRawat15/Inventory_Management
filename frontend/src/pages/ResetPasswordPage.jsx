import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import authService from "../services/authService";

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await authService.resetPassword({ token, password });
      setMessage(response.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset password");
    }
  };

  return (
    <AuthShell
      title="Reset password"
      subtitle="Create a new password using your secure reset token."
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">New password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-brand-500"
            placeholder="Create a strong password"
            minLength={6}
            required
          />
        </div>

        {!token ? <p className="text-sm text-red-600">Missing reset token.</p> : null}
        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button
          type="submit"
          disabled={!token}
          className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Reset password
        </button>

        <Link className="block text-center text-sm font-semibold text-brand-700" to="/login">
          Back to login
        </Link>
      </form>
    </AuthShell>
  );
};

export default ResetPasswordPage;
