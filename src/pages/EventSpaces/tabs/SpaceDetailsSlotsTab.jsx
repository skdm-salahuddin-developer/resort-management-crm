import React from "react";
import { Button, Checkbox, Col, Input, InputNumber, Row, Select, Switch } from "antd";
import { FaPlus, FaTrash } from "react-icons/fa";
import {
  DEFAULT_SLOT,
  FILTER_KEY_OPTIONS,
  OCCASION_SUGGESTIONS,
  SEASON_OPTIONS,
  SETTING_OPTIONS,
} from "../components/eventSpaceConstants";

export default function SpaceDetailsSlotsTab({ draft, onChange, properties = [] }) {
  const updateField = (key, value) => onChange({ ...draft, [key]: value });

  const updateSeating = (idx, key, val) => {
    const next = [...(draft.seating || [])];
    next[idx] = { ...next[idx], [key]: val };
    updateField("seating", next);
  };

  const addSeating = () => {
    updateField("seating", [...(draft.seating || []), { label: "", count: 50 }]);
  };

  const removeSeating = (idx) => {
    updateField(
      "seating",
      (draft.seating || []).filter((_, i) => i !== idx)
    );
  };

  const updateSlot = (idx, patch) => {
    const next = [...(draft.slots || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField("slots", next);
  };

  const addSlot = () => {
    updateField("slots", [...(draft.slots || []), DEFAULT_SLOT()]);
  };

  const removeSlot = (idx) => {
    updateField(
      "slots",
      (draft.slots || []).filter((_, i) => i !== idx)
    );
  };

  const updateSlotOffer = (idx, patch) => {
    const curr = draft.slots[idx]?.offer || { code: "", label: "", season: "winter" };
    const nextOffer = { ...curr, ...patch };
    updateSlot(idx, {
      offer: nextOffer.code || nextOffer.label ? nextOffer : null,
    });
  };

  return (
    <div className="d-flex flex-column gap-3 pb-4">
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="mb-2" style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
          Space Details
        </div>

        <Row gutter={[12, 12]}>
          {properties.length > 1 && (
            <Col xs={24} md={12}>
              <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                Linked Property *
              </label>
              <Select
                className="w-100"
                placeholder="Select main property"
                value={draft.room_id}
                onChange={(val) => updateField("room_id", val)}
                options={properties.map((p) => ({
                  value: p.id,
                  label: `${p.room_villa_name}${p.city ? ` (${p.city})` : ""}`,
                }))}
                showSearch
                optionFilterProp="label"
              />
            </Col>
          )}

          <Col xs={24} md={properties.length > 1 ? 12 : 24}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Space Name *
            </label>
            <Input
              placeholder="e.g. Palm & Sunset Lawn"
              value={draft.name}
              onChange={(e) => updateField("name", e.target.value)}
            />
          </Col>

          <Col xs={24} md={6}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Space Type
            </label>
            <Select
              className="w-100"
              value={draft.setting}
              onChange={(val) => updateField("setting", val)}
              options={SETTING_OPTIONS}
            />
          </Col>

          <Col xs={12} md={5}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Area (sq. ft.)
            </label>
            <InputNumber
              className="w-100"
              min={0}
              value={draft.area_sqft}
              onChange={(val) => updateField("area_sqft", Number(val || 0))}
            />
          </Col>

          <Col xs={12} md={5}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Max Guests
            </label>
            <InputNumber
              className="w-100"
              min={1}
              value={draft.max_guests}
              onChange={(val) => updateField("max_guests", Number(val || 1))}
            />
          </Col>

          <Col xs={18} md={5}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Custom Time Label
            </label>
            <Input
              placeholder="10:00 AM – 6:00 PM"
              value={draft.custom_timing_label}
              onChange={(e) => updateField("custom_timing_label", e.target.value)}
            />
          </Col>

          <Col xs={6} md={3} className="d-flex flex-column justify-content-end pb-1">
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Active
            </label>
            <Switch
              checked={Boolean(draft.is_active)}
              onChange={(val) => updateField("is_active", val)}
              style={{ width: 46 }}
            />
          </Col>

          <Col xs={24}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Description
            </label>
            <Input.TextArea
              rows={2}
              placeholder="Short description of the lawn, hall, courtyard, or conference space..."
              value={draft.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </Col>

          <Col xs={24} md={12}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Suitable Occasions
            </label>
            <Select
              mode="tags"
              className="w-100"
              placeholder="Wedding, Haldi, Birthday..."
              value={draft.events || []}
              onChange={(vals) => updateField("events", vals)}
              options={OCCASION_SUGGESTIONS.map((s) => ({ value: s, label: s }))}
            />
          </Col>

          <Col xs={24} md={12}>
            <label className="form-label mb-1 d-block" style={{ fontSize: 12, fontWeight: 600 }}>
              Show Under Website Filter Tabs
            </label>
            <Checkbox.Group
              options={FILTER_KEY_OPTIONS}
              value={draft.filter_keys || []}
              onChange={(vals) => updateField("filter_keys", vals)}
            />
          </Col>
        </Row>
      </div>

      {/* Seating Capacity */}
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
            Capacity by Seating Setup
          </span>
          <Button size="small" icon={<FaPlus size={10} />} onClick={addSeating}>
            Add Setup
          </Button>
        </div>

        <div className="d-flex flex-column gap-2">
          {(draft.seating || []).map((row, idx) => (
            <div key={idx} className="d-flex align-items-center gap-2">
              <Input
                placeholder="Setup (e.g. Floating, Theatre, Round Table)"
                value={row.label}
                onChange={(e) => updateSeating(idx, "label", e.target.value)}
                style={{ flex: 1 }}
              />
              <InputNumber
                min={1}
                placeholder="Guests"
                value={row.count}
                onChange={(val) => updateSeating(idx, "count", Number(val || 0))}
                style={{ width: 120 }}
              />
              <Button
                size="small"
                danger
                icon={<FaTrash size={10} />}
                onClick={() => removeSeating(idx)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Time Slots */}
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
            Time Slots ({(draft.slots || []).length})
          </span>
          <Button size="small" icon={<FaPlus size={10} />} onClick={addSlot}>
            Add Slot
          </Button>
        </div>

        <div className="d-flex flex-column gap-2">
          {(draft.slots || []).map((slot, idx) => (
            <div
              key={slot.key || idx}
              className="rounded-2 border p-2.5 p-3"
              style={{ borderColor: "#e5e7eb", background: "#fafbfc" }}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <strong style={{ fontSize: 12.5, color: "#16284c" }}>
                  Slot #{idx + 1}
                </strong>
                <Button
                  size="small"
                  danger
                  icon={<FaTrash size={10} />}
                  onClick={() => removeSlot(idx)}
                />
              </div>

              <Row gutter={[10, 10]}>
                <Col xs={24} md={8}>
                  <Input
                    placeholder="Slot Title (e.g. Wedding & Reception)"
                    value={slot.title}
                    onChange={(e) => updateSlot(idx, { title: e.target.value })}
                  />
                </Col>
                <Col xs={12} md={5}>
                  <Input
                    placeholder="Tag (e.g. Evening Slot)"
                    value={slot.slotTag}
                    onChange={(e) => updateSlot(idx, { slotTag: e.target.value })}
                  />
                </Col>
                <Col xs={12} md={6}>
                  <Input
                    placeholder="Timing (4:00 PM – 11:30 PM)"
                    value={slot.timing}
                    onChange={(e) => updateSlot(idx, { timing: e.target.value })}
                  />
                </Col>
                <Col xs={24} md={5}>
                  <Input
                    placeholder="Up to 400 guests"
                    value={slot.guestText}
                    onChange={(e) => updateSlot(idx, { guestText: e.target.value })}
                  />
                </Col>
                <Col xs={24} md={10}>
                  <Input
                    placeholder="Seating summary (e.g. Round Table 240 • Theatre 320)"
                    value={slot.seatingNote}
                    onChange={(e) => updateSlot(idx, { seatingNote: e.target.value })}
                  />
                </Col>
                <Col xs={12} md={4}>
                  <Input
                    placeholder="Offer code"
                    value={slot.offer?.code || ""}
                    onChange={(e) =>
                      updateSlotOffer(idx, { code: e.target.value.toUpperCase() })
                    }
                  />
                </Col>
                <Col xs={12} md={6}>
                  <Input
                    placeholder="Offer label"
                    value={slot.offer?.label || ""}
                    onChange={(e) => updateSlotOffer(idx, { label: e.target.value })}
                  />
                </Col>
                <Col xs={24} md={4}>
                  <Select
                    className="w-100"
                    value={slot.offer?.season || "winter"}
                    onChange={(val) => updateSlotOffer(idx, { season: val })}
                    options={SEASON_OPTIONS}
                  />
                </Col>
                <Col xs={24}>
                  <Select
                    mode="tags"
                    className="w-100"
                    placeholder="Slot highlights (type & press Enter)"
                    value={(slot.items || []).map((it) =>
                      typeof it === "string" ? it : it.label
                    )}
                    onChange={(labels) =>
                      updateSlot(idx, {
                        items: labels.map((lbl) => ({
                          label: lbl,
                          iconKey:
                            (slot.items || []).find(
                              (x) => (typeof x === "string" ? x : x.label) === lbl
                            )?.iconKey || "event",
                        })),
                      })
                    }
                  />
                </Col>
              </Row>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
