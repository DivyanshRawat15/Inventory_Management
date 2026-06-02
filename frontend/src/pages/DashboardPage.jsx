import { useEffect, useState } from "react";
import DashboardCharts from "../components/DashboardCharts";
import PageCard from "../components/PageCard";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import dashboardService from "../services/dashboardService";
import { formatCurrency } from "../utils/formatters";

const DashboardPage = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [stats, setStats] = useState({
    users: 0,
    products: 0,
    sales: 0,
    inventoryValue: 0,
    lowStockCount: 0,
  });

  useEffect(() => {
    const loadDashboard = async () => {
      if (filter === "custom" && (!startDate || !endDate)) {
        return;
      }

      const data = await dashboardService.getDashboardOverview({
        filter,
        startDate,
        endDate,
      });

      setStats(data.stats);
    };

    loadDashboard();
  }, [filter, startDate, endDate, user?.role]);

  return (
    <div className="space-y-6">
      <PageCard
        title="Dashboard Filter"
        action={
          <div className="flex flex-wrap gap-3 items-center">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-2xl border border-slate-200 px-4 py-3"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="custom">Custom Range</option>
            </select>
            {filter === "custom" ? (
              <>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-2xl border border-slate-200 px-4 py-3"
                />
              </>
            ) : null}
          </div>
        }
      />

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Users" value={stats.users} accent="bg-sky-100" />
        <StatCard label="Products" value={stats.products} accent="bg-emerald-100" />
        <StatCard label="Sales" value={stats.sales} accent="bg-amber-100" />
        <StatCard label="Inventory Value" value={formatCurrency(stats.inventoryValue)} accent="bg-rose-100" />
        <StatCard label="Low Stock Alerts" value={stats.lowStockCount} accent="bg-red-100" />
      </section>

      <PageCard title="Operations Snapshot">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl bg-slate-950 p-6 text-white">
            <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Demand Signals</p>
            <h3 className="mt-4 text-2xl font-extrabold">Plan restocking before shortages hit.</h3>
            <p className="mt-3 max-w-md text-sm text-slate-300">
              The inventory page highlights low-stock products and estimates short-term demand
              using recent sales velocity.
            </p>
          </div>
          <div className="rounded-3xl bg-gradient-to-br from-brand-50 to-cyan-50 p-6">
            <p className="text-sm uppercase tracking-[0.24em] text-brand-700">Workflow</p>
            <h3 className="mt-4 text-2xl font-extrabold text-slate-900">Sales automatically reduce stock.</h3>
            <p className="mt-3 max-w-md text-sm text-slate-600">
              Add products, adjust inventory levels, capture sales, and monitor inventory health
              from one admin workspace.
            </p>
          </div>
        </div>
      </PageCard>

      {user?.role === "admin" ? <DashboardCharts /> : null}
    </div>
  );
};

export default DashboardPage;
