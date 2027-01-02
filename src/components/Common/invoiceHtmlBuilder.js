import {
  computeInvoiceNumbers,
  fmtINR,
  formatDisplayDate,
  formatDisplayDateTime,
  formatUniqueAddress,
  getRealUtr,
  hasDistinctPackage,
  numberToIndianWords,
  resolveAddonSac,
  resolveStateWithCode,
} from "./invoicePdf";

const esc = (v) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function buildInvoicePrintHtml(
  record,
  { isSlip = false, isSuperAdmin = false, pMeta, embedded = false } = {}
) {
  const n = computeInvoiceNumbers(record);
  const distinctPkg = hasDistinctPackage(record);
  const hasSupplierGstin = Boolean(String(record?.vendor_gstin || "").trim());
  const docTitle = isSlip
    ? "PAYOUT SLIP"
    : hasSupplierGstin
    ? "TAX INVOICE"
    : "INVOICE / RECEIPT";
  const badgeText = isSlip
    ? pMeta.label
    : n.isPayAtHotel
    ? "Pay at Property"
    : "Paid";
  const badgeBg = isSlip
    ? pMeta.color === "green"
      ? "#dcfce7"
      : pMeta.color === "volcano" || pMeta.color === "red"
      ? "#fee2e2"
      : "#fef3c7"
    : n.isPayAtHotel
    ? "#fef3c7"
    : "#dcfce7";
  const badgeFg = isSlip
    ? pMeta.color === "green"
      ? "#166534"
      : pMeta.color === "volcano" || pMeta.color === "red"
      ? "#991b1b"
      : "#92400e"
    : n.isPayAtHotel
    ? "#92400e"
    : "#166534";

  const supplierAddress = formatUniqueAddress(
    record.vendor_address,
    record.vendor_city,
    record.vendor_state
  );
  const placeOfSupply = resolveStateWithCode(record.vendor_state);
  const realUtr = getRealUtr(record);

  const addonsHtml = (Array.isArray(record.addons) ? record.addons : [])
    .map(
      (ad) => `
      <tr>
        <td><strong>${esc(ad.label)}</strong><div class="sub">Optional stay service</div></td>
        <td class="c">${resolveAddonSac(ad.label)}</td>
        <td class="c">1</td>
        <td class="r">${esc(fmtINR(ad.amount))}</td>
      </tr>`
    )
    .join("");

  const bodyHtml = isSlip
    ? `
      ${
        record.guest_name || record.property_name || (record.check_in && record.check_out)
          ? `<div class="stay-strip">
              ${record.guest_name ? `<div><span class="k">Guest</span><span class="v">${esc(record.guest_name)}</span></div>` : ""}
              ${record.property_name && record.property_name !== "—" ? `<div><span class="k">Room / Property</span><span class="v">${esc(record.property_name)}</span></div>` : ""}
              ${
                record.check_in && record.check_out
                  ? `<div><span class="k">Stay Dates</span><span class="v">${esc(formatDisplayDate(record.check_in))} &rarr; ${esc(formatDisplayDate(record.check_out))} (${n.nights} ${n.nights === 1 ? "night" : "nights"})${record.room_no ? ` &middot; #${esc(record.room_no)}` : ""}</span></div>`
                  : ""
              }
            </div>`
          : ""
      }
      <table>
        <thead><tr><th>Settlement Summary</th><th class="r">Amount (INR)</th></tr></thead>
        <tbody>
          <tr><td><strong>Gross Guest Paid</strong> <span class="sub">(incl. GST)</span></td><td class="r"><strong>${esc(fmtINR(record.customer_amount))}</strong></td></tr>
          <tr class="muted-row"><td>Pre-GST Taxable Value <span class="sub">(included in gross)</span></td><td class="r">${esc(fmtINR(n.taxable))}</td></tr>
          <tr class="muted-row"><td>GST Collected (12%) <span class="sub">(included in gross)</span></td><td class="r">${esc(fmtINR(n.tax))}</td></tr>
          <tr><td style="color:#b91c1c;font-weight:600;">Platform Commission (${Number(record.commission_percent ?? 15)}%)</td><td class="r" style="color:#b91c1c;font-weight:600;">&minus;${esc(fmtINR(record.platform_commission))}</td></tr>
          <tr class="grand-row"><td>${n.isPayAtHotel ? "Commission Due to Platform" : "Net Payout to Vendor"}</td><td class="r" style="color:${n.isPayAtHotel ? "#b45309" : "#15803d"};">${esc(fmtINR(n.isPayAtHotel ? record.commission_due : record.vendor_payable))}</td></tr>
        </tbody>
      </table>
      ${
        n.tax > 0 && !n.isPayAtHotel
          ? `<div style="margin-top:8px;font-size:11px;color:#64748b;">GST of ${esc(fmtINR(n.tax))} is included in your payout for remittance.</div>`
          : ""
      }
      <div class="status-grid">
        <div><span class="k">Status</span><span class="v">${esc(pMeta.label)}</span></div>
        <div><span class="k">Payout Date</span><span class="v">${esc(record.payout_date ? formatDisplayDate(record.payout_date) : "—")}</span></div>
        <div><span class="k">UTR / Bank Ref</span><span class="v">${esc(realUtr || "—")}</span></div>
        ${
          isSuperAdmin
            ? `<div><span class="k">Vendor GSTIN</span><span class="v">${esc(record.vendor_gstin || "Not provided")}</span></div>
               <div><span class="k">Vendor PAN</span><span class="v">${esc(record.vendor_pan || "Not provided")}</span></div>
               <div><span class="k">Gateway Txn ID</span><span class="v">${esc(record.transaction_id || "—")}</span></div>`
            : ""
        }
      </div>`
    : `
      <div class="two-col">
        <div>
          <div class="lbl">Supplier / Property</div>
          <div class="val">${esc(record.property_name || record.vendor_name || "—")}</div>
          ${record.vendor_legal_name || (record.vendor_name && record.vendor_name !== record.property_name) ? `<div class="sub">Managed by ${esc(record.vendor_legal_name || record.vendor_name)}</div>` : ""}
          ${supplierAddress ? `<div class="sub">${esc(supplierAddress)}</div>` : ""}
          ${record.vendor_phone ? `<div class="sub">Phone: ${esc(record.vendor_phone)}</div>` : ""}
          ${record.vendor_email ? `<div class="sub">Email: ${esc(record.vendor_email)}</div>` : ""}
          ${record.vendor_gstin ? `<div class="sub"><strong>GSTIN:</strong> ${esc(record.vendor_gstin)}</div>` : ""}
        </div>
        <div>
          <div class="lbl">Billed To</div>
          <div class="val">${esc(record.guest_name || "Guest")}</div>
          ${record.guest_email ? `<div class="sub">${esc(record.guest_email)}</div>` : ""}
          ${record.guest_phone ? `<div class="sub">Phone: ${esc(record.guest_phone)}</div>` : ""}
          ${record.booking_for_other && record.staying_guest_name ? `<div class="sub">Guest Checking In: ${esc(record.staying_guest_name)}</div>` : ""}
          <div class="sub">${esc(formatDisplayDate(record.check_in))} &rarr; ${esc(formatDisplayDate(record.check_out))} (${n.nights} ${n.nights === 1 ? "night" : "nights"})${record.room_no ? ` &middot; Unit #${esc(record.room_no)}` : ""}</div>
          ${record.adults ? `<div class="sub">${esc(record.adults)} ${Number(record.adults) === 1 ? "Adult" : "Adults"}${Number(record.children_count ?? record.children ?? 0) > 0 ? `, ${esc(record.children_count ?? record.children)} ${Number(record.children_count ?? record.children) === 1 ? "Child" : "Children"}` : ""}</div>` : ""}
        </div>
      </div>
      <div class="supply-bar">
        <span><strong>Place of Supply:</strong> ${esc(placeOfSupply || "India")}</span>
        <span><strong>Reverse Charge:</strong> No</span>
      </div>
      <table>
        <thead><tr><th>Item</th><th class="c">SAC</th><th class="c">Qty</th><th class="r">Amount (INR)</th></tr></thead>
        <tbody>
          <tr>
            <td>
              <strong>${esc(record.property_name || "Accommodation")}</strong>
              ${distinctPkg ? `<div class="sub">Plan: ${esc(record.package_details)}</div>` : ""}
            </td>
            <td class="c">996311</td>
            <td class="c">${n.nights}</td>
            <td class="r">${esc(fmtINR(n.roomSub))}</td>
          </tr>
          ${addonsHtml}
        </tbody>
      </table>
      <div class="summary-wrap">
        <div class="words-box">
          <div class="lbl">Amount in Words</div>
          <div style="color:#16284c;font-weight:600;">${esc(numberToIndianWords(record.customer_amount))}</div>
          <div class="sub" style="margin-top:8px;">${n.gstPct > 0 ? `Intra-state supply: CGST (${n.halfGstPct}%) + SGST (${n.halfGstPct}%).<br />` : ""}Unplanned front-desk extras are billed separately by the property.</div>
        </div>
        <div class="totals">
          <div class="t-row"><span>Subtotal</span><span>${esc(fmtINR(n.roomSub + n.addonsSub))}</span></div>
          ${n.discount > 0 ? `<div class="t-row disc"><span>Coupon ${record.coupon_code ? `(${esc(record.coupon_code)})` : ""}</span><span>&minus;${esc(fmtINR(n.discount))}</span></div>` : ""}
          <div class="t-row"><span>Taxable Value (Pre-GST)</span><span>${esc(fmtINR(n.taxable))}</span></div>
          ${n.gstPct > 0 ? `<div class="t-row"><span>CGST (${n.halfGstPct}%)</span><span>${esc(fmtINR(n.cgst))}</span></div>
          <div class="t-row"><span>SGST (${n.halfGstPct}%)</span><span>${esc(fmtINR(n.sgst))}</span></div>` : ""}
          <div class="t-row grand"><span>Total Amount</span><span>${esc(fmtINR(record.customer_amount))}</span></div>
        </div>
      </div>`;

  const wrapPad = embedded ? "0" : "24px 16px";
  const wrapBg = embedded ? "#ffffff" : "#e8edf3";
  const sheetBorder = embedded ? "none" : "1px solid #cbd5e1";
  const sheetShadow = embedded ? "none" : "0 8px 28px rgba(15, 23, 42, 0.12)";
  const sheetMinH = embedded ? "auto" : "940px";

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>${esc(docTitle)} ${esc(n.invNo)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; padding: ${wrapPad}; font-family: "Segoe UI", Arial, sans-serif; color: #1e293b; background: ${wrapBg}; font-size: 12.5px; line-height: 1.45; }
  .sheet { max-width: ${embedded ? "100%" : "794px"}; min-height: ${sheetMinH}; margin: 0 auto; background: #fff; border: ${sheetBorder}; box-shadow: ${sheetShadow}; display: flex; flex-direction: column; overflow: hidden; }
  .banner { background: #16284c; color: #fff; padding: 20px 26px; display: flex; justify-content: space-between; align-items: center; gap: 16px; }
  .brand { font-size: 19px; font-weight: 700; letter-spacing: 0.04em; }
  .brand-sub { font-size: 11px; color: #cbd5e1; margin-top: 2px; }
  .inv-tag { text-align: right; }
  .inv-title { font-size: 14px; font-weight: 700; letter-spacing: 0.08em; }
  .badge { display: inline-block; margin-top: 5px; padding: 2px 9px; border-radius: 99px; font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; background: ${badgeBg}; color: ${badgeFg}; }
  .body { padding: 22px 26px; flex: 1; display: flex; flex-direction: column; }
  .meta-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; padding: 10px 12px; margin-bottom: 16px; }
  .stay-strip { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding: 0 0 12px; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
  .stay-strip .k { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.07em; color: #64748b; font-weight: 700; margin-bottom: 2px; }
  .stay-strip .v { display: block; font-size: 11.8px; font-weight: 600; color: #16284c; }
  .lbl { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; margin-bottom: 2px; }
  .val { font-size: 12px; font-weight: 700; color: #16284c; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #e2e8f0; }
  .supply-bar { display: flex; justify-content: space-between; font-size: 11.5px; color: #475569; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 2px; font-variant-numeric: tabular-nums; }
  th { background: #f1f5f9; color: #16284c; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; padding: 8px 11px; border: 1px solid #cbd5e1; text-align: left; }
  td { padding: 9px 11px; border: 1px solid #e2e8f0; vertical-align: top; }
  .muted-row td { color: #64748b; font-size: 11.5px; }
  .grand-row td { background: #f8fafc; font-size: 14px; font-weight: 700; color: #16284c; border-top: 2px solid #16284c; }
  .sub { font-size: 11px; color: #64748b; margin-top: 2px; font-weight: 400; }
  .c { text-align: center; width: 72px; white-space: nowrap; }
  .r { text-align: right; white-space: nowrap; width: 138px; font-variant-numeric: tabular-nums; }
  .summary-wrap { display: grid; grid-template-columns: 1fr 310px; gap: 20px; align-items: start; margin-top: 16px; }
  .totals { width: 100%; font-variant-numeric: tabular-nums; }
  .t-row { display: flex; justify-content: space-between; padding: 4.5px 0; font-size: 12.2px; border-bottom: 1px dashed #e2e8f0; }
  .t-row.disc { color: #15803d; font-weight: 600; }
  .t-row.grand { border-bottom: none; border-top: 2px solid #16284c; margin-top: 5px; padding-top: 8px; font-size: 14.5px; font-weight: 700; color: #16284c; }
  .status-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 14px; margin-top: 16px; padding: 12px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; }
  .status-grid .k { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
  .status-grid .v { display: block; font-size: 12px; font-weight: 600; color: #16284c; margin-top: 2px; }
  .foot { margin-top: auto; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 10.8px; color: #64748b; display: flex; justify-content: space-between; gap: 12px; }
  @media print { body { background: #fff; padding: 0; } .sheet { margin: 0; min-height: 295mm; border: none; box-shadow: none; max-width: 100%; } .banner { padding: 14mm 14mm 7mm; } .body { padding: 8mm 14mm 12mm; } }
</style></head><body>
  <div class="sheet">
    <div class="banner">
      <div>
        <div class="brand">CHECK-N-REST</div>
        <div class="brand-sub">${esc(record.vendor_name || record.property_name || "Hospitality Partner")}</div>
      </div>
      <div class="inv-tag">
        <div class="inv-title">${docTitle}</div>
        <div class="badge">${esc(badgeText)}</div>
      </div>
    </div>
    <div class="body">
      <div class="meta-bar">
        <div><div class="lbl">Invoice No.</div><div class="val">${esc(n.invNo)}</div></div>
        <div><div class="lbl">Booking Ref</div><div class="val">${esc(record.booking_id)}</div></div>
        <div><div class="lbl">Booked On (IST)</div><div class="val">${esc(formatDisplayDateTime(record.created_at))}</div></div>
        <div><div class="lbl">Payment Mode</div><div class="val">${esc(record.payment_gateway || "Online")}</div></div>
      </div>
      ${bodyHtml}
      <div class="foot">
        <div>Computer-generated ${isSlip ? "payout slip" : hasSupplierGstin ? "tax invoice" : "booking receipt"} &mdash; Check-N-Rest.</div>
        <div>${esc(n.invNo)}</div>
      </div>
    </div>
  </div>
</body></html>`;
}
