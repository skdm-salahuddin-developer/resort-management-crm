import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Col,
  Empty,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Switch,
  Table,
  Tag,
  message,
} from "antd";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { get } from "../../../services/ApiRouting";

const MEAL_TYPE_OPTIONS = [
  { value: "none", label: "No meals included" },
  { value: "breakfast", label: "Breakfast included" },
  { value: "breakfast_dinner", label: "Breakfast & dinner" },
  { value: "all_meals", label: "Breakfast, lunch & dinner" },
];

const MEAL_LABELS = {
  none: "No meals included",
  breakfast: "Breakfast included",
  breakfast_dinner: "Breakfast & dinner",
  all_meals: "Breakfast, lunch & dinner",
};

const PRICE_MODE_OPTIONS = [
  { value: "flat", label: "Flat / Villa per night" },
  { value: "per_guest", label: "Per Guest per night" },
];

const CANCEL_OPTIONS = [
  { value: "free", label: "Free cancellation (tiered)" },
  { value: "partial", label: "Partial refund (tiered)" },
  { value: "non_refundable", label: "Non-refundable (100% fee)" },
];

const DISCOUNT_TYPE_OPTIONS = [
  { value: "none", label: "No built-in offer" },
  { value: "percent", label: "Percentage (% off)" },
  { value: "flat", label: "Flat amount (₹ off / night)" },
];

function computeBuiltInDiscount(listPrice, discountType, discountValue) {
  const safeList = Math.max(0, Number(listPrice || 0));
  const val = Math.max(0, Number(discountValue || 0));
  if (discountType === "percent" && val > 0) {
    return Math.round((safeList * Math.min(90, val)) / 100);
  }
  if (discountType === "flat" && val > 0) {
    return Math.min(safeList, val);
  }
  return 0;
}

const DEFAULT_CANCEL_TIERS = [
  { hours_before: 168, fee_percent: 0 },
  { hours_before: 48, fee_percent: 50 },
  { hours_before: 0, fee_percent: 100 },
];

const TIER_HOUR_OPTIONS = [
  { value: 336, label: "14 days before" },
  { value: 168, label: "7 days before" },
  { value: 120, label: "5 days before" },
  { value: 72, label: "3 days before" },
  { value: 48, label: "48 hrs (2 days) before" },
  { value: 24, label: "24 hrs (1 day) before" },
  { value: 0, label: "Within window / No-show" },
];

function summarizeCancelTiers(tiers = [], mode = "free") {
  if (mode === "non_refundable") return "Non-refundable";
  const sorted = [...(Array.isArray(tiers) && tiers.length > 0 ? tiers : DEFAULT_CANCEL_TIERS)]
    .sort((a, b) => Number(b.hours_before || 0) - Number(a.hours_before || 0));
  return `${sorted.length} periods · ${sorted.map((t) => `${Number(t.fee_percent || 0)}%`).join(" → ")}`;
}

const DIETARY_OPTIONS = [
  { value: "veg", label: "Veg" },
  { value: "non_veg", label: "Non-Veg" },
  { value: "jain", label: "Jain" },
];

const DIETARY_COLORS = {
  veg: "green",
  non_veg: "red",
  jain: "orange",
};

const DIETARY_LABELS = {
  veg: "Veg",
  non_veg: "Non-Veg",
  jain: "Jain",
};

const MEAL_TIMING_FIELDS = [
  { key: "breakfast", label: "Breakfast", placeholder: "e.g. 8:00 AM – 10:30 AM" },
  { key: "lunch", label: "Lunch", placeholder: "e.g. 1:00 PM – 2:30 PM" },
  { key: "evening_tea", label: "Evening Tea / Snacks", placeholder: "e.g. 4:30 PM – 6:00 PM" },
  { key: "dinner", label: "Dinner", placeholder: "e.g. 8:00 PM – 10:00 PM" },
];

const EMPTY_FORM = {
  key: "",
  plan_name: "",
  meal_type: "breakfast",
  meal_note: "",
  dietary: ["veg"],
  meal_timings: {},
  extra_adult_meal_price: 0,
  extra_child_meal_price: 0,
  price_mode: "flat",
  price_amount: 0,
  discount_type: "none",
  discount_value: 0,
  discount_label: "",
  cancellation: "free",
  cancellation_tiers: DEFAULT_CANCEL_TIERS,
  coupon_code: "",
  is_active: true,
};

