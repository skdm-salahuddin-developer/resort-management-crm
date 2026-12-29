import React, { useEffect, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Progress,
  Rate,
  Select,
  Spin,
  Switch,
  Table,
  Tabs,
  Tag,
  message,
} from "antd";
import {
  FaReply,
  FaStar,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import moment from "moment";
import { del, get, put } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";

const { TextArea } = Input;

export default function Reviews() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [reviews, setReviews] = useState([]);
  const [properties, setProperties] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [searchText, setSearchText] = useState("");

  // Reply Modal
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [savingReply, setSavingReply] = useState(false);

  const fetchReviews = async () => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (roomFilter && roomFilter !== "all") params.set("room_id", roomFilter);
      if (searchText.trim()) params.set("search", searchText.trim());
      const q = params.toString() ? `?${params.toString()}` : "";

      const resp = await get(
        `/property-reviews/${profile.account_id}/0/100${q}`,
        header
      );
      if (resp) {
        setReviews(resp.data || []);
        setSummary(resp.summary || null);
        if (resp.properties) setProperties(resp.properties);
      }
    } catch (error) {
      console.error(error);
      message.error("Could not load guest reviews");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchText) {
      fetchReviews();
      return undefined;
    }
    const t = setTimeout(fetchReviews, 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [profile?.account_id, statusFilter, roomFilter, searchText]);

  const handleTogglePublish = async (rev, checked) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await put(
        `/property-reviews/${rev.id}`,
        { status: checked ? "published" : "hidden" },
        header
      );
      fetchReviews();
    } catch {
      message.error("Failed to update status");
    }
  };

  const handleSaveReply = async () => {
    if (!replyTarget) return;
    try {
      setSavingReply(true);
      const header = { Authorization: "Bearer " + access_token };
      await put(
        `/property-reviews/${replyTarget.id}`,
        { vendor_reply: replyDraft },
        header
      );
      message.success("Host reply saved");
      setReplyTarget(null);
      fetchReviews();
    } catch {
      message.error("Failed to save reply");
    } finally {
      setSavingReply(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await del(`/property-reviews/${id}`, header);
      message.success("Review deleted");
      fetchReviews();
    } catch {
      message.error("Could not delete review");
    }
  };

  const columns = [
    {
      title: "Guest",
      key: "guest",
      width: "16%",
      render: (_, r) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>
            {r.guest_name}
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {r.guest_city || "Verified Guest"}
            {r.reviewed_at ? ` • ${moment(r.reviewed_at).format("DD MMM YYYY")}` : ""}
          </div>
        </div>
      ),
    },
    {
      title: "Room",
      key: "property_name",
      width: "19%",
      render: (_, r) => (
        <span style={{ fontSize: 12.5, fontWeight: 600, color: "#13478a", lineHeight: 1.35, display: "inline-block" }}>
          {r.property_name || "General Stay"}
        </span>
      ),
    },
    {
      title: "Rating",
      key: "rating",
      width: "9%",
      render: (_, r) => (
        <Tag color="gold" style={{ margin: 0, borderRadius: 6, fontWeight: 700 }}>
          <FaStar size={10} className="me-1" /> {Number(r.rating || 5).toFixed(1)}
        </Tag>
      ),
    },
    {
      title: "Review & Host Reply",
      key: "comment",
      width: "37%",
      render: (_, r) => (
        <div style={{ lineHeight: 1.4 }}>
          {r.title && (
            <div style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
              {r.title}
            </div>
          )}
          <div style={{ fontSize: 12.5, color: "#475569", marginTop: 2 }}>{r.comment}</div>
          {r.vendor_reply && (
            <div
              style={{
                fontSize: 11.5,
                color: "#13478a",
                marginTop: 6,
                paddingLeft: 8,
                borderLeft: "2px solid #cbdcf7",
              }}
            >
              <strong>Host reply:</strong> {r.vendor_reply}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Visible",
      key: "status",
      width: "8%",
      render: (_, r) => (
        <Switch
          size="small"
          checked={r.status === "published"}
          onChange={(chk) => handleTogglePublish(r, chk)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: "11%",
      align: "right",
      render: (_, r) => (
        <div className="d-flex align-items-center justify-content-end gap-1">
          <Button
            size="small"
            icon={<FaReply size={10} />}
            onClick={() => {
              setReplyTarget(r);
              setReplyDraft(r.vendor_reply || "");
            }}
          >
            Reply
          </Button>
          <Popconfirm
            title="Delete review?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(r.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const categories = summary?.categories || [];

  return (
    <div className="cnr-page">
      {/* Compact Rating Summary Card */}
      <div className="cnr-dash-card mb-3">
        <div className="d-flex flex-wrap align-items-center gap-4">
          <div
            className="d-flex align-items-center gap-3 pe-md-4"
            style={{ borderRight: "1px solid #e2e8f0" }}
          >
            <div style={{ fontSize: "2rem", fontWeight: 800, color: "#16284c", lineHeight: 1 }}>
              {summary?.avg_rating || 0}
              <span style={{ fontSize: 13, fontWeight: 500, color: "#64748b" }}> / 5</span>
            </div>
            <div>
              <Rate
                disabled
                allowHalf
                value={Number(summary?.avg_rating || 0)}
                style={{ fontSize: 13 }}
              />
              <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                {summary?.published_count ?? 0} published &bull; {summary?.total_count ?? 0} total
              </div>
            </div>
          </div>

          <div className="flex-grow-1" style={{ minWidth: 260 }}>
            <div className="row g-3">
              {categories.map((c) => (
                <div className="col-6 col-md-4 col-xl" key={c.label}>
                  <div
                    className="d-flex justify-content-between align-items-center"
                    style={{ fontSize: 11.5, fontWeight: 600, color: "#334155" }}
                  >
                    <span className="text-truncate">{c.label}</span>
                    <span style={{ color: "#16284c", fontWeight: 700, marginLeft: 4 }}>
                      {c.score}
                    </span>
                  </div>
                  <Progress
                    percent={Math.round((Number(c.score || 0) / 5) * 100)}
                    showInfo={false}
                    strokeColor="#16284c"
                    trailColor="#e2e8f0"
                    size="small"
                    style={{ margin: 0 }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Clean Tabbed Reviews Table */}
      <div className="cnr-dash-card">
        <Tabs
          activeKey={statusFilter}
          onChange={setStatusFilter}
          tabBarExtraContent={{
            right: (
              <div className="d-flex flex-wrap align-items-center gap-2 pb-1">
                <Input
                  placeholder="Search guest, comment..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  allowClear
                  style={{ width: 220, height: 34 }}
                />
                <Select
                  value={roomFilter}
                  onChange={setRoomFilter}
                  style={{ width: 220, height: 34 }}
                  options={[
                    { label: "All Rooms", value: "all" },
                    ...properties.map((p) => ({ label: p.room_villa_name, value: String(p.id) })),
                  ]}
                />
                <Button
                  icon={<FaSyncAlt size={12} />}
                  onClick={fetchReviews}
                  style={{ height: 34, width: 34 }}
                />
              </div>
            ),
          }}
          items={[
            { key: "all", label: `All (${summary?.total_count ?? reviews.length})` },
            { key: "published", label: `Published (${summary?.published_count ?? 0})` },
            {
              key: "hidden",
              label: `Hidden (${Math.max(0, (summary?.total_count ?? 0) - (summary?.published_count ?? 0))})`,
            },
          ]}
        />

        <Spin spinning={loading}>
          {reviews.length === 0 ? (
            <div className="py-5">
              <Empty description="No guest reviews found" />
            </div>
          ) : (
            <Table
              rowKey="id"
              columns={columns}
              dataSource={reviews}
              tableLayout="fixed"
              pagination={{ pageSize: 2, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </Spin>
      </div>

      {/* Host Reply Modal */}
      <Modal
        open={Boolean(replyTarget)}
        title={`Reply to ${replyTarget?.guest_name || "Guest"}`}
        onCancel={() => setReplyTarget(null)}
        onOk={handleSaveReply}
        confirmLoading={savingReply}
        okText="Save Reply"
        okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      >
        <TextArea
          rows={4}
          value={replyDraft}
          onChange={(e) => setReplyDraft(e.target.value)}
          placeholder="Write your reply..."
        />
      </Modal>
    </div>
  );
}
