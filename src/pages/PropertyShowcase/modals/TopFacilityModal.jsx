import React from "react";
import { Input, Modal } from "antd";
import IconGridPicker, { FlatPresetIcon } from "../components/IconGridPicker";
import { guessFacilityIconKey } from "../components/rulesConstants";

export default function TopFacilityModal({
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
      title={isEditing ? "Edit Facility" : "Add Top Facility"}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText="Save Facility"
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      width={480}
    >
      <div className="d-flex flex-column gap-3 py-2">
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Facility Name *
          </label>
          <Input
            value={form.label}
            onChange={(e) => {
              const label = e.target.value;
              onChangeForm({
                label,
                icon: isEditing ? form.icon : guessFacilityIconKey(label),
              });
            }}
            placeholder="e.g., Free Wi-Fi"
          />
        </div>
        <div>
          <div className="d-flex align-items-center gap-2 mb-2">
            <FlatPresetIcon iconKey={form.icon} />
            <label className="form-label m-0" style={{ fontSize: 12, fontWeight: 600 }}>
              Select Icon
            </label>
          </div>
          <IconGridPicker
            value={form.icon}
            onChange={(icon) => onChangeForm({ ...form, icon })}
            maxHeight={195}
          />
        </div>
      </div>
    </Modal>
  );
}
