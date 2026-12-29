import React, { useCallback, useEffect, useState } from "react";
import { Button, Empty, Select, Spin, Table, Tag, message } from "antd";
import { FaCheckDouble, FaExternalLinkAlt, FaSyncAlt } from "react-icons/fa";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import { get, put } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";

const TYPE_OPTIONS = [
  { label: "All Types", value: "all" },
  { label: "New Bookings", value: "new_booking" },
  { label: "Booking Updates", value: "booking_modified" },
  { label: "Cancellations", value: "booking_cancelled" },
  { label: "New Enquiries", value: "new_enquiry" },
  { label: "Messages", value: "customer_message" },
  { label: "Payments", value: "payment_update" },
  { label: "Payouts", value: "payout_update" },
  { label: "Listing Status", value: "listing_status" },
];

const typeColor = (type) => {
  switch (type) {
    case "new_booking":
      return "green";
    case "booking_cancelled":
      return "red";
    case "booking_modified":
      return "gold";
    case "new_enquiry":
    case "customer_message":
      return "blue";
    case "payment_update":
    case "payout_update":
      return "cyan";
    default:
      return "default";
  }
};

const typeLabel = (type) => {
  const found = TYPE_OPTIONS.find((o) => o.value === type);
  return found ? found.label : String(type || "Update").replace(/_/g, " ");
};

export default function Notifications({ embedded = false }) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState("all");
  const [readFilter, setReadFilter] = useState("all");

  const fetchNotifications = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams({ limit: "100" });
      if (profile?.account_id) params.set("account_id", String(profile.account_id));
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (readFilter === "unread") params.set("unread_only", "1");

      const resp = await get(`/notifications?${params.toString()}`, {
        Authorization: "Bearer " + access_token,
      });
      setItems(Array.isArray(resp?.data) ? resp.data : []);
      setUnreadCount(Number(resp?.unread_count ?? 0));
    } catch {
      message.error("Could not load notifications");
    } finally {
      setLoading(false);
    }
  }, [access_token, profile?.account_id, typeFilter, readFilter]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (record) => {
    try {
      await put(
        `/notifications/${record.id}/read`,
        {},
        { Authorization: "Bearer " + access_token }
      );
      setItems((prev) => prev.map((it) => (it.id === record.id ? { ...it, is_read: 1 } : it)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      message.error("Could not update notification");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await put("/notifications/read-all", {}, { Authorization: "Bearer " + access_token });
      setItems((prev) => prev.map((it) => ({ ...it, is_read: 1 })));
      setUnreadCount(0);
      message.success("All notifications marked as read");
    } catch {
      message.error("Could not mark notifications read");
    }
  };

  const columns = [
    {
      title: "Status",
      key: "is_read",
      width: 96,
      render: (_, row) =>
        row.is_read ? (
          <Tag style={{ margin: 0 }}>Read</Tag>
        ) : (
          <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>Unread</Tag>
        ),
    },
    {
      title: "Type",
      key: "type",
      width: 140,
      render: (_, row) => (
        <Tag color={typeColor(row.type)} style={{ margin: 0 }}>
          {typeLabel(row.type)}
        </Tag>
      ),
    },
    {
      title: "Notification",
      key: "content",
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: row.is_read ? 500 : 700, color: "#16284c", fontSize: 13 }}>
            {row.title}
          </div>
          <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{row.message}</div>
        </div>
      ),
    },
    {
      title: "Date",
      key: "created_at",
      width: 155,
      render: (_, row) =>
        row.created_at ? moment(row.created_at).format("DD MMM YYYY, hh:mm A") : "—",
    },
    {
      title: "Actions",
      key: "actions",
      width: 165,
      render: (_, row) => (
        <div className="d-flex align-items-center gap-1">
          {!row.is_read && (
            <Button size="small" onClick={() => handleMarkRead(row)}>
              Mark Read
            </Button>
          )}
          {row.link && (
            <Button
              size="small"
              icon={<FaExternalLinkAlt size={10} />}
              onClick={async () => {
                if (!row.is_read) await handleMarkRead(row);
                navigate(row.link);
              }}
            >
              Open
            </Button>
          )}
        </div>
      ),
    },
  ];

  const content = (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Select
            value={typeFilter}
            onChange={setTypeFilter}
            style={{ width: 175 }}
            options={TYPE_OPTIONS}
          />
          <Select
            value={readFilter}
            onChange={setReadFilter}
            style={{ width: 135 }}
            options={[
              { label: "All Status", value: "all" },
              { label: `Unread (${unreadCount})`, value: "unread" },
            ]}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <Button icon={<FaSyncAlt size={12} />} onClick={fetchNotifications} />
          <Button
            type="primary"
            disabled={unreadCount === 0}
            icon={<FaCheckDouble size={11} />}
            onClick={handleMarkAllRead}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Mark All Read
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {items.length === 0 ? (
          <div className="py-5">
            <Empty description="No notifications yet" />
          </div>
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={items}
            pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }}
          />
        )}
      </Spin>
    </>
  );

  if (embedded) return content;

  return (
    <div className="cnr-page">
      <div className="cnr-dash-card">{content}</div>
    </div>
  );
}
