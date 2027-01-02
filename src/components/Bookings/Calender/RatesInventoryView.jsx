import React, { useState } from "react";
import { Button, Input, Popover, Select, Tag, message } from "antd";
import { FaChevronDown, FaChevronRight, FaSlidersH } from "react-icons/fa";
import { MdBedroomParent } from "react-icons/md";
import dayjs from "dayjs";
import { post } from "../../../services/ApiRouting";
import OccupancySummaryRow from "./OccupancySummaryRow";
import {
  bookingCoversDate,
  countBookedUnitsOnDate,
  getActiveRatePlans,
  getNightRate,
  getRatePlanNightPrice,
  getRateSubtitle,
  getRoomBookings,
  getRoomUnitsList,
  getUnitBlockCountOnDate,
} from "./calendarPricing";

const ROOM_COL_W = 196;
const DAY_COL_W = 78;

function CellRateEditor({ room, dateStr, existing, rateInfo, accessToken, onSaved, onClose }) {
  const [price, setPrice] = useState(
    existing?.daily_price ? String(existing.daily_price) : String(rateInfo.price || "")
  );
  const [status, setStatus] = useState(existing?.status || "available");
  const [minStay, setMinStay] = useState(
    existing?.min_stay && Number(existing.min_stay) > 1 ? String(existing.min_stay) : ""
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (clearOverride = false) => {
    try {
      setSaving(true);
      await post(
        "/room-availability",
        {
          room_id: room.id,
          room_no: "",
          from: dateStr,
          to: dateStr,
          status: clearOverride ? "available" : status,
          price_adjust_type: clearOverride ? "clear" : price !== "" ? "fixed" : "clear",
          price_adjust_value: clearOverride || price === "" ? null : Number(price),
          min_stay: clearOverride || minStay === "" ? null : Number(minStay),
          clear_min_stay: clearOverride || minStay === "",
        },
        { Authorization: "Bearer " + accessToken }
      );
      message.success(clearOverride ? "Override cleared" : `Saved ${dayjs(dateStr).format("DD MMM")}`);
      onSaved?.();
      onClose?.();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not save cell");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ width: 224 }} className="d-flex flex-column gap-2">
      <div style={{ fontSize: 12, fontWeight: 700, color: "#16284c" }}>
        {dayjs(dateStr).format("ddd, DD MMM YYYY")}
      </div>
      <div>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b", marginBottom: 2 }}>
          Status
        </div>
        <Select
          size="small"
          value={status}
          onChange={setStatus}
          style={{ width: "100%" }}
          options={[
            { label: "Open", value: "available" },
            { label: "Stop Sell (Blocked)", value: "blocked" },
            { label: "Maintenance", value: "maintenance" },
          ]}
        />
      </div>
      <div className="row g-2">
        <div className="col-7">
          <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b", marginBottom: 2 }}>
            Rate (₹ / night)
          </div>
          <Input
            size="small"
            type="number"
            min={0}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Base rate"
          />
        </div>
        <div className="col-5">
          <div style={{ fontSize: 10.5, fontWeight: 600, color: "#64748b", marginBottom: 2 }}>
            Min Stay
          </div>
          <Input
            size="small"
            type="number"
            min={1}
            max={30}
            value={minStay}
            onChange={(e) => setMinStay(e.target.value)}
            placeholder="1"
          />
        </div>
      </div>
      <div className="d-flex justify-content-between align-items-center pt-1">
        {existing ? (
          <Button size="small" type="link" danger disabled={saving} onClick={() => handleSave(true)} style={{ padding: 0 }}>
            Reset
          </Button>
        ) : (
          <span />
        )}
        <div className="d-flex gap-1">
          <Button size="small" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="small"
            type="primary"
            loading={saving}
            onClick={() => handleSave(false)}
            style={{ background: "#16284c", borderColor: "#16284c" }}
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function RatesInventoryView({
  rooms,
  calenderList,
  bookingsByRoom,
  overrideMap,
  unitOverrideMap = null,
  todayStr,
  accessToken,
  onSaved,
  onBulkRoom,
  onJumpToTape,
}) {
  const [expandedPlans, setExpandedPlans] = useState(() => {
    const init = {};
    for (const r of rooms) init[r.id] = true;
    return init;
  });
  const [activePopover, setActivePopover] = useState(null);
  const [togglingKey, setTogglingKey] = useState(null);

  const distinctCategories = new Set(rooms.map((r) => r.categoryLabel || "Standard"));
  const showCategoryGroups = distinctCategories.size >= 2;
  const gridWidth = calenderList.length * DAY_COL_W;

  const grouped = [];
  let lastCat = null;
  for (const room of rooms) {
    const cat = room.categoryLabel || "Standard";
    if (showCategoryGroups && cat !== lastCat) {
      grouped.push({ type: "header", label: cat, key: `rhdr-${cat}-${room.id}` });
      lastCat = cat;
    }
    grouped.push({ type: "room", room, key: `rroom-${room.id}` });
  }

  const toggleStatus = async (room, dateStr, existing) => {
    const key = `${room.id}::${dateStr}`;
    const current = existing?.status || "available";
    const next = current === "blocked" ? "available" : "blocked";
    try {
      setTogglingKey(key);
      await post(
        "/room-availability",
        {
          room_id: room.id,
          room_no: "",
          from: dateStr,
          to: dateStr,
          status: next,
          price_adjust_type: "keep",
        },
        { Authorization: "Bearer " + accessToken }
      );
      onSaved?.();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not toggle status");
    } finally {
      setTogglingKey(null);
    }
  };

  const togglePlanGroup = (roomId) => {
    setExpandedPlans((prev) => ({ ...prev, [roomId]: !prev[roomId] }));
  };

  return (
    <div className="cnr-pms-wrap">
      <table
        className="cnr-pms-table"
        style={{ width: ROOM_COL_W + gridWidth, minWidth: "100%" }}
      >
        <thead>
          <tr>
            <th
              className="cnr-pms-corner"
              style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}
            >
              <span className="d-inline-flex align-items-center gap-1">
                <MdBedroomParent size={14} color="#13478a" />
                Categories &amp; Plans
              </span>
            </th>
            {calenderList.map((dateStr) => {
              const d = dayjs(dateStr);
              const dow = d.day();
              const isWeekend = dow === 0 || dow === 5 || dow === 6;
              const isToday = dateStr === todayStr;
              return (
                <th
                  key={dateStr}
                  className={`cnr-pms-day-th${isToday ? " is-today" : isWeekend ? " is-weekend" : ""}`}
                  style={{ width: DAY_COL_W, minWidth: DAY_COL_W }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: isToday ? "#13478a" : isWeekend ? "#92400e" : "#64748b",
                      fontWeight: 700,
                    }}
                  >
                    {isToday ? "Today" : d.format("ddd")}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: isToday ? "#13478a" : "#16284c",
                      fontWeight: 700,
                      lineHeight: 1.2,
                    }}
                  >
                    {d.format("DD MMM")}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          <OccupancySummaryRow
            rooms={rooms}
            bookingsByRoom={bookingsByRoom}
            overrideMap={overrideMap}
            unitOverrideMap={unitOverrideMap}
            calenderList={calenderList}
            roomColW={ROOM_COL_W}
            dayColW={DAY_COL_W}
            todayStr={todayStr}
          />

          {grouped.map((item) => {
            if (item.type === "header") {
              return (
                <tr key={item.key} className="cnr-pms-cat-row">
                  <td
                    className="cnr-pms-cat-label"
                    style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}
                  >
                    {item.label}
                  </td>
                  <td colSpan={calenderList.length} className="cnr-pms-cat-line" />
                </tr>
              );
            }

            const { room } = item;
            const roomBookings = getRoomBookings(bookingsByRoom, room);
            const units = getRoomUnitsList(room);
            const unitCount = Math.max(1, units.length || 1);
            const ratePlans = getActiveRatePlans(room);
            const isPlansOpen = expandedPlans[room.id] !== false;

            return (
              <React.Fragment key={item.key}>
                {/* Category header strip */}
                <tr className="cnr-rix-header-row">
                  <td
                    className="cnr-rix-header-label"
                    style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}
                  >
                    <div className="d-flex align-items-start justify-content-between gap-1">
                      <div style={{ minWidth: 0 }}>
                        <div
                          title={room.room_villa_name}
                          style={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: "#16284c",
                            lineHeight: 1.25,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                          }}
                        >
                          {room.room_villa_name}
                        </div>
                        <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                          {getRateSubtitle(room)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="cnr-rix-bulk-btn"
                        title={`Bulk edit ${room.room_villa_name}`}
                        onClick={() => onBulkRoom?.(room)}
                      >
                        <FaSlidersH size={10} />
                      </button>
                    </div>
                  </td>
                  <td colSpan={calenderList.length} className="cnr-rix-header-fill" />
                </tr>

                {/* Status row (1-click Open <-> Stop Sell toggle) */}
                <tr>
                  <td className="cnr-rix-row-label" style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}>
                    Room Status
                  </td>
                  {calenderList.map((dateStr) => {
                    const key = `${room.id}::${dateStr}`;
                    const ov = overrideMap.get(key);
                    const st = ov?.status || "available";
                    const bookedQty = countBookedUnitsOnDate(roomBookings, dateStr);
                    const unitBlockedQty = getUnitBlockCountOnDate(
                      room,
                      roomBookings,
                      unitOverrideMap,
                      dateStr
                    );
                    const isSoldOut = st === "available" && bookedQty + unitBlockedQty >= unitCount;
                    const busy = togglingKey === key;

                    return (
                      <td
                        key={dateStr}
                        className={`cnr-rix-cell cnr-rix-toggle${
                          st === "blocked"
                            ? " is-blocked"
                            : st === "maintenance"
                            ? " is-maintenance"
                            : isSoldOut
                            ? " is-soldout"
                            : " is-open"
                        }`}
                        style={{ opacity: busy ? 0.55 : 1 }}
                        title="Click to toggle Open / Stop Sell"
                        onClick={() => !busy && toggleStatus(room, dateStr, ov)}
                      >
                        {st === "blocked"
                          ? "Stop Sell"
                          : st === "maintenance"
                          ? "Maint."
                          : isSoldOut
                          ? "Sold Out"
                          : "Open"}
                      </td>
                    );
                  })}
                </tr>

                {/* Rooms Left row */}
                <tr>
                  <td className="cnr-rix-row-label" style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}>
                    Rooms to Sell
                  </td>
                  {calenderList.map((dateStr) => {
                    const ov = overrideMap.get(`${room.id}::${dateStr}`);
                    const st = ov?.status || "available";
                    const bookedQty = countBookedUnitsOnDate(roomBookings, dateStr);
                    const unitBlockedQty = getUnitBlockCountOnDate(
                      room,
                      roomBookings,
                      unitOverrideMap,
                      dateStr
                    );
                    const leftQty =
                      st === "available" ? Math.max(0, unitCount - bookedQty - unitBlockedQty) : 0;
                    const dayBookings =
                      bookedQty > 0
                        ? roomBookings.filter(
                            (b) =>
                              String(b.status || "").toLowerCase() !== "cancel" &&
                              bookingCoversDate(b, dateStr)
                          )
                        : [];

                    const label = st === "available" ? `${leftQty} / ${unitCount}` : "0";
                    if (dayBookings.length === 0) {
                      return (
                        <td
                          key={dateStr}
                          className="cnr-rix-cell"
                          style={{
                            fontWeight: 700,
                            color: leftQty === 0 ? "#991b1b" : "#16284c",
                          }}
                        >
                          {label}
                        </td>
                      );
                    }

                    return (
                      <td
                        key={dateStr}
                        className="cnr-rix-cell"
                        style={{
                          fontWeight: 700,
                          color: leftQty === 0 ? "#991b1b" : "#0e7490",
                        }}
                      >
                        <Popover
                          trigger="click"
                          content={
                            <div style={{ width: 245, fontSize: 12 }}>
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <strong style={{ color: "#16284c" }}>
                                  {dayjs(dateStr).format("ddd, DD MMM")}
                                </strong>
                                <span style={{ fontSize: 10.5, color: "#64748b" }}>
                                  {bookedQty} booked · {leftQty} left
                                </span>
                              </div>
                              <div className="d-flex flex-column gap-1 mb-2">
                                {dayBookings.map((b, i) => {
                                  const bSt = String(b.status || "").toLowerCase();
                                  return (
                                    <div
                                      key={`${b.booking_id}-${i}`}
                                      className="d-flex justify-content-between align-items-center py-1 px-2 rounded"
                                      style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
                                    >
                                      <div style={{ minWidth: 0 }}>
                                        <div className="text-truncate" style={{ fontWeight: 600, color: "#16284c", fontSize: 11.5 }}>
                                          {b.name || "Guest"}
                                          {b.room_no ? ` · #${b.room_no}` : ""}
                                        </div>
                                        <div style={{ fontSize: 10, color: "#64748b" }}>
                                          {b.from ? dayjs(b.from).format("DD MMM") : ""} →{" "}
                                          {b.to ? dayjs(b.to).format("DD MMM") : ""}
                                        </div>
                                      </div>
                                      <Tag
                                        color={
                                          bSt === "check in" || bSt === "check-in"
                                            ? "green"
                                            : bSt === "check out" || bSt === "check-out"
                                            ? "orange"
                                            : "cyan"
                                        }
                                        style={{ margin: 0, fontSize: 9.5 }}
                                      >
                                        {b.status}
                                      </Tag>
                                    </div>
                                  );
                                })}
                              </div>
                              <Button
                                size="small"
                                type="primary"
                                block
                                style={{ background: "#16284c", borderColor: "#16284c" }}
                                onClick={() => onJumpToTape?.(room, dateStr)}
                              >
                                Open in Tape Chart
                              </Button>
                            </div>
                          }
                        >
                          <span style={{ cursor: "pointer", textDecoration: "underline dotted" }}>
                            {label}
                          </span>
                        </Popover>
                      </td>
                    );
                  })}
                </tr>

                {/* Base Rate row (click opens inline Popover editor) */}
                <tr>
                  <td className="cnr-rix-row-label" style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}>
                    <div className="d-flex align-items-center justify-content-between">
                      <span style={{ fontWeight: 700, color: "#16284c" }}>Standard Rate</span>
                      {ratePlans.length > 0 && (
                        <button
                          type="button"
                          onClick={() => togglePlanGroup(room.id)}
                          className="border-0 bg-transparent p-0 d-inline-flex align-items-center gap-1"
                          style={{ fontSize: 10, fontWeight: 600, color: "#13478a", cursor: "pointer" }}
                        >
                          {isPlansOpen ? <FaChevronDown size={8} /> : <FaChevronRight size={8} />}
                          {ratePlans.length} {ratePlans.length === 1 ? "plan" : "plans"}
                        </button>
                      )}
                    </div>
                  </td>
                  {calenderList.map((dateStr) => {
                    const key = `${room.id}::${dateStr}`;
                    const ov = overrideMap.get(key);
                    const rateInfo = getNightRate(room, dateStr, ov);
                    const dow = dayjs(dateStr).day();
                    const isWeekend = dow === 0 || dow === 5 || dow === 6;
                    const isToday = dateStr === todayStr;

                    return (
                      <td
                        key={dateStr}
                        className={`cnr-rix-cell cnr-rix-price${
                          isToday ? " is-today" : isWeekend ? " is-weekend" : ""
                        }`}
                      >
                        <Popover
                          trigger="click"
                          open={activePopover === key}
                          onOpenChange={(open) => setActivePopover(open ? key : null)}
                          destroyTooltipOnHide
                          content={
                            <CellRateEditor
                              room={room}
                              dateStr={dateStr}
                              existing={ov}
                              rateInfo={rateInfo}
                              accessToken={accessToken}
                              onSaved={onSaved}
                              onClose={() => setActivePopover(null)}
                            />
                          }
                        >
                          <div className="cnr-rix-price-inner">
                            <span
                              style={{
                                fontWeight: rateInfo.kind !== "base" ? 700 : 600,
                                color:
                                  rateInfo.kind === "override"
                                    ? "#13478a"
                                    : rateInfo.kind === "weekend"
                                    ? "#92400e"
                                    : "#16284c",
                              }}
                            >
                              ₹{Number(rateInfo.price || 0).toLocaleString("en-IN")}
                            </span>
                            {rateInfo.minStay > 1 && (
                              <span className="cnr-pms-minstay-tag">
                                Min {rateInfo.minStay}n
                              </span>
                            )}
                          </div>
                        </Popover>
                      </td>
                    );
                  })}
                </tr>

                {/* Expandable derived Rate Plan rows (Room Only / Breakfast / All Meals) */}
                {isPlansOpen &&
                  ratePlans.map((plan) => (
                    <tr key={`${room.id}-plan-${plan.id}`} className="cnr-rix-plan-row">
                      <td
                        className="cnr-rix-plan-label"
                        style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}
                      >
                        <div className="text-truncate" title={plan.plan_name} style={{ fontWeight: 600, color: "#334155" }}>
                          {plan.plan_name}
                        </div>
                        <div style={{ fontSize: 9.5, color: "#64748b" }}>
                          {String(plan.price_mode).toLowerCase() === "fixed"
                            ? "Fixed rate"
                            : Number(plan.price_amount || 0) > 0
                            ? `+₹${Number(plan.price_amount).toLocaleString("en-IN")} derived`
                            : "Matches base"}
                          {plan.free_cancellation ? " · Free cancel" : ""}
                        </div>
                      </td>
                      {calenderList.map((dateStr) => {
                        const ov = overrideMap.get(`${room.id}::${dateStr}`);
                        const baseInfo = getNightRate(room, dateStr, ov);
                        const planPrice = getRatePlanNightPrice(baseInfo.price, plan);
                        return (
                          <td
                            key={dateStr}
                            className="cnr-rix-cell cnr-rix-plan-cell"
                            style={{ color: "#475569", fontSize: 10.5 }}
                          >
                            ₹{Number(planPrice || 0).toLocaleString("en-IN")}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
