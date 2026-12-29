import React from "react";
import { Skeleton } from "antd";
import { useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaRupeeSign,
  FaBed,
  FaArrowRight,
} from "react-icons/fa";

export default function Count({ kpis, loading }) {
  const navigate = useNavigate();

  const formatINR = (val) =>
    "₹" + Number(val || 0).toLocaleString("en-IN");

  const cards = [
    {
      title: "Upcoming Stays",
      value: kpis?.upcoming_stays ?? 0,
      icon: <FaCalendarAlt />,
      iconBg: "#e8f1fd",
      iconColor: "#1d57a8",
      to: "/bookings",
    },
    {
      title: "Completed Stays",
      value: kpis?.completed_stays ?? 0,
      icon: <FaCheckCircle />,
      iconBg: "#eaf7ee",
      iconColor: "#16a34a",
      to: "/bookings",
    },
    {
      title: "Total Revenue",
      value: formatINR(kpis?.total_revenue ?? 0),
      icon: <FaRupeeSign />,
      iconBg: "#fef3e2",
      iconColor: "#d97706",
      to: "/bookings",
      badge: `Net ${formatINR(kpis?.net_payout ?? 0)}`,
    },
    {
      title: "Active Rooms",
      value: kpis?.active_rooms ?? 0,
      icon: <FaBed />,
      iconBg: "#ede9fe",
      iconColor: "#5b21b6",
      to: "/rooms",
    },
  ];

  return (
    <div className="row g-2">
      {cards.map((card) => (
        <div className="col-12 col-sm-6 col-xl-3" key={card.title}>
          <div className="cnr-kpi-card">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <div
                  className="cnr-kpi-icon-box"
                  style={{ backgroundColor: card.iconBg, color: card.iconColor }}
                >
                  {card.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-truncate" style={{ fontSize: "11.5px", fontWeight: 500, color: "#64748b", lineHeight: 1.2 }}>
                    {card.title}
                  </div>
                  {loading ? (
                    <Skeleton.Input active size="small" style={{ width: 64, marginTop: 2 }} />
                  ) : (
                    <div
                      style={{
                        fontSize: "1.28rem",
                        fontWeight: 700,
                        color: "#16284c",
                        lineHeight: 1.15,
                        marginTop: 2,
                      }}
                    >
                      {card.value}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-shrink-0 align-self-end">
                {card.badge ? (
                  <span style={{ fontSize: "10.5px", fontWeight: 600, color: "#16a34a" }}>
                    {card.badge}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="cnr-kpi-link"
                    onClick={() => navigate(card.to)}
                  >
                    <span>View All</span>
                    <FaArrowRight style={{ fontSize: "9.5px" }} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
