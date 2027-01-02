import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import moment from "moment";
import {
  formatDisplayDate,
  formatUniqueAddress,
  getRealUtr,
  payoutMeta,
} from "./invoicePdf";

const fmtPdfINR = (val) =>
  "Rs. " +
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function downloadPayoutStatementPdf({
  rows = [],
  summary = null,
  periodLabel = "All Dates",
  vendor = null,
  statusLabel = "All Status",
}) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 12;
  const innerW = pageW - margin * 2;

  const sample = rows[0] || {};
  const vendorName =
    vendor?.account_name ||
    sample.vendor_name ||
    sample.property_name ||
    "Hospitality Partner";
  const vendorGstin = vendor?.gstin || sample.vendor_gstin || "";
  const vendorPan = vendor?.pan || sample.vendor_pan || "";
  const vendorAddr = formatUniqueAddress(
    vendor?.address_one || sample.vendor_address,
    vendor?.city || sample.vendor_city,
    vendor?.state || sample.vendor_state
  );

  // Header Banner
  doc.setFillColor(22, 40, 76);
  doc.rect(0, 0, pageW, 25, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("CHECK-N-REST", margin, 11.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text(vendorName, margin, 17.5);
  if (vendorAddr || vendorGstin || vendorPan) {
    const subParts = [
      vendorAddr || "",
      vendorGstin ? `GSTIN: ${vendorGstin}` : "",
      vendorPan ? `PAN: ${vendorPan}` : "",
    ]
      .filter(Boolean)
      .join("  |  ");
    doc.setFontSize(7);
    doc.text(subParts, margin, 22);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("PAYOUT STATEMENT", pageW - margin, 11.5, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`Period: ${periodLabel}`, pageW - margin, 17, { align: "right" });
  doc.text(`Filter: ${statusLabel}`, pageW - margin, 21.5, { align: "right" });

  // KPI Strip
  const activeRows = rows.filter(
    (r) => String(r.payout_status || "").toLowerCase() !== "cancelled"
  );
  const kpiItems = [
    ["BOOKINGS", String(activeRows.length)],
    ["GROSS COLLECTED", fmtPdfINR(summary?.gross_collected ?? 0)],
    [
      `COMMISSION${summary?.commission_percent ? ` (${summary.commission_percent}%)` : ""}`,
      fmtPdfINR(summary?.total_commission ?? 0),
    ],
    ["PENDING TRANSFER", fmtPdfINR(summary?.pending_payout ?? 0)],
    ["TRANSFERRED", fmtPdfINR(summary?.completed_payout ?? 0)],
    ["COMM. DUE", fmtPdfINR(summary?.commission_due ?? 0)],
  ];

  const boxY = 30;
  const boxH = 14;
  const boxW = innerW / kpiItems.length;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, boxY, innerW, boxH, "FD");
  kpiItems.forEach(([label, val], idx) => {
    const x = margin + idx * boxW;
    if (idx > 0) doc.line(x, boxY, x, boxY + boxH);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, x + 3, boxY + 5);
    doc.setFontSize(9);
    doc.setTextColor(22, 40, 76);
    doc.text(val, x + 3, boxY + 10.6);
  });

  // Statement Table
  const tableBody = rows.map((tx) => {
    const meta = payoutMeta(tx.payout_status);
    const utr = getRealUtr(tx);
    const stayText =
      tx.check_in && tx.check_out
        ? `${formatDisplayDate(tx.check_in)} to ${formatDisplayDate(tx.check_out)}`
        : "—";
    const statusText = [
      meta.label,
      tx.payout_date ? formatDisplayDate(tx.payout_date) : "",
      utr ? `UTR: ${utr}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return [
      `${tx.booking_id || "—"}\n${tx.invoice_no || "—"}`,
      `${tx.property_name || "—"}\n${stayText}`,
      fmtPdfINR(tx.customer_amount),
      fmtPdfINR(tx.tax_amount),
      fmtPdfINR(tx.platform_commission),
      tx.is_pay_at_hotel
        ? `Due: ${fmtPdfINR(tx.commission_due)}`
        : fmtPdfINR(tx.vendor_payable),
      statusText,
    ];
  });

  autoTable(doc, {
    startY: boxY + boxH + 5,
    margin: { left: margin, right: margin, bottom: 16 },
    head: [
      [
        "Booking & Invoice",
        "Property & Stay",
        "Guest Paid",
        "GST",
        "Commission",
        "Net Payout",
        "Status / UTR",
      ],
    ],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [22, 40, 76],
      fontStyle: "bold",
      fontSize: 7.5,
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    bodyStyles: {
      textColor: [30, 41, 59],
      fontSize: 7.5,
      cellPadding: 2.5,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      valign: "top",
    },
    columnStyles: {
      0: { cellWidth: 38 },
      1: { cellWidth: "auto" },
      2: { halign: "right", cellWidth: 30 },
      3: { halign: "right", cellWidth: 26 },
      4: { halign: "right", cellWidth: 29 },
      5: { halign: "right", cellWidth: 30, fontStyle: "bold" },
      6: { cellWidth: 46 },
    },
    didDrawPage: () => {
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageH - 12, pageW - margin, pageH - 12);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Computer-generated payout statement — Check-N-Rest. Generated ${moment().format("DD MMM YYYY, h:mm A")} IST`,
        margin,
        pageH - 7.5
      );
      doc.text(
        `Page ${doc.internal.getNumberOfPages()}`,
        pageW - margin,
        pageH - 7.5,
        { align: "right" }
      );
    },
  });

  const slugPeriod = periodLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`checknrest-payout-statement-${slugPeriod || moment().format("YYYY-MM-DD")}.pdf`);
}
