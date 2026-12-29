import React, { useEffect, useState } from "react";
import {
  Button,
  Descriptions,
  Drawer,
  Dropdown,
  Empty,
  Input,
  Popconfirm,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
  message,
} from "antd";
import {
  FaCalendarAlt,
  FaChevronDown,
  FaComments,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import moment from "moment";
import { del, get, post, put } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import ContactIcons from "../components/Common/ContactIcons";

const { TextArea } = Input;

const STAGES = [
  { key: "all", label: "All" },
  { key: "New", label: "New" },
  { key: "In Progress", label: "In Progress" },
  { key: "Replied", label: "Replied" },
  { key: "Converted", label: "Converted" },
  { key: "Closed", label: "Closed" },
];

const stageTagColor = (st) => {
  if (st === "Converted") return "green";
  if (st === "Replied") return "cyan";
  if (st === "In Progress") return "gold";
  if (st === "Closed") return "default";
  return "blue";
};

export default function EnquiryList({
  initialRows = null,
  initialSummary = null,
  skipInitialFetch = false,
  onDataChange = null,
}) {
  const [enquiries, setEnquiries] = useState(() =>
    Array.isArray(initialRows) ? initialRows : []
  );
  const [summary, setSummary] = useState(
    initialSummary || {
      total: 0,
      new_count: 0,
      in_progress_count: 0,
      replied_count: 0,
      converted_count: 0,
      closed_count: 0,
    }
  );
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const didHydrateRef = React.useRef(false);

  useEffect(() => {
    if (!Array.isArray(initialRows)) return;
    if (!searchText && stageFilter === "all") {
      setEnquiries(initialRows);
    }
  }, [initialRows, searchText, stageFilter]);

  useEffect(() => {
    if (initialSummary && !searchText && stageFilter === "all") {
      setSummary(initialSummary);
    }
  }, [initialSummary, searchText, stageFilter]);

  // Detail & Reply drawer state
  const [activeEnquiry, setActiveEnquiry] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  const { profile } = getProfile();
  const { access_token } = getToken();

  const fetchEnquiries = async (search = searchText, stage = stageFilter, silent = false) => {
    try {
      if (!silent) setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const accId = profile?.account_id || "all";
      const s = search.trim() ? "/" + encodeURIComponent(search.trim()) : "";
      const q = stage && stage !== "all" ? `?stage=${encodeURIComponent(stage)}` : "";
      const resp = await get(`/enquiries-list/${accId}${s}${q}`, header, { force: true, cacheTtl: 0 });
      if (resp) {
        const list = resp.data || [];
        setEnquiries(list);
        if (resp.summary) setSummary(resp.summary);
        if (!search && stage === "all") {
          onDataChange?.(list, resp.summary || null);
        }
        setActiveEnquiry((prev) => {
          if (!prev) return prev;
          return list.find((e) => e.id === prev.id) || prev;
        });
      }
    } catch (error) {
      if (!silent) {
        console.error(error);
        message.error("Could not load enquiries");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchText && stageFilter === "all" && skipInitialFetch && !didHydrateRef.current) {
      didHydrateRef.current = true;
      return undefined;
    }
    if (!searchText) {
      fetchEnquiries("", stageFilter);
      return undefined;
    }
    const t = setTimeout(() => fetchEnquiries(searchText, stageFilter), 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [profile?.account_id, searchText, stageFilter]);

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === "visible") {
        fetchEnquiries(searchText, stageFilter, true);
      }
    };
    const interval = setInterval(sync, 60000);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
    // eslint-disable-next-line
  }, [profile?.account_id, searchText, stageFilter]);

  const handleStageChange = async (item, newStage) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await put(`/enquiries/${item.id}`, { stage: newStage }, header);
      message.success("Enquiry status updated");
      fetchEnquiries(searchText, stageFilter);
    } catch {
      message.error("Could not update status");
    }
  };

  const handleSendReply = async () => {
    if (!activeEnquiry || !replyText.trim()) return;
    try {
      setReplying(true);
      const resp = await post(
        `/enquiries/${activeEnquiry.id}/reply`,
        { message: replyText.trim() },
        { Authorization: "Bearer " + access_token }
      );
      setActiveEnquiry((prev) =>
        prev
          ? {
              ...prev,
              stage: resp?.stage || prev.stage,
              messages: resp?.messages || prev.messages,
            }
          : prev
      );
      setReplyText("");
      message.success("Reply sent");
      fetchEnquiries(searchText, stageFilter);
    } catch {
      message.error("Could not send reply");
    } finally {
      setReplying(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await del(`/enquiries/${id}`, header);
      message.success("Enquiry removed");
      if (activeEnquiry?.id === id) setActiveEnquiry(null);
      fetchEnquiries(searchText, stageFilter);
    } catch {
      message.error("Could not delete enquiry");
    }
  };

  const countForStage = (k) => {
    if (k === "all") return summary.total || 0;
    if (k === "New") return summary.new_count || 0;
    if (k === "In Progress") return summary.in_progress_count || 0;
    if (k === "Replied") return summary.replied_count || 0;
    if (k === "Converted") return summary.converted_count || 0;
    return summary.closed_count || 0;
  };

  const columns = [
    {
      title: "Enquiry ID",
      dataIndex: "enquiry_code",
      key: "enquiry_code",
      width: "16%",
      render: (val, item) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12.5 }}>{val}</div>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            {item.created_at ? moment(item.created_at).format("DD MMM YY, h:mm A") : "—"}
          </div>
        </div>
      ),
    },
    {
      title: "Customer",
      key: "guest",
      width: "19%",
      render: (_, item) => (
        <div className="d-flex align-items-center flex-wrap gap-1" style={{ lineHeight: 1.35 }}>
          <span style={{ fontWeight: 700, color: "#16284c", fontSize: 12.5 }}>
            {item.name}
          </span>
          <ContactIcons phone={item.number} email={item.email} />
        </div>
      ),
    },
    {
      title: "Room & Message",
      key: "message",
      width: "29%",
      render: (_, item) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontSize: 11.5, color: "#13478a", fontWeight: 600 }}>
            {item.property_name || "—"}
          </div>
          {item.subject && (
            <div style={{ fontWeight: 600, color: "#1e293b", fontSize: 12.5 }}>
              {item.subject}
            </div>
          )}
          <div style={{ fontSize: 12, color: "#475569", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {item.message}
          </div>
        </div>
      ),
    },
    {
      title: "Travel Dates",
      key: "dates",
      width: "14%",
      render: (_, item) => (
        <div style={{ fontSize: 12, lineHeight: 1.35, color: "#334155" }}>
          {item.check_in || item.check_out ? (
            <>
              <div>
                <FaCalendarAlt size={10} className="me-1" style={{ color: "#64748b" }} />
                {item.check_in ? moment(item.check_in).format("DD MMM") : "—"} →{" "}
                {item.check_out ? moment(item.check_out).format("DD MMM YYYY") : "—"}
              </div>
            </>
          ) : (
            <span style={{ color: "#94a3b8" }}>Flexible</span>
          )}
          {item.guests_count ? (
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
              {item.guests_count} Guest{item.guests_count === 1 ? "" : "s"}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      title: "Status",
      key: "stage",
      width: "12%",
      render: (_, item) => {
        const curStage = item.stage || "New";
        return (
          <Dropdown
            trigger={["click"]}
            menu={{
              items: STAGES.filter((s) => s.key !== "all").map((s) => ({
                key: s.key,
                label: (
                  <Tag color={stageTagColor(s.key)} style={{ margin: 0 }}>
                    {s.label}
                  </Tag>
                ),
                onClick: () => handleStageChange(item, s.key),
              })),
            }}
          >
            <button
              type="button"
              className="border-0 bg-transparent p-0 d-inline-flex align-items-center"
              style={{ cursor: "pointer" }}
            >
              <Tag
                color={stageTagColor(curStage)}
                style={{
                  margin: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontWeight: 600,
                }}
              >
                {curStage} <FaChevronDown size={8} />
              </Tag>
            </button>
          </Dropdown>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: "11%",
      align: "right",
      render: (_, item) => (
        <div className="d-flex align-items-center justify-content-end gap-1">
          <Button
            size="small"
            icon={<FaComments size={11} />}
            onClick={() => setActiveEnquiry(item)}
          >
            Reply
          </Button>
          <Popconfirm
            title="Delete enquiry?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(item.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page">
      <div className="cnr-dash-card">
        <Tabs
          className="cnr-compact-tabs"
          activeKey={stageFilter}
          onChange={setStageFilter}
          tabBarExtraContent={{
            right: (
              <div className="d-flex align-items-center gap-2 pb-1">
                <Input
                  placeholder="Search ID, customer, subject..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  allowClear
                  style={{ width: 215, height: 34 }}
                />
                <Button
                  icon={<FaSyncAlt size={12} />}
                  onClick={() => fetchEnquiries(searchText, stageFilter)}
                  style={{ height: 34, width: 34 }}
                />
              </div>
            ),
          }}
          items={STAGES.map((st) => ({
            key: st.key,
            label: `${st.label} (${countForStage(st.key)})`,
          }))}
        />

        <Spin spinning={loading}>
          {enquiries.length === 0 ? (
            <div className="py-5">
              <Empty description="No enquiries found" />
            </div>
          ) : (
            <Table
              rowKey="id"
              columns={columns}
              dataSource={enquiries}
              tableLayout="fixed"
              pagination={{ pageSize: 1, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </Spin>
      </div>

      {/* Enquiry Details & Conversation Drawer */}
      <Drawer
        open={Boolean(activeEnquiry)}
        width={500}
        title={
          activeEnquiry
            ? `${activeEnquiry.enquiry_code} — ${activeEnquiry.name}`
            : "Enquiry Details"
        }
        onClose={() => {
          setActiveEnquiry(null);
          setReplyText("");
        }}
      >
        {activeEnquiry && (
          <div className="d-flex flex-column gap-3 h-100 justify-content-between">
            <div>
              <Descriptions column={1} bordered size="small" className="mb-3">
                <Descriptions.Item label="Enquiry ID">{activeEnquiry.enquiry_code}</Descriptions.Item>
                <Descriptions.Item label="Property">{activeEnquiry.property_name || "—"}</Descriptions.Item>
                <Descriptions.Item label="Contact">
                  {activeEnquiry.number || "—"} • {activeEnquiry.email || "—"}
                </Descriptions.Item>
                <Descriptions.Item label="Travel Dates">
                  {activeEnquiry.check_in || "Flexible"}{" "}
                  {activeEnquiry.check_out ? `→ ${activeEnquiry.check_out}` : ""}
                  {activeEnquiry.guests_count ? ` (${activeEnquiry.guests_count} guests)` : ""}
                </Descriptions.Item>
                <Descriptions.Item label="Status">
                  <Select
                    size="small"
                    value={activeEnquiry.stage || "New"}
                    onChange={(val) => handleStageChange(activeEnquiry, val)}
                    style={{ width: 150 }}
                    options={STAGES.filter((s) => s.key !== "all").map((s) => ({
                      label: s.label,
                      value: s.key,
                    }))}
                  />
                </Descriptions.Item>
              </Descriptions>

              <h6 style={{ fontWeight: 700, color: "#16284c", fontSize: 13, marginBottom: 8 }}>
                Conversation History
              </h6>
              <div className="d-flex flex-column gap-2" style={{ maxHeight: 300, overflowY: "auto" }}>
                {(activeEnquiry.messages && activeEnquiry.messages.length > 0
                  ? activeEnquiry.messages
                  : [
                      {
                        id: "initial",
                        sender_type: "customer",
                        sender_name: activeEnquiry.name,
                        message: activeEnquiry.message,
                        created_at: activeEnquiry.created_at,
                      },
                    ]
                ).map((m) => (
                  <div
                    key={m.id}
                    className="p-2 px-3 rounded-3 border"
                    style={{
                      background: m.sender_type === "vendor" ? "#eef4ff" : "#fafbfc",
                      borderColor: "#e2e8f0",
                    }}
                  >
                    <div className="d-flex justify-content-between" style={{ fontSize: 11 }}>
                      <strong style={{ color: "#16284c" }}>
                        {m.sender_name} {m.sender_type === "vendor" ? "(You)" : "(Customer)"}
                      </strong>
                      <span style={{ color: "#64748b" }}>
                        {m.created_at ? moment(m.created_at).format("DD MMM, hh:mm A") : ""}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, color: "#334155", marginTop: 3, whiteSpace: "pre-wrap" }}>
                      {m.message}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-top">
              <TextArea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply to the customer..."
              />
              <div className="d-flex justify-content-end mt-2">
                <Button
                  type="primary"
                  loading={replying}
                  onClick={handleSendReply}
                  style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
                >
                  Send Reply
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
