import React from "react";
import { Button, DatePicker, Input, Segmented } from "antd";
import dayjs from "dayjs";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";

export default function CheckInHeader({
  currentDate,
  setCurrentDate,
  search,
  setSearch,
  fetchData,
  filterKey,
  setFilterKey,
  counts = { all: 0, arrivals: 0, inHouse: 0, departures: 0 },
}) {
  const isToday = currentDate && dayjs(currentDate).isSame(dayjs(), "day");

  return (
    <div className="cnr-bk-toolbar">
      <div className="cnr-bk-toolbar-group">
        <Segmented
          size="small"
          value={filterKey}
          onChange={setFilterKey}
          options={[
            { label: `All (${counts.all})`, value: "all" },
            { label: `Arrivals (${counts.arrivals})`, value: "arrivals" },
            { label: `In-House (${counts.inHouse})`, value: "in_house" },
            { label: `Departures (${counts.departures})`, value: "departures" },
          ]}
        />
        <DatePicker
          allowClear={false}
          format="DD MMM YY"
          className="cnr-bk-date"
          value={currentDate}
          onChange={setCurrentDate}
        />
        {!isToday && (
          <Button
            size="small"
            className="cnr-bk-chip-btn"
            onClick={() => setCurrentDate(dayjs())}
          >
            Today
          </Button>
        )}
        <Input
          placeholder="Booking, Guest, Room, Unit..."
          prefix={<FiSearch size={12} color="#94a3b8" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          className="cnr-bk-search"
          style={{ width: 195 }}
        />
      </div>
      <Button
        size="small"
        className="cnr-bk-icon-btn"
        icon={<FiRefreshCcw size={12} />}
        title="Refresh"
        onClick={() => fetchData(currentDate, search)}
      />
    </div>
  );
}
