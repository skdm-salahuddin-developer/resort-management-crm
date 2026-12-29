import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Empty,
  Popconfirm,
  Spin,
  Switch,
  Table,
  Tag,
  message,
} from "antd";
import {
  FaEdit,
  FaImages,
  FaPlus,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import { del, get, put } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import { FILTER_KEY_OPTIONS } from "./components/eventSpaceConstants";
import EventSpaceDrawer from "./components/EventSpaceDrawer";
import fallbackImg from "../../assets/6321602.jpg";

export default function EventSpaces({
  embedded = false,
  singleProperty = false,
  spaceGroup = "all",
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [spaces, setSpaces] = useState([]);
  const [properties, setProperties] = useState([]);
  const [coupons, setCoupons] = useState([]);

  const [selectedFilter, setSelectedFilter] = useState("all");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState(null);

  const fetchAll = async (force = false) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const res = await get(
        `/event-spaces/${profile.account_id}`,
        { Authorization: "Bearer " + access_token },
        { force }
      );
      const payload = res?.data || {};
      setSpaces(Array.isArray(payload.spaces) ? payload.spaces : []);
      setProperties(Array.isArray(payload.properties) ? payload.properties : []);
      setCoupons(Array.isArray(payload.coupons) ? payload.coupons : []);
    } catch {
      message.error("Could not load event spaces");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line
  }, [profile?.account_id]);

  const isSingleProperty = singleProperty || properties.length <= 1;

  const groupSpaces = useMemo(() => {
    if (spaceGroup === "business") {
      return spaces.filter(
        (s) => Array.isArray(s.filterKeys) && s.filterKeys.includes("corporate")
      );
    }
    if (spaceGroup === "events") {
      return spaces.filter((s) => {
        const keys = Array.isArray(s.filterKeys) ? s.filterKeys : [];
        return keys.length === 0 || keys.some((k) => k !== "corporate");
      });
    }
    return spaces;
  }, [spaces, spaceGroup]);

  const filterOptions = useMemo(() => {
    if (spaceGroup === "business") return [];
    if (spaceGroup === "events") {
      return FILTER_KEY_OPTIONS.filter((opt) => opt.value !== "corporate");
    }
    return FILTER_KEY_OPTIONS;
  }, [spaceGroup]);

  const filteredSpaces = useMemo(() => {
    if (spaceGroup === "business" || selectedFilter === "all") return groupSpaces;
    return groupSpaces.filter(
      (s) => Array.isArray(s.filterKeys) && s.filterKeys.includes(selectedFilter)
    );
  }, [groupSpaces, selectedFilter, spaceGroup]);

  const handleToggle = async (record) => {
    try {
      await put(
        `/event-spaces/${record.id}/toggle`,
        {},
        { Authorization: "Bearer " + access_token }
      );
      setSpaces((prev) =>
        prev.map((item) =>
          item.id === record.id ? { ...item, is_active: !item.is_active } : item
        )
      );
    } catch {
      message.error("Could not update status");
    }
  };

  const handleDelete = async (id) => {
    try {
      await del(`/event-spaces/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Event space deleted");
      setSpaces((prev) => prev.filter((item) => item.id !== id));
    } catch {
      message.error("Could not delete event space");
    }
  };

  const columns = [
    {
      title: spaceGroup === "business" ? "Conference / Meeting Space" : "Event Space",
      key: "name",
      render: (_, row) => (
        <div className="d-flex align-items-center gap-2">
          <img
            src={row.image || fallbackImg}
            alt={row.name}
            style={{
              width: 58,
              height: 42,
              borderRadius: 6,
              objectFit: "cover",
              border: "1px solid #e2e8f0",
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
              {row.name}
            </div>
            <div style={{ fontSize: 11.5, color: "#64748b" }}>
              {row.setting}
            </div>
          </div>
        </div>
      ),
    },
    ...(!isSingleProperty
      ? [
          {
            title: "Linked Property",
            key: "property",
            render: (_, row) => (
              <div>
                <div style={{ fontWeight: 600, fontSize: 12.5, color: "#334155" }}>
                  {row.property_title || `Property #${row.room_id}`}
                </div>
                {row.property_city && (
                  <div style={{ fontSize: 11, color: "#64748b" }}>
                    {row.property_city}
                  </div>
                )}
              </div>
            ),
          },
        ]
      : []),
    {
      title: "Area & Capacity",
      key: "capacity",
      width: 155,
      render: (_, row) => (
        <div style={{ fontSize: 12, color: "#334155" }}>
          <div style={{ fontWeight: 600 }}>
            {Number(row.areaSqft || 0).toLocaleString("en-IN")} sq. ft.
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            Up to {row.maxGuests} guests
          </div>
        </div>
      ),
    },
    {
      title: "Occasions",
      key: "events",
      render: (_, row) => (
        <div className="d-flex flex-wrap gap-1">
          {(row.events || []).slice(0, 3).map((ev) => (
            <Tag key={ev} style={{ margin: 0, fontSize: 11 }}>
              {ev}
            </Tag>
          ))}
          {(row.events || []).length > 3 && (
            <Tag style={{ margin: 0, fontSize: 11 }}>
              +{(row.events || []).length - 3}
            </Tag>
          )}
        </div>
      ),
    },
    {
      title: "Slots",
      key: "slots",
      width: 70,
      align: "center",
      render: (_, row) => (
        <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
          {(row.slots || []).length}
        </Tag>
      ),
    },
    {
      title: "Photos",
      key: "photos",
      width: 82,
      align: "center",
      render: (_, row) => (
        <span
          className="d-inline-flex align-items-center gap-1"
          style={{ fontSize: 12, color: "#475569", fontWeight: 600 }}
        >
          <FaImages size={12} color="#13478a" /> {row.images_count || 0}
        </span>
      ),
    },
    {
      title: "Active",
      key: "active",
      width: 76,
      align: "center",
      render: (_, row) => (
        <Switch
          size="small"
          checked={Boolean(row.is_active)}
          onChange={() => handleToggle(row)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 96,
      render: (_, row) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => {
              setEditingSpace(row);
              setDrawerOpen(true);
            }}
          />
          <Popconfirm
            title="Delete this event space and its photos?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(row.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className={embedded ? "cnr-modern-form" : "cnr-page cnr-modern-form"}>
      <Spin spinning={loading}>
        {/* Single Clean Row */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          {spaceGroup === "business" ? (
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "#16284c" }}>
              {filteredSpaces.length}{" "}
              {filteredSpaces.length === 1 ? "Business Space" : "Business Spaces"}
            </div>
          ) : (
            <div className="d-flex flex-wrap align-items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedFilter("all")}
                className="border rounded-2 px-3 py-1"
                style={{
                  borderColor: selectedFilter === "all" ? "#16284c" : "#e2e8f0",
                  background: selectedFilter === "all" ? "#16284c" : "#ffffff",
                  color: selectedFilter === "all" ? "#ffffff" : "#334155",
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                All ({groupSpaces.length})
              </button>
              {filterOptions.map((opt) => {
                const active = selectedFilter === opt.value;
                const cnt = groupSpaces.filter((s) =>
                  (s.filterKeys || []).includes(opt.value)
                ).length;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedFilter(opt.value)}
                    className="border rounded-2 px-3 py-1"
                    style={{
                      borderColor: active ? "#16284c" : "#e2e8f0",
                      background: active ? "#16284c" : "#ffffff",
                      color: active ? "#ffffff" : "#334155",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {opt.label} ({cnt})
                  </button>
                );
              })}
            </div>
          )}

          <div className="d-flex align-items-center gap-2">
            <Button
              size="small"
              icon={<FaSyncAlt size={11} />}
              onClick={() => fetchAll(true)}
            />
            <Button
              type="primary"
              icon={<FaPlus size={10} />}
              onClick={() => {
                setEditingSpace(null);
                setDrawerOpen(true);
              }}
              style={{
                background: "#16284c",
                borderColor: "#16284c",
                fontWeight: 600,
              }}
            >
              {spaceGroup === "business" ? "Add Business Space" : "Add Event Space"}
            </Button>
          </div>
        </div>

        {/* List-wise Table */}
        <div className="cnr-table-card">
          {filteredSpaces.length === 0 ? (
            <div className="py-5">
              <Empty description="No event spaces found for this filter" />
            </div>
          ) : (
            <Table
              rowKey="id"
              size="middle"
              columns={columns}
              dataSource={filteredSpaces}
              scroll={{ x: 960 }}
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                pageSizeOptions: ["10", "20", "50"],
              }}
            />
          )}
        </div>
      </Spin>

      <EventSpaceDrawer
        open={drawerOpen}
        space={editingSpace}
        defaultRoomId={properties[0]?.id}
        defaultFilterKeys={spaceGroup === "business" ? ["corporate"] : ["wedding"]}
        defaultSetting={spaceGroup === "business" ? "Indoor Boardroom" : "Outdoor Lawn"}
        properties={properties}
        coupons={coupons}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => fetchAll(true)}
      />
    </div>
  );
}
