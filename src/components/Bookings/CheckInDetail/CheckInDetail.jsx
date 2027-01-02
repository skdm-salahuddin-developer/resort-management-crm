import React, { useCallback, useEffect, useMemo, useState } from "react";
import CheckIn from "./CheckIn";
import CheckInHeader from "./CheckInHeader";
import dayjs from "dayjs";
import { message, Spin } from "antd";
import { get } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import moment from "moment";

const normStatus = (s) => {
  const v = String(s || "").toLowerCase().trim();
  if (v === "check in") return "check-in";
  if (v === "check out") return "check-out";
  return v || "booked";
};

export default function CheckInDetail() {
  const [currentDate, setCurrentDate] = useState(dayjs());
  const [data, setData] = useState([]);
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [search, setSearch] = useState("");
  const [filterKey, setFilterKey] = useState("all");
  const [loading, setLoading] = useState(false);

  const selectedDate = moment(new Date(currentDate)).format("YYYY-MM-DD");

  const fetchData = useCallback(
    async (date, q) => {
      if (!access_token || !profile?.account_id) return;
      try {
        setLoading(true);
        const header = { Authorization: "Bearer " + access_token };
        const trimmed = String(q || "").trim();
        const resp = await get(
          `/booking-rooms/${moment(new Date(date)).format("YYYY-MM-DD")}/${
            profile.account_id
          }${trimmed ? "/" + encodeURIComponent(trimmed) : ""}`,
          header,
          { force: true, cacheTtl: 0 }
        );
        setData(Array.isArray(resp?.data) ? resp.data : []);
      } catch (error) {
        console.error(error);
        message.error("Unable to fetch front-desk list");
      } finally {
        setLoading(false);
      }
    },
    [access_token, profile?.account_id]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData(currentDate, search);
    }, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [currentDate, search, fetchData]);

  const counts = useMemo(() => {
    let arrivals = 0;
    let inHouse = 0;
    let departures = 0;
    data.forEach((row) => {
      const st = normStatus(row.status);
      const co = row.to ? moment(row.to).format("YYYY-MM-DD") : "";
      if (st === "booked") arrivals += 1;
      if (st === "check-in") inHouse += 1;
      if (co === selectedDate) departures += 1;
    });
    return { all: data.length, arrivals, inHouse, departures };
  }, [data, selectedDate]);

  return (
    <div>
      <CheckInHeader
        currentDate={currentDate}
        setCurrentDate={setCurrentDate}
        search={search}
        setSearch={setSearch}
        fetchData={fetchData}
        filterKey={filterKey}
        setFilterKey={setFilterKey}
        counts={counts}
      />
      <div className="cnr-bk-legend-bar">
        <span className="cnr-bk-legend-txt">
          Showing <strong>{moment(selectedDate).format("DD MMM YYYY")}</strong>
        </span>
        <div className="d-flex flex-wrap align-items-center gap-2 cnr-bk-stats">
          <span>
            Arrivals <strong>{counts.arrivals}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            In-House <strong>{counts.inHouse}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Departures <strong>{counts.departures}</strong>
          </span>
        </div>
      </div>
      <Spin spinning={loading}>
        <CheckIn
          data={data}
          filterKey={filterKey}
          selectedDate={selectedDate}
          setLoading={setLoading}
          onRefresh={() => fetchData(currentDate, search)}
        />
      </Spin>
    </div>
  );
}
