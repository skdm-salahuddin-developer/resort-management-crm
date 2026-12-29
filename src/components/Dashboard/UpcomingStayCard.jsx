import React, { useState } from "react";
import { Button, message } from "antd";
import { FaCalendarAlt, FaCheckCircle, FaArrowRight } from "react-icons/fa";
import fallbackResortImg from "../../assets/6321602.jpg";
import { put } from "../../services/ApiRouting";
import { getToken } from "../../services/Authentication";
import { useDrawerContext } from "../../context/DrawerControlContext";

export default function UpcomingStayCard({ booking, onRefresh }) {
  const [updating, setUpdating] = useState(false);
  const { access_token } = getToken();
  const { setDrawerData } = useDrawerContext();

  const handleQuickCheckIn = async () => {
    if (!booking?.item_id || updating) return;
    try {
      setUpdating(true);
      await put(
        "/booking",
        {
          action: "updateRoomStatus",
          id: booking.item_id,
          status: "checked_in",
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success(`${booking.guest_name} marked as Checked In`);
      onRefresh?.();
    } catch (error) {
      console.error(error);
      message.error("Could not update stay status");
    } finally {
      setUpdating(false);
    }
  };

  const handleOpenDetails = () => {
    if (!booking?.id) return;
    setDrawerData({
      isOpen: true,
      width: 650,
      title: `Booking #${booking.booking_id}`,
      type: "BookingDetail",
      value: booking.id,
    });
  };

  return (
    <div className="cnr-dash-card h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <FaCalendarAlt style={{ color: "#13478a", fontSize: 13.5 }} />
            <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
              Upcoming Stay
            </h6>
          </div>
          {booking?.raw_item_status === "booked" && (
            <button
              type="button"
              disabled={updating}
              onClick={handleQuickCheckIn}
              style={{
                border: "none",
                background: "#e8f1fd",
                color: "#13478a",
                borderRadius: "6px",
                padding: "2px 8px",
                fontSize: "11px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Check In
            </button>
          )}
        </div>

        {!booking ? (
          <div className="text-center py-4" style={{ fontSize: "12.5px", color: "#64748b" }}>
            No upcoming stays right now.
          </div>
        ) : (
          <>
            <div
              style={{
                width: "100%",
                height: 90,
                borderRadius: "9px",
                overflow: "hidden",
                background: "#f1f5f9",
                marginBottom: 8,
              }}
            >
              <img
                src={booking.image || fallbackResortImg}
                alt={booking.room_name}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </div>

            <div className="d-flex align-items-start justify-content-between gap-2" style={{ width: "100%" }}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  className="text-truncate"
                  title={booking.room_name}
                  style={{ fontWeight: 700, fontSize: "13px", color: "#16284c", lineHeight: 1.25 }}
                >
                  {booking.room_name}
                </div>
                <div
                  className="text-truncate"
                  title={`${booking.guest_name} • Room ${booking.room_no || "-"}`}
                  style={{ fontSize: "11px", color: "#64748b", marginTop: 2 }}
                >
                  {booking.guest_name} &bull; Room {booking.room_no || "-"}
                </div>
              </div>
              <span
                className="d-inline-flex align-items-center gap-1 px-2 flex-shrink-0"
                style={{
                  fontSize: "10px",
                  fontWeight: 600,
                  borderRadius: "999px",
                  paddingTop: 2,
                  paddingBottom: 2,
                  whiteSpace: "nowrap",
                  background: booking.status === "Checked In" ? "#eaf7ee" : "#e8f1fd",
                  color: booking.status === "Checked In" ? "#15803d" : "#1d57a8",
                }}
              >
                <FaCheckCircle style={{ fontSize: 8.5 }} />
                {booking.status}
              </span>
            </div>

            <div className="row g-2 mt-2 pt-2 border-top" style={{ borderColor: "#f1f5f9" }}>
              <div className="col-6">
                <div style={{ fontSize: "10.5px", color: "#64748b" }}>Check-in</div>
                <div style={{ fontSize: "11.5px", fontWeight: 600, color: "#1e293b" }}>
                  {booking.check_in_label}
                </div>
              </div>
              <div className="col-6">
                <div style={{ fontSize: "10.5px", color: "#64748b" }}>Check-out</div>
                <div style={{ fontSize: "11.5px", fontWeight: 600, color: "#1e293b" }}>
                  {booking.check_out_label}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {booking && (
        <Button
          onClick={handleOpenDetails}
          style={{
            background: "#16284c",
            color: "#ffffff",
            borderColor: "#16284c",
            borderRadius: "8px",
            height: 32,
            marginTop: 10,
            fontSize: "12px",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
          }}
        >
          <span>View Details</span>
          <FaArrowRight style={{ fontSize: 10 }} />
        </Button>
      )}
    </div>
  );
}
