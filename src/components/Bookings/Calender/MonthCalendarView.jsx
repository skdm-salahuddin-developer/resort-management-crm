import React, { useMemo, useState } from "react";
import { Button, Drawer, Input, Select, Tag, message } from "antd";
import { FaChevronLeft, FaChevronRight, FaEdit } from "react-icons/fa";
import dayjs from "dayjs";
import { post } from "../../../services/ApiRouting";
import {
  bookingCoversDate,
  countBookedUnitsOnDate,
  getNightRate,
  getRoomBookings,
  getRoomUnitsList,
} from "./calendarPricing";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function MonthCalendarView({
  rooms = [],
  bookings = [],
  overrideMap,
  accessToken,
  onSaved,
  onMonthChange,
}) {
  const [cursorMonth, setCursorMonth] = useState(() => dayjs().startOf("month"));
  const [selectedDay, setSelectedDay] = useState(null);
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    status: "available",
    price: "",
    minStay: "",
  });
  const todayStr = useMemo(() => dayjs().format("YYYY-MM-DD"), []);

  const openInlineEdit = (room, rateInfo, existing) => {
    setEditingRoomId(room.id);
    setEditForm({
      status: existing?.status || "available",
      price: existing?.daily_price ? String(existing.daily_price) : String(rateInfo?.price || ""),
      minStay: existing?.min_stay && Number(existing.min_stay) > 1 ? String(existing.min_stay) : "",
    });
  };

  const handleSaveInline = async (room, clearOverride = false) => {
    if (!selectedDay || !accessToken) return;
    try {
      setEditSaving(true);
      await post(
        "/room-availability",
        {
          room_id: room.id,
          room_no: "",
          from: selectedDay,
          to: selectedDay,
          status: clearOverride ? "available" : editForm.status,
          price_adjust_type: clearOverride
            ? "clear"
            : editForm.price !== ""
            ? "fixed"
            : "clear",
          price_adjust_value:
            clearOverride || editForm.price === "" ? null : Number(editForm.price),
          min_stay:
            clearOverride || editForm.minStay === "" ? null : Number(editForm.minStay),
          clear_min_stay: clearOverride || editForm.minStay === "",
        },
        { Authorization: "Bearer " + accessToken }
      );
      message.success(clearOverride ? "Reset to base rate" : `Updated ${room.room_villa_name}`);
      setEditingRoomId(null);
      onSaved?.();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not save changes");
    } finally {
      setEditSaving(false);
    }
  };

  const shiftMonth = (next) => {
    const target = next.startOf("month");
    setCursorMonth(target);
    onMonthChange?.([target, target.endOf("month")]);
  };

  const gridCells = useMemo(() => {
    const startOfMonth = cursorMonth.startOf("month");
    const daysInMonth = cursorMonth.daysInMonth();
    const mondayOffset = (startOfMonth.day() + 6) % 7;
    const cells = [];
    for (let i = 0; i < mondayOffset; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(startOfMonth.date(d).format("YYYY-MM-DD"));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursorMonth]);

  const bookingsByRoom = useMemo(() => {
    const map = new Map();
    for (const b of bookings || []) {
      const key = String(b.room_id || b.room || "");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(b);
    }
    return map;
  }, [bookings]);

  const getDaySnapshot = (dateStr) => {
    let totalUnits = 0;
    let totalBooked = 0;
    let blockedCount = 0;
    let maintCount = 0;
    let minRate = null;
    let hasOverride = false;
    let hasWeekend = false;
    const activeBookings = [];
    const roomBreakdown = [];

    for (const room of rooms) {
      const units = getRoomUnitsList(room);
      const roomCap = Math.max(1, units.length || 1);
      totalUnits += roomCap;

      const ov = overrideMap.get(`${room.id}::${dateStr}`);
      const st = ov?.status || "available";
      if (st === "blocked") blockedCount += 1;
      if (st === "maintenance") maintCount += 1;

      const rateInfo = getNightRate(room, dateStr, ov);
      if (rateInfo.price > 0 && (minRate === null || rateInfo.price < minRate)) {
        minRate = rateInfo.price;
      }
      if (rateInfo.kind === "override") hasOverride = true;
      if (rateInfo.kind === "weekend") hasWeekend = true;

      const rBookings = getRoomBookings(bookingsByRoom, room);
      const bookedQty = countBookedUnitsOnDate(rBookings, dateStr);
      const leftQty = Math.max(0, roomCap - bookedQty);
      totalBooked += Math.min(roomCap, bookedQty);

      roomBreakdown.push({
        room,
        status: st,
        roomCap,
        bookedQty,
        leftQty,
        rateInfo,
      });

      for (const b of rBookings) {
        if (bookingCoversDate(b, dateStr)) {
          activeBookings.push({ ...b, roomTitle: room.room_villa_name });
        }
      }
    }

    const left = Math.max(0, totalUnits - totalBooked);
    return {
      totalUnits,
      totalBooked,
      left,
      blockedCount,
      maintCount,
      minRate,
      hasOverride,
      hasWeekend,
      activeBookings,
      roomBreakdown,
    };
  };

  const dayModalInfo = selectedDay ? getDaySnapshot(selectedDay) : null;
  const isSelectedDayPast = Boolean(selectedDay && selectedDay < todayStr);

  return (
    <div className="cnr-month-wrap">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="d-flex align-items-center gap-2">
          <Button
            size="small"
            icon={<FaChevronLeft size={10} />}
            onClick={() => shiftMonth(cursorMonth.subtract(1, "month"))}
          />
          <strong style={{ fontSize: 14, color: "#16284c", minWidth: 135, textAlign: "center" }}>
            {cursorMonth.format("MMMM YYYY")}
          </strong>
          <Button
            size="small"
            icon={<FaChevronRight size={10} />}
            onClick={() => shiftMonth(cursorMonth.add(1, "month"))}
          />
          <Button size="small" onClick={() => shiftMonth(dayjs().startOf("month"))}>
            Today
          </Button>
        </div>

        <span style={{ fontSize: 11.5, color: "#64748b" }}>
          Showing {rooms.length === 1 ? rooms[0].room_villa_name : `${rooms.length} categories`}
        </span>
      </div>

      <div className="cnr-month-grid">
        {WEEKDAYS.map((wd, idx) => (
          <div key={wd} className={`cnr-month-head${idx >= 4 ? " is-weekend" : ""}`}>
            {wd}
          </div>
        ))}

        {gridCells.map((dateStr, idx) => {
          if (!dateStr) return <div key={`empty-${idx}`} className="cnr-month-cell is-empty" />;
          const d = dayjs(dateStr);
          const dow = d.day();
          const isWeekend = dow === 5 || dow === 6 || dow === 0;
          const isToday = dateStr === todayStr;
          const isPast = dateStr < todayStr;
          const snap = getDaySnapshot(dateStr);
          const allBlocked = rooms.length > 0 && snap.blockedCount === rooms.length;
          const allMaint = rooms.length > 0 && snap.maintCount === rooms.length;
          const soldOut = !allBlocked && !allMaint && snap.left === 0 && snap.totalBooked > 0;

          return (
            <button
              type="button"
              key={dateStr}
              onClick={() => {
                setEditingRoomId(null);
                setSelectedDay(dateStr);
              }}
              className={`cnr-month-cell${isToday ? " is-today" : isPast ? " is-past" : isWeekend ? " is-weekend" : ""}${
                allBlocked ? " is-blocked" : allMaint ? " is-maintenance" : ""
              }`}
            >
              <div className="d-flex align-items-center justify-content-between w-100">
                <span style={{ fontWeight: 700, fontSize: 12, color: isToday ? "#13478a" : isPast ? "#64748b" : "#16284c" }}>
                  {d.date()}
                </span>
                {snap.minRate > 0 && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: snap.hasOverride || snap.hasWeekend ? 700 : 500,
                      color: snap.hasOverride ? "#13478a" : snap.hasWeekend ? "#92400e" : "#475569",
                    }}
                  >
                    {rooms.length > 1 ? "from " : ""}₹{Number(snap.minRate).toLocaleString("en-IN")}
                  </span>
                )}
              </div>

              <div className="mt-1 d-flex flex-wrap gap-1">
                {allBlocked ? (
                  <span className="cnr-month-pill is-red">Stop Sell</span>
                ) : allMaint ? (
                  <span className="cnr-month-pill is-amber">Maint.</span>
                ) : soldOut ? (
                  <span className="cnr-month-pill is-cyan">Sold Out</span>
                ) : snap.totalBooked > 0 ? (
                  <span className="cnr-month-pill is-cyan">
                    {snap.left} of {snap.totalUnits} left
                  </span>
                ) : (
                  <span className="cnr-month-pill is-green">{snap.totalUnits} open</span>
                )}
              </div>

              {snap.activeBookings.slice(0, 1).map((bk, bIdx) => (
                <div
                  key={`${bk.booking_id}-${bIdx}`}
                  className="text-truncate mt-1 w-100 text-start"
                  style={{ fontSize: 10, color: "#334155" }}
                >
                  {bk.name || "Guest"}
                  {snap.activeBookings.length > 1 ? ` +${snap.activeBookings.length - 1}` : ""}
                </div>
              ))}
            </button>
          );
        })}
      </div>

      <Drawer
        rootClassName="cnr-bk-drawer"
        open={Boolean(selectedDay)}
        placement="right"
        width={420}
        onClose={() => {
          setEditingRoomId(null);
          setSelectedDay(null);
        }}
        title={
          selectedDay
            ? `Rates & Availability — ${dayjs(selectedDay).format("DD MMM YYYY (ddd)")}`
            : ""
        }
        extra={
          isSelectedDayPast ? (
            <Tag style={{ margin: 0, fontSize: 10 }}>Past Date</Tag>
          ) : null
        }
      >
        {dayModalInfo && (
          <div className="d-flex flex-column gap-3" style={{ fontSize: 12.5 }}>
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  color: "#64748b",
                  letterSpacing: "0.04em",
                  marginBottom: 6,
                }}
              >
                By Room Category ({dayModalInfo.left} left of {dayModalInfo.totalUnits})
              </div>
              <div style={{ borderTop: "1px solid #f1ede6" }}>
                {dayModalInfo.roomBreakdown.map(({ room, status, roomCap, bookedQty, leftQty, rateInfo }) => {
                  const isSoldOut = status === "available" && leftQty === 0 && bookedQty > 0;
                  const existing = overrideMap.get(`${room.id}::${selectedDay}`);
                  const isEditingThis = editingRoomId === room.id;

                  return (
                    <div
                      key={room.id}
                      className="py-2"
                      style={{ borderBottom: "1px solid #f1ede6" }}
                    >
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: "#16284c" }}>
                            {room.room_villa_name}
                          </div>
                          <div className="d-flex flex-wrap align-items-center gap-2 mt-1" style={{ fontSize: 11, color: "#64748b" }}>
                            <span style={{ fontWeight: rateInfo.kind === "override" ? 700 : 500, color: rateInfo.kind === "override" ? "#13478a" : "#64748b" }}>
                              ₹{Number(rateInfo.price || 0).toLocaleString("en-IN")} / night
                            </span>
                            {rateInfo.kind === "override" && (
                              <Tag color="blue" style={{ margin: 0, fontSize: 9.5, lineHeight: "15px", padding: "0 5px" }}>
                                Custom
                              </Tag>
                            )}
                            {rateInfo.minStay > 1 && <span>Min {rateInfo.minStay}n</span>}
                            {status === "blocked" ? (
                              <Tag color="red" style={{ margin: 0, fontSize: 10 }}>Stop Sell</Tag>
                            ) : status === "maintenance" ? (
                              <Tag color="orange" style={{ margin: 0, fontSize: 10 }}>Maint.</Tag>
                            ) : isSoldOut ? (
                              <Tag color="default" style={{ margin: 0, fontSize: 10 }}>Sold Out</Tag>
                            ) : (
                              <Tag color={bookedQty > 0 ? "cyan" : "green"} style={{ margin: 0, fontSize: 10 }}>
                                {leftQty} of {roomCap} left
                              </Tag>
                            )}
                          </div>
                        </div>
                        {!isSelectedDayPast && (
                          <Button
                            size="small"
                            className="cnr-drawer-btn"
                            icon={<FaEdit size={11} />}
                            onClick={() =>
                              isEditingThis
                                ? setEditingRoomId(null)
                                : openInlineEdit(room, rateInfo, existing)
                            }
                          >
                            {isEditingThis ? "Close" : "Edit"}
                          </Button>
                        )}
                      </div>

                      {!isSelectedDayPast && isEditingThis && (
                        <div
                          className="mt-2 pt-2 d-flex flex-column gap-2"
                          style={{ borderTop: "1px dashed #e2e8f0" }}
                        >
                          <div className="row g-2">
                            <div className="col-5">
                              <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b", marginBottom: 2 }}>
                                Status
                              </div>
                              <Select
                                size="small"
                                value={editForm.status}
                                onChange={(val) => setEditForm((f) => ({ ...f, status: val }))}
                                style={{ width: "100%" }}
                                options={[
                                  { label: "Open", value: "available" },
                                  { label: "Stop Sell", value: "blocked" },
                                  { label: "Maintenance", value: "maintenance" },
                                ]}
                              />
                            </div>
                            <div className="col-4">
                              <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b", marginBottom: 2 }}>
                                Rate (₹)
                              </div>
                              <Input
                                size="small"
                                type="number"
                                min={0}
                                value={editForm.price}
                                onChange={(e) => setEditForm((f) => ({ ...f, price: e.target.value }))}
                              />
                            </div>
                            <div className="col-3">
                              <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b", marginBottom: 2 }}>
                                Min Stay
                              </div>
                              <Input
                                size="small"
                                type="number"
                                min={1}
                                max={30}
                                placeholder="1"
                                value={editForm.minStay}
                                onChange={(e) => setEditForm((f) => ({ ...f, minStay: e.target.value }))}
                              />
                            </div>
                          </div>

                          <div className="d-flex justify-content-between align-items-center pt-1">
                            {existing ? (
                              <Button
                                size="small"
                                type="link"
                                danger
                                disabled={editSaving}
                                style={{ padding: 0, fontSize: 11.5 }}
                                onClick={() => handleSaveInline(room, true)}
                              >
                                Reset
                              </Button>
                            ) : (
                              <span />
                            )}
                            <div className="d-flex gap-2">
                              <Button
                                size="small"
                                className="cnr-drawer-btn"
                                disabled={editSaving}
                                onClick={() => setEditingRoomId(null)}
                              >
                                Cancel
                              </Button>
                              <Button
                                size="small"
                                type="primary"
                                className="cnr-drawer-save-btn"
                                loading={editSaving}
                                onClick={() => handleSaveInline(room, false)}
                              >
                                Save
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {dayModalInfo.activeBookings.length > 0 && (
              <div>
                <div
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: "#64748b",
                    letterSpacing: "0.04em",
                    marginBottom: 6,
                  }}
                >
                  Staying Guests ({dayModalInfo.activeBookings.length})
                </div>
                <div className="d-flex flex-column gap-2">
                  {dayModalInfo.activeBookings.map((b, i) => (
                    <div
                      key={`${b.booking_id}-${i}`}
                      className="d-flex justify-content-between align-items-center py-2 px-2 rounded-2"
                      style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
                    >
                      <div>
                        <div style={{ fontWeight: 700, color: "#16284c" }}>
                          {b.name || "Guest"}{" "}
                          {b.room_no ? (
                            <span style={{ color: "#13478a", fontSize: 11 }}>#{b.room_no}</span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {b.roomTitle} · {b.booking_id}
                        </div>
                      </div>
                      <Tag
                        color={String(b.status).toLowerCase() === "booked" ? "cyan" : "green"}
                        style={{ margin: 0 }}
                      >
                        {b.status}
                      </Tag>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
