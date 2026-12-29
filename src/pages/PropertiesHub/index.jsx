import React from "react";
import { Tabs } from "antd";
import { FaBriefcase, FaCalendarAlt } from "react-icons/fa";
import { MdBedroomParent } from "react-icons/md";
import { useSearchParams } from "react-router-dom";
import RoomCategories from "../RoomCategories";
import EventSpaces from "../EventSpaces";

function normalizeTab(raw) {
  if (raw === "events" || raw === "event-spaces") return "events";
  if (raw === "business" || raw === "corporate") return "business";
  return "rooms";
}

export default function PropertiesHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = normalizeTab(searchParams.get("tab"));

  const handleTabChange = (nextKey) => {
    const next = new URLSearchParams();
    if (nextKey !== "rooms") {
      next.set("tab", nextKey);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="cnr-page">
      <Tabs
        className="cnr-compact-tabs"
        activeKey={activeTab}
        onChange={handleTabChange}
        destroyInactiveTabPane={false}
        items={[
          {
            key: "rooms",
            label: (
              <span className="d-inline-flex align-items-center gap-2">
                <MdBedroomParent size={14} /> Rooms &amp; Villas
              </span>
            ),
            children: <RoomCategories embedded singleProperty />,
          },
          {
            key: "events",
            label: (
              <span className="d-inline-flex align-items-center gap-2">
                <FaCalendarAlt size={12} /> Events &amp; Weddings
              </span>
            ),
            children: <EventSpaces embedded singleProperty spaceGroup="events" />,
          },
          {
            key: "business",
            label: (
              <span className="d-inline-flex align-items-center gap-2">
                <FaBriefcase size={12} /> Business &amp; Conference
              </span>
            ),
            children: <EventSpaces embedded singleProperty spaceGroup="business" />,
          },
        ]}
      />
    </div>
  );
}
