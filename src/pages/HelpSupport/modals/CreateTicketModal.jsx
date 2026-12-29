import React, { useRef } from "react";
import { Button, Input, Modal, Select } from "antd";
import { FaPaperclip } from "react-icons/fa";

const { TextArea } = Input;

export default function CreateTicketModal({
  open,
  category,
  onChangeCategory,
  subject,
  onChangeSubject,
  description,
  onChangeDescription,
  attachment,
  onSelectAttachment,
  submitting,
  onCancel,
  onSubmit,
}) {
  const fileRef = useRef(null);

  return (
    <Modal
      centered
      open={open}
      title="New Support Ticket"
      onCancel={onCancel}
      onOk={onSubmit}
      confirmLoading={submitting}
      okText="Submit Ticket"
      width={520}
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
    >
      <div className="d-flex flex-column gap-3 py-2">
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Category
          </label>
          <Select
            value={category}
            onChange={onChangeCategory}
            style={{ width: "100%" }}
            options={[
              { label: "Bookings & Availability", value: "Bookings & Availability" },
              { label: "Earnings & Payouts", value: "Earnings & Payouts" },
              { label: "Rooms & Photos", value: "Rooms & Photos" },
              { label: "Guest Enquiries", value: "Guest Enquiries" },
              { label: "Account & Access", value: "Account & Access" },
              { label: "Other", value: "Other" },
            ]}
          />
        </div>
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Subject *
          </label>
          <Input
            value={subject}
            onChange={(e) => onChangeSubject(e.target.value)}
            placeholder="Brief summary of the issue"
          />
        </div>
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Description *
          </label>
          <TextArea
            rows={4}
            value={description}
            onChange={(e) => onChangeDescription(e.target.value)}
            placeholder="Include booking ID, dates, or details..."
          />
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            style={{ display: "none" }}
            accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt,.csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) onSelectAttachment(f);
            }}
          />
          <Button
            size="small"
            icon={<FaPaperclip size={11} />}
            onClick={() => fileRef.current?.click()}
          >
            {attachment ? attachment.name : "Attach File (Optional)"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
