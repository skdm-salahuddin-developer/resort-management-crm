import React from "react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { FaChartLine } from "react-icons/fa";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function RevenueChartCard({
  revenueChart,
  kpis,
  range,
  onChangeRange,
}) {
  const labels = revenueChart?.labels || [];
  const grossSeries = revenueChart?.gross || [];

  const data = {
    labels,
    datasets: [
      {
        label: "Revenue (₹)",
        data: grossSeries,
        fill: true,
        backgroundColor: (context) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return "rgba(19, 71, 138, 0.12)";
          const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
          gradient.addColorStop(0, "rgba(29, 87, 168, 0.24)");
          gradient.addColorStop(1, "rgba(29, 87, 168, 0.01)");
          return gradient;
        },
        borderColor: "#1d57a8",
        borderWidth: 2.2,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#1d57a8",
        pointBorderWidth: 2,
        pointRadius: 3.5,
        pointHoverRadius: 5,
        tension: 0.35,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#16284c",
        padding: 8,
        titleFont: { size: 11 },
        bodyFont: { size: 11.5 },
        callbacks: {
          label: (ctx) => "₹" + Number(ctx.parsed.y || 0).toLocaleString("en-IN"),
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#64748b", font: { size: 10.5 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: "#eef2f7" },
        ticks: {
          color: "#64748b",
          font: { size: 10.5 },
          callback: (val) => (val >= 1000 ? `${Math.round(val / 1000)}k` : val),
        },
      },
    },
  };

  const totalINR = "₹" + Number(kpis?.total_revenue || 0).toLocaleString("en-IN");
  const netINR = "₹" + Number(kpis?.net_payout || 0).toLocaleString("en-IN");

  return (
    <div className="cnr-dash-card h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <FaChartLine style={{ color: "#13478a", fontSize: 13.5 }} />
            <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
              Revenue Overview
            </h6>
          </div>

          <select
            value={range}
            onChange={(e) => onChangeRange(e.target.value)}
            aria-label="Revenue timeframe"
            style={{
              fontSize: "11.5px",
              fontWeight: 600,
              color: "#1e293b",
              background: "#fafbfd",
              border: "1px solid #e2e8f0",
              borderRadius: "7px",
              padding: "3px 8px",
              cursor: "pointer",
            }}
          >
            <option value="6m">Last 6 Months</option>
            <option value="12m">Last 12 Months</option>
          </select>
        </div>

        <div className="d-flex flex-wrap align-items-baseline gap-2 mb-1">
          <span style={{ fontSize: "1.25rem", fontWeight: 700, color: "#16284c", lineHeight: 1.15 }}>
            {totalINR}
          </span>
          <span style={{ fontSize: "11px", fontWeight: 600, color: "#16a34a" }}>
            Net {netINR}
          </span>
        </div>
      </div>

      <div style={{ height: 152, width: "100%" }}>
        <Line data={data} options={options} />
      </div>
    </div>
  );
}
