import React from "react";
import dayjs from "dayjs";
import { getOccupancySummary } from "./calendarPricing";

export default function OccupancySummaryRow({
  rooms,
  bookingsByRoom,
  overrideMap,
  unitOverrideMap = null,
  calenderList,
  roomColW,
  dayColW,
  todayStr,
}) {
  return (
    <tr className="cnr-pms-occ-row">
      <td
        className="cnr-pms-occ-label"
        style={{ width: roomColW, minWidth: roomColW }}
      >
        Occupancy
      </td>
      {calenderList.map((dateStr) => {
        const snap = getOccupancySummary(rooms, bookingsByRoom, overrideMap, dateStr, unitOverrideMap);
        const dow = dayjs(dateStr).day();
        const isWeekend = dow === 0 || dow === 5 || dow === 6;
        const isToday = dateStr === todayStr;
        const pctColor =
          snap.occupancyPct >= 85
            ? "#b91c1c"
            : snap.occupancyPct >= 40
            ? "#13478a"
            : "#15803d";

        return (
          <td
            key={dateStr}
            className={`cnr-pms-occ-cell${isToday ? " is-today" : isWeekend ? " is-weekend" : ""}`}
            style={{ width: dayColW, minWidth: dayColW }}
            title={`${snap.bookedUnits} booked · ${snap.blockedUnits} blocked · ${snap.availableUnits} open of ${snap.totalUnits}`}
          >
            <div style={{ fontWeight: 700, fontSize: 10.5, color: pctColor, lineHeight: 1.15 }}>
              {snap.occupancyPct}%
            </div>
            <div style={{ fontSize: 9.5, color: "#64748b", lineHeight: 1.15 }}>
              {snap.availableUnits} left
            </div>
          </td>
        );
      })}
    </tr>
  );
}
