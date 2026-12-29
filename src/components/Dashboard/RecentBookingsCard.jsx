import React from "react";
import { Tag } from "antd";
import { useNavigate } from "react-router-dom";
import { FaRegListAlt, FaChevronRight, FaArrowRight } from "react-icons/fa";
import fallbackResortImg from "../../assets/6321602.jpg";
import { useDrawerContext } from "../../context/DrawerControlContext";

export default function RecentBookingsCard({ bookings = [] }) {
  const navigate = useNavigate();
  const { setDrawerData } = useDrawerContext();

  const statusTagColor = (status) => {
    if (status === "Completed" || status === "Checked In") return "green";
    if (status === "Upcoming") return "blue";
    if (status === "Cancelled") return "red";
    return "default";
  };

  const visibleBookings = bookings.slice(0, 3);

  return (
    <div className="cnr-dash-card h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <FaRegListAlt style={{ color: "#13478a", fontSize: 13.5 }} />
            <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
              Recent Bookings
            </h6>
          </div>
          <button
            type="button"
            className="cnr-kpi-link"
            onClick={() => navigate("/bookings")}
          >
            <span>View All</span>
            <FaArrowRight style={{ fontSize: 10 }} />
          </button>
        </div>

        {visibleBookings.length === 0 ? (
          <div className="text-center py-4" style={{ fontSize: "12.5px", color: "#64748b" }}>
            No bookings recorded yet.
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {visibleBookings.map((b) => (
              <div
                key={b.id}
                className="cnr-recent-row"
                onClick={() =>
                  setDrawerData({
                    isOpen: true,
                    width: 650,
                    title: `Booking #${b.booking_id}`,
                    type: "BookingDetail",
                    value: b.id,
                  })
                }
              >
                <div className="d-flex align-items-center min-w-0">
                  <img
                    src={b.image || fallbackResortImg}
                    alt={b.room_name}
                    style={{
                      width: 48,
                      height: 34,
                      borderRadius: "6px",
                      objectFit: "cover",
                      flexShrink: 0,
                      marginRight: 8,
                    }}
                  />
                  <div className="min-w-0">
                    <div
                      className="text-truncate"
                      style={{ fontSize: "13px", fontWeight: 600, color: "#1e293b", lineHeight: 1.25 }}
                    >
                      {b.room_name}
                    </div>
                    <div
                      className="text-truncate"
                      style={{ fontSize: "11px", color: "#64748b", lineHeight: 1.25 }}
                    >
                      {b.guest_name} &bull; #{b.booking_id}
                    </div>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                  <Tag color={statusTagColor(b.status)} style={{ margin: 0, borderRadius: "999px", fontSize: "11px" }}>
                    {b.status}
                  </Tag>
                  <span className="d-none d-sm-inline" style={{ fontSize: "11.5px", color: "#475569" }}>
                    {b.check_in_label}
                  </span>
                  <FaChevronRight style={{ fontSize: 10, color: "#94a3b8" }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
