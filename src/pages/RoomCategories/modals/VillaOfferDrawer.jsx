import React, { useEffect, useState } from "react";
import {
  Button,
  Drawer,
  Input,
  InputNumber,
  Select,
  Switch,
  message,
} from "antd";
import { post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";

function formatSavingsPreview(type, value) {
  const num = Number(value || 0);
  if (num <= 0) return "SPECIAL OFFER";
  return type === "percent"
    ? `${num}% OFF`
    : `₹${num.toLocaleString("en-IN")} OFF`;
}

export default function VillaOfferDrawer({ open, offer, onClose, onSaved }) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [name, setName] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [amountRateType, setAmountRateType] = useState("percent");
  const [amountRate, setAmountRate] = useState(10);
  const [minSubtotal, setMinSubtotal] = useState(0);
  const [minNights, setMinNights] = useState(1);
  const [validity, setValidity] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (offer) {
      setName(offer.name || "");
      setCouponCode(String(offer.coupon_code || "").toUpperCase());
      setAmountRateType(
        String(offer.amount_rate_type || "").toLowerCase() === "percent"
          ? "percent"
          : "flat"
      );
      setAmountRate(Number(offer.amount_rate || 0));
      setMinSubtotal(Number(offer.min_subtotal || 0));
      setMinNights(Math.max(1, Number(offer.min_nights || 1)));
      setValidity(offer.validity || "");
      setDescription(offer.description || "");
      setIsActive(String(offer.active_status || "").toLowerCase() === "active");
    } else {
      setName("");
      setCouponCode("");
      setAmountRateType("percent");
      setAmountRate(10);
      setMinSubtotal(0);
      setMinNights(1);
      setValidity("");
      setDescription("");
      setIsActive(true);
    }
  }, [open, offer]);

  const handleSave = async () => {
    const cleanName = name.trim();
    const cleanCode = couponCode.trim().toUpperCase();
    if (!cleanName) {
      message.warning("Please enter an offer title");
      return;
    }
    if (!cleanCode) {
      message.warning("Please enter a promo code");
      return;
    }
    if (!amountRate || Number(amountRate) <= 0) {
      message.warning("Discount value must be greater than 0");
      return;
    }

    try {
      setSaving(true);
      const headers = { Authorization: "Bearer " + access_token };
      const payload = {
        name: cleanName,
        type: offer?.type || "coupon",
        coupon_code: cleanCode,
        amount_rate: String(amountRate),
        amount_rate_type: amountRateType,
        min_subtotal: Number(minSubtotal || 0),
        min_nights: Math.max(1, Number(minNights || 1)),
        validity: validity.trim() || null,
        description: description.trim() || cleanName,
        active_status: isActive ? "active" : "inactive",
        account_id: String(offer?.account_id || profile?.account_id || 1),
      };

      if (offer?.id) {
        await put("/discount-detail", { ...payload, id: offer.id }, headers);
        message.success("Offer updated");
      } else {
        await post("/discount-detail", payload, headers);
        message.success("Offer added");
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      console.error(err);
      message.error("Could not save offer");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={offer ? `Edit Offer — ${offer.coupon_code || offer.name}` : "Add Villa Offer"}
      open={open}
      width={480}
      onClose={onClose}
      destroyOnClose
      extra={
        <div className="d-flex align-items-center gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="primary"
            loading={saving}
            onClick={handleSave}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save Offer
          </Button>
        </div>
      }
    >
      <div className="d-flex flex-column gap-3">
        {/* Live preview mirroring website Limited-Time Villa Offers */}
        <div
          style={{
            borderTop: "1px solid #e8e1d7",
            borderBottom: "1px solid #e8e1d7",
            padding: "12px 0",
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#64748b",
              marginBottom: 6,
            }}
          >
            Live Website Preview
          </div>
          <div
            style={{
              fontFamily: "Georgia, serif",
              fontSize: 21,
              fontWeight: 600,
              color: "#16284c",
              lineHeight: 1.1,
            }}
          >
            {formatSavingsPreview(amountRateType, amountRate)}
          </div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#1a1a1a",
              marginTop: 5,
            }}
          >
            {name.trim() || "Offer Title"}
          </div>
          <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
            {validity.trim() ||
              (minNights > 1
                ? `Valid on ${minNights}+ night stays`
                : minSubtotal > 0
                ? `Minimum subtotal ₹${Number(minSubtotal).toLocaleString("en-IN")}`
                : "Valid across all Check N Rest stays")}
          </div>
          <span
            style={{
              display: "inline-block",
              marginTop: 8,
              padding: "2px 9px",
              border: "1px dashed rgba(19, 71, 138, 0.55)",
              borderRadius: 4,
              fontSize: 10.5,
              fontWeight: 700,
              color: "#13478a",
              letterSpacing: "0.06em",
            }}
          >
            {couponCode.trim().toUpperCase() || "PROMOCODE"}
          </span>
        </div>

        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
            Offer Title *
          </label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Member Exclusive 10% Savings"
          />
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Promo Code *
            </label>
            <Input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="SANCTUARY10"
            />
          </div>
          <div className="col-3">
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Type
            </label>
            <Select
              value={amountRateType}
              onChange={setAmountRateType}
              options={[
                { value: "percent", label: "%" },
                { value: "flat", label: "₹" },
              ]}
              style={{ width: "100%" }}
            />
          </div>
          <div className="col-3">
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Amount *
            </label>
            <InputNumber
              min={1}
              value={amountRate}
              onChange={(val) => setAmountRate(val ?? 0)}
              style={{ width: "100%" }}
            />
          </div>
        </div>

        <div className="row g-2">
          <div className="col-6">
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Min. Subtotal (₹)
            </label>
            <InputNumber
              min={0}
              value={minSubtotal}
              onChange={(val) => setMinSubtotal(val ?? 0)}
              style={{ width: "100%" }}
            />
          </div>
          <div className="col-6">
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Min. Nights
            </label>
            <InputNumber
              min={1}
              value={minNights}
              onChange={(val) => setMinNights(val ?? 1)}
              style={{ width: "100%" }}
            />
          </div>
        </div>

        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
            Validity Line
          </label>
          <Input
            value={validity}
            onChange={(e) => setValidity(e.target.value)}
            placeholder="e.g. Valid across all Check N Rest stays"
          />
        </div>

        <div>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
            Description
          </label>
          <Input.TextArea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional details about eligible dates or villa bookings"
          />
        </div>

        <div className="d-flex align-items-center justify-content-between pt-1">
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "#334155" }}>
            Active on website
          </span>
          <Switch checked={isActive} onChange={setIsActive} />
        </div>
      </div>
    </Drawer>
  );
}