export default function VillaPackagePlansEditor({
  plans = [],
  basePrice = 0,
  packageName = "",
  onChange,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingIdx, setEditingIdx] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [liveCoupons, setLiveCoupons] = useState([]);

  useEffect(() => {
    let active = true;
    get("/public/coupons")
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        setLiveCoupons(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const couponOptions = useMemo(() => {
    const opts = [
      { value: "", label: "None (let guest apply any coupon)" },
      { value: "NONE", label: "No linked coupon" },
    ];
    const seen = new Set(["", "NONE"]);
    liveCoupons.forEach((c) => {
      const code = String(c?.code || "").trim().toUpperCase();
      if (!code || seen.has(code)) return;
      seen.add(code);
      const benefit =
        c.type === "percent"
          ? `${Number(c.value || 0)}% off`
          : `₹${Number(c.value || 0).toLocaleString("en-IN")} off`;
      const nightsTxt = Number(c.minNights || 1) > 1 ? ` · ${c.minNights}+ nts` : "";
      opts.push({ value: code, label: `${code} (${benefit}${nightsTxt})` });
    });
    const current = String(form.coupon_code || "").trim().toUpperCase();
    if (current && !seen.has(current)) {
      opts.push({ value: current, label: current });
    }
    return opts;
  }, [liveCoupons, form.coupon_code]);

  const openAdd = () => {
    setEditingIdx(null);
    setForm({
      ...EMPTY_FORM,
      key: `plan-${Date.now()}`,
    });
    setModalOpen(true);
  };

  const openEdit = (idx) => {
    const row = plans[idx];
    if (!row) return;
    setEditingIdx(idx);
    setForm({
      key: row.key || `plan-${idx + 1}`,
      plan_name: row.plan_name || "",
      meal_type: row.meal_type || "none",
      meal_note: row.meal_note || "",
      dietary: Array.isArray(row.dietary) ? [...row.dietary] : [],
      meal_timings:
        row.meal_timings && typeof row.meal_timings === "object"
          ? { ...row.meal_timings }
          : {},
      extra_adult_meal_price: Number(row.extra_adult_meal_price || 0),
      extra_child_meal_price: Number(row.extra_child_meal_price || 0),
      price_mode: row.price_mode || "flat",
      price_amount: Number(row.price_amount || 0),
      discount_type: ["percent", "flat"].includes(row.discount_type)
        ? row.discount_type
        : "none",
      discount_value: Number(row.discount_value || 0),
      discount_label: String(row.discount_label || ""),
      cancellation: row.cancellation || "free",
      cancellation_tiers:
        row.cancellation === "non_refundable"
          ? []
          : Array.isArray(row.cancellation_tiers) && row.cancellation_tiers.length > 0
          ? row.cancellation_tiers.map((t) => ({
              hours_before: Number(t.hours_before ?? t.hoursBefore ?? 0),
              fee_percent: Number(t.fee_percent ?? t.feePercent ?? 0),
            }))
          : DEFAULT_CANCEL_TIERS.map((t) => ({ ...t })),
      coupon_code: String(row.coupon_code || "").toUpperCase(),
      is_active: row.is_active !== false,
    });
    setModalOpen(true);
  };

  const handleSaveModal = () => {
    const cleanName = String(form.plan_name || "").trim();
    if (!cleanName) {
      message.warning("Please enter a plan name");
      return;
    }
    const cleanTimings = {};
    if (form.meal_type !== "none" && form.meal_timings && typeof form.meal_timings === "object") {
      MEAL_TIMING_FIELDS.forEach(({ key }) => {
        const val = String(form.meal_timings[key] || "").trim();
        if (val) cleanTimings[key] = val;
      });
    }
    const cleanRow = {
      ...form,
      plan_name: cleanName,
      meal_note: String(form.meal_note || "").trim(),
      dietary:
        form.meal_type === "none"
          ? []
          : Array.isArray(form.dietary)
          ? form.dietary
          : [],
      meal_timings: cleanTimings,
      extra_adult_meal_price:
        form.meal_type === "none" ? 0 : Math.max(0, Number(form.extra_adult_meal_price || 0)),
      extra_child_meal_price:
        form.meal_type === "none" ? 0 : Math.max(0, Number(form.extra_child_meal_price || 0)),
      price_amount: Math.max(0, Number(form.price_amount || 0)),
      discount_type:
        ["percent", "flat"].includes(form.discount_type) && Number(form.discount_value || 0) > 0
          ? form.discount_type
          : "none",
      discount_value:
        form.discount_type === "percent"
          ? Math.max(0, Math.min(90, Number(form.discount_value || 0)))
          : form.discount_type === "flat"
          ? Math.max(0, Number(form.discount_value || 0))
          : 0,
      discount_label:
        ["percent", "flat"].includes(form.discount_type) && Number(form.discount_value || 0) > 0
          ? String(form.discount_label || "").trim()
          : "",
      cancellation_tiers: (() => {
        if (form.cancellation === "non_refundable") return [];
        const byHours = new Map();
        (Array.isArray(form.cancellation_tiers) ? form.cancellation_tiers : []).forEach((t) => {
          const h = Math.max(0, Math.min(720, Number(t.hours_before ?? 0)));
          const fp = Math.max(0, Math.min(100, Number(t.fee_percent ?? 0)));
          byHours.set(h, { hours_before: h, fee_percent: fp });
        });
        if (byHours.size === 0) {
          DEFAULT_CANCEL_TIERS.forEach((t) => byHours.set(t.hours_before, { ...t }));
        }
        if (!byHours.has(0)) {
          byHours.set(0, { hours_before: 0, fee_percent: 100 });
        }
        return Array.from(byHours.values()).sort((a, b) => b.hours_before - a.hours_before);
      })(),
    };
    if (editingIdx === null) {
      onChange([...plans, cleanRow]);
    } else {
      onChange(plans.map((p, i) => (i === editingIdx ? cleanRow : p)));
    }
    setModalOpen(false);
  };

  const handleToggle = (idx) => {
    onChange(
      plans.map((p, i) =>
        i === idx ? { ...p, is_active: p.is_active === false } : p
      )
    );
  };

  const handleDelete = (idx) => {
    if (plans.length <= 1) {
      message.warning("Keep at least one meal plan variant");
      return;
    }
    onChange(plans.filter((_, i) => i !== idx));
  };

  const listNightly = Number(basePrice || 0) + Number(form.price_amount || 0);
  const builtInOff =
    form.price_mode === "per_guest"
      ? 0
      : computeBuiltInDiscount(listNightly, form.discount_type, form.discount_value);
  const finalNightly = Math.max(0, listNightly - builtInOff);
  const finalPreview =
    form.price_mode === "per_guest"
      ? `₹${Number(basePrice || 0).toLocaleString("en-IN")} + ₹${Number(
          form.price_amount || 0
        ).toLocaleString("en-IN")}/guest${
          form.discount_type !== "none" && Number(form.discount_value || 0) > 0
            ? form.discount_type === "percent"
              ? ` (-${Math.min(90, Number(form.discount_value))}%)`
              : ` (-₹${Number(form.discount_value).toLocaleString("en-IN")})`
            : ""
        }`
      : builtInOff > 0
      ? `₹${finalNightly.toLocaleString("en-IN")} / night (was ₹${listNightly.toLocaleString(
          "en-IN"
        )}, -₹${builtInOff.toLocaleString("en-IN")})`
      : `₹${listNightly.toLocaleString("en-IN")} / night`;

  const columns = [
    {
      title: "Plan Name",
      dataIndex: "plan_name",
      key: "plan_name",
      render: (name, row) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 12.5, color: "#16284c" }}>
            {name}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
            <Tag
              color={
                row.cancellation === "non_refundable"
                  ? "red"
                  : row.cancellation === "partial"
                  ? "orange"
                  : "green"
              }
              style={{ margin: 0, fontSize: 10, lineHeight: "16px" }}
            >
              {row.cancellation === "non_refundable"
                ? "Non-refundable"
                : row.cancellation === "partial"
                ? "Partial refund"
                : "Free cancellation"}
            </Tag>
            {row.cancellation !== "non_refundable" && (
              <span style={{ fontSize: 10, color: "#64748b" }}>
                {summarizeCancelTiers(row.cancellation_tiers, row.cancellation)}
              </span>
            )}
            {row.discount_type && row.discount_type !== "none" && Number(row.discount_value || 0) > 0 && (
              <Tag color="green" style={{ margin: 0, fontSize: 9.5, lineHeight: "15px" }}>
                {row.discount_label || "Package Offer"}:{" "}
                {row.discount_type === "percent"
                  ? `${row.discount_value}% off`
                  : `₹${Number(row.discount_value).toLocaleString("en-IN")} off`}
              </Tag>
            )}
            {row.coupon_code && row.coupon_code !== "NONE" && (
              <Tag color="gold" style={{ margin: 0, fontSize: 9.5, lineHeight: "15px" }}>
                +{row.coupon_code}
              </Tag>
            )}
            <span style={{ fontSize: 10.5, color: "#64748b" }}>
              {row.price_mode === "per_guest" ? "Per guest" : "Flat / villa"}
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "Meal",
      dataIndex: "meal_type",
      key: "meal_type",
      width: 210,
      render: (mt, row) => {
        const diets = Array.isArray(row.dietary) ? row.dietary : [];
        return (
          <div>
            <span style={{ fontSize: 12, color: "#475569" }}>
              {MEAL_LABELS[mt] || "No meals included"}
            </span>
            {mt !== "none" && diets.length > 0 && (
              <div className="d-flex flex-wrap gap-1 mt-1">
                {diets.map((d) => (
                  <Tag
                    key={d}
                    color={DIETARY_COLORS[d] || "default"}
                    style={{ margin: 0, fontSize: 9.5, lineHeight: "15px", padding: "0 5px" }}
                  >
                    {DIETARY_LABELS[d] || d}
                  </Tag>
                ))}
              </div>
            )}
            {row.meal_note && (
              <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
                {row.meal_note}
              </div>
            )}
            {mt !== "none" &&
              (Number(row.extra_adult_meal_price || 0) > 0 ||
                Number(row.extra_child_meal_price || 0) > 0) && (
                <div style={{ fontSize: 10, color: "#475569", marginTop: 2 }}>
                  Extra meal:{" "}
                  {[
                    Number(row.extra_adult_meal_price || 0) > 0
                      ? `Adult ₹${Number(row.extra_adult_meal_price).toLocaleString("en-IN")}`
                      : null,
                    Number(row.extra_child_meal_price || 0) > 0
                      ? `Child ₹${Number(row.extra_child_meal_price).toLocaleString("en-IN")}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              )}
            {mt !== "none" &&
              row.meal_timings &&
              Object.values(row.meal_timings).some((v) => String(v || "").trim()) && (
                <div style={{ fontSize: 10, color: "#13478a", marginTop: 2 }}>
                  {
                    Object.values(row.meal_timings).filter((v) =>
                      String(v || "").trim()
                    ).length
                  }{" "}
                  meal timings set
                </div>
              )}
          </div>
        );
      },
    },
    {
      title: "Extra ₹",
      key: "price_amount",
      width: 110,
      align: "right",
      render: (_, row) => (
        <span style={{ fontSize: 12, color: "#475569" }}>
          +₹{Number(row.price_amount || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      title: "Final / Night",
      key: "final",
      width: 130,
      align: "right",
      render: (_, row) => {
        const rawPrice =
          row.price_mode === "per_guest"
            ? Number(basePrice || 0)
            : Number(basePrice || 0) + Number(row.price_amount || 0);
        const off =
          row.price_mode === "per_guest"
            ? 0
            : computeBuiltInDiscount(rawPrice, row.discount_type, row.discount_value);
        const netPrice = Math.max(0, rawPrice - off);
        return (
          <div style={{ lineHeight: 1.2 }}>
            {off > 0 && (
              <div
                style={{
                  fontSize: 10.5,
                  color: "#94a3b8",
                  textDecoration: "line-through",
                }}
              >
                ₹{rawPrice.toLocaleString("en-IN")}
              </div>
            )}
            <strong
              style={{
                fontSize: 12.5,
                color: off > 0 ? "#15803d" : "#16284c",
              }}
            >
              {row.price_mode === "per_guest"
                ? `₹${rawPrice.toLocaleString("en-IN")}+`
                : `₹${netPrice.toLocaleString("en-IN")}`}
            </strong>
          </div>
        );
      },
    },
    {
      title: "Active",
      key: "is_active",
      width: 72,
      align: "center",
      render: (_, row, idx) => (
        <Switch
          size="small"
          checked={row.is_active !== false}
          onChange={() => handleToggle(idx)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 84,
      align: "center",
      render: (_, __, idx) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={10} />}
            onClick={() => openEdit(idx)}
          />
          <Popconfirm
            title="Delete this meal plan?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(idx)}
          >
            <Button
              size="small"
              danger
              disabled={plans.length <= 1}
              icon={<FaTrash size={10} />}
            />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div
      className="bg-white rounded-3 border p-3"
      style={{ borderColor: "#e8e1d7" }}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div>
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
            Meal Plans ({plans.length})
          </span>
          <div style={{ fontSize: 11.5, color: "#64748b" }}>
            Displayed inside this package card on the website with T&amp;C and live pricing.
          </div>
        </div>
        <Button
          size="small"
          icon={<FaPlus size={10} />}
          onClick={openAdd}
          style={{ fontWeight: 600 }}
        >
          Add Meal Plan
        </Button>
      </div>

      {plans.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No meal plans yet"
        />
      ) : (
        <Table
          rowKey={(row, idx) => row.key || `plan-${idx}`}
          size="small"
          columns={columns}
          dataSource={plans}
          pagination={false}
        />
      )}

      <Modal
        open={modalOpen}
        centered
        width={560}
        title={
          editingIdx === null
            ? `Add Meal Plan${packageName ? ` — ${packageName}` : ""}`
            : `Edit Meal Plan — ${form.plan_name || packageName}`
        }
        onCancel={() => setModalOpen(false)}
        onOk={handleSaveModal}
        okText={editingIdx === null ? "Add Plan" : "Update Plan"}
        okButtonProps={{
          style: { background: "#16284c", borderColor: "#16284c", fontWeight: 600 },
        }}
      >
        <Row gutter={[12, 12]} className="pt-2">
          <Col span={24}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Plan Name *
            </label>
            <Input
              value={form.plan_name}
              onChange={(e) => setForm((p) => ({ ...p, plan_name: e.target.value }))}
              placeholder="e.g. Villa Only, Villa + Breakfast"
            />
          </Col>

          <Col span={12}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Meal Inclusion
            </label>
            <Select
              className="w-100"
              value={form.meal_type}
              onChange={(val) => setForm((p) => ({ ...p, meal_type: val }))}
              options={MEAL_TYPE_OPTIONS}
            />
          </Col>

          <Col span={12}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Cancellation Policy
            </label>
            <Select
              className="w-100"
              value={form.cancellation}
              onChange={(val) =>
                setForm((p) => ({
                  ...p,
                  cancellation: val,
                  cancellation_tiers:
                    val === "non_refundable"
                      ? []
                      : Array.isArray(p.cancellation_tiers) && p.cancellation_tiers.length > 0
                      ? p.cancellation_tiers
                      : val === "partial"
                      ? [
                          { hours_before: 168, fee_percent: 25 },
                          { hours_before: 48, fee_percent: 50 },
                          { hours_before: 0, fee_percent: 100 },
                        ]
                      : DEFAULT_CANCEL_TIERS.map((t) => ({ ...t })),
                }))
              }
              options={CANCEL_OPTIONS}
            />
          </Col>

          {form.cancellation !== "non_refundable" && (
            <Col span={24}>
              <div
                className="rounded-2 p-2.5"
                style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
              >
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <span style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                      Cancellation Periods &amp; Fee Deduction
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "#13478a",
                        background: "#eef4fc",
                        padding: "1px 6px",
                        borderRadius: 4,
                      }}
                    >
                      Shows in T&amp;C Popup
                    </span>
                  </div>
                  <Button
                    size="small"
                    icon={<FaPlus size={9} />}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        cancellation_tiers: [
                          ...(Array.isArray(p.cancellation_tiers) ? p.cancellation_tiers : []),
                          { hours_before: 72, fee_percent: 25 },
                        ],
                      }))
                    }
                  >
                    Add Period
                  </Button>
                </div>

                <div className="d-flex flex-column gap-2">
                  {(Array.isArray(form.cancellation_tiers) ? form.cancellation_tiers : []).map(
                    (tier, tIdx) => (
                      <div key={tIdx} className="d-flex align-items-center gap-2">
                        <Select
                          size="small"
                          style={{ flex: 1 }}
                          value={Number(tier.hours_before ?? 0)}
                          options={TIER_HOUR_OPTIONS}
                          onChange={(val) =>
                            setForm((p) => ({
                              ...p,
                              cancellation_tiers: p.cancellation_tiers.map((row, i) =>
                                i === tIdx ? { ...row, hours_before: val } : row
                              ),
                            }))
                          }
                        />
                        <InputNumber
                          size="small"
                          min={0}
                          max={100}
                          addonAfter="% fee"
                          style={{ width: 130 }}
                          value={Number(tier.fee_percent ?? 0)}
                          onChange={(val) =>
                            setForm((p) => ({
                              ...p,
                              cancellation_tiers: p.cancellation_tiers.map((row, i) =>
                                i === tIdx ? { ...row, fee_percent: val ?? 0 } : row
                              ),
                            }))
                          }
                        />
                        <Button
                          size="small"
                          danger
                          disabled={(form.cancellation_tiers || []).length <= 2}
                          icon={<FaTrash size={9} />}
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              cancellation_tiers: p.cancellation_tiers.filter(
                                (_, i) => i !== tIdx
                              ),
                            }))
                          }
                        />
                      </div>
                    )
                  )}
                </div>
              </div>
            </Col>
          )}

          <Col span={12}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Price Calculation
            </label>
            <Select
              className="w-100"
              value={form.price_mode}
              onChange={(val) => setForm((p) => ({ ...p, price_mode: val }))}
              options={PRICE_MODE_OPTIONS}
            />
          </Col>

          <Col span={12}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Extra / Night (₹)
            </label>
            <InputNumber
              className="w-100"
              min={0}
              prefix="₹"
              value={form.price_amount}
              onChange={(val) =>
                setForm((p) => ({ ...p, price_amount: val ?? 0 }))
              }
            />
          </Col>

          <Col span={24}>
            <div
              className="rounded-2 p-2.5"
              style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
            >
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <span style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
                  Built-in Package Offer (Early-Bird / Rate Discount)
                </span>
                <span style={{ fontSize: 10.5, color: "#15803d", fontWeight: 600 }}>
                  Stacks with 1 extra coupon at checkout
                </span>
              </div>
              <Row gutter={[8, 8]}>
                <Col xs={24} sm={8}>
                  <div style={{ fontSize: 11, color: "#475569", marginBottom: 2 }}>
                    Offer Type
                  </div>
                  <Select
                    size="small"
                    className="w-100"
                    value={form.discount_type || "none"}
                    onChange={(val) =>
                      setForm((p) => ({
                        ...p,
                        discount_type: val,
                        discount_value: val === "none" ? 0 : p.discount_value,
                        discount_label: val === "none" ? "" : p.discount_label,
                      }))
                    }
                    options={DISCOUNT_TYPE_OPTIONS}
                  />
                </Col>
                {form.discount_type !== "none" && (
                  <>
                    <Col xs={12} sm={7}>
                      <div style={{ fontSize: 11, color: "#475569", marginBottom: 2 }}>
                        {form.discount_type === "percent" ? "Percent (%)" : "Amount (₹ / night)"}
                      </div>
                      <InputNumber
                        size="small"
                        className="w-100"
                        min={0}
                        max={form.discount_type === "percent" ? 90 : undefined}
                        prefix={form.discount_type === "flat" ? "₹" : undefined}
                        addonAfter={form.discount_type === "percent" ? "%" : undefined}
                        value={form.discount_value}
                        onChange={(val) =>
                          setForm((p) => ({ ...p, discount_value: val ?? 0 }))
                        }
                      />
                    </Col>
                    <Col xs={12} sm={9}>
                      <div style={{ fontSize: 11, color: "#475569", marginBottom: 2 }}>
                        Offer Label
                      </div>
                      <Input
                        size="small"
                        maxLength={60}
                        value={form.discount_label}
                        placeholder="e.g. Early Bird Offer"
                        onChange={(e) =>
                          setForm((p) => ({ ...p, discount_label: e.target.value }))
                        }
                      />
                    </Col>
                  </>
                )}
              </Row>
            </div>
          </Col>

          <Col span={24}>
            <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
              Optional Extra Coupon Code
            </label>
            <Select
              className="w-100"
              value={form.coupon_code || ""}
              onChange={(val) => setForm((p) => ({ ...p, coupon_code: val }))}
              options={couponOptions}
            />
          </Col>

          {form.meal_type !== "none" && (
            <>
              <Col span={12}>
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                  Extra Adult Meal / Night (₹)
                </label>
                <InputNumber
                  className="w-100"
                  min={0}
                  prefix="₹"
                  value={form.extra_adult_meal_price}
                  onChange={(val) =>
                    setForm((p) => ({ ...p, extra_adult_meal_price: val ?? 0 }))
                  }
                />
              </Col>

              <Col span={12}>
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                  Extra Child Meal / Night (₹)
                </label>
                <InputNumber
                  className="w-100"
                  min={0}
                  prefix="₹"
                  value={form.extra_child_meal_price}
                  onChange={(val) =>
                    setForm((p) => ({ ...p, extra_child_meal_price: val ?? 0 }))
                  }
                />
              </Col>

              <Col span={24}>
                <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                  Meal Options (Dietary)
                </label>
                <div>
                  <Checkbox.Group
                    options={DIETARY_OPTIONS}
                    value={Array.isArray(form.dietary) ? form.dietary : []}
                    onChange={(vals) => setForm((p) => ({ ...p, dietary: vals }))}
                  />
                </div>
              </Col>

              <Col span={24}>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <label className="form-label m-0" style={{ fontSize: 12, fontWeight: 600 }}>
                    Meal Timings (Optional)
                  </label>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: "#13478a",
                      background: "#eef4fc",
                      padding: "1px 6px",
                      borderRadius: 4,
                    }}
                  >
                    Shows in T&amp;C Popup
                  </span>
                </div>
                <Row gutter={[8, 8]}>
                  {MEAL_TIMING_FIELDS.map(({ key, label, placeholder }) => (
                    <Col span={12} key={key}>
                      <div style={{ fontSize: 11, color: "#475569", marginBottom: 2 }}>
                        {label}
                      </div>
                      <Input
                        size="small"
                        value={(form.meal_timings && form.meal_timings[key]) || ""}
                        placeholder={placeholder}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            meal_timings: {
                              ...(p.meal_timings || {}),
                              [key]: e.target.value,
                            },
                          }))
                        }
                      />
                    </Col>
                  ))}
                </Row>
              </Col>
            </>
          )}

          <Col span={24}>
            <div className="d-flex align-items-center gap-2 mb-1">
              <label className="form-label m-0" style={{ fontSize: 12, fontWeight: 600 }}>
                What&apos;s Included / Menu Note
              </label>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: "#13478a",
                  background: "#eef4fc",
                  padding: "1px 6px",
                  borderRadius: 4,
                }}
              >
                Shows in T&amp;C Popup
              </span>
            </div>
            <Input.TextArea
              rows={2}
              maxLength={500}
              value={form.meal_note}
              onChange={(e) => setForm((p) => ({ ...p, meal_note: e.target.value }))}
              placeholder="e.g. Buffet breakfast 8–10:30 AM · Veg, Non-Veg & Jain options available"
            />
          </Col>

          <Col span={24}>
            <div
              className="d-flex align-items-center justify-content-between rounded-2 px-3 py-2"
              style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
            >
              <div style={{ fontSize: 12, color: "#475569" }}>
                Base rate: <strong>₹{Number(basePrice || 0).toLocaleString("en-IN")}</strong>{" "}
                &bull; Final:{" "}
                <strong style={{ color: "#13478a" }}>{finalPreview}</strong>
              </div>
              <div className="d-flex align-items-center gap-2">
                <span style={{ fontSize: 12, color: "#334155", fontWeight: 600 }}>
                  Active
                </span>
                <Switch
                  size="small"
                  checked={form.is_active !== false}
                  onChange={(checked) =>
                    setForm((p) => ({ ...p, is_active: checked }))
                  }
                />
              </div>
            </div>
          </Col>
        </Row>
      </Modal>
    </div>
  );
}
