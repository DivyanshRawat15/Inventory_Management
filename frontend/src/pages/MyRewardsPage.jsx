import { useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import PageCard from "../components/PageCard";
import dashboardService from "../services/dashboardService";
import { formatCurrency, formatDate } from "../utils/formatters";

const MyRewardsPage = () => {
  const [balance, setBalance] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadRewards = async () => {
      setLoading(true);
      try {
        const [balanceData, historyData] = await Promise.all([
          dashboardService.getRewardBalance(),
          dashboardService.getRewardHistory(),
        ]);

        setBalance(balanceData);
        setHistory(historyData);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load reward data");
      } finally {
        setLoading(false);
      }
    };

    loadRewards();
  }, []);

  return (
    <div className="space-y-6">
      <PageCard title="My Rewards">
        {loading ? (
          <p className="text-sm text-slate-500">Loading reward balance...</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl border border-slate-100 bg-slate-50 p-5">
              <p className="text-sm text-slate-500">Available Points</p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {Number(balance?.points || 0)}
              </p>
            </div>
            <div className="rounded-3xl border border-slate-100 bg-slate-50 p-5">
              <p className="text-sm text-slate-500">Reward Value</p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {formatCurrency(balance?.equivalentValue || 0)}
              </p>
            </div>
            <div className="rounded-3xl border border-slate-100 bg-slate-50 p-5">
              <p className="text-sm text-slate-500">Minimum Redeem</p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {Number(balance?.settings?.redeem_points || 0)}
              </p>
            </div>
          </div>
        )}

        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
      </PageCard>

      <PageCard title="Reward History">
        <DataTable
          columns={[
            { key: "type", label: "Type" },
            { key: "points", label: "Points" },
            {
              key: "remaining_points",
              label: "Remaining",
              render: (value, row) => (row.type === "earn" ? value : "-"),
            },
            {
              key: "order_number",
              label: "Order",
              render: (value) => value || "-",
            },
            {
              key: "expiry_date",
              label: "Expiry",
              render: (value, row) => (row.type === "earn" && value ? formatDate(value) : "-"),
            },
            { key: "created_at", label: "Created", render: (value) => formatDate(value) },
          ]}
          rows={history}
          emptyText="No reward transactions yet."
        />
      </PageCard>
    </div>
  );
};

export default MyRewardsPage;
