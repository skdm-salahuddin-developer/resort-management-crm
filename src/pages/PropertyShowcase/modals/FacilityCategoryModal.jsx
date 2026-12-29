import React from "react";
import { Button, Input, Modal } from "antd";
import { FaPlus, FaTrash } from "react-icons/fa";
import IconGridPicker, { FlatPresetIcon } from "../components/IconGridPicker";
import { guessFacilityIconKey } from "../components/rulesConstants";

export default function FacilityCategoryModal({
  open,
  isEditing,
  form,
  onChangeForm,
  newItemText,
  onChangeNewItemText,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  saving,
  onCancel,
  onSave,
}) {
  return (
    <Modal
      centered
      open={open}
      title={isEditing ? "Edit Facility Category" : "Add Facility Category"}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText="Save Category"
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      width={520}
    >
      <div className="d-flex flex-column gap-3 py-2">
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            Category Name *
          </label>
          <Input
            value={form.title}
            onChange={(e) => {
              const title = e.target.value;
              onChangeForm({
                ...form,
                title,
                icon: isEditing ? form.icon : guessFacilityIconKey(title),
              });
            }}
            placeholder="e.g., Room & Bath"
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
            maxHeight={185}
          />
        </div>

        <div>
          <label className="form-label mb-2" style={{ fontSize: 12, fontWeight: 600 }}>
            Facilities Included ({(form.items || []).length})
          </label>

          <div
            className="d-flex flex-column gap-2 mb-2"
            style={{ maxHeight: 170, overflowY: "auto" }}
          >
            {(form.items || []).map((it, idx) => (
              <div key={idx} className="d-flex align-items-center gap-2">
                <Input
                  size="small"
                  value={it.label}
                  onChange={(e) => onUpdateItem(idx, e.target.value)}
                  placeholder="Facility name"
                  style={{ flex: 1 }}
                />
                <Button
                  size="small"
                  danger
                  icon={<FaTrash size={11} />}
                  onClick={() => onRemoveItem(idx)}
                />
              </div>
            ))}
          </div>

          <div className="d-flex align-items-center gap-2">
            <Input
              size="small"
              value={newItemText}
              onChange={(e) => onChangeNewItemText(e.target.value)}
              onPressEnter={onAddItem}
              placeholder="Add facility (e.g., Hairdryer)"
              style={{ flex: 1 }}
            />
            <Button size="small" icon={<FaPlus size={10} />} onClick={onAddItem}>
              Add
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
