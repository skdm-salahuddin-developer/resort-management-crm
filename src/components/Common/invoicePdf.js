import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import moment from "moment";

const INDIAN_GST_STATE_CODES = {
  "jammu and kashmir": "01",
  "himachal pradesh": "02",
  punjab: "03",
  chandigarh: "04",
  uttarakhand: "05",
  haryana: "06",
  delhi: "07",
  rajasthan: "08",
  "uttar pradesh": "09",
  bihar: "10",
  sikkim: "11",
  "arunachal pradesh": "12",
  nagaland: "13",
  manipur: "14",
  mizoram: "15",
  tripura: "16",
  meghalaya: "17",
  assam: "18",
  "west bengal": "19",
  jharkhand: "20",
  odisha: "21",
  chhattisgarh: "22",
  "madhya pradesh": "23",
  gujarat: "24",
  maharashtra: "27",
  karnataka: "29",
  goa: "30",
  lakshadweep: "31",
  kerala: "32",
  "tamil nadu": "33",
  puducherry: "34",
  "andaman and nicobar islands": "35",
  "andaman & nicobar islands": "35",
  telangana: "36",
  "andhra pradesh": "37",
  ladakh: "38",
};

export const fmtINR = (val) =>
  "₹" +
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const fmtPdfINR = (val) =>
  "Rs. " +
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const resolveStateWithCode = (state) => {
  const s = String(state || "").trim();
  if (!s) return "";
  const code = INDIAN_GST_STATE_CODES[s.toLowerCase()];
  return code ? `${s} (Code: ${code})` : s;
};

export const formatUniqueAddress = (address, city, state) => {
  const addr = String(address || "").trim();
  const c = String(city || "").trim();
  const s = String(state || "").trim();
  const lower = addr.toLowerCase();
  const tail = [
    c && !lower.includes(c.toLowerCase()) ? c : "",
    s && !lower.includes(s.toLowerCase()) ? s : "",
  ]
    .filter(Boolean)
    .join(", ");
  if (addr && tail) return `${addr}, ${tail}`;
  return addr || tail;
};

