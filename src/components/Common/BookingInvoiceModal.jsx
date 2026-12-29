import React, { useState } from "react";
import { Button, Modal, Tabs, Tag, message } from "antd";
import { FaDownload, FaFileInvoice, FaPrint } from "react-icons/fa";
import moment from "moment";

const fmt = (val) =>
  "₹" + Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const payoutMeta = (st) => {
  const s = String(st || "").toLowerCase();
  if (["released", "completed", "paid", "settled"].includes(s)) {
    return { color: "green", label: s === "settled" ? "Comm. Settled" : "Released" };
  }
  if (s === "commission_due") return { color: "volcano", label: "Comm. Due (Pay at Hotel)" };
  if (s === "cancelled") return { color: "red", label: "Cancelled" };
  return { color: "gold", label: "Pending Payout" };
};

function buildInvoiceHtml(record, isSlip, nights, pMeta) {
  const isPayAtHotel = Boolean(record.is_pay_at_hotel);
  const tax = Number(record.tax_amount || 0);
  const cgst = Math.round((tax / 2) * 100) / 100;
  const sgst = Math.round((tax - cgst) * 100) / 100;
  const roomSub = Number(record.room_subtotal || record.customer_amount - tax);
  const addonsSub = Number(record.addons_subtotal || 0);
  const discount = Number(record.discount_amount || 0);
  const taxable =
    record.taxable_amount !== undefined && record.taxable_amount !== null
      ? Number(record.taxable_amount)
      : Math.max(0, roomSub + addonsSub - discount);
  const invNo = record.invoice_no || `INV-${record.booking_id}`;
  const docTitle = isSlip ? "VENDOR SETTLEMENT SLIP" : "TAX INVOICE";
  const badgeText = isSlip ? pMeta.label : isPayAtHotel ? "Pay at Property" : "Paid";
  const badgeBg = isSlip
    ? pMeta.color === "green"
      ? "#dcfce7"
      : pMeta.color === "volcano" || pMeta.color === "red"
      ? "#fee2e2"
      : "#fef3c7"
    : isPayAtHotel
    ? "#fef3c7"
    : "#dcfce7";
  const badgeFg = isSlip
    ? pMeta.color === "green"
      ? "#166534"
      : pMeta.color === "volcano" || pMeta.color === "red"
      ? "#991b1b"
      : "#92400e"
    : isPayAtHotel
    ? "#92400e"
    : "#166534";

  const addonsHtml = (Array.isArray(record.addons) ? record.addons : [])
    .map(
      (ad) => `
      <tr>
        <td><strong>${esc(ad.label)}</strong><div class="sub">Optional stay service</div></td>
        <td class="c">1</td>
        <td class="r">${esc(fmt(ad.amount))}</td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>${esc(docTitle)} ${esc(invNo)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; color: #1e293b; background: #f8fafc; font-size: 12.5px; line-height: 1.45; }
  .sheet { max-width: 780px; margin: 20px auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; }
  .banner { background: #16284c; color: #fff; padding: 22px 28px; display: flex; justify-content: space-between; gap: 16px; }
  .brand { font-size: 20px; font-weight: 700; letter-spacing: 0.04em; }
  .brand-sub { font-size: 11px; color: #cbd5e1; margin-top: 3px; }
  .inv-tag { text-align: right; }
  .inv-title { font-size: 15px; font-weight: 700; letter-spacing: 0.08em; }
  .badge { display: inline-block; margin-top: 6px; padding: 3px 9px; border-radius: 99px; font-size: 10px; font-weight: 700; text-transform: uppercase; background: ${badgeBg}; color: ${badgeFg}; }
  .body { padding: 24px 28px; }
  .meta-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 11px 14px; margin-bottom: 18px; }
  .lbl { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; margin-bottom: 2px; }
  .val { font-size: 12.5px; font-weight: 700; color: #16284c; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 16px; padding-bottom: 14px; border-bottom: 1px solid #e2e8f0; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th { background: #f1f5f9; color: #16284c; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; padding: 9px 12px; border: 1px solid #cbd5e1; text-align: left; }
  td { padding: 10px 12px; border: 1px solid #e2e8f0; vertical-align: top; }
  .sub { font-size: 11px; color: #64748b; margin-top: 2px; }
  .c { text-align: center; width: 64px; }
  .r { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; width: 140px; }
  .totals { width: 340px; margin-left: auto; margin-top: 14px; }
  .t-row { display: flex; justify-content: space-between; padding: 5px 0; font-size: 12.5px; border-bottom: 1px dashed #e2e8f0; }
  .t-row.disc { color: #15803d; font-weight: 600; }
  .t-row.neg { color: #b91c1c; font-weight: 600; }
  .t-row.grand { border-bottom: none; border-top: 2px solid #16284c; margin-top: 6px; padding-top: 9px; font-size: 15px; font-weight: 700; color: #16284c; }
  .foot { margin-top: 22px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; }
  @media print { body { background: #fff; } .sheet { margin: 0; border: none; border-radius: 0; max-width: 100%; } }
</style></head><body>
  <div class="sheet">
    <div class="banner">
      <div>
        <div class="brand">CHECK-N-REST</div>
        <div class="brand-sub">${esc(record.vendor_name || record.property_name || "Hospitality Partner")} &middot; Official ${isSlip ? "Settlement Statement" : "Tax Invoice"}</div>
      </div>
      <div class="inv-tag">
        <div class="inv-title">${docTitle}</div>
        <div class="badge">${esc(badgeText)}</div>
      </div>
    </div>
    <div class="body">
      <div class="meta-bar">
        <div><div class="lbl">Invoice No.</div><div class="val">${esc(invNo)}</div></div>
        <div><div class="lbl">Booking Ref</div><div class="val">${esc(record.booking_id)}</div></div>
        <div><div class="lbl">Invoice Date</div><div class="val">${esc(record.created_at ? moment(record.created_at).format("DD MMM YYYY") : "—")}</div></div>
        <div><div class="lbl">Payment Mode</div><div class="val">${esc(record.payment_gateway || "Online")}</div></div>
      </div>
      <div class="two-col">
        <div>
          <div class="lbl">Property / Partner</div>
          <div class="val">${esc(record.property_name || record.vendor_name || "—")}</div>
          ${record.vendor_address ? `<div class="sub">${esc(record.vendor_address)}</div>` : ""}
          ${record.vendor_city || record.vendor_state ? `<div class="sub">${esc([record.vendor_city, record.vendor_state].filter(Boolean).join(", "))}</div>` : ""}
          ${record.vendor_phone ? `<div class="sub">Phone: ${esc(record.vendor_phone)}</div>` : ""}
        </div>
        <div>
          <div class="lbl">Guest &amp; Stay</div>
          <div class="val">${esc(record.guest_name || "Guest")}</div>
          ${record.guest_email ? `<div class="sub">${esc(record.guest_email)}</div>` : ""}
          <div class="sub">${esc(record.check_in || "—")} to ${esc(record.check_out || "—")} (${nights} ${nights === 1 ? "night" : "nights"})${record.room_no ? ` &middot; Unit ${esc(record.room_no)}` : ""}</div>
          ${record.transaction_id ? `<div class="sub">Txn ID: ${esc(record.transaction_id)}</div>` : ""}
        </div>
      </div>
      <table>
        <thead><tr><th>Description</th><th class="c">Qty</th><th class="r">Amount (INR)</th></tr></thead>
        <tbody>
          <tr>
            <td>
              <strong>${esc(record.property_name || "Accommodation")}</strong>
              ${record.package_details ? `<div class="sub">Package / Plan: ${esc(record.package_details)}</div>` : ""}
              <div class="sub">SAC 996311 &middot; Stay for ${nights} ${nights === 1 ? "night" : "nights"}</div>
            </td>
            <td class="c">${nights}</td>
            <td class="r">${esc(fmt(roomSub))}</td>
          </tr>
          ${addonsHtml}
        </tbody>
      </table>
      <div class="totals">
        <div class="t-row"><span>Subtotal</span><span>${esc(fmt(roomSub + addonsSub))}</span></div>
        ${discount > 0 ? `<div class="t-row disc"><span>Coupon ${record.coupon_code ? `(${esc(record.coupon_code)})` : ""}</span><span>-${esc(fmt(discount))}</span></div>` : ""}
        <div class="t-row"><span>Taxable Value (Pre-GST)</span><span>${esc(fmt(taxable))}</span></div>
        <div class="t-row"><span>CGST (6%)</span><span>${esc(fmt(cgst))}</span></div>
        <div class="t-row"><span>SGST (6%)</span><span>${esc(fmt(sgst))}</span></div>
        <div class="t-row grand"><span>Gross Booking Total</span><span>${esc(fmt(record.customer_amount))}</span></div>
        ${
          isSlip
            ? `<div class="t-row neg"><span>Platform Commission (${Number(record.commission_percent ?? 15)}% pre-GST)</span><span>-${esc(fmt(record.platform_commission))}</span></div>
               <div class="t-row grand"><span>${isPayAtHotel ? "Commission Due" : "Net Payable to Vendor"}</span><span>${esc(fmt(isPayAtHotel ? record.commission_due : record.vendor_payable))}</span></div>`
            : ""
        }
      </div>
      <div class="foot">
        <div>Computer-generated ${isSlip ? "vendor settlement slip" : "tax invoice"} from Check-N-Rest Hospitality Platform.</div>
        <div>${isSlip && (record.payout_date || record.references_id) ? `Payout: ${esc(record.payout_date || "—")}${record.references_id ? ` &middot; UTR: ${esc(record.references_id)}` : ""}` : `Status: <strong>${esc(pMeta.label)}</strong>`}</div>
      </div>
    </div>
  </div>
</body></html>`;
}

export default function BookingInvoiceModal({ open, record, onClose }) {
  const [activeTab, setActiveTab] = useState("invoice");

  if (!record) return null;

  const isPayAtHotel = Boolean(record.is_pay_at_hotel);
  const pMeta = payoutMeta(record.payout_status);
  const nights =
    record.check_in && record.check_out
      ? Math.max(1, moment(record.check_out).diff(moment(record.check_in), "days"))
      : 1;
  const tax = Number(record.tax_amount || 0);
  const cgst = Math.round((tax / 2) * 100) / 100;
  const sgst = Math.round((tax - cgst) * 100) / 100;

  const handlePrint = () => {
    const html = buildInvoiceHtml(record, activeTab === "settlement", nights, pMeta);
    const win = window.open("", "_blank", "width=860,height=740");
    if (!win) {
      message.warning("Allow popups to print PDF — downloading invoice instead.");
      handleDownload();
      return;
    }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  const handleDownload = () => {
    const isSlip = activeTab === "settlement";
    const html = buildInvoiceHtml(record, isSlip, nights, pMeta);
    const invNo = record.invoice_no || `INV-${record.booking_id}`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${isSlip ? "Settlement-" : ""}${invNo}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      open={open}
      centered
      width={660}
      onCancel={onClose}
      footer={
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span style={{ fontSize: 11.5, color: "#64748b" }}>
            {record.invoice_no} · {record.booking_id}
          </span>
          <div className="d-flex gap-2">
            <Button onClick={onClose}>Close</Button>
            <Button icon={<FaDownload size={11} />} onClick={handleDownload}>
              Download Invoice
            </Button>
            <Button
              type="primary"
              icon={<FaPrint size={11} />}
              onClick={handlePrint}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Print / Save PDF
            </Button>
          </div>
        </div>
      }
      title={
        <div className="d-flex align-items-center gap-2">
          <FaFileInvoice size={14} color="#13478a" />
          <span style={{ color: "#16284c", fontWeight: 700 }}>
            Invoice &amp; Settlement — {record.invoice_no || record.booking_id}
          </span>
        </div>
      }
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        className="cnr-compact-tabs"
        items={[
          {
            key: "invoice",
            label: "Guest Tax Invoice",
            children: (
              <div style={{ fontSize: 12.5, color: "#334155" }}>
                <div
                  className="d-flex flex-wrap justify-content-between gap-2 pb-3 mb-3"
                  style={{ borderBottom: "1px solid #f1ede6" }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5, color: "#16284c" }}>
                      {record.property_name || record.vendor_name}
                    </div>
                    {record.package_details && (
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#13478a", marginTop: 2 }}>
                        {record.package_details}
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>
                      {[record.vendor_city, record.vendor_state].filter(Boolean).join(", ")}
                      {record.vendor_phone ? ` · ${record.vendor_phone}` : ""}
                    </div>
                  </div>
                  <div className="text-end">
                    <div style={{ fontWeight: 700, color: "#16284c" }}>
                      {record.invoice_no}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      Booked {record.created_at ? moment(record.created_at).format("DD MMM YYYY") : "—"}
                    </div>
                  </div>
                </div>

                <div
                  className="row g-2 pb-3 mb-3"
                  style={{ borderBottom: "1px solid #f1ede6" }}
                >
                  <div className="col-6">
                    <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                      Guest
                    </div>
                    <div style={{ fontWeight: 600, color: "#16284c" }}>{record.guest_name}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{record.guest_email || "—"}</div>
                  </div>
                  <div className="col-6">
                    <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                      Stay Dates
                    </div>
                    <div style={{ fontWeight: 600, color: "#16284c" }}>
                      {record.check_in || "—"} → {record.check_out || "—"}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {nights} {nights === 1 ? "night" : "nights"}
                      {record.room_no ? ` · Unit ${record.room_no}` : ""}
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-column gap-1.5">
                  <div className="d-flex justify-content-between">
                    <span>
                      {record.package_details ? record.package_details : "Room / Package"} ({nights}{" "}
                      {nights === 1 ? "night" : "nights"})
                    </span>
                    <strong>
                      {fmt(record.room_subtotal || record.customer_amount - tax)}
                    </strong>
                  </div>
                  {(Array.isArray(record.addons) ? record.addons : []).map((ad, idx) => (
                    <div key={idx} className="d-flex justify-content-between">
                      <span>Add-on: {ad.label}</span>
                      <span>+{fmt(ad.amount)}</span>
                    </div>
                  ))}
                  {Number(record.discount_amount || 0) > 0 && (
                    <div className="d-flex justify-content-between" style={{ color: "#15803d" }}>
                      <span>Coupon {record.coupon_code ? `(${record.coupon_code})` : ""}</span>
                      <strong>-{fmt(record.discount_amount)}</strong>
                    </div>
                  )}
                  <div className="d-flex justify-content-between">
                    <span>CGST (6%)</span>
                    <span>{fmt(cgst)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>SGST (6%)</span>
                    <span>{fmt(sgst)}</span>
                  </div>
                  <div
                    className="d-flex justify-content-between pt-2 mt-1"
                    style={{ borderTop: "1px solid #e8e1d7", fontSize: 15, fontWeight: 700, color: "#16284c" }}
                  >
                    <span>Total Amount</span>
                    <span>{fmt(record.customer_amount)}</span>
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: 11.5, color: "#64748b" }}>
                    <span>Payment Mode: {record.payment_gateway || "Online"}</span>
                    <span>{isPayAtHotel ? "Pay at Property" : "Paid Online"}</span>
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: "settlement",
            label: "Commission & Payout Slip",
            children: (
              <div style={{ fontSize: 12.5, color: "#334155" }}>
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <div style={{ fontWeight: 700, color: "#16284c" }}>
                      {record.vendor_name || "Vendor Partner"}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>
                      Indian OTA standard · {Number(record.commission_percent ?? 15)}% on pre-GST amount
                    </div>
                  </div>
                  <Tag color={pMeta.color} style={{ margin: 0, fontWeight: 600 }}>
                    {pMeta.label}
                  </Tag>
                </div>

                <div className="d-flex flex-column gap-2">
                  <div className="d-flex justify-content-between">
                    <span>Gross Booking Value (incl. GST)</span>
                    <strong>{fmt(record.customer_amount)}</strong>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>Pre-GST Taxable Amount</span>
                    <span>{fmt(record.taxable_amount)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>GST (CGST 6% + SGST 6%)</span>
                    <span>{fmt(tax)}</span>
                  </div>
                  <div className="d-flex justify-content-between" style={{ color: "#b91c1c" }}>
                    <span>Platform Commission ({Number(record.commission_percent ?? 15)}%)</span>
                    <strong>-{fmt(record.platform_commission)}</strong>
                  </div>
                  <div
                    className="d-flex justify-content-between pt-2 mt-1"
                    style={{ borderTop: "1px solid #e8e1d7", fontSize: 15, fontWeight: 700, color: "#16284c" }}
                  >
                    <span>
                      {isPayAtHotel ? "Commission Due to Platform" : "Net Payable to Vendor"}
                    </span>
                    <span style={{ color: isPayAtHotel ? "#b45309" : "#15803d" }}>
                      {fmt(isPayAtHotel ? record.commission_due : record.vendor_payable)}
                    </span>
                  </div>
                  <div
                    className="pt-2 mt-2 d-flex flex-wrap justify-content-between gap-2"
                    style={{ borderTop: "1px dashed #e2e8f0", fontSize: 12, color: "#64748b" }}
                  >
                    <span>
                      Payout Date:{" "}
                      <strong style={{ color: "#16284c" }}>
                        {record.payout_date ? moment(record.payout_date).format("DD MMM YYYY") : "Not released yet"}
                      </strong>
                    </span>
                    <span>
                      UTR / Ref:{" "}
                      <strong style={{ color: "#16284c" }}>
                        {record.references_id || "—"}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            ),
          },
        ]}
      />
    </Modal>
  );
}
