import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Spin, Tabs } from "antd";
import { FaBed, FaCalendarAlt, FaHome } from "react-icons/fa";
import { useSearchParams } from "react-router-dom";
import { get } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import {
  getVendorMenuFlags,
  resolveVendorCategory,
} from "../../utils/vendorAccess";
import EnquiryList from "../EnquiryList";
import EventEnquiries from "../EventEnquiries";

function isVillaEnquiryRow(row) {
  if (!row) return false;
  if (row.event_space_id !== null && row.event_space_id !== undefined && Number(row.event_space_id) > 0) {
    return false;
  }
  return true;
}

export default function EnquiriesHub() {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [searchParams, setSearchParams] = useSearchParams();
  const [liveCategory, setLiveCategory] = useState(null);
  const [loading, setLoading] = useState(false);

  const [roomRows, setRoomRows] = useState([]);
  const [roomSummary, setRoomSummary] = useState(null);
  const [allEvtRows, setAllEvtRows] = useState([]);

  const loadEnquiriesOnce = useCallback(async () => {
    if (!profile?.account_id || !access_token) return;
    try {
      setLoading(true);
      const headers = { Authorization: "Bearer " + access_token };
      // property-meta uses cache; enquiry endpoints fetch fresh once (no duplicate child fetch)
      const [metaRes, gRes, eRes] = await Promise.all([
        get(`/property-meta/${profile.account_id}`, headers).catch(() => null),
        get(`/enquiries-list/${profile.account_id}`, headers, { force: true, cacheTtl: 0 }).catch(() => null),
        get(`/event-enquiries/${profile.account_id}`, headers, { force: true, cacheTtl: 0 }).catch(() => null),
      ]);
      const cat =
        metaRes?.data?.account_category ??
        metaRes?.data?.account?.account_category ??
        null;
      if (cat !== null && cat !== undefined) {
        setLiveCategory(String(cat));
      }
      setRoomRows(Array.isArray(gRes?.data) ? gRes.data : []);
      if (gRes?.summary) setRoomSummary(gRes.summary);
      setAllEvtRows(Array.isArray(eRes?.data) ? eRes.data : []);
    } finally {
      setLoading(false);
    }
  }, [profile?.account_id, access_token]);

  useEffect(() => {
    loadEnquiriesOnce();
  }, [loadEnquiriesOnce]);

  const menuFlags = useMemo(
    () => getVendorMenuFlags(resolveVendorCategory(profile, liveCategory)),
    [profile, liveCategory]
  );

  const villaRows = useMemo(
    () => allEvtRows.filter((r) => isVillaEnquiryRow(r)),
    [allEvtRows]
  );
  const eventRows = useMemo(
    () => allEvtRows.filter((r) => !isVillaEnquiryRow(r)),
    [allEvtRows]
  );

  const roomNew = useMemo(
    () =>
      roomRows.filter(
        (r) => String(r.stage || r.status || "").toLowerCase() === "new"
      ).length,
    [roomRows]
  );
  const villaNew = useMemo(
    () =>
      villaRows.filter((r) => String(r.status || "").toLowerCase() === "new")
        .length,
    [villaRows]
  );
  const eventNew = useMemo(
    () =>
      eventRows.filter((r) => String(r.status || "").toLowerCase() === "new")
        .length,
    [eventRows]
  );

  const dotStyle = {
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "#dc2626",
    display: "inline-block",
    flexShrink: 0,
  };

  const replaceSubset = (subsetRows, subsetIsVilla) => {
    setAllEvtRows((prev) => {
      const keep = prev.filter((r) => isVillaEnquiryRow(r) !== subsetIsVilla);
      return [...keep, ...subsetRows].sort((a, b) => Number(b.id) - Number(a.id));
    });
  };

  // Build ONLY tabs that belong to this vendor's property category (or already hold rows)
  const tabs = useMemo(() => {
    const out = [];
    const showRoomTab = menuFlags.showRooms || roomRows.length > 0;
    const showVillaTab = menuFlags.showVillas || villaRows.length > 0;
    const showEventTab = menuFlags.showEvents || eventRows.length > 0;

    if (showRoomTab) {
      out.push({
        key: "rooms",
        label: (
          <span className="d-inline-flex align-items-center gap-2">
            <FaBed size={12} />
            <span>
              {menuFlags.isVillaOnly
                ? `Stay Enquiries (${roomRows.length})`
                : `Room Enquiries (${roomRows.length})`}
            </span>
            {roomNew > 0 && <span style={dotStyle} />}
          </span>
        ),
        children: (
          <div style={{ margin: "-10px -12px 0" }}>
            <EnquiryList
              initialRows={roomRows}
              initialSummary={roomSummary}
              skipInitialFetch
              onDataChange={(rows, summary) => {
                setRoomRows(rows);
                if (summary) setRoomSummary(summary);
              }}
            />
          </div>
        ),
      });
    }

    if (showVillaTab) {
      out.push({
        key: "villa",
        label: (
          <span className="d-inline-flex align-items-center gap-2">
            <FaHome size={12} />
            <span>Villa Enquiries ({villaRows.length})</span>
            {villaNew > 0 && <span style={dotStyle} />}
          </span>
        ),
        children: (
          <EventEnquiries
            embedded
            mode="villa"
            isVillaOnly
            initialRows={villaRows}
            skipInitialFetch
            onRowsChange={(rows) => replaceSubset(rows, true)}
            onRefreshRequest={loadEnquiriesOnce}
          />
        ),
      });
    }

    if (showEventTab) {
      out.push({
        key: "events",
        label: (
          <span className="d-inline-flex align-items-center gap-2">
            <FaCalendarAlt size={12} />
            <span>Event Enquiries ({eventRows.length})</span>
            {eventNew > 0 && <span style={dotStyle} />}
          </span>
        ),
        children: (
          <EventEnquiries
            embedded
            mode="event"
            initialRows={eventRows}
            skipInitialFetch
            onRowsChange={(rows) => replaceSubset(rows, false)}
            onRefreshRequest={loadEnquiriesOnce}
          />
        ),
      });
    }

    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    menuFlags.showRooms,
    menuFlags.showVillas,
    menuFlags.showEvents,
    menuFlags.isVillaOnly,
    roomRows,
    roomSummary,
    roomNew,
    villaRows,
    villaNew,
    eventRows,
    eventNew,
    loadEnquiriesOnce,
  ]);

  const rawTab = searchParams.get("tab");
  const normalizedTab = rawTab === "general" ? "rooms" : rawTab;
  const activeTab =
    tabs.find((t) => t.key === normalizedTab)?.key ||
    (menuFlags.isVillaOnly && tabs.find((t) => t.key === "villa")
      ? "villa"
      : tabs[0]?.key || "rooms");

  const handleTabChange = (nextKey) => {
    const next = new URLSearchParams();
    next.set("tab", nextKey);
    setSearchParams(next, { replace: true });
  };

  if (tabs.length === 1) {
    const single = tabs[0];
    return (
      <div className="cnr-page">
        <Spin spinning={loading}>
          <div
            className="d-flex align-items-center gap-2 mb-2 pb-2"
            style={{ borderBottom: "1px solid #ece6de", fontWeight: 700, fontSize: 15, color: "#16284c" }}
          >
            {single.label}
          </div>
          {single.children}
        </Spin>
      </div>
    );
  }

  return (
    <div className="cnr-page">
      <Spin spinning={loading && roomRows.length === 0 && allEvtRows.length === 0}>
        <Tabs
          className="cnr-compact-tabs"
          activeKey={activeTab}
          onChange={handleTabChange}
          items={tabs}
        />
      </Spin>
    </div>
  );
}
