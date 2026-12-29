import React, { useCallback, useEffect, useMemo, useState } from "react";
import { MdBedroomParent, MdCancel, MdVpnKey } from "react-icons/md";
import { FaCalendarPlus, FaEdit } from "react-icons/fa";
import { FaDoorOpen, FaUser } from "react-icons/fa6";
import dayjs from "dayjs";
import { Button, Dropdown, Spin } from "antd";
import { get } from "../../../services/ApiRouting";
import NotFoundComman from "../../NotFound/NotFoundComman";
import { getProfile, getToken } from "../../../services/Authentication";
import { useDrawerContext } from "../../../context/DrawerControlContext";
import AvailabilityBulkModal from "./AvailabilityBulkModal";
import "./BookingCalendar.css";

const ROOM_COL_W = 192;
const DAY_COL_W = 104;
const LANE_H = 34;

const barStatusClass = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "booked") return "cnr-pms-bar-booked";
  if (s === "check in" || s === "check-in") return "cnr-pms-bar-check-in";
  if (s === "check out" || s === "check-out") return "cnr-pms-bar-check-out";
  return "cnr-pms-bar-default";
};

function buildRoomLanes(roomBookings, calenderList) {
  if (!calenderList.length || !roomBookings.length) return { laneCount: 0, bars: [] };
  const rangeStart = dayjs(calenderList[0]).startOf("day");
  const rangeEnd = dayjs(calenderList[calenderList.length - 1]).startOf("day");

  const segments = [];
  for (const b of roomBookings) {
    if (!b.from) continue;
    const checkIn = dayjs(b.from).startOf("day");
    const rawOut = b.to ? dayjs(b.to).startOf("day") : checkIn;
    const lastNight = rawOut.isAfter(checkIn) ? rawOut.subtract(1, "day") : checkIn;

    if (lastNight.isBefore(rangeStart) || checkIn.isAfter(rangeEnd)) continue;

    const startIdx = Math.max(0, checkIn.diff(rangeStart, "day"));
    const endIdx = Math.min(calenderList.length - 1, lastNight.diff(rangeStart, "day"));
    const totalNights = Math.max(1, rawOut.diff(checkIn, "day"));

    segments.push({
      ...b,
      startIdx,
      endIdx,
      span: endIdx - startIdx + 1,
      totalNights,
      clippedLeft: checkIn.isBefore(rangeStart),
      clippedRight: lastNight.isAfter(rangeEnd),
    });
  }

  segments.sort((a, b) => a.startIdx - b.startIdx || b.span - a.span);

  const laneEnds = [];
  const bars = segments.map((seg) => {
    let laneIdx = laneEnds.findIndex((end) => end < seg.startIdx);
    if (laneIdx === -1) {
      laneIdx = laneEnds.length;
      laneEnds.push(seg.endIdx);
    } else {
      laneEnds[laneIdx] = seg.endIdx;
    }
    return { ...seg, laneIdx };
  });

  return { laneCount: laneEnds.length, bars };
}

