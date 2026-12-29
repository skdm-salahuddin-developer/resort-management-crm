import React from "react";
import { Button, Empty, Table, Tag } from "antd";
import {
  FaExternalLinkAlt,
  FaHome,
  FaMapMarkerAlt,
  FaSlidersH,
} from "react-icons/fa";
import fallbackImg from "../../../assets/6321602.jpg";

export default function VillasListView({
  villas = [],
  packages = [],
  experiences = [],
  sections = [],
  onManage,
  onPreview,
}) {
  const getVillaCounts = (roomId) => {
    const rid = Number(roomId);
    const villaPkgs = packages.filter((p) => Number(p.room_id) === rid);
    const knowMore = villaPkgs.reduce(
      (sum, p) => sum + (Array.isArray(p.spec_groups) ? p.spec_groups.length : 0),
      0
    );
    const exps = experiences.filter((e) => Number(e.room_id) === rid).length;
    const villaSecs = sections.filter((s) => Number(s.room_id) === rid);
    const facCount =
      (
        villaSecs.find((s) =>
          String(s?.title || "").toLowerCase().includes("facilit")
        ) || villaSecs[0]
      )?.items?.length || 0;
    return { pkgs: villaPkgs.length, knowMore, exps, facCount };
  };

  const columns = [
    {
      title: "Villa",
      key: "villa",
      width: "36%",
      render: (_, v) => {
        const displayName = v.room_villa_name || v.name || "Untitled Villa";
        const guestCap =
          Number(v.max_guests_per_room || 0) > 0
            ? `Up to ${v.max_guests_per_room} guests`
            : Number(v.adult_space || 0) > 0
            ? `${v.adult_space} Adult${Number(v.adult_space) === 1 ? "" : "s"}${
                Number(v.child_space || 0) > 0
                  ? `, ${v.child_space} Child${Number(v.child_space) === 1 ? "" : "ren"}`
                  : ""
              }`
            : "";
        const specLine = [v.bhk_type, guestCap].filter(Boolean).join(" · ");

        return (
          <div className="d-flex align-items-center gap-2.5" style={{ minWidth: 0 }}>
            <img
              src={v.image || fallbackImg}
              alt=""
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackImg;
              }}
              style={{
                width: 66,
                height: 48,
                borderRadius: 6,
                objectFit: "cover",
                border: "1px solid #e2e8f0",
                flexShrink: 0,
                display: "block",
              }}
            />
            <div style={{ minWidth: 0, lineHeight: 1.3 }}>
              <div
                title={displayName}
                className="text-truncate"
                style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}
              >
                {displayName}
              </div>
              <div
                className="d-flex flex-wrap align-items-center gap-1"
                style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}
              >
                <span className="d-inline-flex align-items-center gap-1">
                  <FaMapMarkerAlt size={10} color="#13478a" />
                  {[v.city, v.state].filter(Boolean).join(", ") || "India"}
                </span>
                {specLine && (
                  <>
                    <span style={{ color: "#cbd5e1" }}>&bull;</span>
                    <span style={{ color: "#475569", fontWeight: 500 }}>{specLine}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Starting Rate",
      key: "price",
      width: "14%",
      render: (_, v) => (
        <div style={{ lineHeight: 1.2 }}>
          <strong style={{ fontSize: 13, color: "#16284c" }}>
            ₹{Number(v.starting_price || v.price || 0).toLocaleString("en-IN")}
          </strong>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>per night</div>
        </div>
      ),
    },
    {
      title: "Content (Click to open)",
      key: "content",
      width: "26%",
      render: (_, v) => {
        const c = getVillaCounts(v.id);
        const jumpBtn = (label, count, tabKey) => (
          <button
            type="button"
            onClick={() => onManage?.(v, tabKey)}
            style={{
              border: "none",
              background: "transparent",
              padding: "1px 3px",
              cursor: "pointer",
              fontSize: 11.5,
              color: "#475569",
              borderRadius: 3,
            }}
            title={`Open ${label} for ${v.room_villa_name || v.name}`}
          >
            <strong style={{ color: "#13478a", textDecoration: "underline", textUnderlineOffset: 2 }}>
              {count}
            </strong>{" "}
            {label}
          </button>
        );
        return (
          <div className="d-flex flex-wrap align-items-center gap-1">
            {jumpBtn("Packages", c.pkgs, "packages")}
            <span style={{ color: "#cbd5e1" }}>&bull;</span>
            {jumpBtn("Know More", c.knowMore, "know-more")}
            <span style={{ color: "#cbd5e1" }}>&bull;</span>
            {jumpBtn("Experiences", c.exps, "experiences")}
            <span style={{ color: "#cbd5e1" }}>&bull;</span>
            {jumpBtn("Facilities", c.facCount, "facilities")}
          </div>
        );
      },
    },
    {
      title: "Status",
      key: "status",
      width: "10%",
      align: "center",
      render: (_, v) => (
        <Tag
          color={Number(v.status ?? 1) === 1 ? "green" : "default"}
          style={{ margin: 0, fontWeight: 600 }}
        >
          {Number(v.status ?? 1) === 1 ? "Active" : "Hidden"}
        </Tag>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: "14%",
      align: "right",
      render: (_, v) => (
        <div className="d-inline-flex align-items-center gap-1.5">
          <Button
            size="small"
            icon={<FaExternalLinkAlt size={10} />}
            onClick={() => onPreview?.(v)}
            title="Preview villa page"
          />
          <Button
            size="small"
            type="primary"
            icon={<FaSlidersH size={10} />}
            onClick={() => onManage?.(v)}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
            }}
          >
            Manage
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2"
        style={{ borderBottom: "1px solid #ece6de" }}
      >
        <div className="d-flex align-items-center gap-2">
          <FaHome size={16} color="#13478a" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: "#16284c", lineHeight: 1.2 }}>
              My Villas ({villas.length})
            </div>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>
              Select a villa to manage its packages, Know More details, experiences, and facilities.
            </div>
          </div>
        </div>
      </div>

      <div className="cnr-table-card">
        {villas.length === 0 ? (
          <div className="py-5">
            <Empty description="No villas listed under this account yet." />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={villas}
            pagination={villas.length > 10 ? { pageSize: 10, showSizeChanger: true } : false}
          />
        )}
      </div>
    </div>
  );
}
