import React from "react";
import { Input, Modal, Select } from "antd";

const { TextArea } = Input;

const POLICY_TYPES = [
  { label: "Cancellation Policy", value: "Cancellation Policy" },
  { label: "Terms & Conditions", value: "Terms & Conditions" },
];

export default function PolicyModal({
  open,
  isEditing,
  form,
  onChangeForm,
  saving,
  onCancel,
  onSave,
}) {
  return (
    <Modal
      centered
      open={open}
      title={isEditing ? "Edit Policy" : "Add Policy"}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText={isEditing ? "Save Changes" : "Save Policy"}
      width={540}
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
    >
      <div className="d-flex flex-column gap-3 py-2">
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Policy Type *
          </label>
          <Select
            value={form.type}
            onChange={(type) => onChangeForm({ ...form, type })}
            style={{ width: "100%" }}
            options={POLICY_TYPES}
          />
        </div>
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Title *
          </label>
          <Input
            value={form.title}
            onChange={(e) => onChangeForm({ ...form, title: e.target.value })}
            placeholder="e.g., Cancellation Policy"
          />
        </div>
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Policy Content *
          </label>
          <TextArea
            rows={5}
            value={form.description}
            onChange={(e) => onChangeForm({ ...form, description: e.target.value })}
            placeholder="Enter policy terms shown on your room page..."
          />
        </div>
      </div>
    </Modal>
  );
}
