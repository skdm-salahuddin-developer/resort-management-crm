import React from "react";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { FaChartPie } from "react-icons/fa";

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = ["#1d57a8", "#22c55e", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function CategoryDonutCard({ categories = [] }) {
  const totalBookings = categories.reduce((sum, item) => sum + (item.count || 0), 0);

  const data = {
    labels: categories.map((c) => c.label),
    datasets: [
      {
        data: categories.map((c) => c.count),
        backgroundColor: categories.map((_, idx) => PALETTE[idx % PALETTE.length]),
        borderWidth: 2,
        borderColor: "#ffffff",
        cutout: "68%",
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
      },
    },
  };

  return (
    <div className="cnr-dash-card h-100 d-flex flex-column justify-content-between">
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <div className="d-flex align-items-center gap-2">
          <FaChartPie style={{ color: "#13478a", fontSize: 13.5 }} />
          <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
            Bookings by Category
          </h6>
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: 600,
            color: "#475569",
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            borderRadius: "6px",
            padding: "2px 8px",
          }}
        >
          This Year
        </span>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-4" style={{ fontSize: "12.5px", color: "#64748b" }}>
          No category bookings yet.
        </div>
      ) : (
        <>
          <div className="cnr-donut-wrap">
            <Doughnut data={data} options={options} />
            <div className="cnr-donut-center">
              <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "#16284c", lineHeight: 1 }}>
                {totalBookings}
              </div>
              <div style={{ fontSize: "8.5px", fontWeight: 700, color: "#64748b", letterSpacing: "0.04em", marginTop: 2 }}>
                TOTAL BOOKINGS
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-center gap-2 pt-2 mt-2 border-top" style={{ borderColor: "#f1f5f9" }}>
            {categories.map((cat, idx) => (
              <div key={cat.label} className="d-inline-flex align-items-center" style={{ fontSize: "11px", color: "#334155" }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "999px",
                    backgroundColor: PALETTE[idx % PALETTE.length],
                    display: "inline-block",
                    marginRight: 4,
                  }}
                />
                <span>
                  {cat.label} ({cat.count})
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
