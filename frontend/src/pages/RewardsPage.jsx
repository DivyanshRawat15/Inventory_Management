import { useEffect, useState } from "react";
import PageCard from "../components/PageCard";
import dashboardService from "../services/dashboardService";

const RewardsPage = () => {
  const [form, setForm] = useState({
    points_per_amount: "",
    amount_per_points: "",
    redeem_points: "",
    redeem_value: "",
    expiry_days: "",
    is_enabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await dashboardService.getRewardSettings();
        setForm({
          points_per_amount: String(data.points_per_amount ?? ""),
          amount_per_points: String(data.amount_per_points ?? ""),
          redeem_points: String(data.redeem_points ?? ""),
          redeem_value: String(data.redeem_value ?? ""),
          expiry_days: String(data.expiry_days ?? ""),
          is_enabled: Boolean(data.is_enabled),
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load reward settings");
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await dashboardService.updateRewardSettings(form);
      setMessage("Reward settings updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update reward settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageCard title="Rewards">
      {loading ? (
        <p className="text-sm text-slate-500">Loading reward settings...</p>
      ) : (
        <form className="grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
          <p>Enter the Points per amount :</p>
          <input
            value={form.points_per_amount}
            onChange={(e) => setForm({ ...form, points_per_amount: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Points per amount"
          />
          <p>Enter the Amount per points :</p>
          <input
            value={form.amount_per_points}
            onChange={(e) => setForm({ ...form, amount_per_points: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Amount per points"
          />
          <p>Enter the Redeem points : </p>
          <input
            value={form.redeem_points}
            onChange={(e) => setForm({ ...form, redeem_points: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Redeem points"
          />
          <p>Enter the Redeem value :</p>
          <input
            value={form.redeem_value}
            onChange={(e) => setForm({ ...form, redeem_value: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Redeem value"
          />
          <p>Expiry days :</p>
          <input
            value={form.expiry_days}
            onChange={(e) => setForm({ ...form, expiry_days: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Expiry days"
          />
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.is_enabled}
              onChange={(e) => setForm({ ...form, is_enabled: e.target.checked })}
            />
            Enable rewards
          </label>
          <p></p>

          {message ? <p className="text-sm text-emerald-600 md:col-span-2">{message}</p> : null}
          {error ? <p className="text-sm text-red-600 md:col-span-2">{error}</p> : null}

          <button
            type="submit"
            disabled={saving}
            className="rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Update Rewards"}
          </button>
        </form>
      )}
    </PageCard>
  );
};

export default RewardsPage;
