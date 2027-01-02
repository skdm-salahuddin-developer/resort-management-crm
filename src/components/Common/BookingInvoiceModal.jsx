import React, { useEffect, useState } from "react";
import { Button, Modal, Tabs, Tag, message } from "antd";
import { FaCheckCircle, FaDownload, FaFileInvoice, FaPrint } from "react-icons/fa";
import {
  computeInvoiceNumbers,
  downloadInvoicePdf,
  fmtINR,
  formatDisplayDate,
  formatDisplayDateTime,
  getRealUtr,
  hasDistinctPackage,
  payoutMeta,
  resolveAddonSac,
  resolveStateWithCode,
} from "./invoicePdf";
import { buildInvoicePrintHtml } from "./invoiceHtmlBuilder";

export default function BookingInvoiceModal({
  open,
  record,
  initialTab = "invoice",
  isSuperAdmin = false,
  onReleasePayout,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (open) setActiveTab(initialTab || "invoice");
  }, [open, initialTab]);

  if (!record) return null;

  const n = computeInvoiceNumbers(record);
  const pMeta = payoutMeta(record.payout_status);
  const distinctPkg = hasDistinctPackage(record);
  const placeOfSupply = resolveStateWithCode(record.vendor_state);
  const realUtr = getRealUtr(record);
  const canRelease =
    isSuperAdmin &&
    onReleasePayout &&
    (record.payout_status === "pending" || record.payout_status === "commission_due");

  const handleDownloadPdf = () => {
    try {
      downloadInvoicePdf(record, {
        isSlip: activeTab === "settlement",
        isSuperAdmin,
      });
    } catch (err) {
      console.error(err);
      message.error("Could not generate PDF — try Print / Save PDF.");
    }
  };

  const handlePrint = () => {
    const html = buildInvoicePrintHtml(record, {
      isSlip: activeTab === "settlement",
      isSuperAdmin,
      pMeta,
    });
    const win = window.open("", "_blank", "width=860,height=740");
    if (!win) {
      message.warning("Allow popups to print — downloading PDF instead.");
      handleDownloadPdf();
      return;
    }
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  return (
    <Modal
      open={open}
      centered
      width={680}
      onCancel={onClose}
      footer={
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span style={{ fontSize: 11.5, color: "#64748b" }}>
            {n.invNo} · {record.booking_id}
          </span>
          <div className="d-flex flex-wrap gap-2">
            <Button onClick={onClose}>Close</Button>
            <Button icon={<FaDownload size={11} />} onClick={handleDownloadPdf}>
              Download PDF
            </Button>
            <Button
              type="primary"
              icon={<FaPrint size={11} />}
              onClick={handlePrint}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Print
            </Button>
          </div>
        </div>
      }
      title={
        <div className="d-flex align-items-center gap-2">
          <FaFileInvoice size={14} color="#13478a" />
          <span style={{ color: "#16284c", fontWeight: 700 }}>
            Invoice &amp; Settlement — {n.invNo}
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
                    {distinctPkg && (
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#13478a", marginTop: 2 }}>
                        {record.package_details}
                      </div>
                    )}
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>
                      {[record.vendor_city, record.vendor_state].filter(Boolean).join(", ")}
                      {record.vendor_phone ? ` · ${record.vendor_phone}` : ""}
                    </div>
                    {record.vendor_gstin && (
                      <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                        <strong>GSTIN:</strong> {record.vendor_gstin}
                      </div>
                    )}
                  </div>
                  <div className="text-end">
                    <div style={{ fontWeight: 700, color: "#16284c" }}>{n.invNo}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      Booked {formatDisplayDateTime(record.created_at)}
                    </div>
                    {placeOfSupply && (
                      <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
                        Supply: {placeOfSupply}
                      </div>
                    )}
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
                    {record.guest_email && (
                      <div style={{ fontSize: 11, color: "#64748b" }}>{record.guest_email}</div>
                    )}
                    {record.guest_phone && (
                      <div style={{ fontSize: 11, color: "#64748b" }}>{record.guest_phone}</div>
                    )}
                  </div>
                  <div className="col-6">
                    <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                      Stay Dates
                    </div>
                    <div style={{ fontWeight: 600, color: "#16284c" }}>
                      {formatDisplayDate(record.check_in)} → {formatDisplayDate(record.check_out)}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {n.nights} {n.nights === 1 ? "night" : "nights"}
                      {record.room_no ? ` · Unit #${record.room_no}` : ""}
                      {record.adults
                        ? ` · ${record.adults} ${Number(record.adults) === 1 ? "Adult" : "Adults"}${
                            Number(record.children || 0) > 0
                              ? `, ${record.children} ${Number(record.children) === 1 ? "Child" : "Children"}`
                              : ""
                          }`
                        : ""}
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-column gap-1.5">
                  <div className="d-flex justify-content-between gap-2">
                    <span>
                      {distinctPkg ? record.package_details : record.property_name || "Room / Package"} ({n.nights}{" "}
                      {n.nights === 1 ? "night" : "nights"})
                      <span style={{ fontSize: 10.5, color: "#94a3b8", marginLeft: 6 }}>
                        SAC 996311
                      </span>
                    </span>
                    <strong>{fmtINR(n.roomSub)}</strong>
                  </div>
                  {(Array.isArray(record.addons) ? record.addons : []).map((ad, idx) => (
                    <div key={idx} className="d-flex justify-content-between gap-2">
                      <span>
                        Add-on: {ad.label}
                        <span style={{ fontSize: 10.5, color: "#94a3b8", marginLeft: 6 }}>
                          SAC {resolveAddonSac(ad.label)}
                        </span>
                      </span>
                      <span>+{fmtINR(ad.amount)}</span>
                    </div>
                  ))}
                  {n.discount > 0 && (
                    <div className="d-flex justify-content-between" style={{ color: "#15803d" }}>
                      <span>Coupon {record.coupon_code ? `(${record.coupon_code})` : ""}</span>
                      <strong>-{fmtINR(n.discount)}</strong>
                    </div>
                  )}
                  <div
                    className="d-flex justify-content-between pt-1 mt-1"
                    style={{ borderTop: "1px dashed #e2e8f0", color: "#475569" }}
                  >
                    <span>Taxable Value (Pre-GST)</span>
                    <span>{fmtINR(n.taxable)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>CGST (6%)</span>
                    <span>{fmtINR(n.cgst)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>SGST (6%)</span>
                    <span>{fmtINR(n.sgst)}</span>
                  </div>
                  <div
                    className="d-flex justify-content-between pt-2 mt-1"
                    style={{ borderTop: "1px solid #e8e1d7", fontSize: 15, fontWeight: 700, color: "#16284c" }}
                  >
                    <span>Total Amount</span>
                    <span>{fmtINR(record.customer_amount)}</span>
                  </div>
                  <div className="d-flex justify-content-between" style={{ fontSize: 11.5, color: "#64748b" }}>
                    <span>Payment Mode: {record.payment_gateway || "Online"}</span>
                    <span>{n.isPayAtHotel ? "Pay at Property" : "Paid Online"}</span>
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
                    <strong>{fmtINR(record.customer_amount)}</strong>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>Pre-GST Taxable Amount</span>
                    <span>{fmtINR(n.taxable)}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span>GST (CGST 6% + SGST 6%)</span>
                    <span>{fmtINR(n.tax)}</span>
                  </div>
                  <div className="d-flex justify-content-between" style={{ color: "#b91c1c" }}>
                    <span>Platform Commission ({Number(record.commission_percent ?? 15)}%)</span>
                    <strong>-{fmtINR(record.platform_commission)}</strong>
                  </div>
                  <div
                    className="d-flex justify-content-between pt-2 mt-1"
                    style={{ borderTop: "1px solid #e8e1d7", fontSize: 15, fontWeight: 700, color: "#16284c" }}
                  >
                    <span>
                      {n.isPayAtHotel ? "Commission Due to Platform" : "Net Payable to Vendor"}
                    </span>
                    <span style={{ color: n.isPayAtHotel ? "#b45309" : "#15803d" }}>
                      {fmtINR(n.isPayAtHotel ? record.commission_due : record.vendor_payable)}
                    </span>
                  </div>

                  {isSuperAdmin ? (
                    <div
                      className="mt-2 p-3 rounded-2"
                      style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
                    >
                      <div
                        className="d-flex justify-content-between align-items-center mb-2"
                        style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "#16284c" }}
                      >
                        <span>SuperAdmin Compliance &amp; Payout Release</span>
                        {canRelease && (
                          <Button
                            size="small"
                            type="primary"
                            icon={<FaCheckCircle size={10} />}
                            onClick={() => onReleasePayout(record)}
                            style={{ background: "#15803d", borderColor: "#15803d", fontWeight: 600, fontSize: 11 }}
                          >
                            {n.isPayAtHotel ? "Mark Settled" : "Release Payout"}
                          </Button>
                        )}
                      </div>
                      <div className="row g-2" style={{ fontSize: 11.5 }}>
                        <div className="col-6">
                          <span style={{ color: "#64748b" }}>Vendor GSTIN: </span>
                          <strong style={{ color: "#16284c" }}>{record.vendor_gstin || "Not provided"}</strong>
                        </div>
                        <div className="col-6">
                          <span style={{ color: "#64748b" }}>Vendor PAN: </span>
                          <strong style={{ color: "#16284c" }}>{record.vendor_pan || "Not provided"}</strong>
                        </div>
                        <div className="col-6">
                          <span style={{ color: "#64748b" }}>Gateway Txn ID: </span>
                          <strong style={{ color: "#16284c" }}>{record.transaction_id || "—"}</strong>
                        </div>
                        <div className="col-6">
                          <span style={{ color: "#64748b" }}>Release Status: </span>
                          <strong style={{ color: "#16284c" }}>
                            {pMeta.label}
                            {record.payout_date ? ` (${formatDisplayDate(record.payout_date)})` : ""}
                          </strong>
                        </div>
                        <div className="col-12">
                          <span style={{ color: "#64748b" }}>UTR / Bank Ref: </span>
                          <strong style={{ color: "#16284c" }}>{realUtr || "Pending"}</strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="pt-2 mt-2 d-flex flex-wrap justify-content-between gap-2"
                      style={{ borderTop: "1px dashed #e2e8f0", fontSize: 12, color: "#64748b" }}
                    >
                      <span>
                        Payout Date:{" "}
                        <strong style={{ color: "#16284c" }}>
                          {record.payout_date ? formatDisplayDate(record.payout_date) : "Not released yet"}
                        </strong>
                      </span>
                      <span>
                        UTR / Ref:{" "}
                        <strong style={{ color: "#16284c" }}>
                          {realUtr || "—"}
                        </strong>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ),
          },
        ]}
      />
    </Modal>
  );
}
