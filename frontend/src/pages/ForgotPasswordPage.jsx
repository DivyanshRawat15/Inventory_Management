import { useState } from "react";
import { Link } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import authService from "../services/authService";

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await authService.forgotPassword({ email });
      setMessage(response.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to process request");
    }
  };

  return (
    <AuthShell
      title="Forgot password"
      subtitle="Enter your email and we will send a reset link valid for 15 minutes."
    >
      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-brand-500"
            placeholder="admin@example.com"
            required
          />
        </div>

        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        <button
          type="submit"
          className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white transition hover:bg-slate-800"
        >
          Send reset link
        </button>

        <Link className="block text-center text-sm font-semibold text-brand-700" to="/login">
          Back to login
        </Link>
      </form>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
