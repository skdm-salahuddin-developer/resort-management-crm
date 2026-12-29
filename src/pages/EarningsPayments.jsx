import React, { useCallback, useEffect, useState } from "react";
import {
  Button,
  DatePicker,
  Empty,
  Input,
  Select,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import { FaDownload, FaFileInvoice, FaSyncAlt } from "react-icons/fa";
import moment from "moment";
import { get } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import BookingInvoiceModal from "../components/Common/BookingInvoiceModal";
import ContactIcons from "../components/Common/ContactIcons";

const { RangePicker } = DatePicker;

const formatINR = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  return "₹" + Number(val).toLocaleString("en-IN", { maximumFractionDigits: 2 });
};

const statusTagColor = (st) => {
  const s = String(st || "").toLowerCase();
  if (["paid", "completed", "released", "settled", "success"].includes(s)) return "green";
  if (s === "commission_due") return "volcano";
  if (["pending", "initiated", "processing"].includes(s)) return "gold";
  if (["cancelled", "failed", "refunded"].includes(s)) return "red";
  return "default";
};

const payoutStatusMeta = (st) => {
  const s = String(st || "").toLowerCase();
  if (["released", "completed", "paid"].includes(s)) {
    return { color: "green", label: "Released" };
  }
  if (s === "settled") return { color: "green", label: "Comm. Settled" };
  if (s === "commission_due") return { color: "volcano", label: "Comm. Due" };
  if (s === "cancelled") return { color: "red", label: "Cancelled" };
  return { color: "gold", label: "Pending Transfer" };
};

export default function EarningsPayments() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);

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

  const columns = [
    {
      title: "Invoice / Booking",
      key: "booking_id",
      width: "31%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12 }}>
            {tx.invoice_no || tx.booking_id}
          </div>
          <div className="d-flex align-items-center flex-wrap gap-1" style={{ fontSize: 11, color: "#475569" }}>
            <span>{tx.booking_id} · {tx.guest_name}</span>
            <ContactIcons phone={tx.guest_phone} email={tx.guest_email} />
          </div>
          {tx.package_details && (
            <div style={{ fontSize: 10.5, color: "#13478a", fontWeight: 600 }}>
              {tx.package_details}
            </div>
          )}
          {tx.created_at && (
            <div style={{ fontSize: 10, color: "#94a3b8" }}>
              {moment(tx.created_at).format("DD MMM YY, h:mm A")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Gross Paid",
      key: "customer_amount",
      align: "right",
      width: "15%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.25 }}>
          <strong style={{ color: "#16284c", fontSize: 12 }}>
            {formatINR(tx.customer_amount)}
          </strong>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            {tx.payment_gateway || "—"} · GST {formatINR(tx.tax_amount)}
          </div>
        </div>
      ),
    },
    {
      title: "Comm.",
      key: "platform_commission",
      align: "right",
      width: "13%",
      render: (_, tx) =>
        tx.platform_commission !== null ? (
          <div style={{ lineHeight: 1.25 }}>
            <span style={{ fontWeight: 600, color: "#13478a", fontSize: 12 }}>
              {formatINR(tx.platform_commission)}
            </span>
            <div style={{ fontSize: 10, color: "#64748b" }}>
              {Number(tx.commission_percent ?? 15)}%
            </div>
          </div>
        ) : (
          <span style={{ color: "#94a3b8", fontSize: 12 }}>—</span>
        ),
    },
    {
      title: "Net Payout",
      key: "vendor_payable",
      align: "right",
      width: "14%",
      render: (_, tx) =>
        tx.is_pay_at_hotel ? (
          <div style={{ lineHeight: 1.25 }}>
            <strong style={{ color: "#b91c1c", fontSize: 11.5 }}>
              Due: {formatINR(tx.commission_due)}
            </strong>
            <div style={{ fontSize: 10, color: "#64748b" }}>Pay at hotel</div>
          </div>
        ) : tx.vendor_payable !== null ? (
          <strong style={{ color: "#15803d", fontSize: 12 }}>
            {formatINR(tx.vendor_payable)}
          </strong>
        ) : (
          <span style={{ color: "#94a3b8", fontSize: 12 }}>—</span>
        ),
    },
    {
      title: "Status",
      key: "payout_status",
      width: "19%",
      render: (_, tx) => {
        const meta = payoutStatusMeta(tx.payout_status);
        const hasRealUtr =
          tx.references_id && String(tx.references_id) !== String(tx.booking_id);
        return (
          <div style={{ lineHeight: 1.3 }}>
            <div className="d-flex flex-wrap align-items-center gap-1">
              <Tag
                color={statusTagColor(tx.transaction_status)}
                style={{ margin: 0, textTransform: "capitalize", fontWeight: 600, fontSize: 10 }}
              >
                {tx.transaction_status}
              </Tag>
              <Tag color={meta.color} style={{ margin: 0, fontWeight: 600, fontSize: 10 }}>
                {meta.label}
              </Tag>
            </div>
            {(tx.payout_date || hasRealUtr) && (
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                {tx.payout_date ? moment(tx.payout_date).format("DD MMM YY") : ""}
                {tx.payout_date && hasRealUtr ? " · " : ""}
                {hasRealUtr ? `UTR: ${tx.references_id}` : ""}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Invoice",
      key: "actions",
      align: "right",
      width: "9%",
      render: (_, tx) => (
        <Button
          size="small"
          icon={<FaFileInvoice size={11} />}
          onClick={() => setSelectedTx(tx)}
        >
          View
        </Button>
      ),
    },
  ];

  const kpis = [
    {
      label: "Guest Payments",
      value: formatINR(summary?.gross_collected ?? 0),
      color: "#16284c",
    },
    {
      label: `Commission${summary?.commission_percent ? ` (${summary.commission_percent}%)` : ""}`,
      value:
        summary?.total_commission !== null && summary?.total_commission !== undefined
          ? formatINR(summary.total_commission)
          : "—",
      color: "#13478a",
    },
    {
      label: "Pending Transfer",
      value:
        summary?.pending_payout !== null && summary?.pending_payout !== undefined
          ? formatINR(summary.pending_payout)
          : "—",
      color: "#b45309",
    },
    {
      label: "Transferred",
      value:
        summary?.completed_payout !== null && summary?.completed_payout !== undefined
          ? formatINR(summary.completed_payout)
          : "—",
      color: "#15803d",
    },
    {
      label: "Comm. Due (Pay at Hotel)",
      value: formatINR(summary?.commission_due ?? 0),
      color: "#b91c1c",
    },
  ];

  return (
    <div className="cnr-page">
      <div className="row g-2 mb-3">
        {kpis.map((k) => (
          <div className="col-6 col-md-4 col-lg" key={k.label}>
            <div className="cnr-kpi-card">
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                {k.label}
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: k.color, marginTop: 2 }}>
                {k.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="cnr-toolbar mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Input
            placeholder="Search Invoice, Booking ID..."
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
            style={{ width: 185 }}
            options={[
              { label: "All Payouts", value: "all" },
              { label: "Pending Transfer", value: "pending" },
              { label: "Comm. Due (Pay at Hotel)", value: "commission_due" },
              { label: "Released", value: "released" },
              { label: "Comm. Settled", value: "settled" },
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
              size="small"
              columns={columns}
              dataSource={rows}
              pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
              scroll={{ x: 760 }}
            />
          </div>
        )}
      </Spin>

      <BookingInvoiceModal
        open={Boolean(selectedTx)}
        record={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
