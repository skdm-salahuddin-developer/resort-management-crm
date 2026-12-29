import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Dropdown,
  Empty,
  Input,
  Popconfirm,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import { FaEye, FaSearch, FaSyncAlt, FaTrash } from "react-icons/fa";
import moment from "moment";
import { del, get, put } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import { ENQUIRY_STATUS_META } from "../EventSpaces/components/eventSpaceConstants";
import ContactIcons from "../../components/Common/ContactIcons";
import EnquiryDetailModal from "./modals/EnquiryDetailModal";

export default function EventEnquiries({
  embedded = false,
  mode = "all",
  isVillaOnly = false,
  initialRows = null,
  skipInitialFetch = false,
  onRowsChange = null,
  onRefreshRequest = null,
}) {
  const isVillaView = mode === "villa" || isVillaOnly;
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [enquiries, setEnquiries] = useState(() =>
    Array.isArray(initialRows) ? initialRows : []
  );
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [activeEnquiry, setActiveEnquiry] = useState(null);

  useEffect(() => {
    if (Array.isArray(initialRows)) {
      setEnquiries(initialRows);
    }
  }, [initialRows]);

  const fetchAll = async (force = false) => {
    if (skipInitialFetch && onRefreshRequest && force) {
      onRefreshRequest();
      return;
    }
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const res = await get(
        `/event-enquiries/${profile.account_id}`,
        { Authorization: "Bearer " + access_token },
        { force }
      );
      const rows = Array.isArray(res?.data) ? res.data : [];
      const filteredByMode =
        mode === "villa"
          ? rows.filter((r) => !(Number(r.event_space_id || 0) > 0))
          : mode === "event"
          ? rows.filter((r) => Number(r.event_space_id || 0) > 0)
          : rows;
      setEnquiries(filteredByMode);
      onRowsChange?.(filteredByMode);
    } catch {
      message.error("Could not load enquiries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (skipInitialFetch) return;
    fetchAll();
    // eslint-disable-next-line
  }, [profile?.account_id]);

  const filtered = useMemo(() => {
    return enquiries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      const q = searchText.trim().toLowerCase();
      if (q) {
        const hay = `${item.name} ${item.phone} ${item.email || ""} ${item.event_type} ${item.property_title || ""} ${item.space_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, statusFilter, searchText]);

  const handleStatusChange = async (id, status) => {
    try {
      await put(
        `/event-enquiries/${id}`,
        { status },
        { Authorization: "Bearer " + access_token }
      );
      setEnquiries((prev) => {
        const next = prev.map((row) => (row.id === id ? { ...row, status } : row));
        onRowsChange?.(next);
        return next;
      });
      setActiveEnquiry((prev) =>
        prev && prev.id === id ? { ...prev, status } : prev
      );
      message.success("Status updated");
    } catch {
      message.error("Could not update status");
    }
  };

  const handleDelete = async (id) => {
    try {
      await del(`/event-enquiries/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      setEnquiries((prev) => {
        const next = prev.filter((row) => row.id !== id);
        onRowsChange?.(next);
        return next;
      });
      message.success("Enquiry deleted");
    } catch {
      message.error("Could not delete enquiry");
    }
  };

  const columns = [
    {
      title: "Guest & Received",
      key: "contact",
      render: (_, row) => (
        <div style={{ lineHeight: 1.35 }}>
          <div className="d-flex align-items-center flex-wrap gap-1">
            <span style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
              {row.name}
            </span>
            <ContactIcons phone={row.phone} email={row.email} />
          </div>
          {row.created_at && (
            <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
              {moment(row.created_at).format("DD MMM YYYY, h:mm A")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: isVillaView ? "Villa & Package" : "Venue & Space",
      key: "property",
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 12.5, color: "#334155" }}>
            {row.property_title || "—"}
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {row.space_name || (isVillaView ? "Villa Enquiry" : "Event Space")}
          </div>
        </div>
      ),
    },
    {
      title: isVillaView ? "Enquiry Type" : "Event Type",
      dataIndex: "event_type",
      key: "event_type",
      render: (val) => (
        <span style={{ fontWeight: 600, fontSize: 12.5, color: "#16284c" }}>
          {val}
        </span>
      ),
    },
    {
      title: "Date & Guests",
      key: "date",
      width: 145,
      render: (_, row) => (
        <div style={{ fontSize: 12, color: "#334155" }}>
          <div>{row.event_date ? moment(row.event_date).format("DD MMM YYYY") : "Flexible"}</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {row.guests ? `${row.guests} guests` : "Guests TBD"}
          </div>
        </div>
      ),
    },
    {
      title: "Time Slot",
      dataIndex: "timing",
      key: "timing",
      render: (val) => (
        <span style={{ fontSize: 12, color: "#475569" }}>{val || "—"}</span>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 120,
      render: (_, row) => {
        const meta = ENQUIRY_STATUS_META[row.status] || ENQUIRY_STATUS_META.new;
        return (
          <Dropdown
            trigger={["click"]}
            menu={{
              items: Object.entries(ENQUIRY_STATUS_META).map(([key, cfg]) => ({
                key,
                label: cfg.label,
                onClick: () => handleStatusChange(row.id, key),
              })),
            }}
          >
            <Tag
              color={meta.color}
              style={{ margin: 0, cursor: "pointer", fontWeight: 600 }}
            >
              {meta.label} ▾
            </Tag>
          </Dropdown>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 96,
      render: (_, row) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEye size={11} />}
            onClick={() => setActiveEnquiry(row)}
          />
          <Popconfirm
            title="Delete this enquiry?"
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
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex flex-wrap align-items-center gap-1">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className="border rounded-2 px-3 py-1"
              style={{
                borderColor: statusFilter === "all" ? "#16284c" : "#e2e8f0",
                background: statusFilter === "all" ? "#16284c" : "#ffffff",
                color: statusFilter === "all" ? "#ffffff" : "#334155",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              All ({enquiries.length})
            </button>
            {Object.entries(ENQUIRY_STATUS_META).map(([key, cfg]) => {
              const active = statusFilter === key;
              const cnt = enquiries.filter((r) => r.status === key).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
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
                  {cfg.label} ({cnt})
                </button>
              );
            })}
          </div>

          <div className="d-flex align-items-center gap-2">
            <Input
              prefix={<FaSearch size={11} color="#94a3b8" />}
              placeholder={
                isVillaView
                  ? "Search name, phone, villa..."
                  : "Search name, phone, event..."
              }
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              style={{ width: 220 }}
            />
            <Button
              size="small"
              icon={<FaSyncAlt size={11} />}
              onClick={() => fetchAll(true)}
            />
          </div>
        </div>

        <div className="cnr-table-card">
          {filtered.length === 0 ? (
            <div className="py-5">
              <Empty
                description={
                  isVillaView
                    ? "No villa enquiries yet — villa callback requests will appear here automatically."
                    : "No event enquiries yet — venue requests will appear here automatically."
                }
              />
            </div>
          ) : (
            <Table
              rowKey="id"
              size="middle"
              columns={columns}
              dataSource={filtered}
              scroll={{ x: 880 }}
              pagination={{ pageSize: 10 }}
            />
          )}
        </div>
      </Spin>

      <EnquiryDetailModal
        enquiry={activeEnquiry}
        onClose={() => setActiveEnquiry(null)}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}
