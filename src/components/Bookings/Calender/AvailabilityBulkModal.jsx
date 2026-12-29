import React, { useEffect, useState } from "react";
import { Input, Modal, Select, message } from "antd";
import { post } from "../../../services/ApiRouting";

export default function AvailabilityBulkModal({
  open,
  onClose,
  rooms = [],
  initial = null,
  accessToken,
  onSaved,
}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    room_id: "",
    room_no: "",
    from: "",
    to: "",
    status: "available",
    daily_price: "",
    note: "",
  });

  useEffect(() => {
    if (!open) return;
    setForm({
      room_id:
        initial?.room_id !== undefined && initial?.room_id !== null
          ? String(initial.room_id)
          : rooms.length > 0
          ? "all"
          : "",
      room_no: initial?.room_no || "",
      from: initial?.from || "",
      to: initial?.to || initial?.from || "",
      status: initial?.status || "available",
      daily_price:
        initial?.daily_price !== undefined && initial?.daily_price !== null
          ? String(initial.daily_price)
          : "",
      note: initial?.note || "",
    });
  }, [open, initial, rooms]);

  const selectedRoom =
    form.room_id && form.room_id !== "all"
      ? rooms.find((r) => String(r.id) === String(form.room_id))
      : null;

  const handleSave = async () => {
    if (!form.room_id || !form.from || !form.to) {
      message.warning("Select a room and date range.");
      return;
    }
    if (form.to < form.from) {
      message.warning("End date must be on or after start date.");
      return;
    }

    const targets =
      form.room_id === "all"
        ? rooms
        : rooms.filter((r) => String(r.id) === String(form.room_id));

    if (!targets.length) {
      message.warning("No rooms available to update.");
      return;
    }

    try {
      setSaving(true);
      const errors = [];
      let updatedCount = 0;

      for (const room of targets) {
        try {
          await post(
            "/room-availability",
            {
              room_id: room.id,
              room_no: form.room_id === "all" ? "" : form.room_no || "",
              from: form.from,
              to: form.to,
              status: form.status,
              daily_price:
                form.daily_price !== "" ? Number(form.daily_price) : null,
              note: form.note,
            },
            { Authorization: "Bearer " + accessToken }
          );
          updatedCount += 1;
        } catch (err) {
          errors.push(
            `${room.room_villa_name}: ${
              err?.response?.data?.message || "Failed"
            }`
          );
        }
      }

      if (updatedCount > 0) {
        message.success(
          targets.length > 1
            ? `Updated ${updatedCount} of ${targets.length} rooms`
            : "Availability & rates updated"
        );
      }
      if (errors.length > 0) {
        message.warning(errors[0]);
      } else {
        onClose();
      }
      if (onSaved) onSaved();
    } finally {
      setSaving(false);
    }
  };

  const titleLabel =
    form.room_id === "all"
      ? "Bulk Update Rates & Availability — All Rooms"
      : selectedRoom
      ? `Update Rates & Availability — ${selectedRoom.room_villa_name}`
      : "Update Rates & Availability";

  return (
    <Modal
      open={open}
      centered
      title={titleLabel}
      onCancel={onClose}
      onOk={handleSave}
      confirmLoading={saving}
      okText="Save Changes"
      okButtonProps={{
        style: { background: "#16284c", borderColor: "#16284c", fontWeight: 600 },
      }}
      width={500}
    >
      <div className="d-flex flex-column gap-3 py-2">
        <div>
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
            Room / Villa
          </label>
          <Select
            value={form.room_id}
            onChange={(val) => setForm((f) => ({ ...f, room_id: val, room_no: "" }))}
            style={{ width: "100%" }}
            options={[
              ...(rooms.length > 1 ? [{ label: `All Rooms (${rooms.length})`, value: "all" }] : []),
              ...rooms.map((r) => ({
                label: `${r.room_villa_name}${r.price ? ` · Base ₹${Number(r.price).toLocaleString("en-IN")}` : ""}`,
                value: String(r.id),
              })),
            ]}
          />
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              From Date
            </label>
            <Input
              type="date"
              value={form.from}
              onChange={(e) => setForm((f) => ({ ...f, from: e.target.value }))}
            />
          </div>
          <div className="col-6">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              To Date
            </label>
            <Input
              type="date"
              value={form.to}
              onChange={(e) => setForm((f) => ({ ...f, to: e.target.value }))}
            />
          </div>
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Status
            </label>
            <Select
              value={form.status}
              onChange={(val) => setForm((f) => ({ ...f, status: val }))}
              style={{ width: "100%" }}
              options={[
                { label: "Available", value: "available" },
                { label: "Blocked", value: "blocked" },
                { label: "Maintenance", value: "maintenance" },
              ]}
            />
          </div>
          <div className="col-6">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Room Unit (Optional)
            </label>
            <Select
              disabled={form.room_id === "all" || !selectedRoom}
              value={form.room_no}
              onChange={(val) => setForm((f) => ({ ...f, room_no: val }))}
              style={{ width: "100%" }}
              options={[
                { label: "All Units (Listing)", value: "" },
                ...((selectedRoom?.rooms || []).map((u) => ({
                  label: `Unit ${u.room_no}`,
                  value: u.room_no,
                }))),
              ]}
            />
          </div>
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Daily Rate Override (₹)
            </label>
            <Input
              type="number"
              min={0}
              placeholder="Leave blank to clear override"
              value={form.daily_price}
              onChange={(e) => setForm((f) => ({ ...f, daily_price: e.target.value }))}
            />
          </div>
          <div className="col-6">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Internal Note
            </label>
            <Input
              placeholder="e.g., Peak weekend rate"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
