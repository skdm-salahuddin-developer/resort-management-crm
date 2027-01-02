import React from "react";
import { Dropdown } from "antd";
import { MdBedroomParent, MdCancel, MdVpnKey } from "react-icons/md";
import { FaChevronDown, FaChevronRight, FaEdit } from "react-icons/fa";
import { FaDoorOpen, FaUser } from "react-icons/fa6";
import dayjs from "dayjs";
import OccupancySummaryRow from "./OccupancySummaryRow";
import {
  buildRoomLanes,
  countBookedUnitsOnDate,
  getActiveRatePlans,
  getNightRate,
  getRateSubtitle,
  getRoomBookings,
  getRoomUnitsList,
  getUnitBlockCountOnDate,
} from "./calendarPricing";

const ROOM_COL_W = 196;
const DAY_COL_W = 96;
const LANE_H = 44;

const barStatusClass = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "booked") return "cnr-pms-bar-booked";
  if (s === "check in" || s === "check-in") return "cnr-pms-bar-check-in";
  if (s === "check out" || s === "check-out") return "cnr-pms-bar-check-out";
  return "cnr-pms-bar-default";
};

const shortPkgLabel = (raw) => {
  if (!raw) return "";
  const s = String(raw).trim();
  if (!s || s === "[]" || s === "null") return "";
  if (s.startsWith("{") || s.startsWith("[")) {
    try {
      const parsed = JSON.parse(s);
      if (typeof parsed === "string") return parsed;
      if (parsed?.plan_name || parsed?.package_name || parsed?.name) {
        return String(parsed.plan_name || parsed.package_name || parsed.name);
      }
      return "";
    } catch {
      return "";
    }
  }
  return s;
};

const statusLabel = (st) => {
  const s = String(st || "").toLowerCase();
  if (s === "check in" || s === "check-in") return "Occupied";
  if (s === "check out" || s === "check-out") return "Checked Out";
  if (s === "booked") return "Reserved";
  return st || "Reserved";
};

