import React from "react";
import { Button, Descriptions, Drawer, Tag } from "antd";
import moment from "moment";
import { ENQUIRY_STATUS_META } from "../../EventSpaces/components/eventSpaceConstants";

export default function EnquiryDetailModal({
  enquiry,
  onClose,
  onStatusChange,
}) {
  const isVilla = enquiry ? !(Number(enquiry.event_space_id || 0) > 0) : false;
  const meta = enquiry
    ? ENQUIRY_STATUS_META[enquiry.status] || ENQUIRY_STATUS_META.new
    : ENQUIRY_STATUS_META.new;

  return (
    <Drawer
      open={Boolean(enquiry)}
      placement="right"
      width={460}
      onClose={onClose}
      title={
        enquiry
          ? isVilla
            ? "Villa Enquiry Details"
            : "Event Enquiry Details"
          : "Enquiry Details"
      }
      footer={
        enquiry && (
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div className="d-flex flex-wrap align-items-center gap-1">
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
            <Button size="small" onClick={onClose}>
              Close
            </Button>
          </div>
        )
      }
    >
      {enquiry && (
        <Descriptions column={1} size="small" bordered>
          <Descriptions.Item label="Status">
            <Tag color={meta.color} style={{ margin: 0, fontWeight: 600 }}>
              {meta.label}
            </Tag>
          </Descriptions.Item>
          {enquiry.created_at && (
            <Descriptions.Item label="Received">
              {moment(enquiry.created_at).format("DD MMM YYYY, h:mm A")}
            </Descriptions.Item>
          )}
          <Descriptions.Item label="Contact Name">
            {enquiry.name}
          </Descriptions.Item>
          <Descriptions.Item label="Phone">
            {enquiry.phone ? (
              <a
                href={`tel:${String(enquiry.phone).replace(/[^\d+]/g, "")}`}
                style={{ color: "#13478a", textDecoration: "none" }}
              >
                {enquiry.phone}
              </a>
            ) : (
              "—"
            )}
          </Descriptions.Item>
          <Descriptions.Item label="Email">
            {enquiry.email ? (
              <a
                href={`mailto:${enquiry.email}`}
                style={{ color: "#13478a", textDecoration: "none" }}
              >
                {enquiry.email}
              </a>
            ) : (
              "—"
            )}
          </Descriptions.Item>
          <Descriptions.Item label="Property">
            {enquiry.property_title || "—"}
          </Descriptions.Item>
          <Descriptions.Item label={isVilla ? "Package / Service" : "Event Space"}>
            {enquiry.space_name || (isVilla ? "Villa Enquiry" : "General Enquiry")}
          </Descriptions.Item>
          <Descriptions.Item label={isVilla ? "Enquiry Type" : "Event Type"}>
            {enquiry.event_type || "—"}
          </Descriptions.Item>
          <Descriptions.Item label={isVilla ? "Preferred Date" : "Event Date"}>
            {enquiry.event_date
              ? moment(enquiry.event_date).format("DD MMM YYYY")
              : "Flexible"}
          </Descriptions.Item>
          <Descriptions.Item label="Expected Guests">
            {enquiry.guests ? `${enquiry.guests} guests` : "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Preferred Slot">
            {enquiry.timing || "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Notes">
            {enquiry.notes || "—"}
          </Descriptions.Item>
        </Descriptions>
      )}
    </Drawer>
  );
}