export default function BookingList({
  dateRange,
  searchText,
  data,
  availabilityRows = [],
  fetchData,
}) {
  const [loading, setLoading] = useState(false);
  const { access_token } = getToken();
  const { profile } = getProfile();
  const { setDrawerData } = useDrawerContext();
  const [rooms, setRooms] = useState([]);

  const [availModalOpen, setAvailModalOpen] = useState(false);
  const [availInitial, setAvailInitial] = useState(null);
  const [dragState, setDragState] = useState(null);

  const todayStr = useMemo(() => dayjs().format("YYYY-MM-DD"), []);

  const calenderList = useMemo(() => {
    if (!dateRange?.[0] || !dateRange?.[1]) return [];
    const start = dayjs(dateRange[0]).startOf("day");
    const end = dayjs(dateRange[1]).startOf("day");
    const list = [];
    let cursor = start;
    let guard = 0;
    while (!cursor.isAfter(end) && guard < 120) {
      list.push(cursor.format("YYYY-MM-DD"));
      cursor = cursor.add(1, "day");
      guard += 1;
    }
    return list;
  }, [dateRange]);

  const overrideMap = useMemo(() => {
    const map = new Map();
    for (const row of availabilityRows) {
      if (row.room_no && row.room_no !== "") continue;
      map.set(`${row.room_id}::${String(row.date).slice(0, 10)}`, row);
    }
    return map;
  }, [availabilityRows]);

  const bookingsByRoom = useMemo(() => {
    const map = new Map();
    for (const b of data || []) {
      const key = String(b.room_id || b.room || "");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(b);
    }
    return map;
  }, [data]);

  const fetchRoomData = useCallback(
    async (search) => {
      if (!profile?.account_id || !access_token) return;
      try {
        setLoading(true);
        const resp = await get(
          `/rooms-detail/${profile.account_id}/0/50${
            search ? "/" + encodeURIComponent(search) : ""
          }`,
          { Authorization: "Bearer " + access_token }
        );
        setRooms(Array.isArray(resp?.data) ? resp.data : []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    },
    [access_token, profile?.account_id]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      fetchRoomData(searchText);
    }, searchText ? 250 : 0);
    return () => clearTimeout(t);
  }, [fetchRoomData, searchText]);

  const openModalForRange = useCallback(
    (room, fromStr, toStr) => {
      const [from, to] = fromStr <= toStr ? [fromStr, toStr] : [toStr, fromStr];
      const existing = overrideMap.get(`${room.id}::${from}`);
      const isSingle = from === to;
      setAvailInitial({
        room_id: room.id,
        room_no: "",
        from,
        to,
        status: existing?.status || "available",
        daily_price: isSingle && existing?.daily_price ? existing.daily_price : "",
        note: isSingle ? existing?.note || "" : "",
      });
      setAvailModalOpen(true);
    },
    [overrideMap]
  );

  useEffect(() => {
    if (!dragState) return undefined;
    const handleMouseUp = () => {
      const { room, startDate, endDate } = dragState;
      setDragState(null);
      openModalForRange(room, startDate, endDate);
    };
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, [dragState, openModalForRange]);

  const openBulkUpdate = () => {
    setAvailInitial({
      room_id: rooms.length > 1 ? "all" : rooms[0]?.id ?? "",
      room_no: "",
      from: calenderList[0] || todayStr,
      to: calenderList[Math.min(2, Math.max(0, calenderList.length - 1))] || todayStr,
      status: "available",
      daily_price: "",
      note: "",
    });
    setAvailModalOpen(true);
  };

  const handleViewBookingDetail = (title, typeCheck, id) => {
    setDrawerData({
      title,
      type: typeCheck,
      width: 400,
      isOpen: true,
      id,
    });
  };

  const isDateInDrag = (roomId, dateStr) => {
    if (!dragState || dragState.room.id !== roomId) return false;
    const [a, b] =
      dragState.startDate <= dragState.endDate
        ? [dragState.startDate, dragState.endDate]
        : [dragState.endDate, dragState.startDate];
    return dateStr >= a && dateStr <= b;
  };

  const gridWidth = calenderList.length * DAY_COL_W;

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <span style={{ fontSize: 12, color: "#64748b" }}>
          Click or drag across dates on a room row to update daily rates, block dates, or mark maintenance.
        </span>
        <Button
          size="small"
          type="primary"
          icon={<FaCalendarPlus size={11} />}
          onClick={openBulkUpdate}
          disabled={!rooms.length}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          Bulk Update Rates
        </Button>
      </div>

      {rooms.length > 0 ? (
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
                    Rooms &amp; Rates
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
              {rooms.map((room) => {
                const roomBookings = [
                  ...(bookingsByRoom.get(String(room.id)) || []),
                  ...((bookingsByRoom.get(String(room.room_villa_name)) || []).filter(
                    (b) => !b.room_id
                  )),
                ];
                const { laneCount, bars } = buildRoomLanes(roomBookings, calenderList);
                const lanesHeight = laneCount > 0 ? laneCount * LANE_H + 6 : 0;
                const unitCount = Array.isArray(room.rooms) ? room.rooms.length : 0;

                return (
                  <tr key={room.id}>
                    <td
                      className="cnr-pms-room-td"
                      style={{ width: ROOM_COL_W, minWidth: ROOM_COL_W }}
                    >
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
                      <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 3 }}>
                        {room.price
                          ? `Base ₹${Number(room.price).toLocaleString("en-IN")}`
                          : "No base rate"}
                        {unitCount > 0 ? ` · ${unitCount} ${unitCount === 1 ? "unit" : "units"}` : ""}
                      </div>
                    </td>
                    <td colSpan={calenderList.length} className="cnr-pms-grid-td">
                      <div className="cnr-pms-track" style={{ width: gridWidth }}>
                        {laneCount > 0 && (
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
                                  style={{ width: DAY_COL_W }}
                                />
                              );
                            })}

                            {bars.map((bar, idx) => {
                              const menuItems = [
                                {
                                  key: "edit",
                                  label: <span style={{ fontSize: 13 }}>Edit Booking</span>,
                                  icon: <FaEdit style={{ color: "#d97706" }} />,
                                  onClick: () =>
                                    handleViewBookingDetail(
                                      "Edit Booking",
                                      "EditBooking",
                                      bar.booking_id
                                    ),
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
                                    handleViewBookingDetail(
                                      bar.status === "booked" ? "Check In" : "Check Out",
                                      bar.status === "booked" ? "CheckIn" : "CheckOut",
                                      bar.booking_id
                                    ),
                                },
                                profile?.access?.cancel_booking && {
                                  key: "cancel",
                                  label: <span style={{ fontSize: 13 }}>Cancel Room</span>,
                                  icon: <MdCancel style={{ color: "#dc2626" }} />,
                                  onClick: () =>
                                    handleViewBookingDetail(
                                      "Cancel Room",
                                      "CancelRoom",
                                      bar.booking_id
                                    ),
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
                                    className={`cnr-pms-bar ${barStatusClass(bar.status)}`}
                                    title={`${bar.name || "Guest"} · ${bar.booking_id} · ${bar.totalNights} ${
                                      bar.totalNights === 1 ? "night" : "nights"
                                    } · ${bar.quantity || 1} room(s)`}
                                    style={{
                                      left: leftPx,
                                      width: Math.max(48, widthPx),
                                      top: 4 + bar.laneIdx * LANE_H,
                                      borderRadius: `${bar.clippedLeft ? 0 : 5}px ${
                                        bar.clippedRight ? 0 : 5
                                      }px ${bar.clippedRight ? 0 : 5}px ${
                                        bar.clippedLeft ? 0 : 5
                                      }px`,
                                    }}
                                  >
                                    <FaUser size={10} style={{ flexShrink: 0, opacity: 0.9 }} />
                                    <span
                                      style={{
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                      }}
                                    >
                                      {bar.name || "Guest"}
                                    </span>
                                    <span style={{ opacity: 0.85, fontSize: 10.5, flexShrink: 0 }}>
                                      · {bar.totalNights}n
                                    </span>
                                    {Number(bar.quantity) > 1 && (
                                      <span
                                        className="d-inline-flex align-items-center gap-1"
                                        style={{ opacity: 0.9, fontSize: 10.5, flexShrink: 0 }}
                                      >
                                        <FaDoorOpen size={10} />
                                        {bar.quantity}
                                      </span>
                                    )}
                                  </div>
                                </Dropdown>
                              );
                            })}
                          </div>
                        )}

                        <div className="cnr-pms-rates-row">
                          {calenderList.map((dateStr) => {
                            const dow = dayjs(dateStr).day();
                            const isWeekend = dow === 0 || dow === 5 || dow === 6;
                            const isToday = dateStr === todayStr;
                            const ov = overrideMap.get(`${room.id}::${dateStr}`);
                            const st = ov?.status || "available";
                            const hasOverridePrice =
                              ov?.daily_price !== null &&
                              ov?.daily_price !== undefined &&
                              Number(ov.daily_price) > 0;
                            const displayPrice = hasOverridePrice ? ov.daily_price : room.price;
                            const selected = isDateInDrag(room.id, dateStr);

                            return (
                              <div
                                key={dateStr}
                                className={`cnr-pms-rate-cell${
                                  st === "blocked"
                                    ? " is-blocked"
                                    : st === "maintenance"
                                    ? " is-maintenance"
                                    : isToday
                                    ? " is-today"
                                    : isWeekend
                                    ? " is-weekend"
                                    : ""
                                }${selected ? " is-selected" : ""}`}
                                style={{ width: DAY_COL_W }}
                                title={
                                  ov?.note
                                    ? `${st.toUpperCase()} — ${ov.note}`
                                    : "Click or drag to update rate / availability"
                                }
                                onMouseDown={(e) => {
                                  if (e.button !== 0) return;
                                  e.preventDefault();
                                  setDragState({
                                    room,
                                    startDate: dateStr,
                                    endDate: dateStr,
                                  });
                                }}
                                onMouseEnter={() => {
                                  if (dragState && dragState.room.id === room.id) {
                                    setDragState((prev) =>
                                      prev ? { ...prev, endDate: dateStr } : null
                                    );
                                  }
                                }}
                              >
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 600,
                                    color:
                                      st === "blocked"
                                        ? "#991b1b"
                                        : st === "maintenance"
                                        ? "#92400e"
                                        : "#15803d",
                                    lineHeight: 1.1,
                                  }}
                                >
                                  {st === "blocked"
                                    ? "Blocked"
                                    : st === "maintenance"
                                    ? "Maint."
                                    : "Open"}
                                </span>
                                {displayPrice ? (
                                  <span
                                    style={{
                                      fontSize: 10.5,
                                      fontWeight: hasOverridePrice ? 700 : 500,
                                      color:
                                        st === "blocked" || st === "maintenance"
                                          ? "inherit"
                                          : hasOverridePrice
                                          ? "#13478a"
                                          : "#475569",
                                      marginTop: 1,
                                    }}
                                  >
                                    ₹{Number(displayPrice).toLocaleString("en-IN")}
                                  </span>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <NotFoundComman
          title="No Room Found !"
          description=""
          img="https://www.iconpacks.net/icons/2/free-sad-face-icon-2691-thumb.png"
        />
      )}

      <AvailabilityBulkModal
        open={availModalOpen}
        onClose={() => setAvailModalOpen(false)}
        rooms={rooms}
        initial={availInitial}
        accessToken={access_token}
        onSaved={fetchData}
      />
    </Spin>
  );
}
