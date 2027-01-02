import React, { useMemo, useRef } from "react";
import { Button, Modal, message } from "antd";
import { FaDownload, FaFileInvoice, FaPrint } from "react-icons/fa";
import {
  computeInvoiceNumbers,
  downloadInvoicePdf,
  payoutMeta,
} from "./invoicePdf";
import { buildInvoicePrintHtml } from "./invoiceHtmlBuilder";

export default function GuestTaxInvoiceModal({ open, record, onClose }) {
  const iframeRef = useRef(null);
  const lastRecordRef = useRef(record);
  if (record) lastRecordRef.current = record;
  const activeRecord = record || lastRecordRef.current;

  const invoiceHtml = useMemo(() => {
    if (!activeRecord) return "";
    return buildInvoicePrintHtml(activeRecord, {
      isSlip: false,
      isSuperAdmin: false,
      pMeta: payoutMeta(activeRecord.payout_status),
      embedded: true,
    });
  }, [activeRecord]);

  const isVisible = Boolean(open && record);
  const invNo = activeRecord ? computeInvoiceNumbers(activeRecord).invNo : "";

  const handleDownloadPdf = () => {
    if (!activeRecord) return;
    try {
      downloadInvoicePdf(activeRecord, { isSlip: false, isSuperAdmin: false });
    } catch (err) {
      console.error(err);
      message.error("Could not generate PDF.");
    }
  };

  const handlePrint = () => {
    if (!activeRecord) return;
    const win = iframeRef.current?.contentWindow;
    if (win) {
      win.focus();
      win.print();
      return;
    }
    handleDownloadPdf();
  };

  return (
    <Modal
      open={isVisible}
      centered
      destroyOnClose
      maskClosable
      keyboard
      width={820}
      onCancel={onClose}
      styles={{ body: { padding: 0, background: "#f1f5f9" } }}
      title={
        <div className="d-flex align-items-center gap-2">
          <FaFileInvoice size={14} color="#13478a" />
          <span style={{ color: "#16284c", fontWeight: 700 }}>
            Tax Invoice &mdash; {invNo}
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
      {activeRecord && (
        <iframe
          ref={iframeRef}
          title={`Tax Invoice ${invNo}`}
          srcDoc={invoiceHtml}
          style={{
            width: "100%",
            height: "70vh",
            minHeight: 520,
            border: "0",
            display: "block",
            background: "#fff",
          }}
        />
      )}
    </Modal>
  );
}
