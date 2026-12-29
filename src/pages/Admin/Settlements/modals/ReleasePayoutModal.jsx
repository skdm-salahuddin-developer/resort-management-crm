import React, { useEffect, useState } from "react";
import { Input, Modal, message } from "antd";
import moment from "moment";
import { put } from "../../../../services/ApiRouting";
import { getToken } from "../../../../services/Authentication";

const fmt = (v) =>
  "₹" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function ReleasePayoutModal({ open, record, onClose, onReleased }) {
  const { access_token } = getToken();
  const [payoutDate, setPayoutDate] = useState(moment().format("YYYY-MM-DD"));
  const [refId, setRefId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !record) return;
    setPayoutDate(moment().format("YYYY-MM-DD"));
    setRefId(record.references_id && record.references_id !== record.booking_id ? record.references_id : "");
  }, [open, record]);

  if (!record) return null;
  const isPayAtHotel = Boolean(record.is_pay_at_hotel);

  const handleConfirm = async () => {
    if (!payoutDate || !refId.trim()) {
      message.warning("Enter payout date and UTR / reference ID");
      return;
    }
    try {
      setSaving(true);
      await put(
        `/admin/settlements/${record.booking_row_id}/release`,
        {
          payout_date: payoutDate,
          references_id: refId.trim(),
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success(
        isPayAtHotel
          ? "Commission marked settled"
          : "Payout released to vendor"
      );
      onReleased?.();
      onClose?.();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not release payout");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      centered
      width={460}
      title={isPayAtHotel ? "Mark Commission Settled" : "Release Vendor Payout"}
      onCancel={onClose}
      onOk={handleConfirm}
      confirmLoading={saving}
      okText={isPayAtHotel ? "Confirm Settled" : "Release Payout"}
      okButtonProps={{
        style: { background: "#15803d", borderColor: "#15803d", fontWeight: 600 },
      }}
    >
      <div className="d-flex flex-column gap-3 pt-2" style={{ fontSize: 12.5 }}>
        <div
          className="p-3 rounded-2"
          style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontWeight: 700, color: "#16284c" }}>
            {record.vendor_name} · {record.invoice_no}
          </div>
          <div className="d-flex justify-content-between mt-2">
            <span style={{ color: "#64748b" }}>Gross Booking</span>
            <strong>{fmt(record.customer_amount)}</strong>
          </div>
          <div className="d-flex justify-content-between">
            <span style={{ color: "#64748b" }}>
              Commission ({Number(record.commission_percent ?? 15)}% pre-GST)
            </span>
            <strong style={{ color: "#b91c1c" }}>-{fmt(record.platform_commission)}</strong>
          </div>
          <div
            className="d-flex justify-content-between pt-2 mt-1"
            style={{ borderTop: "1px solid #e2e8f0", fontSize: 14 }}
          >
            <strong style={{ color: "#16284c" }}>
              {isPayAtHotel ? "Commission Received" : "Net Bank Transfer"}
            </strong>
            <strong style={{ color: "#15803d" }}>
              {fmt(isPayAtHotel ? record.commission_due : record.vendor_payable)}
            </strong>
          </div>
        </div>

        <div>
          <label className="form-label mb-1" style={{ fontWeight: 600, fontSize: 12 }}>
            {isPayAtHotel ? "Settlement Date *" : "Payout Transfer Date *"}
          </label>
          <Input
            type="date"
            value={payoutDate}
            onChange={(e) => setPayoutDate(e.target.value)}
          />
        </div>

        <div>
          <label className="form-label mb-1" style={{ fontWeight: 600, fontSize: 12 }}>
            UTR / Bank Transfer Reference *
          </label>
          <Input
            placeholder="e.g. UTR63529104821"
            value={refId}
            onChange={(e) => setRefId(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
}
