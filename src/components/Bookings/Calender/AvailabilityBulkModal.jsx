import React, { useEffect, useState } from "react";
import { Checkbox, Input, Modal, Select, message } from "antd";
import { post } from "../../../services/ApiRouting";

const WEEKDAY_OPTS = [
  { label: "Mon", value: 1 },
  { label: "Tue", value: 2 },
  { label: "Wed", value: 3 },
  { label: "Thu", value: 4 },
  { label: "Fri", value: 5 },
  { label: "Sat", value: 6 },
  { label: "Sun", value: 0 },
];
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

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
    room_ids: [],
    room_no: "",
    from: "",
    to: "",
    weekdays: ALL_DAYS,
    status: "available",
    price_adjust_type: "keep",
    price_adjust_value: "",
    min_stay: "",
    clear_min_stay: false,
    note: "",
  });

  useEffect(() => {
    if (!open) return;
    let defaultIds = [];
    if (Array.isArray(initial?.room_ids) && initial.room_ids.length) {
      defaultIds = initial.room_ids.map(String);
    } else if (initial?.room_id === "all") {
      defaultIds = rooms.map((r) => String(r.id));
    } else if (
      initial?.room_id !== undefined &&
      initial?.room_id !== null &&
      initial?.room_id !== ""
    ) {
      defaultIds = [String(initial.room_id)];
    } else if (rooms.length > 0) {
      defaultIds = [String(rooms[0].id)];
    }

    const hasInitialPrice =
      initial?.daily_price !== undefined &&
      initial?.daily_price !== null &&
      String(initial.daily_price) !== "";

    setForm({
      room_ids: defaultIds,
      room_no: defaultIds.length === 1 ? initial?.room_no || "" : "",
      from: initial?.from || "",
      to: initial?.to || initial?.from || "",
      weekdays: ALL_DAYS,
      status: initial?.status || "available",
      price_adjust_type: hasInitialPrice ? "fixed" : "keep",
      price_adjust_value: hasInitialPrice ? String(initial.daily_price) : "",
      min_stay:
        initial?.min_stay !== undefined &&
        initial?.min_stay !== null &&
        Number(initial.min_stay) > 1
          ? String(initial.min_stay)
          : "",
      clear_min_stay: false,
      note: initial?.note || "",
    });
  }, [open, initial, rooms]);

  const singleRoom =
    form.room_ids.length === 1
      ? rooms.find((r) => String(r.id) === String(form.room_ids[0]))
      : null;
  const singleRoomUnits = Array.isArray(singleRoom?.rooms) ? singleRoom.rooms : [];
  const showUnitSelect = Boolean(singleRoom && singleRoomUnits.length >= 2);
  const isMultiDay = Boolean(form.from && form.to && form.to > form.from);
  const showClearMinStay =
    isMultiDay || Number(initial?.min_stay || 0) > 1;

  const handleSave = async () => {
    if (!form.room_ids.length || !form.from || !form.to) {
      message.warning("Select at least one room category and date range.");
      return;
    }
    if (form.to < form.from) {
      message.warning("End date must be on or after start date.");
      return;
    }
    if (isMultiDay && !form.weekdays.length) {
      message.warning("Select at least one day of the week.");
      return;
    }
    if (
      ["fixed", "percent_up", "percent_down"].includes(form.price_adjust_type) &&
      (form.price_adjust_value === "" || Number(form.price_adjust_value) < 0)
    ) {
      message.warning("Enter a valid rate value or choose Keep / Clear.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        room_ids: form.room_ids.map(Number),
        room_no: showUnitSelect ? form.room_no || "" : "",
        from: form.from,
        to: form.to,
        weekdays: isMultiDay ? form.weekdays : ALL_DAYS,
        status: form.status,
        price_adjust_type: form.price_adjust_type,
        price_adjust_value: ["fixed", "percent_up", "percent_down"].includes(
          form.price_adjust_type
        )
          ? Number(form.price_adjust_value)
          : null,
        min_stay: form.clear_min_stay
          ? null
          : form.min_stay !== ""
          ? Number(form.min_stay)
          : null,
        clear_min_stay: form.clear_min_stay,
        note: form.note,
      };

      const resp = await post("/room-availability", payload, {
        Authorization: "Bearer " + accessToken,
      });

      message.success(resp?.message || "Availability & rates updated");
      if (Array.isArray(resp?.conflicts) && resp.conflicts.length > 0) {
        message.warning(resp.conflicts[0]);
      } else {
        onClose();
      }
      if (onSaved) onSaved();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not update availability");
    } finally {
      setSaving(false);
    }
  };

  const titleLabel =
    form.room_ids.length > 1
      ? `Bulk Update — ${form.room_ids.length} Room Categories`
      : singleRoom
      ? `Update Rates & Availability — ${singleRoom.room_villa_name}`
      : "Update Rates & Availability";

  const valueLabel =
    form.price_adjust_type === "fixed"
      ? "Daily Rate (₹)"
      : form.price_adjust_type === "percent_up"
      ? "Increase By (%)"
      : form.price_adjust_type === "percent_down"
      ? "Decrease By (%)"
      : "";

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
          <div className="d-flex justify-content-between align-items-center mb-1">
            <label className="form-label mb-0" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Room Categories
            </label>
            {rooms.length > 1 && (
              <div className="d-flex gap-2" style={{ fontSize: 11 }}>
                <button
                  type="button"
                  className="border-0 bg-transparent p-0"
                  style={{ color: "#13478a", fontWeight: 600, cursor: "pointer" }}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      room_ids: rooms.map((r) => String(r.id)),
                      room_no: "",
                    }))
                  }
                >
                  Select All
                </button>
                <button
                  type="button"
                  className="border-0 bg-transparent p-0"
                  style={{ color: "#64748b", cursor: "pointer" }}
                  onClick={() => setForm((f) => ({ ...f, room_ids: [], room_no: "" }))}
                >
                  Clear
                </button>
              </div>
            )}
          </div>
          <Select
            mode="multiple"
            allowClear
            placeholder="Select room categories"
            value={form.room_ids}
            onChange={(vals) =>
              setForm((f) => ({
                ...f,
                room_ids: vals,
                room_no: vals.length === 1 ? f.room_no : "",
              }))
            }
            style={{ width: "100%" }}
            maxTagCount="responsive"
            options={rooms.map((r) => ({
              label: `${r.room_villa_name}${r.price ? ` · ₹${Number(r.price).toLocaleString("en-IN")}` : ""}`,
              value: String(r.id),
            }))}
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

        {isMultiDay && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label mb-0" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                Apply On Days
              </label>
              <div className="d-flex gap-2" style={{ fontSize: 11 }}>
                <button
                  type="button"
                  className="border-0 bg-transparent p-0"
                  style={{ color: "#13478a", fontWeight: 600, cursor: "pointer" }}
                  onClick={() => setForm((f) => ({ ...f, weekdays: ALL_DAYS }))}
                >
                  All
                </button>
                <button
                  type="button"
                  className="border-0 bg-transparent p-0"
                  style={{ color: "#13478a", fontWeight: 600, cursor: "pointer" }}
                  onClick={() => setForm((f) => ({ ...f, weekdays: [1, 2, 3, 4] }))}
                >
                  Mon–Thu
                </button>
                <button
                  type="button"
                  className="border-0 bg-transparent p-0"
                  style={{ color: "#13478a", fontWeight: 600, cursor: "pointer" }}
                  onClick={() => setForm((f) => ({ ...f, weekdays: [5, 6, 0] }))}
                >
                  Fri–Sun
                </button>
              </div>
            </div>
            <Checkbox.Group
              options={WEEKDAY_OPTS}
              value={form.weekdays}
              onChange={(vals) => setForm((f) => ({ ...f, weekdays: vals }))}
            />
          </div>
        )}

        <div className="row g-2">
          <div className={showUnitSelect ? "col-6" : "col-12"}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Status
            </label>
            <Select
              value={form.status}
              onChange={(val) => setForm((f) => ({ ...f, status: val }))}
              style={{ width: "100%" }}
              options={[
                { label: "Available (Open)", value: "available" },
                { label: "Stop Sell (Blocked)", value: "blocked" },
                { label: "Maintenance", value: "maintenance" },
              ]}
            />
          </div>
          {showUnitSelect && (
            <div className="col-6">
              <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                Room Unit
              </label>
              <Select
                value={form.room_no}
                onChange={(val) => setForm((f) => ({ ...f, room_no: val }))}
                style={{ width: "100%" }}
                options={[
                  { label: "All Units", value: "" },
                  ...singleRoomUnits.map((u) => ({
                    label: `Unit #${u.room_no}`,
                    value: String(u.room_no),
                  })),
                ]}
              />
            </div>
          )}
        </div>

        <div className="row g-2">
          <div className={valueLabel ? "col-6" : "col-12"}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Rate Action
            </label>
            <Select
              value={form.price_adjust_type}
              onChange={(val) =>
                setForm((f) => ({ ...f, price_adjust_type: val, price_adjust_value: "" }))
              }
              style={{ width: "100%" }}
              options={[
                { label: "Keep current rate", value: "keep" },
                { label: "Set exact price (₹)", value: "fixed" },
                { label: "Increase by (%)", value: "percent_up" },
                { label: "Decrease by (%)", value: "percent_down" },
                { label: "Reset to base rate", value: "clear" },
              ]}
            />
          </div>
          {valueLabel && (
            <div className="col-6">
              <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                {valueLabel}
              </label>
              <Input
                type="number"
                min={0}
                placeholder={form.price_adjust_type === "fixed" ? "e.g., 15000" : "e.g., 15"}
                value={form.price_adjust_value}
                onChange={(e) => setForm((f) => ({ ...f, price_adjust_value: e.target.value }))}
              />
            </div>
          )}
        </div>

        <div className="row g-2">
          <div className="col-5">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Min Stay (Nights)
            </label>
            <Input
              type="number"
              min={1}
              max={30}
              disabled={form.clear_min_stay}
              placeholder="Optional"
              value={form.min_stay}
              onChange={(e) => setForm((f) => ({ ...f, min_stay: e.target.value }))}
            />
            {showClearMinStay && (
              <Checkbox
                className="mt-1"
                checked={form.clear_min_stay}
                onChange={(e) =>
                  setForm((f) => ({ ...f, clear_min_stay: e.target.checked, min_stay: "" }))
                }
              >
                <span style={{ fontSize: 11, color: "#64748b" }}>Clear min stay</span>
              </Checkbox>
            )}
          </div>
          <div className="col-7">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              Internal Note
            </label>
            <Input
              placeholder="Optional"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
