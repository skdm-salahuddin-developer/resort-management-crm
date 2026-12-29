import React from "react";
import { Input, Modal } from "antd";

const { TextArea } = Input;

export default function HouseRuleModal({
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
      title={isEditing ? "Edit House Rule" : "Add House Rule"}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText="Save Rule"
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
    >
      <div className="d-flex flex-column gap-3 py-2">
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Rule Title *
          </label>
          <Input
            value={form.label}
            onChange={(e) => onChangeForm({ ...form, label: e.target.value })}
            placeholder="e.g., Check-in"
          />
        </div>
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Details *
          </label>
          <TextArea
            rows={2}
            value={form.value}
            onChange={(e) => onChangeForm({ ...form, value: e.target.value })}
            placeholder="e.g., From 2:00 PM"
          />
        </div>
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Additional Note (Optional)
          </label>
          <Input
            value={form.note}
            onChange={(e) => onChangeForm({ ...form, note: e.target.value })}
            placeholder="e.g., Early check-in is subject to availability."
          />
        </div>
      </div>
    </Modal>
  );
}