export const numberToIndianWords = (amount) => {
  const n = Math.round(Number(amount || 0));
  if (!n || n < 0) return "Rupees Zero Only";
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];
  const two = (x) =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? " " + ones[x % 10] : ""}`;
  const three = (x) =>
    x >= 100
      ? `${ones[Math.floor(x / 100)]} Hundred${x % 100 ? " " + two(x % 100) : ""}`
      : two(x);
  const parts = [];
  let rem = n;
  const crore = Math.floor(rem / 10000000);
  if (crore) { parts.push(`${two(crore)} Crore`); rem %= 10000000; }
  const lakh = Math.floor(rem / 100000);
  if (lakh) { parts.push(`${two(lakh)} Lakh`); rem %= 100000; }
  const thousand = Math.floor(rem / 1000);
  if (thousand) { parts.push(`${two(thousand)} Thousand`); rem %= 1000; }
  if (rem) parts.push(three(rem));
  return `Rupees ${parts.join(" ")} Only`;
};

export const resolveAddonSac = (label) => {
  const s = String(label || "");
  if (/(transfer|airport|station|pickup|drop|chauffeur|cab|taxi|sedan)/i.test(s)) {
    return "996601";
  }
  if (/(breakfast|lunch|dinner|meal|buffet|bbq|chef|food|dining|tea|coffee|snack|bar)/i.test(s)) {
    return "996331";
  }
  return "996311";
};

export const hasDistinctPackage = (record) => {
  const pkg = String(record?.package_details || "").trim();
  const prop = String(record?.property_name || "").trim();
  return Boolean(pkg && pkg.toLowerCase() !== prop.toLowerCase());
};

export const formatDisplayDate = (value, fallback = "—") => {
  if (!value) return fallback;
  const m = moment(value);
  return m.isValid() ? m.format("DD MMM YYYY") : String(value);
};

export const formatDisplayDateTime = (value, fallback = "—") => {
  if (!value) return fallback;
  const m = moment(value);
  return m.isValid() ? m.format("DD MMM YYYY, h:mm A") : String(value);
};

export const getRealUtr = (record) => {
  const ref = String(record?.references_id || "").trim();
  const bid = String(record?.booking_id || "").trim();
  return ref && ref !== bid ? ref : "";
};

export const payoutMeta = (st) => {
  const s = String(st || "").toLowerCase();
  if (["released", "completed", "paid", "settled"].includes(s)) {
    return { color: "green", label: s === "settled" ? "Comm. Settled" : "Released" };
  }
  if (s === "commission_due") {
    return { color: "volcano", label: "Comm. Due" };
  }
  if (s === "cancelled") return { color: "red", label: "Cancelled" };
  return { color: "gold", label: "Pending Payout" };
};

export function computeInvoiceNumbers(record) {
  const isPayAtHotel = Boolean(record?.is_pay_at_hotel);
  const tax = Number(record?.tax_amount || 0);
  const cgst = Math.round((tax / 2) * 100) / 100;
  const sgst = Math.round((tax - cgst) * 100) / 100;
  const roomSub = Number(record?.room_subtotal || Number(record?.customer_amount || 0) - tax);
  const addonsSub = Number(record?.addons_subtotal || 0);
  const discount = Number(record?.discount_amount || 0);
  const taxable =
    record?.taxable_amount !== undefined && record?.taxable_amount !== null
      ? Number(record.taxable_amount)
      : Math.max(0, roomSub + addonsSub - discount);
  const gstPct = taxable > 0 ? Math.round((tax / taxable) * 100) : 0;
  const halfGstPct = gstPct / 2;
  const nights =
    record?.check_in && record?.check_out
      ? Math.max(1, moment(record.check_out).diff(moment(record.check_in), "days"))
      : 1;
  const invNo = record?.invoice_no || `INV-${record?.booking_id}`;
  return { isPayAtHotel, tax, cgst, sgst, roomSub, addonsSub, discount, taxable, gstPct, halfGstPct, nights, invNo };
}

export function downloadInvoicePdf(record, { isSlip = false, isSuperAdmin = false } = {}) {
  const n = computeInvoiceNumbers(record);
  const pMeta = payoutMeta(record.payout_status);
  const distinctPkg = hasDistinctPackage(record);
  const supplierAddress = formatUniqueAddress(
    record.vendor_address,
    record.vendor_city,
    record.vendor_state
  );
  const placeOfSupply = resolveStateWithCode(record.vendor_state) || "India";
  const realUtr = getRealUtr(record);

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const innerW = pageW - margin * 2;

  // Header Banner
  doc.setFillColor(22, 40, 76);
  doc.rect(0, 0, pageW, 28, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16.5);
  doc.text("CHECK-N-REST", margin, 13);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text(
    record.vendor_name || record.property_name || "Hospitality Partner",
    margin,
    19.8
  );

  const hasSupplierGstin = Boolean(String(record?.vendor_gstin || "").trim());
  const invoiceTitle = hasSupplierGstin ? "TAX INVOICE" : "INVOICE / RECEIPT";

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text(isSlip ? "PAYOUT SLIP" : invoiceTitle, pageW - margin, 12.5, {
    align: "right",
  });

  const badgeText = isSlip ? pMeta.label.toUpperCase() : n.isPayAtHotel ? "PAY AT PROPERTY" : "PAID";
  const badgeColor = isSlip
    ? pMeta.color === "green"
      ? [220, 252, 231]
      : pMeta.color === "red" || pMeta.color === "volcano"
      ? [254, 226, 226]
      : [254, 243, 199]
    : n.isPayAtHotel
    ? [254, 243, 199]
    : [220, 252, 231];
  const badgeInk = isSlip
    ? pMeta.color === "green"
      ? [22, 101, 52]
      : pMeta.color === "red" || pMeta.color === "volcano"
      ? [153, 27, 27]
      : [146, 64, 14]
    : n.isPayAtHotel
    ? [146, 64, 14]
    : [22, 101, 52];

  doc.setFontSize(7.2);
  const bw = doc.getTextWidth(badgeText) + 8;
  doc.setFillColor(...badgeColor);
  doc.roundedRect(pageW - margin - bw, 15.8, bw, 6, 3, 3, "F");
  doc.setTextColor(...badgeInk);
  doc.text(badgeText, pageW - margin - bw / 2, 19.7, { align: "center" });

  // Metadata bar
  let y = 35;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, y, innerW, 14, "FD");
  const metaCols = [
    ["INVOICE NO.", n.invNo],
    ["BOOKING REF", record.booking_id || "—"],
    ["BOOKED ON (IST)", formatDisplayDateTime(record.created_at)],
    ["PAYMENT MODE", record.payment_gateway || "Online"],
  ];
  const colW = innerW / 4;
  metaCols.forEach(([label, val], i) => {
    const cx = margin + i * colW + 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, cx, y + 5);
    doc.setFontSize(8);
    doc.setTextColor(22, 40, 76);
    doc.text(String(val), cx, y + 10.4, { maxWidth: colW - 5 });
  });

  y += 20;

  if (isSlip) {
    // Compact Payout Slip PDF
    const stayLines = [
      [
        record.guest_name ? `Guest: ${record.guest_name}` : "",
        record.property_name && record.property_name !== "—"
          ? `Room: ${record.property_name}`
          : "",
      ]
        .filter(Boolean)
        .join("   |   "),
      record.check_in && record.check_out
        ? `Stay: ${formatDisplayDate(record.check_in)} to ${formatDisplayDate(
            record.check_out
          )} (${n.nights} ${n.nights === 1 ? "night" : "nights"})${
            record.room_no ? ` · Unit #${record.room_no}` : ""
          }`
        : "",
    ].filter(Boolean);
    if (stayLines.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.1);
      doc.setTextColor(51, 65, 85);
      stayLines.forEach((line) => {
        const wrapped = doc.splitTextToSize(line, innerW);
        doc.text(wrapped, margin, y);
        y += wrapped.length * 4;
      });
      y += 2;
    }

    const slipRows = [
      ["Gross Guest Paid (incl. GST)", fmtPdfINR(record.customer_amount)],
      ["Pre-GST Taxable Value (incl. in gross)", fmtPdfINR(n.taxable)],
      ["GST Collected (12%, incl. in gross)", fmtPdfINR(n.tax)],
      [
        `Platform Commission (${Number(record.commission_percent ?? 15)}%)`,
        `-${fmtPdfINR(record.platform_commission)}`,
      ],
      [
        n.isPayAtHotel ? "Commission Due to Platform" : "Net Payout to Vendor",
        fmtPdfINR(n.isPayAtHotel ? record.commission_due : record.vendor_payable),
      ],
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Settlement Summary", "Amount (INR)"]],
      body: slipRows,
      theme: "grid",
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [22, 40, 76],
        fontStyle: "bold",
        fontSize: 8.2,
        lineColor: [203, 213, 225],
      },
      bodyStyles: {
        textColor: [30, 41, 59],
        fontSize: 8.8,
        cellPadding: 3.4,
        lineColor: [226, 232, 240],
      },
      columnStyles: {
        0: { cellWidth: "auto" },
        1: { halign: "right", cellWidth: 48 },
      },
      didParseCell: (data) => {
        const label = String(data.row.raw?.[0] || "");
        if (label.includes("incl. in gross")) {
          data.cell.styles.textColor = [100, 116, 139];
          data.cell.styles.fontSize = 8;
        } else if (label.startsWith("Platform Commission")) {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = "bold";
        } else if (
          label === "Net Payout to Vendor" ||
          label === "Commission Due to Platform"
        ) {
          data.cell.styles.textColor = n.isPayAtHotel ? [180, 83, 9] : [21, 128, 61];
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fontSize = 10;
          data.cell.styles.fillColor = [248, 250, 252];
        }
      },
    });

    y = (doc.lastAutoTable?.finalY || y + 40) + 5;

    if (n.tax > 0 && !n.isPayAtHotel) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.6);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `GST of ${fmtPdfINR(n.tax)} is included in your payout for remittance.`,
        margin,
        y
      );
      y += 5;
    } else {
      y += 3;
    }

    const statusRows = [
      ["Payout Status", pMeta.label],
      ["Payout Date", record.payout_date ? formatDisplayDate(record.payout_date) : "—"],
      ["UTR / Bank Ref", realUtr || "—"],
    ];
    if (isSuperAdmin) {
      statusRows.push(["Vendor GSTIN", record.vendor_gstin || "Not provided"]);
      statusRows.push(["Vendor PAN", record.vendor_pan || "Not provided"]);
      statusRows.push(["Gateway Txn ID", record.transaction_id || "—"]);
    }

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [[isSuperAdmin ? "Transfer & Compliance Details" : "Transfer Details", ""]],
      body: statusRows,
      theme: "grid",
      headStyles: { fillColor: [22, 40, 76], textColor: [255, 255, 255], fontSize: 7.8, fontStyle: "bold" },
      bodyStyles: { fontSize: 8.2, textColor: [30, 41, 59], cellPadding: 2.8, lineColor: [226, 232, 240] },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 55, textColor: [71, 85, 105] }, 1: { cellWidth: "auto" } },
    });
  } else {
    // Full Guest Tax Invoice PDF (4 columns: Item | SAC | Qty | Amount)
    const halfW = (innerW - 8) / 2;
    const writeLines = (x, startY, title, main, lines) => {
      let ly = startY;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(100, 116, 139);
      doc.text(title, x, ly);
      ly += 4.6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(22, 40, 76);
      const mainWrapped = doc.splitTextToSize(String(main || "—"), halfW);
      doc.text(mainWrapped, x, ly);
      ly += mainWrapped.length * 4.2 + 0.5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      lines.filter(Boolean).forEach((ln) => {
        const wrapped = doc.splitTextToSize(String(ln), halfW);
        doc.text(wrapped, x, ly);
        ly += wrapped.length * 3.8;
      });
      return ly;
    };

    const supplierLines = [
      record.vendor_legal_name ||
        (record.vendor_name && record.vendor_name !== record.property_name
          ? `Managed by ${record.vendor_name}`
          : ""),
      supplierAddress,
      record.vendor_phone ? `Phone: ${record.vendor_phone}` : "",
      record.vendor_email ? `Email: ${record.vendor_email}` : "",
      record.vendor_gstin ? `GSTIN: ${record.vendor_gstin}` : "",
    ];
    const stayLabel = `${formatDisplayDate(record.check_in)} to ${formatDisplayDate(
      record.check_out
    )} (${n.nights} ${n.nights === 1 ? "night" : "nights"})${
      record.room_no ? ` · Unit #${record.room_no}` : ""
    }`;
    const guestLines = [
      record.guest_email || "",
      record.guest_phone ? `Phone: ${record.guest_phone}` : "",
      record.booking_for_other && record.staying_guest_name
        ? `Guest Checking In: ${record.staying_guest_name}`
        : "",
      stayLabel,
      record.adults
        ? `${record.adults} ${Number(record.adults) === 1 ? "Adult" : "Adults"}${
            Number(record.children_count ?? record.children ?? 0) > 0
              ? `, ${record.children_count ?? record.children} ${
                  Number(record.children_count ?? record.children) === 1 ? "Child" : "Children"
                }`
              : ""
          }`
        : "",
    ];

    const yLeft = writeLines(
      margin,
      y,
      "SUPPLIER / PROPERTY",
      record.property_name || record.vendor_name,
      supplierLines
    );
    const yRight = writeLines(
      margin + halfW + 8,
      y,
      "BILLED TO",
      record.guest_name || "Guest",
      guestLines
    );
    y = Math.max(yLeft, yRight) + 3;

    doc.setDrawColor(232, 225, 215);
    doc.line(margin, y, pageW - margin, y);
    y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Place of Supply: ${placeOfSupply}`, margin, y);
    doc.text("Reverse Charge: No", pageW - margin, y, { align: "right" });
    y += 4;

    const itemDesc = [
      record.property_name || "Accommodation",
      distinctPkg ? `Plan: ${record.package_details}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const tableBody = [
      [itemDesc, "996311", String(n.nights), fmtPdfINR(n.roomSub)],
      ...(Array.isArray(record.addons) ? record.addons : []).map((ad) => [
        `${ad.label}\nOptional stay service`,
        resolveAddonSac(ad.label),
        "1",
        fmtPdfINR(ad.amount),
      ]),
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [["Item", "SAC", "Qty", "Amount (INR)"]],
      body: tableBody,
      theme: "grid",
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [22, 40, 76],
        fontStyle: "bold",
        fontSize: 8,
        lineColor: [203, 213, 225],
        lineWidth: 0.25,
      },
      bodyStyles: {
        textColor: [30, 41, 59],
        fontSize: 8.2,
        cellPadding: 3,
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      columnStyles: {
        0: { cellWidth: "auto" },
        1: { halign: "center", cellWidth: 22 },
        2: { halign: "center", cellWidth: 16 },
        3: { halign: "right", cellWidth: 38, fontStyle: "bold" },
      },
    });

    y = (doc.lastAutoTable?.finalY || y + 20) + 6;

    const totalsW = 86;
    const totalsX = pageW - margin - totalsW;
    const wordsW = totalsX - margin - 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text("AMOUNT IN WORDS", margin, y + 3);
    doc.setFontSize(8.2);
    doc.setTextColor(22, 40, 76);
    const wordsWrapped = doc.splitTextToSize(numberToIndianWords(record.customer_amount), wordsW);
    doc.text(wordsWrapped, margin, y + 7.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    doc.setTextColor(100, 116, 139);
    doc.text(
      doc.splitTextToSize(
        n.gstPct > 0
          ? `Intra-state supply: CGST (${n.halfGstPct}%) + SGST (${n.halfGstPct}%). Unplanned front-desk extras are billed separately by the property.`
          : "Unplanned front-desk extras are billed separately by the property.",
        wordsW
      ),
      margin,
      y + 7.5 + wordsWrapped.length * 4 + 2
    );

    const summaryRows = [
      ["Subtotal", fmtPdfINR(n.roomSub + n.addonsSub)],
      ...(n.discount > 0
        ? [[`Coupon${record.coupon_code ? ` (${record.coupon_code})` : ""}`, `-${fmtPdfINR(n.discount)}`]]
        : []),
      ["Taxable Value (Pre-GST)", fmtPdfINR(n.taxable)],
      ...(n.gstPct > 0
        ? [
            [`CGST (${n.halfGstPct}%)`, fmtPdfINR(n.cgst)],
            [`SGST (${n.halfGstPct}%)`, fmtPdfINR(n.sgst)],
          ]
        : []),
      ["Total Amount", fmtPdfINR(record.customer_amount)],
    ];

    autoTable(doc, {
      startY: y,
      margin: { left: totalsX, right: margin },
      body: summaryRows,
      theme: "plain",
      styles: {
        fontSize: 8.2,
        cellPadding: { top: 1.8, bottom: 1.8, left: 1, right: 1 },
        textColor: [51, 65, 85],
      },
      columnStyles: { 0: { halign: "left" }, 1: { halign: "right" } },
      didParseCell: (data) => {
        const label = String(data.row.raw?.[0] || "");
        if (label.startsWith("Coupon")) {
          data.cell.styles.textColor = [21, 128, 61];
          data.cell.styles.fontStyle = "bold";
        } else if (label === "Total Amount") {
          data.cell.styles.textColor = [22, 40, 76];
          data.cell.styles.fontStyle = "bold";
          data.cell.styles.fontSize = 9.5;
        }
      },
    });
  }

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, pageH - 17, pageW - margin, pageH - 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Computer-generated ${
      isSlip ? "payout slip" : hasSupplierGstin ? "tax invoice" : "booking receipt"
    } — Check-N-Rest.`,
    margin,
    pageH - 11.5
  );
  doc.text(n.invNo, pageW - margin, pageH - 11.5, { align: "right" });

  doc.save(`${isSlip ? "Settlement-" : ""}${n.invNo}.pdf`);
}
