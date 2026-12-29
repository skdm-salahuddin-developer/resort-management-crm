import React from "react";
import { Button, Descriptions, Modal, Tag } from "antd";
import { ENQUIRY_STATUS_META } from "../../EventSpaces/components/eventSpaceConstants";

export default function EnquiryDetailModal({
  enquiry,
  onClose,
  onStatusChange,
}) {
  if (!enquiry) return null;
  const meta = ENQUIRY_STATUS_META[enquiry.status] || ENQUIRY_STATUS_META.new;

  return (
    <Modal
      open={Boolean(enquiry)}
      onCancel={onClose}
      centered
      width={560}
      title="Event Enquiry Details"
      footer={[
        <div key="actions" className="d-flex justify-content-between align-items-center w-100">
          <div className="d-flex align-items-center gap-1">
            {Object.entries(ENQUIRY_STATUS_META).map(([key, cfg]) => (
              <Button
                key={key}
                size="small"
                type={enquiry.status === key ? "primary" : "default"}
                style={
                  enquiry.status === key
                    ? { background: "#16284c", borderColor: "#16284c" }
                    : undefined
                }
                onClick={() => onStatusChange(enquiry.id, key)}
              >
                {cfg.label}
              </Button>
            ))}
          </div>
          <Button onClick={onClose}>Close</Button>
        </div>,
      ]}
    >
      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Status">
          <Tag color={meta.color} style={{ margin: 0, fontWeight: 600 }}>
            {meta.label}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Contact Name">{enquiry.name}</Descriptions.Item>
        <Descriptions.Item label="Phone">{enquiry.phone}</Descriptions.Item>
        <Descriptions.Item label="Email">{enquiry.email || "—"}</Descriptions.Item>
        <Descriptions.Item label="Property">
          {enquiry.property_title || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Event Space">
          {enquiry.space_name || "General Enquiry"}
        </Descriptions.Item>
        <Descriptions.Item label="Event Type">
          {enquiry.event_type}
        </Descriptions.Item>
        <Descriptions.Item label="Event Date">
          {enquiry.event_date || "Flexible"}
        </Descriptions.Item>
        <Descriptions.Item label="Expected Guests">
          {enquiry.guests || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Preferred Slot">
          {enquiry.timing || "—"}
        </Descriptions.Item>
        <Descriptions.Item label="Notes">
          {enquiry.notes || "—"}
        </Descriptions.Item>
      </Descriptions>
    </Modal>
  );
}