export default function TapeChartView({
  rooms,
  calenderList,
  bookingsByRoom,
  overrideMap,
  unitOverrideMap,
  expandedRooms,
  toggleExpandRoom,
  dragState,
  setDragState,
  isDateInDrag,
  todayStr,
  profile,
  onBookingAction,
  onQuickBook,
}) {
  const gridWidth = calenderList.length * DAY_COL_W;
  const distinctCategories = new Set(rooms.map((r) => r.categoryLabel || "Standard"));
  const showCategoryGroups = distinctCategories.size >= 2;
  const canCreateBooking =
    typeof onQuickBook === "function" && profile?.access?.make_booking !== false;

  const groupedRooms = [];
  let lastCategory = null;
  for (const room of rooms) {
    const cat = room.categoryLabel || "Standard";
    if (showCategoryGroups && cat !== lastCategory) {
      groupedRooms.push({ type: "header", label: cat, key: `hdr-${cat}-${room.id}` });
      lastCategory = cat;
    }
    groupedRooms.push({ type: "room", room, key: `rm-${room.id}` });
  }

  const renderBookingBars = (bars) =>
    bars.map((bar, idx) => {
      const pkgText = shortPkgLabel(bar.package_name);
      const fromLbl = bar.from ? dayjs(bar.from).format("DD MMM") : "—";
      const toLbl = bar.to ? dayjs(bar.to).format("DD MMM") : "—";
      const stLbl = statusLabel(bar.status);

      const menuItems = [
        {
          key: "edit",
          label: <span style={{ fontSize: 13 }}>Edit Booking</span>,
          icon: <FaEdit style={{ color: "#d97706" }} />,
          onClick: () => onBookingAction("Edit Booking", "EditBooking", bar.booking_id),
        },
        profile?.access?.check_in && {
          key: "status",
          label: (
            <span style={{ fontSize: 13 }}>
              {bar.status === "booked" ? "Check In" : "Check Out"}
            </span>
          ),
          icon: <MdVpnKey style={{ color: "#15803d" }} />,
          onClick: () =>
            onBookingAction(
              bar.status === "booked" ? "Check In" : "Check Out",
              bar.status === "booked" ? "CheckIn" : "CheckOut",
              bar.booking_id
            ),
        },
        profile?.access?.cancel_booking && {
          key: "cancel",
          label: <span style={{ fontSize: 13 }}>Cancel Room</span>,
          icon: <MdCancel style={{ color: "#dc2626" }} />,
          onClick: () => onBookingAction("Cancel Room", "CancelRoom", bar.booking_id),
        },
      ].filter(Boolean);

      const leftPx = bar.startIdx * DAY_COL_W + (bar.clippedLeft ? 0 : 4);
      const widthPx =
        bar.span * DAY_COL_W -
        (bar.clippedLeft ? 0 : 4) -
        (bar.clippedRight ? 0 : 4);

      return (
        <Dropdown
          key={`${bar.booking_id}-${bar.room_no || idx}`}
          trigger={["click"]}
          menu={{ items: menuItems }}
          placement="bottomLeft"
          arrow
        >
          <div
            className={`cnr-pms-bar cnr-pms-bar-tall ${barStatusClass(bar.status)}`}
            title={`${bar.name || "Guest"} · ${bar.booking_id} · ${fromLbl} → ${toLbl} (${bar.totalNights}n)${
              pkgText ? ` · ${pkgText}` : ""
            } · ${stLbl}`}
            style={{
              left: leftPx,
              width: Math.max(88, widthPx),
              top: 3 + bar.laneIdx * LANE_H,
              height: pkgText ? 38 : 30,
              borderRadius: `${bar.clippedLeft ? 0 : 4}px ${
                bar.clippedRight ? 0 : 4
              }px ${bar.clippedRight ? 0 : 4}px ${bar.clippedLeft ? 0 : 4}px`,
            }}
          >
            <div className="d-flex align-items-center gap-1 w-100" style={{ lineHeight: 1.1 }}>
              <FaUser size={8} style={{ flexShrink: 0, opacity: 0.9 }} />
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontWeight: 700,
                  fontSize: 10,
                }}
              >
                {bar.name || "Guest"}
              </span>
              {Number(bar.quantity) > 1 && (
                <span
                  className="d-inline-flex align-items-center gap-1 ms-auto"
                  style={{ opacity: 0.95, fontSize: 9, flexShrink: 0 }}
                >
                  <FaDoorOpen size={8.5} />
                  {bar.quantity}
                </span>
              )}
            </div>
            <div
              style={{
                fontSize: 8.5,
                opacity: 0.92,
                lineHeight: 1.15,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {dayjs(bar.from).format("DD")}–{dayjs(bar.to).format("DD MMM")} · {bar.totalNights}n
            </div>
            {pkgText && (
              <div className="cnr-pms-bar-pkg" title={pkgText}>
                {pkgText}
              </div>
            )}
          </div>
        </Dropdown>
      );
    });

  return (
    <div className={`cnr-pms-wrap${dragState ? " is-dragging" : ""}`}>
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
                Room Categories &amp; Units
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

          {groupedRooms.map((item) => {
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
            const { laneCount, bars } = buildRoomLanes(roomBookings, calenderList);
            const lanesHeight = laneCount > 0 ? laneCount * LANE_H + 8 : 0;
            const unitsList = getRoomUnitsList(room);
            const unitCount = Math.max(1, unitsList.length || 1);
            const hasExpandableUnits = unitsList.length >= 2;
            const isExpanded = Boolean(expandedRooms[room.id]);
            const ratePlans = getActiveRatePlans(room);
            const plansSummary = ratePlans.map((p) => p.plan_name).slice(0, 3).join(" · ");

            return (
              <React.Fragment key={item.key}>
                <tr>
                  <td
                    className="cnr-pms-room-td"
                    style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W, background: "#f8fafc" }}
                  >
                    <div className="d-flex align-items-start gap-1">
                      {hasExpandableUnits && (
                        <button
                          type="button"
                          onClick={() => toggleExpandRoom(room.id)}
                          className="border-0 bg-transparent p-0 mt-1"
                          style={{ cursor: "pointer", color: "#13478a", flexShrink: 0 }}
                          title={isExpanded ? "Collapse units" : "Expand units"}
                        >
                          {isExpanded ? <FaChevronDown size={10} /> : <FaChevronRight size={10} />}
                        </button>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div
                          title={room.room_villa_name}
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: "#16284c",
                            lineHeight: 1.2,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {room.room_villa_name}
                        </div>
                        <div style={{ fontSize: 9.5, color: "#64748b", marginTop: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {getRateSubtitle(room)}
                        </div>
                        {plansSummary && (
                          <div
                            title={ratePlans.map((p) => p.plan_name).join(" · ")}
                            style={{
                              fontSize: 9,
                              color: "#13478a",
                              fontWeight: 600,
                              marginTop: 1,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {plansSummary}
                            {ratePlans.length > 3 ? ` +${ratePlans.length - 3}` : ""}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td colSpan={calenderList.length} className="cnr-pms-grid-td">
                    <div className="cnr-pms-track" style={{ width: gridWidth }}>
                      {!isExpanded && laneCount > 0 && (
                        <div
                          className="cnr-pms-lanes-bg"
                          style={{ height: lanesHeight, width: gridWidth }}
                        >
                          {calenderList.map((dateStr) => {
                            const dow = dayjs(dateStr).day();
                            const isWeekend = dow === 0 || dow === 5 || dow === 6;
                            const isToday = dateStr === todayStr;
                            return (
                              <div
                                key={dateStr}
                                className={`cnr-pms-lane-cell${
                                  isToday ? " is-today" : isWeekend ? " is-weekend" : ""
                                }`}
                                style={{ width: DAY_COL_W, cursor: canCreateBooking ? "pointer" : "default" }}
                                title={
                                  canCreateBooking
                                    ? `Click to create booking on ${dayjs(dateStr).format("DD MMM")}`
                                    : undefined
                                }
                                onClick={() => canCreateBooking && onQuickBook(dateStr, room)}
                              />
                            );
                          })}
                          {renderBookingBars(bars)}
                        </div>
                      )}

                      <div className="cnr-pms-rates-row">
                        {calenderList.map((dateStr) => {
                          const dow = dayjs(dateStr).day();
                          const isWeekend = dow === 0 || dow === 5 || dow === 6;
                          const isToday = dateStr === todayStr;
                          const ov = overrideMap.get(`${room.id}::${dateStr}`);
                          const st = ov?.status || "available";
                          const rateInfo = getNightRate(room, dateStr, ov);
                          const bookedQty = countBookedUnitsOnDate(roomBookings, dateStr);
                          const unitBlockedQty = getUnitBlockCountOnDate(
                            room,
                            roomBookings,
                            unitOverrideMap,
                            dateStr
                          );
                          const leftQty = Math.max(0, unitCount - bookedQty - unitBlockedQty);
                          const isSoldOut = st === "available" && leftQty === 0 && (bookedQty > 0 || unitBlockedQty > 0);
                          const selected = isDateInDrag(room.id, "", dateStr);

                          const statusText =
                            st === "blocked"
                              ? "Stop Sell"
                              : st === "maintenance"
                              ? "Maint."
                              : isSoldOut
                              ? bookedQty > 0
                                ? "Sold Out"
                                : "Stop Sell"
                              : (bookedQty > 0 || unitBlockedQty > 0) && unitCount > 1
                              ? `${leftQty}/${unitCount} free`
                              : bookedQty > 0
                              ? "Booked"
                              : unitCount > 1
                              ? `${unitCount} free`
                              : "Free";

                          const statusColor =
                            st === "blocked"
                              ? "#991b1b"
                              : st === "maintenance"
                              ? "#92400e"
                              : isSoldOut
                              ? "#475569"
                              : bookedQty > 0
                              ? "#0e7490"
                              : "#15803d";

                          return (
                            <div
                              key={dateStr}
                              className={`cnr-pms-rate-cell${
                                st === "blocked"
                                  ? " is-blocked"
                                  : st === "maintenance"
                                  ? " is-maintenance"
                                  : isSoldOut
                                  ? " is-soldout"
                                  : isToday
                                  ? " is-today"
                                  : isWeekend
                                  ? " is-weekend"
                                  : ""
                              }${selected ? " is-selected" : ""}`}
                              style={{ width: DAY_COL_W, height: 39 }}
                              title={
                                ov?.note
                                  ? `${statusText} — ${ov.note}`
                                  : `${statusText}${rateInfo.minStay > 1 ? ` · Min ${rateInfo.minStay}n` : ""} · Click or drag to update`
                              }
                              onMouseDown={(e) => {
                                if (e.button !== 0) return;
                                e.preventDefault();
                                setDragState({
                                  room,
                                  roomNo: "",
                                  startDate: dateStr,
                                  endDate: dateStr,
                                });
                              }}
                              onMouseEnter={() => {
                                if (
                                  dragState &&
                                  dragState.room.id === room.id &&
                                  !dragState.roomNo
                                ) {
                                  setDragState((prev) =>
                                    prev ? { ...prev, endDate: dateStr } : null
                                  );
                                }
                              }}
                            >
                              <div className="d-flex align-items-center justify-content-center gap-1 flex-wrap">
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    color: statusColor,
                                    lineHeight: 1.1,
                                    textAlign: "center",
                                  }}
                                >
                                  {statusText}
                                </span>
                                {rateInfo.minStay > 1 && (
                                  <span className="cnr-pms-minstay-tag">
                                    {rateInfo.minStay}n
                                  </span>
                                )}
                              </div>
                              {rateInfo.price > 0 && (
                                <span
                                  style={{
                                    fontSize: 10.5,
                                    fontWeight: rateInfo.kind !== "base" ? 700 : 500,
                                    color:
                                      st === "blocked" || st === "maintenance"
                                        ? "inherit"
                                        : rateInfo.kind === "override"
                                        ? "#13478a"
                                        : rateInfo.kind === "weekend"
                                        ? "#92400e"
                                        : "#475569",
                                    marginTop: 2,
                                  }}
                                >
                                  ₹{Number(rateInfo.price).toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </td>
                </tr>

                {isExpanded && (() => {
                  const unassignedBookings = roomBookings.filter((b) => {
                    const rn = String(b.room_no || "").trim();
                    return !rn || !unitsList.includes(rn);
                  });
                  const rowsToRender = unitsList.map((unitNo) => ({
                    key: `${room.id}-unit-${unitNo}`,
                    label: `Unit #${unitNo}`,
                    unitNo,
                    list: roomBookings.filter((b) => String(b.room_no || "").trim() === unitNo),
                  }));
                  if (unassignedBookings.length > 0) {
                    rowsToRender.push({
                      key: `${room.id}-unassigned`,
                      label: "Unassigned",
                      unitNo: "",
                      list: unassignedBookings,
                    });
                  }

                  return rowsToRender.map((uRow) => {
                    const unitNo = uRow.unitNo;
                    const unitLanes = buildRoomLanes(uRow.list, calenderList);
                    const unitLanesH = Math.max(44, unitLanes.laneCount * LANE_H + 6);

                    return (
                      <tr key={uRow.key} className="cnr-pms-unit-row">
                        <td
                          className="cnr-pms-unit-label"
                          style={{
                            width: ROOM_COL_W,
                            minWidth: ROOM_COL_W,
                            color: unitNo ? "#334155" : "#b45309",
                          }}
                        >
                          {uRow.label}
                        </td>
                        <td colSpan={calenderList.length} className="cnr-pms-grid-td">
                          <div
                            className="cnr-pms-lanes-bg"
                            style={{ height: unitLanesH, width: gridWidth, borderBottom: "none" }}
                          >
                            {calenderList.map((dateStr) => {
                              const ov = unitNo
                                ? unitOverrideMap.get(`${room.id}::${unitNo}::${dateStr}`) ||
                                  overrideMap.get(`${room.id}::${dateStr}`)
                                : overrideMap.get(`${room.id}::${dateStr}`);
                              const st = ov?.status || "available";
                              const selected = isDateInDrag(room.id, unitNo, dateStr);
                              const dow = dayjs(dateStr).day();
                              const isWeekend = dow === 0 || dow === 5 || dow === 6;
                              const isToday = dateStr === todayStr;

                              const cellStatusText =
                                st === "blocked"
                                  ? "Stop Sell"
                                  : st === "maintenance"
                                  ? "Maint."
                                  : "Free";

                              return (
                                <div
                                  key={dateStr}
                                  className={`cnr-pms-lane-cell cnr-pms-unit-cell${
                                    isToday ? " is-today" : isWeekend ? " is-weekend" : ""
                                  }${st === "blocked" ? " is-blocked" : st === "maintenance" ? " is-maintenance" : ""}${
                                    selected ? " cnr-pms-rate-cell is-selected" : ""
                                  }`}
                                  style={{ width: DAY_COL_W }}
                                  title={`${uRow.label} · ${cellStatusText} · Drag to block, double-click to book`}
                                  onDoubleClick={() =>
                                    canCreateBooking && onQuickBook(dateStr, room)
                                  }
                                  onMouseDown={(e) => {
                                    if (e.button !== 0) return;
                                    e.preventDefault();
                                    setDragState({
                                      room,
                                      roomNo: unitNo,
                                      startDate: dateStr,
                                      endDate: dateStr,
                                    });
                                  }}
                                  onMouseEnter={() => {
                                    if (
                                      dragState &&
                                      dragState.room.id === room.id &&
                                      dragState.roomNo === unitNo
                                    ) {
                                      setDragState((prev) =>
                                        prev ? { ...prev, endDate: dateStr } : null
                                      );
                                    }
                                  }}
                                >
                                  <span
                                    className={`cnr-pms-cell-pill${
                                      st === "blocked"
                                        ? " is-blocked"
                                        : st === "maintenance"
                                        ? " is-maint"
                                        : " is-free"
                                    }`}
                                  >
                                    {cellStatusText}
                                  </span>
                                </div>
                              );
                            })}
                            {renderBookingBars(unitLanes.bars)}
                          </div>
                        </td>
                      </tr>
                    );
                  });
                })()}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
