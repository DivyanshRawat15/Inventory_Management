import { useEffect, useState } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";
import PageCard from "./PageCard";
import dashboardService from "../services/dashboardService";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const chartPalette = ["#0f172a", "#8b5cf6", "#ec4899", "#f59e0b", "#14b8a6", "#ef4444"];

const DashboardCharts = () => {
  const [salesData, setSalesData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);

  useEffect(() => {
    const loadCharts = async () => {
      const [salesGraph, categoryDistribution] = await Promise.all([
        dashboardService.getSalesGraph(),
        dashboardService.getCategoryDistribution(),
      ]);

      setSalesData(salesGraph);
      setCategoryData(categoryDistribution);
    };

    loadCharts();
  }, []);

  const salesChartData = {
    labels: salesData.map((item) => item.date),
    datasets: [
      {
        label: "Sales Value",
        data: salesData.map((item) => Number(item.total)),
        borderColor: "#8b5cf6",
        backgroundColor: "rgba(139, 92, 246, 0.18)",
        borderWidth: 2,
        borderRadius: 12,
      },
    ],
  };

  const categoryChartData = {
    labels: categoryData.map((item) => item.category),
    datasets: [
      {
        data: categoryData.map((item) => Number(item.count)),
        backgroundColor: categoryData.map(
          (_item, index) => chartPalette[index % chartPalette.length]
        ),
        borderWidth: 0,
      },
    ],
  };

  return (
    <section className="grid gap-6 xl:grid-cols-2">
      <PageCard title="Sales Overview">
        <div className="h-[320px]">
          <Bar
            data={salesChartData}
            options={{
              maintainAspectRatio: false,
              responsive: true,
              plugins: {
                legend: {
                  display: true,
                  position: "top",
                },
              },
            }}
          />
        </div>
      </PageCard>

      <PageCard title="Category Distribution">
        <div className="h-[320px]">
          <Pie
            data={categoryChartData}
            options={{
              maintainAspectRatio: false,
              responsive: true,
              plugins: {
                legend: {
                  position: "bottom",
                },
              },
            }}
          />
        </div>
      </PageCard>
    </section>
  );
};

export default DashboardCharts;
