import React, { useEffect, useMemo, useState } from "react";
import { Tabs } from "antd";
import { FaCalendarAlt, FaEnvelope, FaHome } from "react-icons/fa";
import { useSearchParams } from "react-router-dom";
import { get } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import {
  getVendorMenuFlags,
  resolveVendorCategory,
} from "../../utils/vendorAccess";
import EnquiryList from "../EnquiryList";
import EventEnquiries from "../EventEnquiries";

export default function EnquiriesHub() {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [searchParams, setSearchParams] = useSearchParams();
  const [liveCategory, setLiveCategory] = useState(null);

  const [counts, setCounts] = useState({
    generalTotal: 0,
    generalNew: 0,
    eventsTotal: 0,
    eventsNew: 0,
  });

  const menuFlags = useMemo(
    () => getVendorMenuFlags(resolveVendorCategory(profile, liveCategory)),
    [profile, liveCategory]
  );
  const isVillaOnly = menuFlags.isVillaOnly;

  useEffect(() => {
    if (!profile?.account_id || !access_token) return;
    let active = true;
    const headers = { Authorization: "Bearer " + access_token };
    Promise.all([
      get(`/property-meta/${profile.account_id}`, headers).catch(() => null),
      get(`/enquiries-list/${profile.account_id}`, headers, { force: true }).catch(() => null),
      get(`/event-enquiries/${profile.account_id}`, headers, { force: true }).catch(() => null),
    ]).then(([metaRes, gRes, eRes]) => {
      if (!active) return;
      const cat =
        metaRes?.data?.account_category ??
        metaRes?.data?.account?.account_category ??
        null;
      if (cat !== null && cat !== undefined) {
        setLiveCategory(String(cat));
      }
      const gList = Array.isArray(gRes?.data) ? gRes.data : [];
      const eList = Array.isArray(eRes?.data) ? eRes.data : [];
      setCounts({
        generalTotal: gList.length,
        generalNew: gList.filter(
          (r) => String(r.stage || r.status || "").toLowerCase() === "new"
        ).length,
        eventsTotal: eList.length,
        eventsNew: eList.filter(
          (r) => String(r.status || "").toLowerCase() === "new"
        ).length,
      });
    });
    return () => {
      active = false;
    };
  }, [profile?.account_id, access_token, searchParams]);

  const rawTab = searchParams.get("tab");
  const activeTab = isVillaOnly
    ? rawTab === "general" && counts.generalTotal > 0
      ? "general"
      : "events"
    : rawTab === "events"
    ? "events"
    : "general";

  const handleTabChange = (nextKey) => {
    const next = new URLSearchParams();
    if (isVillaOnly) {
      if (nextKey === "general") next.set("tab", "general");
    } else if (nextKey === "events") {
      next.set("tab", "events");
    }
    setSearchParams(next, { replace: true });
  };

  const dotStyle = {
    width: 7,
    height: 7,
    borderRadius: "50%",
    background: "#dc2626",
    display: "inline-block",
    flexShrink: 0,
  };

  // Villa-only vendors see ONLY Villa Enquiries (plus Stay Enquiries tab only if general stay enquiries exist)
  if (isVillaOnly && counts.generalTotal === 0) {
    return (
      <div className="cnr-page">
        <div
          className="d-flex align-items-center gap-2 mb-2 pb-2"
          style={{ borderBottom: "1px solid #ece6de" }}
        >
          <FaHome size={14} color="#13478a" />
          <span style={{ fontWeight: 700, fontSize: 15, color: "#16284c" }}>
            Villa Enquiries ({counts.eventsTotal})
          </span>
          {counts.eventsNew > 0 && <span style={dotStyle} />}
        </div>
        <EventEnquiries embedded isVillaOnly />
      </div>
    );
  }

  const villaTab = {
    key: "events",
    label: (
      <span className="d-inline-flex align-items-center gap-2">
        {isVillaOnly ? <FaHome size={12} /> : <FaCalendarAlt size={12} />}
        <span>
          {isVillaOnly
            ? `Villa Enquiries (${counts.eventsTotal})`
            : `Villa & Event Enquiries (${counts.eventsTotal})`}
        </span>
        {counts.eventsNew > 0 && <span style={dotStyle} />}
      </span>
    ),
    children: <EventEnquiries embedded isVillaOnly={isVillaOnly} />,
  };

  const generalTab = {
    key: "general",
    label: (
      <span className="d-inline-flex align-items-center gap-2">
        <FaEnvelope size={12} />
        <span>
          {isVillaOnly
            ? `Stay Enquiries (${counts.generalTotal})`
            : `General Enquiries (${counts.generalTotal})`}
        </span>
        {counts.generalNew > 0 && <span style={dotStyle} />}
      </span>
    ),
    children: (
      <div style={{ margin: "-10px -12px 0" }}>
        <EnquiryList />
      </div>
    ),
  };

  return (
    <div className="cnr-page">
      <Tabs
        className="cnr-compact-tabs"
        activeKey={activeTab}
        onChange={handleTabChange}
        items={isVillaOnly ? [villaTab, generalTab] : [generalTab, villaTab]}
      />
    </div>
  );
}
