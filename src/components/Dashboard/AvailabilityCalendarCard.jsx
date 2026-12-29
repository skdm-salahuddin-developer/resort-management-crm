import React, { useEffect, useMemo, useState } from "react";
import { Skeleton } from "antd";
import { FaCalendarAlt, FaChevronLeft, FaChevronRight } from "react-icons/fa";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AvailabilityCalendarCard({
  calendar,
  loading,
  onChangeMonth,
}) {
  const days = useMemo(() => calendar?.days || [], [calendar?.days]);
  const firstWeekday = calendar?.first_weekday ?? 0;
  const [selectedDate, setSelectedDate] = useState("");

  useEffect(() => {
    if (!days.length) return;
    const activeDay = days.find((d) => d.bookings_count > 0) || days[0];
    setSelectedDate(activeDay?.date || "");
  }, [calendar?.month, days]);

  const shiftMonth = (delta) => {
    if (!calendar?.month || !onChangeMonth) return;
    const [y, m] = calendar.month.split("-").map(Number);
    const next = new Date(y, m - 1 + delta, 1);
    const yyyy = next.getFullYear();
    const mm = String(next.getMonth() + 1).padStart(2, "0");
    onChangeMonth(`${yyyy}-${mm}`);
  };

  return (
    <div className="cnr-dash-card h-100 d-flex flex-column justify-content-between">
      <div>
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2">
            <FaCalendarAlt style={{ color: "#13478a", fontSize: 13.5 }} />
            <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
              Availability Calendar
            </h6>
          </div>

          <div
            className="d-flex align-items-center gap-1 px-2 py-0.5"
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: "7px",
              background: "#fafbfd",
            }}
          >
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              style={{ border: "none", background: "transparent", color: "#475569", cursor: "pointer", padding: "0 3px" }}
            >
              <FaChevronLeft style={{ fontSize: 10 }} />
            </button>
            <span style={{ fontSize: "11.5px", fontWeight: 600, color: "#1e293b", minWidth: 60, textAlign: "center" }}>
              {calendar?.month_label || "Dec 2026"}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              style={{ border: "none", background: "transparent", color: "#475569", cursor: "pointer", padding: "0 3px" }}
            >
              <FaChevronRight style={{ fontSize: 10 }} />
            </button>
          </div>
        </div>

        {loading && !days.length ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : (
          <>
            <div className="cnr-cal-weekdays">
              {WEEKDAYS.map((day) => (
                <div key={day} className="cnr-cal-weekday">
                  {day}
                </div>
              ))}
            </div>

            <div className="cnr-cal-grid">
              {Array.from({ length: firstWeekday }).map((_, idx) => (
                <div key={`blank-${idx}`} />
              ))}

              {days.map((d) => {
                const isSelected = d.date === selectedDate;
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setSelectedDate(d.date)}
                    className={`cnr-cal-cell ${isSelected ? "is-selected" : ""}`}
                    title={`${d.date}${d.stays?.[0]?.guest_name ? " • " + d.stays[0].guest_name : ""}: ${d.status} (${d.bookings_count} bookings)`}
                  >
                    <span className="cnr-cal-day-num">{d.day}</span>
                    <span className={`cnr-cal-dot ${d.status}`} />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div>
        <div
          className="d-flex align-items-center justify-content-center gap-3 pt-2 mt-2 border-top"
          style={{ borderColor: "#f1f5f9", fontSize: "11px", color: "#475569" }}
        >
          <span className="d-inline-flex align-items-center gap-1">
            <span className="cnr-cal-dot available" /> Available
          </span>
          <span className="d-inline-flex align-items-center gap-1">
            <span className="cnr-cal-dot reserved" /> Reserved
          </span>
          <span className="d-inline-flex align-items-center gap-1">
            <span className="cnr-cal-dot occupied" /> Occupied
          </span>
        </div>
      </div>
    </div>
  );
}
