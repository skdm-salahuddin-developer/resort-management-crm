import React, { useEffect, useRef } from "react";
import { Button, Modal, Tag, message } from "antd";
import { FaCheckCircle, FaDownload, FaPrint, FaReceipt } from "react-icons/fa";
import {
  computeInvoiceNumbers,
  downloadInvoicePdf,
  fmtINR,
  formatDisplayDate,
  formatDisplayDateTime,
  getRealUtr,
  payoutMeta,
} from "./invoicePdf";
import { buildInvoicePrintHtml } from "./invoiceHtmlBuilder";

export default function PayoutSlipModal({
  open,
  record,
  isSuperAdmin = false,
  onReleasePayout,
  onClose,
}) {
  const lastRecordRef = useRef(record);
  if (record) lastRecordRef.current = record;
  const activeRecord = record || lastRecordRef.current;

  const printFrameRef = useRef(null);
  useEffect(() => {
    return () => {
      if (printFrameRef.current && printFrameRef.current.parentNode) {
        printFrameRef.current.parentNode.removeChild(printFrameRef.current);
        printFrameRef.current = null;
      }
    };
  }, []);

  const isVisible = Boolean(open && record);
  const n = activeRecord ? computeInvoiceNumbers(activeRecord) : null;
  const pMeta = activeRecord ? payoutMeta(activeRecord.payout_status) : null;
  const realUtr = activeRecord ? getRealUtr(activeRecord) : "";
  const canRelease = Boolean(
    activeRecord &&
      isSuperAdmin &&
      onReleasePayout &&
      (activeRecord.payout_status === "pending" ||
        activeRecord.payout_status === "commission_due")
  );

  const handleDownloadPdf = () => {
    if (!activeRecord) return;
    try {
      downloadInvoicePdf(activeRecord, { isSlip: true, isSuperAdmin });
    } catch (err) {
      console.error(err);
      message.error("Could not generate PDF.");
    }
  };

  const handlePrint = () => {
    if (!activeRecord || !pMeta) return;
    const html = buildInvoicePrintHtml(activeRecord, {
      isSlip: true,
      isSuperAdmin,
      pMeta,
    });
    if (printFrameRef.current && printFrameRef.current.parentNode) {
      printFrameRef.current.parentNode.removeChild(printFrameRef.current);
    }
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    document.body.appendChild(iframe);
    printFrameRef.current = iframe;
    const doc = iframe.contentWindow?.document;
    if (!doc) {
      handleDownloadPdf();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        handleDownloadPdf();
      }
    }, 250);
  };

  const numStyle = { fontVariantNumeric: "tabular-nums" };

  return (
    <Modal
      open={isVisible}
      centered
      destroyOnClose
      maskClosable
      keyboard
      width={500}
      onCancel={onClose}
      title={
        <div className="d-flex align-items-center gap-2">
          <FaReceipt size={13} color="#13478a" />
          <span style={{ color: "#16284c", fontWeight: 700 }}>
            Payout Slip &mdash; {n?.invNo || ""}
          </span>
        </div>
      }
      footer={
        <div className="d-flex justify-content-end gap-2">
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
      }
    >
      {activeRecord && n && pMeta && (
        <div style={{ fontSize: 13, color: "#334155" }}>
          <div
            className="d-flex justify-content-between align-items-start gap-2 pb-3 mb-3"
            style={{ borderBottom: "1px solid #f1ede6" }}
          >
            <div style={{ lineHeight: 1.38 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#16284c" }}>
                {activeRecord.vendor_name || activeRecord.property_name}
              </div>
              <div style={{ fontSize: 11.5, color: "#64748b" }}>
                {activeRecord.booking_id} &middot; {formatDisplayDateTime(activeRecord.created_at)}
              </div>
              {(activeRecord.guest_name ||
                activeRecord.property_name ||
                (activeRecord.check_in && activeRecord.check_out)) && (
                <div style={{ fontSize: 11.5, color: "#334155", marginTop: 3, lineHeight: 1.45 }}>
                  {activeRecord.guest_name ? (
                    <>
                      <span style={{ color: "#64748b" }}>Guest: </span>
                      <strong style={{ color: "#16284c" }}>{activeRecord.guest_name}</strong>
                    </>
                  ) : null}
                  {activeRecord.property_name && activeRecord.property_name !== "—" ? (
                    <>
                      {activeRecord.guest_name ? " · " : ""}
                      <span style={{ color: "#64748b" }}>Room: </span>
                      <span>{activeRecord.property_name}</span>
                    </>
                  ) : null}
                  {activeRecord.check_in && activeRecord.check_out ? (
                    <div style={{ color: "#475569", marginTop: 1 }}>
                      <span style={{ color: "#64748b" }}>Stay: </span>
                      {`${formatDisplayDate(activeRecord.check_in)} → ${formatDisplayDate(
                        activeRecord.check_out
                      )} (${n.nights} ${n.nights === 1 ? "night" : "nights"})`}
                      {activeRecord.room_no ? ` · Unit #${activeRecord.room_no}` : ""}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
            <Tag color={pMeta.color} style={{ margin: 0, fontWeight: 600 }}>
              {pMeta.label}
            </Tag>
          </div>

          <div className="d-flex flex-column gap-2" style={numStyle}>
            <div className="d-flex justify-content-between">
              <span>Gross Guest Paid</span>
              <strong style={{ color: "#16284c" }}>{fmtINR(activeRecord.customer_amount)}</strong>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: 11.5, color: "#64748b" }}>
              <span>Pre-GST Taxable Value (incl. in gross)</span>
              <span>{fmtINR(n.taxable)}</span>
            </div>
            <div className="d-flex justify-content-between" style={{ fontSize: 11.5, color: "#64748b" }}>
              <span>GST Collected (12%, incl. in gross)</span>
              <span>{fmtINR(n.tax)}</span>
            </div>
            <div className="d-flex justify-content-between" style={{ color: "#b91c1c" }}>
              <span>Platform Commission ({Number(activeRecord.commission_percent ?? 15)}%)</span>
              <strong>&minus;{fmtINR(activeRecord.platform_commission)}</strong>
            </div>
            <div
              className="d-flex justify-content-between align-items-baseline pt-2 mt-1"
              style={{
                borderTop: "1.5px solid #16284c",
                fontSize: 15,
                fontWeight: 700,
                color: "#16284c",
              }}
            >
              <span>{n.isPayAtHotel ? "Commission Due" : "Net Payout to Vendor"}</span>
              <span style={{ color: n.isPayAtHotel ? "#b45309" : "#15803d" }}>
                {fmtINR(n.isPayAtHotel ? activeRecord.commission_due : activeRecord.vendor_payable)}
              </span>
            </div>
            {n.tax > 0 && !n.isPayAtHotel && (
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                GST of {fmtINR(n.tax)} is included in your payout for remittance.
              </div>
            )}
          </div>

          <div
            className="mt-3 p-3 rounded-2"
            style={{ background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: 11.5 }}
          >
            <div className="row g-2">
              <div className="col-4">
                <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                  Status
                </div>
                <div style={{ fontWeight: 600, color: "#16284c", marginTop: 1 }}>
                  {pMeta.label}
                </div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                  Payout Date
                </div>
                <div style={{ fontWeight: 600, color: "#16284c", marginTop: 1 }}>
                  {activeRecord.payout_date ? formatDisplayDate(activeRecord.payout_date) : "—"}
                </div>
              </div>
              <div className="col-4">
                <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                  UTR
                </div>
                <div style={{ fontWeight: 600, color: "#16284c", marginTop: 1, wordBreak: "break-all" }}>
                  {realUtr || "—"}
                </div>
              </div>

              {isSuperAdmin && (
                <>
                  <div className="col-12" style={{ borderTop: "1px dashed #cbd5e1", marginTop: 6, paddingTop: 6 }} />
                  <div className="col-6">
                    <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                      Vendor GSTIN
                    </div>
                    <div style={{ fontWeight: 600, color: "#16284c", marginTop: 1 }}>
                      {activeRecord.vendor_gstin || "Not provided"}
                    </div>
                  </div>
                  <div className="col-6">
                    <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                      Vendor PAN
                    </div>
                    <div style={{ fontWeight: 600, color: "#16284c", marginTop: 1 }}>
                      {activeRecord.vendor_pan || "Not provided"}
                    </div>
                  </div>
                  <div className="col-12 d-flex justify-content-between align-items-center gap-2">
                    <div>
                      <div style={{ fontSize: 10, textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                        Gateway Txn ID
                      </div>
                      <div style={{ fontWeight: 600, color: "#16284c", marginTop: 1 }}>
                        {activeRecord.transaction_id || "—"}
                      </div>
                    </div>
                    {canRelease && (
                      <Button
                        size="small"
                        type="primary"
                        icon={<FaCheckCircle size={10} />}
                        onClick={() => onReleasePayout(activeRecord)}
                        style={{ background: "#15803d", borderColor: "#15803d", fontWeight: 600 }}
                      >
                        {n.isPayAtHotel ? "Mark Settled" : "Release"}
                      </Button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
