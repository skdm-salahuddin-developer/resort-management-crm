import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FaCalendarAlt, FaCalendarPlus, FaStream, FaTable } from "react-icons/fa";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";
import dayjs from "dayjs";
import { Button, DatePicker, Input, Segmented, Select, Spin } from "antd";
import { get } from "../../../services/ApiRouting";
import NotFoundComman from "../../NotFound/NotFoundComman";
import { getProfile, getToken } from "../../../services/Authentication";
import { useDrawerContext } from "../../../context/DrawerControlContext";
import AvailabilityBulkModal from "./AvailabilityBulkModal";
import MonthCalendarView from "./MonthCalendarView";
import RatesInventoryView from "./RatesInventoryView";
import TapeChartView from "./TapeChartView";
import { flattenRoomsWithCategories } from "./calendarPricing";
import "./BookingCalendar.css";

export default function BookingList({
  dateRange,
  searchText,
  setSearchText,
  data,
  availabilityRows = [],
  fetchData,
  setDateRange,
  handleCreateBooking,
  legendBar = null,
}) {
  const [loading, setLoading] = useState(false);
  const { access_token } = getToken();
  const { profile } = getProfile();
  const { setDrawerData } = useDrawerContext();
  const [rawRooms, setRawRooms] = useState([]);

  const [viewMode, setViewMode] = useState("tape"); // tape | rates | month
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [expandedRooms, setExpandedRooms] = useState({});
  const autoExpandedRef = useRef(false);
  const prevNonMonthRangeRef = useRef(null);

  const [availModalOpen, setAvailModalOpen] = useState(false);
  const [availInitial, setAvailInitial] = useState(null);
  const [dragState, setDragState] = useState(null);

  const todayStr = useMemo(() => dayjs().format("YYYY-MM-DD"), []);

  const rooms = useMemo(() => flattenRoomsWithCategories(rawRooms), [rawRooms]);

  // Auto-expand physical room units (#101, #102...) on small/mid properties (<= 15 units)
  useEffect(() => {
    if (autoExpandedRef.current || !rooms.length) return;
    const totalUnits = rooms.reduce(
      (sum, r) => sum + (Array.isArray(r.rooms) ? r.rooms.length : 0),
      0
    );
    if (totalUnits > 0 && totalUnits <= 15) {
      const next = {};
      for (const r of rooms) {
        if (Array.isArray(r.rooms) && r.rooms.length >= 2) next[r.id] = true;
      }
      setExpandedRooms(next);
    }
    autoExpandedRef.current = true;
  }, [rooms]);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const r of rooms) {
      const label = r.categoryLabel || "Standard";
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([label, count]) => ({ label, count }));
  }, [rooms]);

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

  const { overrideMap, unitOverrideMap } = useMemo(() => {
    const base = new Map();
    const units = new Map();
    for (const row of availabilityRows) {
      const dateStr = String(row.date).slice(0, 10);
      if (row.room_no && row.room_no !== "") {
        units.set(`${row.room_id}::${row.room_no}::${dateStr}`, row);
      } else {
        base.set(`${row.room_id}::${dateStr}`, row);
      }
    }
    return { overrideMap: base, unitOverrideMap: units };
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
        setRawRooms(Array.isArray(resp?.data) ? resp.data : []);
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

  const visibleRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (categoryFilter !== "all" && (r.categoryLabel || "Standard") !== categoryFilter) {
        return false;
      }
      if (roomFilter !== "all" && String(r.id) !== String(roomFilter)) {
        return false;
      }
      return true;
    });
  }, [rooms, categoryFilter, roomFilter]);

  const openModalForRange = useCallback(
    (room, fromStr, toStr, roomNo = "") => {
      const [from, to] = fromStr <= toStr ? [fromStr, toStr] : [toStr, fromStr];
      const existing = roomNo
        ? unitOverrideMap.get(`${room.id}::${roomNo}::${from}`) ||
          overrideMap.get(`${room.id}::${from}`)
        : overrideMap.get(`${room.id}::${from}`);
      const isSingle = from === to;
      setAvailInitial({
        room_ids: [String(room.id)],
        room_id: room.id,
        room_no: roomNo,
        from,
        to,
        status: existing?.status || "available",
        daily_price: isSingle && existing?.daily_price ? existing.daily_price : "",
        min_stay: isSingle && existing?.min_stay ? existing.min_stay : "",
        note: isSingle ? existing?.note || "" : "",
      });
      setAvailModalOpen(true);
    },
    [overrideMap, unitOverrideMap]
  );

  useEffect(() => {
    if (!dragState) return undefined;
    const handleMouseUp = () => {
      const { room, roomNo, startDate, endDate } = dragState;
      setDragState(null);
      openModalForRange(room, startDate, endDate, roomNo || "");
    };
    window.addEventListener("mouseup", handleMouseUp);
    return () => window.removeEventListener("mouseup", handleMouseUp);
  }, [dragState, openModalForRange]);

  const openBulkUpdate = (targetRoom = null) => {
    const defaultIds = targetRoom
      ? [String(targetRoom.id)]
      : visibleRooms.map((r) => String(r.id));
    setAvailInitial({
      room_ids: defaultIds,
      room_no: "",
      from: calenderList[0] || todayStr,
      to: calenderList[Math.min(6, Math.max(0, calenderList.length - 1))] || todayStr,
      status: "available",
      daily_price: "",
      min_stay: "",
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

  const isDateInDrag = (roomId, roomNo, dateStr) => {
    if (
      !dragState ||
      dragState.room.id !== roomId ||
      String(dragState.roomNo || "") !== String(roomNo || "")
    ) {
      return false;
    }
    const [a, b] =
      dragState.startDate <= dragState.endDate
        ? [dragState.startDate, dragState.endDate]
        : [dragState.endDate, dragState.startDate];
    return dateStr >= a && dateStr <= b;
  };

  const toggleExpandRoom = (roomId) => {
    setExpandedRooms((prev) => ({ ...prev, [roomId]: !prev[roomId] }));
  };

  const handleModeChange = (mode) => {
    if (mode === "month" && viewMode !== "month") {
      prevNonMonthRangeRef.current = dateRange;
      setViewMode("month");
      setDateRange?.([dayjs().startOf("month"), dayjs().endOf("month")]);
      return;
    }
    if (mode !== "month" && viewMode === "month") {
      const saved = prevNonMonthRangeRef.current;
      const validSaved =
        saved?.[0] &&
        saved?.[1] &&
        !dayjs(saved[0]).isBefore(dayjs().startOf("day"), "day");
      setDateRange?.(
        validSaved ? saved : [dayjs().startOf("day"), dayjs().startOf("day").add(20, "days")]
      );
    }
    setViewMode(mode);
  };

  const handleJumpToTapeDate = (room, dateStr) => {
    setViewMode("tape");
    setExpandedRooms((prev) => ({ ...prev, [room.id]: true }));
    const target = dayjs(dateStr).startOf("day");
    const inCurrent =
      dateRange?.[0] &&
      dateRange?.[1] &&
      !target.isBefore(dayjs(dateRange[0]).startOf("day")) &&
      !target.isAfter(dayjs(dateRange[1]).startOf("day"));
    if (!inCurrent) {
      setDateRange?.([target.subtract(2, "day"), target.add(18, "day")]);
    }
  };

  const pickerValue =
    dateRange?.[0] && dateRange?.[1]
      ? [dayjs(dateRange[0]), dayjs(dateRange[1])]
      : null;

  const jumpDays = (days) => {
    const start = dayjs().startOf("day");
    setDateRange?.([start, start.add(days, "day")]);
  };

  return (
    <Spin spinning={loading}>
      <div className="cnr-bk-toolbar">
        <div className="cnr-bk-toolbar-group">
          <Segmented
            size="small"
            value={viewMode}
            onChange={handleModeChange}
            options={[
              {
                label: (
                  <span className="d-inline-flex align-items-center gap-1">
                    <FaStream size={9.5} /> Tape Chart
                  </span>
                ),
                value: "tape",
              },
              {
                label: (
                  <span className="d-inline-flex align-items-center gap-1">
                    <FaTable size={9.5} /> Rates &amp; Inventory
                  </span>
                ),
                value: "rates",
              },
              {
                label: (
                  <span className="d-inline-flex align-items-center gap-1">
                    <FaCalendarAlt size={9.5} /> Month
                  </span>
                ),
                value: "month",
              },
            ]}
          />

          {viewMode !== "month" && (
            <>
              <DatePicker.RangePicker
                size="small"
                allowClear={false}
                value={pickerValue}
                format="DD MMM YY"
                className="cnr-bk-range"
                onChange={(value) => {
                  if (value?.[0] && value?.[1]) setDateRange?.(value);
                }}
              />

              <div className="d-inline-flex align-items-center gap-1">
                <Button size="small" className="cnr-bk-chip-btn" onClick={() => jumpDays(20)}>
                  Today
                </Button>
                <Button size="small" className="cnr-bk-chip-btn" onClick={() => jumpDays(13)}>
                  14d
                </Button>
                <Button size="small" className="cnr-bk-chip-btn" onClick={() => jumpDays(29)}>
                  30d
                </Button>
              </div>
            </>
          )}

          <Input
            size="small"
            placeholder="Filter room..."
            prefix={<FiSearch size={12} color="#64748b" />}
            value={searchText}
            allowClear
            className="cnr-bk-search"
            onChange={(e) => setSearchText?.(e.target.value)}
          />
        </div>

        <div className="cnr-bk-toolbar-group">
          {categories.length >= 2 && (
            <Select
              size="small"
              value={categoryFilter}
              onChange={(val) => {
                setCategoryFilter(val);
                setRoomFilter("all");
              }}
              className="cnr-bk-select"
              style={{ width: 140 }}
              options={[
                { label: `All Types (${rooms.length})`, value: "all" },
                ...categories.map((c) => ({
                  label: `${c.label} (${c.count})`,
                  value: c.label,
                })),
              ]}
            />
          )}

          {rooms.length >= 2 && (
            <Select
              size="small"
              value={roomFilter}
              onChange={setRoomFilter}
              className="cnr-bk-select"
              style={{ width: 165 }}
              options={[
                { label: `All Rooms (${rooms.length})`, value: "all" },
                ...rooms
                  .filter(
                    (r) =>
                      categoryFilter === "all" ||
                      (r.categoryLabel || "Standard") === categoryFilter
                  )
                  .map((rm) => ({
                    label: rm.room_villa_name,
                    value: String(rm.id),
                  })),
              ]}
            />
          )}

          <Button
            size="small"
            className="cnr-bk-icon-btn"
            icon={<FiRefreshCcw size={12} />}
            title="Refresh"
            onClick={fetchData}
          />

          <Button
            size="small"
            type="primary"
            className="cnr-bk-primary-btn"
            icon={<FaCalendarPlus size={10.5} />}
            onClick={() => openBulkUpdate(null)}
            disabled={!visibleRooms.length}
          >
            Bulk Rates
          </Button>
        </div>
      </div>

      {legendBar}

      {visibleRooms.length === 0 ? (
        <NotFoundComman
          title="No Room Found !"
          description=""
          img="https://www.iconpacks.net/icons/2/free-sad-face-icon-2691-thumb.png"
        />
      ) : viewMode === "month" ? (
        <MonthCalendarView
          rooms={visibleRooms}
          bookings={data}
          overrideMap={overrideMap}
          accessToken={access_token}
          onSaved={fetchData}
          onMonthChange={(range) => setDateRange?.(range)}
        />
      ) : viewMode === "rates" ? (
        <RatesInventoryView
          rooms={visibleRooms}
          calenderList={calenderList}
          bookingsByRoom={bookingsByRoom}
          overrideMap={overrideMap}
          unitOverrideMap={unitOverrideMap}
          todayStr={todayStr}
          accessToken={access_token}
          onSaved={fetchData}
          onBulkRoom={(room) => openBulkUpdate(room)}
          onJumpToTape={handleJumpToTapeDate}
        />
      ) : (
        <TapeChartView
          rooms={visibleRooms}
          calenderList={calenderList}
          bookingsByRoom={bookingsByRoom}
          overrideMap={overrideMap}
          unitOverrideMap={unitOverrideMap}
          expandedRooms={expandedRooms}
          toggleExpandRoom={toggleExpandRoom}
          dragState={dragState}
          setDragState={setDragState}
          isDateInDrag={isDateInDrag}
          todayStr={todayStr}
          profile={profile}
          onBookingAction={handleViewBookingDetail}
          onQuickBook={handleCreateBooking}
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
