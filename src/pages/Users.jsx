import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Descriptions,
  Drawer,
  Empty,
  Input,
  Spin,
  Table,
  Tabs,
  Tag,
  message,
} from "antd";
import {
  FaEnvelope,
  FaEye,
  FaPhoneAlt,
  FaSyncAlt,
  FaUser,
} from "react-icons/fa";
import moment from "moment";
import { get } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import fallbackResortImg from "../assets/6321602.jpg";

const statusColor = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "green";
  if (s === "checked in") return "cyan";
  if (s === "cancelled") return "red";
  return "blue";
};

const formatINR = (val) =>
  "₹" + Number(val || 0).toLocaleString("en-IN");

export default function Users() {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [statusTab, setStatusTab] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);

  const { profile } = getProfile();
  const { access_token } = getToken();

  const fetchGuests = useCallback(
    async (search = "") => {
      if (!access_token) return;
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (profile?.account_id) params.set("account_id", String(profile.account_id));
        if (search.trim()) params.set("search", search.trim());
        const resp = await get(`/vendor-guests?${params.toString()}`, {
          Authorization: "Bearer " + access_token,
        });
        setGuests(Array.isArray(resp?.data) ? resp.data : []);
      } catch (error) {
        console.error(error);
        message.error("Could not load registered users");
      } finally {
        setLoading(false);
      }
    },
    [access_token, profile?.account_id]
  );

  useEffect(() => {
    if (!searchText) {
      fetchGuests("");
      return undefined;
    }
    const t = setTimeout(() => fetchGuests(searchText), 220);
    return () => clearTimeout(t);
  }, [fetchGuests, searchText]);

  const counts = useMemo(() => {
    let confirmed = 0;
    let completed = 0;
    let cancelled = 0;
    guests.forEach((g) => {
      const latestStatus = String(g.history?.[0]?.status || "").toLowerCase();
      if (latestStatus === "completed") completed += 1;
      else if (latestStatus === "cancelled") cancelled += 1;
      else confirmed += 1;
    });
    return { all: guests.length, confirmed, completed, cancelled };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    if (statusTab === "all") return guests;
    return guests.filter((g) => {
      const latestStatus = String(g.history?.[0]?.status || "").toLowerCase();
      if (statusTab === "completed") return latestStatus === "completed";
      if (statusTab === "cancelled") return latestStatus === "cancelled";
      return latestStatus !== "completed" && latestStatus !== "cancelled";
    });
  }, [guests, statusTab]);

  const columns = [
    {
      title: "User",
      key: "name",
      width: "19%",
      render: (_, g) => (
        <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
          <Avatar
            size={32}
            src={g.image || fallbackResortImg}
            icon={<FaUser />}
            style={{ flexShrink: 0, background: "#eef2f7", color: "#16284c" }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12.5, lineHeight: 1.25 }}>
              {g.name}
            </div>
            {g.city && (
              <div style={{ fontSize: 11, color: "#64748b" }}>{g.city}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Contact",
      key: "contact",
      width: "24%",
      render: (_, g) => (
        <div style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.45, overflowWrap: "anywhere" }}>
          <div className="d-flex align-items-center gap-1">
            <FaPhoneAlt size={9} style={{ color: "#64748b", flexShrink: 0 }} /> {g.phone || "—"}
          </div>
          <div className="d-flex align-items-center gap-1" style={{ color: "#64748b" }}>
            <FaEnvelope size={9} style={{ flexShrink: 0 }} /> {g.email || "—"}
          </div>
        </div>
      ),
    },
    {
      title: "Latest Booking",
      key: "booking",
      width: "21%",
      render: (_, g) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12 }}>
            {g.latest_booking_id || "—"}
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {g.room_name || "—"}
          </div>
        </div>
      ),
    },
    {
      title: "Stay Dates",
      key: "dates",
      width: "15%",
      render: (_, g) => (
        <div style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.4 }}>
          <div>{g.check_in ? moment(g.check_in).format("DD MMM YYYY") : "—"}</div>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            to {g.check_out ? moment(g.check_out).format("DD MMM YYYY") : "—"}
          </div>
        </div>
      ),
    },
    {
      title: "Bookings",
      key: "bookings_count",
      width: "10%",
      render: (_, g) => (
        <Tag style={{ margin: 0, fontWeight: 600, fontSize: 11, padding: "1px 6px" }}>
          {g.bookings_count || 0} stay{g.bookings_count === 1 ? "" : "s"}
        </Tag>
      ),
    },
    {
      title: "Action",
      key: "action",
      width: "11%",
      align: "center",
      render: (_, g) => (
        <Button
          size="small"
          icon={<FaEye size={10} />}
          onClick={() => setSelectedUser(g)}
          style={{ padding: "0 8px", fontSize: 11.5 }}
        >
          View
        </Button>
      ),
    },
  ];

  const specialRequestsList = useMemo(() => {
    if (!selectedUser) return [];
    return (selectedUser.history || []).filter((h) => h.special_requests);
  }, [selectedUser]);

  return (
    <div className="cnr-page">
      <div className="cnr-dash-card">
        <Tabs
          activeKey={statusTab}
          onChange={setStatusTab}
          tabBarExtraContent={{
            right: (
              <div className="d-flex align-items-center gap-2 pb-1">
                <Input
                  placeholder="Search name, phone, email, booking ID..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  allowClear
                  style={{ width: 280, height: 36 }}
                />
                <Button
                  icon={<FaSyncAlt size={12} />}
                  onClick={() => fetchGuests(searchText)}
                  style={{ height: 36, width: 36 }}
                />
              </div>
            ),
          }}
          items={[
            { key: "all", label: `All (${counts.all})` },
            { key: "confirmed", label: `Upcoming / Active (${counts.confirmed})` },
            { key: "completed", label: `Completed (${counts.completed})` },
            { key: "cancelled", label: `Cancelled (${counts.cancelled})` },
          ]}
        />

        <Spin spinning={loading}>
          {filteredGuests.length === 0 ? (
            <div className="py-5">
              <Empty description="No registered users found" />
            </div>
          ) : (
            <Table
              rowKey="id"
              columns={columns}
              dataSource={filteredGuests}
              tableLayout="fixed"
              pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </Spin>
      </div>

      {/* Right-Side User Detail & Bookings Drawer */}
      <Drawer
        open={Boolean(selectedUser)}
        width={580}
        title={selectedUser ? selectedUser.name : "User Details"}
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser && (
          <div className="d-flex flex-column gap-3">
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="Full Name">{selectedUser.name}</Descriptions.Item>
              <Descriptions.Item label="Phone">{selectedUser.phone || "—"}</Descriptions.Item>
              <Descriptions.Item label="Email">{selectedUser.email || "—"}</Descriptions.Item>
              <Descriptions.Item label="City">{selectedUser.city || "—"}</Descriptions.Item>
              <Descriptions.Item label="Total Bookings">
                {selectedUser.bookings_count || 0}
              </Descriptions.Item>
            </Descriptions>

            <Tabs
              defaultActiveKey="bookings"
              items={[
                {
                  key: "bookings",
                  label: `Bookings (${(selectedUser.history || []).length})`,
                  children: (
                    <Table
                      rowKey={(r, i) => `${r.booking_id}-${i}`}
                      size="small"
                      pagination={false}
                      dataSource={selectedUser.history || []}
                      scroll={{ x: "max-content" }}
                      columns={[
                        {
                          title: "Booking ID",
                          dataIndex: "booking_id",
                          render: (v) => (
                            <strong style={{ color: "#16284c" }}>{v}</strong>
                          ),
                        },
                        { title: "Room", dataIndex: "room_name" },
                        {
                          title: "Dates",
                          render: (_, r) =>
                            `${r.check_in ? moment(r.check_in).format("DD MMM") : "—"} → ${
                              r.check_out ? moment(r.check_out).format("DD MMM YYYY") : "—"
                            }`,
                        },
                        {
                          title: "Guests",
                          render: (_, r) =>
                            `${r.guests_adult}A${r.guests_child > 0 ? `+${r.guests_child}C` : ""}`,
                        },
                        {
                          title: "Amount",
                          dataIndex: "total",
                          render: (v) => formatINR(v),
                        },
                        {
                          title: "Status",
                          dataIndex: "status",
                          render: (s) => (
                            <Tag color={statusColor(s)} style={{ margin: 0 }}>
                              {s}
                            </Tag>
                          ),
                        },
                      ]}
                    />
                  ),
                },
                {
                  key: "requests",
                  label: `Special Requests (${specialRequestsList.length})`,
                  children:
                    specialRequestsList.length === 0 ? (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description="No special requests"
                      />
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {specialRequestsList.map((r) => (
                          <div
                            key={r.booking_id}
                            className="p-3 rounded-3 border"
                            style={{ borderColor: "#e2e8f0", background: "#fafbfc" }}
                          >
                            <div style={{ fontSize: 12, fontWeight: 700, color: "#16284c" }}>
                              {r.booking_id} • {r.room_name}
                            </div>
                            <div style={{ fontSize: 12.5, color: "#334155", marginTop: 4 }}>
                              {r.special_requests}
                            </div>
                          </div>
                        ))}
                      </div>
                    ),
                },
              ]}
            />
          </div>
        )}
      </Drawer>
    </div>
  );
}
