import React, { useRef } from "react";
import { Button, Drawer, Input, Tag } from "antd";
import { FaPaperclip } from "react-icons/fa";
import moment from "moment";

const { TextArea } = Input;

export default function TicketThreadDrawer({
  ticket,
  statusTagColor,
  replyText,
  onChangeReplyText,
  replyFile,
  onSelectReplyFile,
  replying,
  onSendReply,
  onClose,
}) {
  const replyFileRef = useRef(null);

  return (
    <Drawer
      open={Boolean(ticket)}
      width={500}
      title={ticket ? `${ticket.ticket_code} — ${ticket.subject}` : "Ticket Details"}
      onClose={onClose}
    >
      {ticket && (
        <div className="d-flex flex-column h-100 justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom">
              <span style={{ fontSize: 12.5, color: "#64748b" }}>{ticket.category}</span>
              <Tag color={statusTagColor(ticket.status)} style={{ margin: 0 }}>
                {ticket.status}
              </Tag>
            </div>

            <div className="d-flex flex-column gap-2" style={{ maxHeight: 420, overflowY: "auto" }}>
              {(ticket.messages || []).map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-3 border"
                  style={{
                    background: m.sender_type === "support" ? "#f0f5ff" : "#fafbfc",
                    borderColor: "#e2e8f0",
                  }}
                >
                  <div
                    className="d-flex justify-content-between align-items-center mb-1"
                    style={{ fontSize: 11.5 }}
                  >
                    <strong style={{ color: "#16284c" }}>
                      {m.sender_name} {m.sender_type === "support" ? "(Support)" : ""}
                    </strong>
                    <span style={{ color: "#64748b" }}>
                      {m.created_at ? moment(m.created_at).format("DD MMM, hh:mm A") : ""}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, color: "#334155", whiteSpace: "pre-wrap" }}>
                    {m.message}
                  </div>
                  {m.attachment_url && (
                    <a
                      href={m.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="d-inline-flex align-items-center gap-1 mt-2"
                      style={{ fontSize: 12, color: "#13478a" }}
                    >
                      <FaPaperclip size={10} /> {m.attachment_name || "Attachment"}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-top">
            <TextArea
              rows={3}
              value={replyText}
              onChange={(e) => onChangeReplyText(e.target.value)}
              placeholder="Write a reply..."
            />
            <div className="d-flex justify-content-between align-items-center mt-2">
              <div>
                <input
                  ref={replyFileRef}
                  type="file"
                  style={{ display: "none" }}
                  accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt,.csv"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) onSelectReplyFile(f);
                  }}
                />
                <Button
                  size="small"
                  icon={<FaPaperclip size={11} />}
                  onClick={() => replyFileRef.current?.click()}
                >
                  {replyFile ? replyFile.name : "Attach"}
                </Button>
              </div>
              <Button
                type="primary"
                loading={replying}
                onClick={onSendReply}
                style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
              >
                Send Reply
              </Button>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
}
