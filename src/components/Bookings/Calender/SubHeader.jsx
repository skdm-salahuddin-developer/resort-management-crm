import React, { useMemo } from "react";
import { Badge } from "antd";
import dayjs from "dayjs";

export default function SubHeader({ bookings = [] }) {
  const todayStr = useMemo(() => dayjs().format("YYYY-MM-DD"), []);

  const todayStats = useMemo(() => {
    let arrivals = 0;
    let inHouse = 0;
    let departures = 0;
    const seenArr = new Set();
    const seenIn = new Set();
    const seenDep = new Set();

    for (const b of bookings || []) {
      const st = String(b.status || "").toLowerCase();
      if (st === "cancel") continue;
      const key = `${b.booking_id}-${b.room_no || b.room_id || ""}`;
      const ci = b.from ? dayjs(b.from).format("YYYY-MM-DD") : "";
      const co = b.to ? dayjs(b.to).format("YYYY-MM-DD") : "";

      if (ci === todayStr && st === "booked" && !seenArr.has(key)) {
        seenArr.add(key);
        arrivals += 1;
      }
      if ((st === "check in" || st === "check-in") && !seenIn.has(key)) {
        seenIn.add(key);
        inHouse += 1;
      }
      if (co === todayStr && st !== "check out" && st !== "check-out" && !seenDep.has(key)) {
        seenDep.add(key);
        departures += 1;
      }
    }
    return { arrivals, inHouse, departures };
  }, [bookings, todayStr]);

  return (
    <div className="cnr-bk-legend-bar">
      <div className="d-flex flex-wrap align-items-center gap-3">
        <Badge color="#22c55e" text={<span className="cnr-bk-legend-txt">Free</span>} />
        <Badge color="#0891b2" text={<span className="cnr-bk-legend-txt">Reserved</span>} />
        <Badge color="#15803d" text={<span className="cnr-bk-legend-txt">Occupied</span>} />
        <Badge color="#ef4444" text={<span className="cnr-bk-legend-txt">Stop Sell</span>} />
        <Badge color="#f59e0b" text={<span className="cnr-bk-legend-txt">Maint.</span>} />
        <Badge color="#d97706" text={<span className="cnr-bk-legend-txt">Checked Out</span>} />
      </div>

      <div className="d-flex flex-wrap align-items-center gap-2 cnr-bk-stats">
        <span>
          Arrivals <strong>{todayStats.arrivals}</strong>
        </span>
        <span className="cnr-bk-dot">&bull;</span>
        <span>
          In-House <strong>{todayStats.inHouse}</strong>
        </span>
        <span className="cnr-bk-dot">&bull;</span>
        <span>
          Departures <strong>{todayStats.departures}</strong>
        </span>
      </div>
    </div>
  );
}
