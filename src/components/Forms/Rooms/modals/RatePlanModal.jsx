import React, { useMemo, useState } from "react";
import { Button, Drawer, Input, InputNumber, Select, Switch } from "antd";
import { FaCheckCircle, FaPlus } from "react-icons/fa";
import { matchAmenityIconUri } from "../../../../utils/amenityIcons";
import { getPlanFeatureIcon } from "../../../../utils/planFeatureIcons";

const MEAL_OPTIONS = [
  { label: "Room Only (No Meals)", value: "none" },
  { label: "Breakfast Included", value: "breakfast" },
  { label: "Breakfast & Lunch/Dinner", value: "half_board" },
  { label: "Full Board (All Meals)", value: "full_board" },
];

const DEFAULT_PLAN_PERKS = [
  "Free cancellation",
  "Breakfast included",
  "Breakfast and lunch/dinner",
  "Free parking",
  "High-Speed Wi-Fi",
  "AC",
  "Smart TV",
  "Private Pool",
  "Living Area",
  "Kitchenette",
  "Private Balcony",
];

export default function RatePlanModal({
  open,
  editing,
  roomName,
  basePrice = 0,
  form,
  onChangeForm,
  coupons = [],
  allAmenities = [],
  saving = false,
  onCancel,
  onSave,
}) {
  const [customFeature, setCustomFeature] = useState("");

  const featureChoices = useMemo(() => {
    const map = new Map();
    const push = (label, dbIcon = null, source = "perk") => {
      const clean = String(label || "").trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { label: clean, dbIcon, source });
      } else if (dbIcon && !map.get(key).dbIcon) {
        map.set(key, { ...map.get(key), dbIcon, source });
      }
    };

    (Array.isArray(allAmenities) ? allAmenities : []).forEach((a) =>
      push(a?.name || a?.aminities_name, a?.icon || a?.aminites_image || null, "amenity")
    );
    DEFAULT_PLAN_PERKS.forEach((f) => push(f, null, "perk"));
    (Array.isArray(form.features) ? form.features : []).forEach((f) =>
      push(f, null, "custom")
    );

    return Array.from(map.values());
  }, [allAmenities, form.features]);

  const selectedFeaturesLower = useMemo(
    () =>
      new Set(
        (Array.isArray(form.features) ? form.features : []).map((f) =>
          String(f).trim().toLowerCase()
        )
      ),
    [form.features]
  );

  const toggleFeature = (label) => {
    const list = Array.isArray(form.features) ? form.features : [];
    const target = label.toLowerCase();
    const exists = list.some((f) => String(f).trim().toLowerCase() === target);
    const next = exists
      ? list.filter((f) => String(f).trim().toLowerCase() !== target)
      : [...list, label];
    onChangeForm({ ...form, features: next });
  };

  const addCustomFeature = () => {
    const clean = customFeature.trim();
    if (!clean) return;
    if (!selectedFeaturesLower.has(clean.toLowerCase())) {
      onChangeForm({
        ...form,
        features: [...(Array.isArray(form.features) ? form.features : []), clean],
      });
    }
    setCustomFeature("");
  };

  const previewFinalPrice =
    form.price_mode === "fixed"
      ? Number(form.price_amount || 0)
      : Number(basePrice || 0) + Number(form.price_amount || 0);

  return (
    <Drawer
      open={open}
      placement="right"
      width={560}
      destroyOnClose
      onClose={onCancel}
      title={
        editing
          ? `Edit Package — ${roomName || "Room"}`
          : `Add Package — ${roomName || "Room"}`
      }
      extra={
        <div className="d-flex align-items-center gap-2">
          <Button onClick={onCancel}>Cancel</Button>
          <Button
            type="primary"
            loading={saving}
            onClick={onSave}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            {editing ? "Save Changes" : "Add Package"}
          </Button>
        </div>
      }
      styles={{
        body: { padding: "16px 20px 28px", background: "#f7f8fb" },
        wrapper: { maxWidth: "96vw" },
      }}
    >
      <div className="d-flex flex-column gap-3 cnr-modern-form">
        <div className="bg-white rounded-3 border p-3" style={{ borderColor: "#e8e1d7" }}>
          <div className="d-flex flex-column gap-3">
            <div className="row g-2">
              <div className="col-12 col-sm-7">
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                  Plan Name *
                </label>
                <Input
                  value={form.plan_name}
                  onChange={(e) => onChangeForm({ ...form, plan_name: e.target.value })}
                  placeholder="e.g., Room Only or Room + Breakfast"
                />
              </div>
              <div className="col-12 col-sm-5">
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                  Meal Plan
                </label>
                <Select
                  value={form.meal_type}
                  onChange={(val) => onChangeForm({ ...form, meal_type: val })}
                  style={{ width: "100%" }}
                  options={MEAL_OPTIONS}
                />
              </div>
            </div>

            <div className="row g-2 align-items-end">
              <div className="col-12 col-sm-4">
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                  Price Calculation
                </label>
                <Select
                  value={form.price_mode}
                  onChange={(val) => onChangeForm({ ...form, price_mode: val })}
                  style={{ width: "100%" }}
                  options={[
                    { label: "Add to base (+₹)", value: "offset" },
                    { label: "Fixed rate (₹)", value: "fixed" },
                  ]}
                />
              </div>
              <div className="col-12 col-sm-4">
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                  {form.price_mode === "fixed" ? "Nightly Price (₹) *" : "Extra / Night (₹)"}
                </label>
                <InputNumber
                  min={0}
                  step={100}
                  value={form.price_amount}
                  onChange={(val) => onChangeForm({ ...form, price_amount: Number(val || 0) })}
                  style={{ width: "100%" }}
                  addonBefore="₹"
                />
              </div>
              <div className="col-12 col-sm-4">
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                  Coupon Badge
                </label>
                <Select
                  allowClear
                  placeholder="None"
                  value={form.coupon_code || undefined}
                  onChange={(val) => onChangeForm({ ...form, coupon_code: val || "" })}
                  style={{ width: "100%" }}
                  options={coupons.map((c) => ({ label: c.label, value: c.code }))}
                />
              </div>
            </div>

            {Number(basePrice || 0) > 0 && (
              <div
                className="d-flex align-items-center justify-content-between rounded-2 px-3 py-2"
                style={{ background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: 12 }}
              >
                <span style={{ color: "#475569" }}>
                  Room base rate: <strong>₹{Number(basePrice).toLocaleString("en-IN")}</strong>
                </span>
                <span style={{ color: "#16284c", fontWeight: 700, fontSize: 13 }}>
                  Final: ₹{previewFinalPrice.toLocaleString("en-IN")} / night
                </span>
              </div>
            )}

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 pt-1">
              <div className="d-flex align-items-center gap-2">
                <Switch
                  size="small"
                  checked={Boolean(form.free_cancellation)}
                  onChange={(checked) =>
                    onChangeForm({ ...form, free_cancellation: checked })
                  }
                />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "#16284c" }}>
                  Free Cancellation
                </span>
              </div>

              <div className="d-flex align-items-center gap-2">
                <Switch
                  size="small"
                  checked={Boolean(form.is_active)}
                  onChange={(checked) => onChangeForm({ ...form, is_active: checked })}
                />
                <span style={{ fontSize: 12.5, fontWeight: 600, color: "#16284c" }}>
                  Active on Website
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-height real-time selectable features & amenities with SVG icons */}
        <div className="bg-white rounded-3 border p-3" style={{ borderColor: "#e8e1d7" }}>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <label className="form-label mb-0" style={{ fontSize: 12.5, fontWeight: 700, color: "#16284c" }}>
              Included Features &amp; Amenities ({selectedFeaturesLower.size} Selected)
            </label>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))",
              gap: 8,
            }}
          >
            {featureChoices.map((fc) => {
              const isSelected = selectedFeaturesLower.has(fc.label.toLowerCase());
              const reactIcon = getPlanFeatureIcon(fc.label, 14, isSelected ? "#13478a" : "#475569");
              const imgUri = fc.dbIcon || (!reactIcon ? matchAmenityIconUri(fc.label) : null);

              return (
                <button
                  key={fc.label}
                  type="button"
                  onClick={() => toggleFeature(fc.label)}
                  className="d-flex align-items-center gap-2 text-start rounded-2 px-2 py-2"
                  style={{
                    border: isSelected ? "1.5px solid #13478a" : "1px solid #e2e8f0",
                    background: isSelected ? "#eef4fc" : "#ffffff",
                    cursor: "pointer",
                    minHeight: 40,
                  }}
                >
                  <span
                    className="d-inline-flex align-items-center justify-content-center"
                    style={{ width: 22, height: 22, flexShrink: 0 }}
                  >
                    {imgUri ? (
                      <img
                        src={imgUri}
                        alt=""
                        style={{ width: 18, height: 18, objectFit: "contain", display: "block" }}
                      />
                    ) : (
                      reactIcon
                    )}
                  </span>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? "#16284c" : "#334155",
                      flex: 1,
                      minWidth: 0,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {fc.label}
                  </span>
                  {isSelected && (
                    <FaCheckCircle size={12} color="#13478a" style={{ flexShrink: 0 }} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="d-flex align-items-center gap-2 mt-3">
            <Input
              placeholder="Add custom feature (e.g., Welcome drink)"
              value={customFeature}
              onChange={(e) => setCustomFeature(e.target.value)}
              onPressEnter={addCustomFeature}
            />
            <Button icon={<FaPlus size={10} />} onClick={addCustomFeature}>
              Add
            </Button>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
