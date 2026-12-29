import React, { useCallback, useEffect, useState } from "react";
import {
  Button,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Input,
  Select,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import { FaDownload, FaEye, FaPrint, FaSyncAlt } from "react-icons/fa";
import moment from "moment";
import { get } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";

const { RangePicker } = DatePicker;

const formatINR = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  return "₹" + Number(val).toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

const statusTagColor = (st) => {
  const s = String(st || "").toLowerCase();
  if (["paid", "completed", "settled", "success"].includes(s)) return "green";
  if (["pending", "initiated", "processing"].includes(s)) return "gold";
  if (["cancelled", "failed", "refunded"].includes(s)) return "red";
  return "default";
};

export default function EarningsPayments() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [accountInfo, setAccountInfo] = useState(null);

  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [txStatus, setTxStatus] = useState("all");
  const [payoutStatus, setPayoutStatus] = useState("all");
  const [selectedTx, setSelectedTx] = useState(null);

  const fetchEarnings = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (profile?.account_id) params.set("account_id", String(profile.account_id));
      if (searchText.trim()) params.set("search", searchText.trim());
      if (txStatus !== "all") params.set("transaction_status", txStatus);
      if (payoutStatus !== "all") params.set("payout_status", payoutStatus);
      if (dateRange?.[0]) params.set("from", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("to", dateRange[1].format("YYYY-MM-DD"));

      const resp = await get(`/vendor-earnings?${params.toString()}`, {
        Authorization: "Bearer " + access_token,
      });
      setRows(Array.isArray(resp?.data) ? resp.data : []);
      setSummary(resp?.summary || null);
      setAccountInfo(resp?.account || null);
    } catch (err) {
      console.error(err);
      message.error("Could not load payment records");
    } finally {
      setLoading(false);
    }
  }, [access_token, profile?.account_id, searchText, txStatus, payoutStatus, dateRange]);

  useEffect(() => {
    const t = setTimeout(fetchEarnings, searchText ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchEarnings, searchText]);

  const handleDownloadStatement = async () => {
    try {
      setExporting(true);
      const params = new URLSearchParams();
      if (profile?.account_id) params.set("account_id", String(profile.account_id));
      if (searchText.trim()) params.set("search", searchText.trim());
      if (txStatus !== "all") params.set("transaction_status", txStatus);
      if (payoutStatus !== "all") params.set("payout_status", payoutStatus);
      if (dateRange?.[0]) params.set("from", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("to", dateRange[1].format("YYYY-MM-DD"));

      const response = await fetch(
        `http://127.0.0.1:8000/api/vendor-earnings/export?${params.toString()}`,
        {
          headers: { Authorization: "Bearer " + access_token },
        }
      );
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `checknrest-statement-${moment().format("YYYY-MM-DD")}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      message.success("Statement downloaded");
    } catch {
      message.error("Could not download statement");
    } finally {
      setExporting(false);
    }
  };

  const handlePrintInvoice = (tx) => {
    const win = window.open("", "_blank", "width=760,height=640");
    if (!win) {
      message.warning("Please allow popups to download/print invoice");
      return;
    }
    const vendorName = accountInfo?.account_name || "Check-N-Rest Partner";
    const commText =
      tx.platform_commission !== null ? formatINR(tx.platform_commission) : "Not configured";
    const payableText =
      tx.vendor_payable !== null ? formatINR(tx.vendor_payable) : "Not configured";

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Invoice ${tx.invoice_no || tx.booking_id}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #16284c; margin: 32px; }
            .head { display: flex; justify-content: space-between; border-bottom: 2px solid #16284c; padding-bottom: 12px; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            th, td { border: 1px solid #cbd5e1; padding: 9px 12px; text-align: left; font-size: 13px; }
            th { background: #f8fafc; }
            .right { text-align: right; }
            .note { margin-top: 18px; font-size: 12px; color: #64748b; }
          </style>
        </head>
        <body>
          <div class="head">
            <div>
              <h2 style="margin:0;">Check-N-Rest Booking Statement</h2>
              <div style="font-size:13px;color:#475569;margin-top:4px;">${vendorName}</div>
            </div>
            <div style="text-align:right;font-size:13px;">
              <div><strong>Invoice:</strong> ${tx.invoice_no || "—"}</div>
              <div><strong>Booking ID:</strong> ${tx.booking_id}</div>
              <div><strong>Date:</strong> ${tx.created_at ? moment(tx.created_at).format("DD MMM YYYY") : "—"}</div>
            </div>
          </div>
          <div style="font-size:13px;line-height:1.6;">
            <div><strong>Guest:</strong> ${tx.guest_name}</div>
            <div><strong>Property:</strong> ${tx.property_name}</div>
            <div><strong>Stay Dates:</strong> ${tx.check_in || "—"} to ${tx.check_out || "—"}</div>
            <div><strong>Payment Gateway / Mode:</strong> ${tx.payment_gateway}</div>
            <div><strong>Transaction ID:</strong> ${tx.transaction_id}</div>
          </div>
          <table>
            <thead>
              <tr><th>Description</th><th class="right">Amount (INR)</th></tr>
            </thead>
            <tbody>
              <tr><td>Customer Payment Amount</td><td class="right">${formatINR(tx.customer_amount)}</td></tr>
              <tr><td>Applicable Taxes &amp; Charges</td><td class="right">${formatINR(tx.tax_amount)}</td></tr>
              <tr><td>Platform Commission</td><td class="right">${commText}</td></tr>
              <tr><td><strong>Net Payout (After Commission)</strong></td><td class="right"><strong>${payableText}</strong></td></tr>
            </tbody>
          </table>
          <div class="note">
            Transaction Status: ${tx.transaction_status} &nbsp;|&nbsp; Payout Status: ${tx.payout_status}${tx.payout_date ? ` &nbsp;|&nbsp; Payout Date: ${tx.payout_date}` : ""}
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  const columns = [
    {
      title: "Booking ID",
      key: "booking_id",
      render: (_, tx) => (
        <div>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>{tx.booking_id}</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>{tx.guest_name} • {tx.property_name}</div>
        </div>
      ),
    },
    {
      title: "Guest Paid",
      key: "customer_amount",
      render: (_, tx) => (
        <span style={{ fontWeight: 700, color: "#16284c" }}>{formatINR(tx.customer_amount)}</span>
      ),
    },
    {
      title: "Commission",
      key: "platform_commission",
      render: (_, tx) =>
        tx.platform_commission !== null ? (
          <span>
            {formatINR(tx.platform_commission)}
            {tx.commission_percent !== null && (
              <span style={{ fontSize: 11, color: "#64748b", marginLeft: 4 }}>
                ({tx.commission_percent}%)
              </span>
            )}
          </span>
        ) : (
          <span style={{ color: "#94a3b8", fontSize: 12 }}>—</span>
        ),
    },
    {
      title: "Taxes",
      key: "tax_amount",
      render: (_, tx) => formatINR(tx.tax_amount),
    },
    {
      title: "Net Payout",
      key: "vendor_payable",
      render: (_, tx) =>
        tx.vendor_payable !== null ? (
          <strong style={{ color: "#15803d" }}>{formatINR(tx.vendor_payable)}</strong>
        ) : (
          <span style={{ color: "#94a3b8", fontSize: 12 }}>—</span>
        ),
    },
    {
      title: "Gateway",
      dataIndex: "payment_gateway",
      key: "payment_gateway",
      render: (val) => <span style={{ fontSize: 12.5 }}>{val || "—"}</span>,
    },
    {
      title: "Payment",
      key: "transaction_status",
      render: (_, tx) => (
        <Tag color={statusTagColor(tx.transaction_status)} style={{ margin: 0, textTransform: "capitalize" }}>
          {tx.transaction_status}
        </Tag>
      ),
    },
    {
      title: "Transfer Status",
      key: "payout_status",
      render: (_, tx) => {
        const ps = String(tx.payout_status || "").toLowerCase();
        const label =
          ["completed", "paid", "settled"].includes(ps)
            ? "Transferred"
            : ps === "cancelled"
            ? "Cancelled"
            : "Pending Transfer";
        return (
          <div>
            <Tag color={statusTagColor(ps)} style={{ margin: 0 }}>
              {label}
            </Tag>
            {tx.payout_date && (
              <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
                {moment(tx.payout_date).format("DD MMM YYYY")}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Invoice",
      key: "actions",
      width: 110,
      render: (_, tx) => (
        <div className="d-flex align-items-center gap-1">
          <Button size="small" icon={<FaEye size={11} />} onClick={() => setSelectedTx(tx)} title="View details" />
          <Button size="small" icon={<FaPrint size={11} />} onClick={() => handlePrintInvoice(tx)} title="Print invoice" />
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page">
      {/* Summary from actual booking & payment records (settlement handled by SuperAdmin) */}
      <div className="row g-2 mb-3">
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Guest Payments</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#16284c", marginTop: 2 }}>
              {formatINR(summary?.gross_collected ?? 0)}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>
              Commission{summary?.commission_percent ? ` (${summary.commission_percent}%)` : ""}
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#16284c", marginTop: 2 }}>
              {summary?.total_commission !== null && summary?.total_commission !== undefined
                ? formatINR(summary.total_commission)
                : "—"}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Pending Transfer</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#b45309", marginTop: 2 }}>
              {summary?.pending_payout !== null && summary?.pending_payout !== undefined
                ? formatINR(summary.pending_payout)
                : "—"}
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Transferred</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#15803d", marginTop: 2 }}>
              {summary?.completed_payout !== null && summary?.completed_payout !== undefined
                ? formatINR(summary.completed_payout)
                : "—"}
            </div>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="cnr-toolbar mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Input
            placeholder="Search Booking ID, Transaction ID..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            style={{ width: 220 }}
          />
          <RangePicker
            value={dateRange}
            onChange={setDateRange}
            format="DD MMM YYYY"
            allowClear
          />
          <Select
            value={txStatus}
            onChange={setTxStatus}
            style={{ width: 150 }}
            options={[
              { label: "All Transactions", value: "all" },
              { label: "Paid", value: "paid" },
              { label: "Pending", value: "pending" },
              { label: "Cancelled", value: "cancelled" },
              { label: "Failed", value: "failed" },
            ]}
          />
          <Select
            value={payoutStatus}
            onChange={setPayoutStatus}
            style={{ width: 145 }}
            options={[
              { label: "All Payouts", value: "all" },
              { label: "Pending Transfer", value: "pending" },
              { label: "Transferred", value: "completed" },
              { label: "Settled", value: "settled" },
              { label: "Cancelled", value: "cancelled" },
            ]}
          />
        </div>

        <div className="d-flex align-items-center gap-2">
          <Button icon={<FaSyncAlt size={12} />} onClick={fetchEarnings} />
          <Button
            type="primary"
            loading={exporting}
            icon={<FaDownload size={11} />}
            onClick={handleDownloadStatement}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Download Statement
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {rows.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No payment transactions found" />
          </div>
        ) : (
          <div className="cnr-table-card">
            <Table
              rowKey={(r) => `${r.booking_row_id}-${r.id}`}
              columns={columns}
              dataSource={rows}
              pagination={{ pageSize: 1, showSizeChanger: false, hideOnSinglePage: true }}
              scroll={{ x: "max-content" }}
            />
          </div>
        )}
      </Spin>

      <Drawer
        open={Boolean(selectedTx)}
        title={selectedTx ? `Payment Details — ${selectedTx.booking_id}` : "Payment Details"}
        width={480}
        onClose={() => setSelectedTx(null)}
        extra={
          selectedTx && (
            <Button size="small" icon={<FaPrint size={11} />} onClick={() => handlePrintInvoice(selectedTx)}>
              Print Invoice
            </Button>
          )
        }
      >
        {selectedTx && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="Booking ID">{selectedTx.booking_id}</Descriptions.Item>
            <Descriptions.Item label="Invoice No.">{selectedTx.invoice_no || "—"}</Descriptions.Item>
            <Descriptions.Item label="Transaction ID">{selectedTx.transaction_id}</Descriptions.Item>
            <Descriptions.Item label="Guest">{selectedTx.guest_name}</Descriptions.Item>
            <Descriptions.Item label="Email">{selectedTx.guest_email}</Descriptions.Item>
            <Descriptions.Item label="Property">{selectedTx.property_name}</Descriptions.Item>
            <Descriptions.Item label="Stay Dates">
              {selectedTx.check_in || "—"} to {selectedTx.check_out || "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Room Subtotal">{formatINR(selectedTx.room_subtotal)}</Descriptions.Item>
            <Descriptions.Item label="Add-ons Subtotal">{formatINR(selectedTx.addons_subtotal)}</Descriptions.Item>
            <Descriptions.Item label="Discount">{formatINR(selectedTx.discount_amount)}</Descriptions.Item>
            <Descriptions.Item label="Customer Payment">{formatINR(selectedTx.customer_amount)}</Descriptions.Item>
            <Descriptions.Item label="Applicable Taxes & Charges">
              {formatINR(selectedTx.tax_amount)}
            </Descriptions.Item>
            <Descriptions.Item label="Platform Commission">
              {selectedTx.platform_commission !== null
                ? `${formatINR(selectedTx.platform_commission)}${selectedTx.commission_percent ? ` (${selectedTx.commission_percent}%)` : ""}`
                : "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Net Payout (After Commission)">
              {selectedTx.vendor_payable !== null ? formatINR(selectedTx.vendor_payable) : "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Payment Gateway">{selectedTx.payment_gateway}</Descriptions.Item>
            <Descriptions.Item label="Transaction Status">
              <Tag color={statusTagColor(selectedTx.transaction_status)} style={{ margin: 0, textTransform: "capitalize" }}>
                {selectedTx.transaction_status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Payout Status">
              <Tag color={statusTagColor(selectedTx.payout_status)} style={{ margin: 0, textTransform: "capitalize" }}>
                {selectedTx.payout_status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Payout Date">
              {selectedTx.payout_date ? moment(selectedTx.payout_date).format("DD MMM YYYY") : "—"}
            </Descriptions.Item>
            <Descriptions.Item label="Recorded On">
              {selectedTx.created_at ? moment(selectedTx.created_at).format("DD MMM YYYY, hh:mm A") : "—"}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
}
