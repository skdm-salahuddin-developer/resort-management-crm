import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Button,
  DatePicker,
  Empty,
  Input,
  Segmented,
  Select,
  Spin,
  Table,
  Tag,
  message,
} from "antd";
import { FaDownload, FaFileInvoice, FaFilePdf } from "react-icons/fa";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";
import dayjs from "dayjs";
import moment from "moment";
import { get } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import PayoutSlipModal from "../components/Common/PayoutSlipModal";
import { downloadPayoutStatementPdf } from "../components/Common/payoutStatementPdf";
import "../components/Bookings/Calender/BookingCalendar.css";

const { RangePicker } = DatePicker;

const STATUS_OPTIONS = [
  { label: "All Status", value: "all" },
  { label: "Pending Transfer", value: "pending" },
  { label: "Comm. Due", value: "commission_due" },
  { label: "Released", value: "released" },
  { label: "Comm. Settled", value: "settled" },
  { label: "Cancelled", value: "cancelled" },
];

const getPresetRange = (preset) => {
  if (preset === "7d") {
    return [dayjs().subtract(6, "day").startOf("day"), dayjs().endOf("day")];
  }
  if (preset === "this_month") {
    return [dayjs().startOf("month"), dayjs().endOf("month")];
  }
  if (preset === "last_month") {
    const prev = dayjs().subtract(1, "month");
    return [prev.startOf("month"), prev.endOf("month")];
  }
  return null;
};

const formatINR = (val) => {
  if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
  return (
    "₹" +
    Number(val).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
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
  const [rooms, setRooms] = useState([]);
  const [summary, setSummary] = useState(null);

  const [roomFilter, setRoomFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [periodPreset, setPeriodPreset] = useState("all");
  const [dateRange, setDateRange] = useState(null);
  const [payoutStatus, setPayoutStatus] = useState("all");
  const [selectedTx, setSelectedTx] = useState(null);

  const handlePresetChange = (preset) => {
    setPeriodPreset(preset);
    setDateRange(getPresetRange(preset));
  };

  const handleRangeChange = (range) => {
    setDateRange(range);
    setPeriodPreset(range ? "custom" : "all");
  };

  const periodLabel = useMemo(() => {
    if (dateRange?.[0] && dateRange?.[1]) {
      return `${dateRange[0].format("DD MMM YY")} – ${dateRange[1].format("DD MMM YY")}`;
    }
    return "All Dates";
  }, [dateRange]);

  const payoutStats = useMemo(() => {
    let released = 0;
    let pending = 0;
    let commDue = 0;
    rows.forEach((r) => {
      const s = String(r.payout_status || "").toLowerCase();
      if (["released", "completed", "paid", "settled"].includes(s)) released += 1;
      else if (s === "commission_due") commDue += 1;
      else if (s !== "cancelled") pending += 1;
    });
    return { total: rows.length, released, pending, commDue };
  }, [rows]);

  const handleDownloadPdf = () => {
    if (rows.length === 0) {
      message.info("No payout records to include in statement");
      return;
    }
    const statusLabel =
      STATUS_OPTIONS.find((o) => o.value === payoutStatus)?.label || "All Status";
    downloadPayoutStatementPdf({
      rows,
      summary,
      periodLabel,
      vendor: profile,
      statusLabel,
    });
  };

  const fetchEarnings = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (profile?.account_id) params.set("account_id", String(profile.account_id));
      if (roomFilter !== "all") params.set("room_id", String(roomFilter));
      if (searchText.trim()) params.set("search", searchText.trim());
      if (payoutStatus !== "all") params.set("payout_status", payoutStatus);
      if (dateRange?.[0]) params.set("from", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("to", dateRange[1].format("YYYY-MM-DD"));

      const resp = await get(`/vendor-earnings?${params.toString()}`, {
        Authorization: "Bearer " + access_token,
      });
      setRows(Array.isArray(resp?.data) ? resp.data : []);
      if (Array.isArray(resp?.rooms)) setRooms(resp.rooms);
      setSummary(resp?.summary || null);
    } catch (err) {
      console.error(err);
      message.error("Could not load earnings & payments");
    } finally {
      setLoading(false);
    }
  }, [access_token, profile?.account_id, roomFilter, searchText, payoutStatus, dateRange]);

  useEffect(() => {
    const t = setTimeout(fetchEarnings, searchText ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchEarnings, searchText]);

  const handleDownloadStatement = async () => {
    try {
      setExporting(true);
      const params = new URLSearchParams();
      if (profile?.account_id) params.set("account_id", String(profile.account_id));
      if (roomFilter !== "all") params.set("room_id", String(roomFilter));
      if (searchText.trim()) params.set("search", searchText.trim());
      if (payoutStatus !== "all") params.set("payout_status", payoutStatus);
      if (dateRange?.[0]) params.set("from", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("to", dateRange[1].format("YYYY-MM-DD"));

      const response = await fetch(
        `http://127.0.0.1:8000/api/vendor-earnings/export?${params.toString()}`,
        { headers: { Authorization: "Bearer " + access_token } }
      );
      if (!response.ok) throw new Error("Export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `checknrest-earnings-${moment().format("YYYY-MM-DD")}.csv`;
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
      title: "Booking & Invoice",
      key: "booking_id",
      width: "29%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12 }}>
            {tx.booking_id}
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {tx.invoice_no || "—"} · {tx.property_name}
          </div>
          {tx.created_at && (
            <div style={{ fontSize: 10, color: "#94a3b8" }}>
              {moment(tx.created_at).format("DD MMM YY, h:mm A")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Guest Paid",
      key: "customer_amount",
      align: "right",
      width: "16%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.25 }}>
          <strong style={{ color: "#16284c", fontSize: 12 }}>
            {formatINR(tx.customer_amount)}
          </strong>
          <div style={{ fontSize: 10, color: "#64748b" }}>
            GST {formatINR(tx.tax_amount)}
          </div>
        </div>
      ),
    },
    {
      title: "Commission",
      key: "platform_commission",
      align: "right",
      width: "14%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.25 }}>
          <span style={{ fontWeight: 600, color: "#13478a", fontSize: 12 }}>
            {formatINR(tx.platform_commission)}
          </span>
          <div style={{ fontSize: 10, color: "#64748b" }}>
            {Number(tx.commission_percent ?? 15)}% pre-GST
          </div>
        </div>
      ),
    },
    {
      title: "Net Payout",
      key: "vendor_payable",
      align: "right",
      width: "15%",
      render: (_, tx) =>
        tx.is_pay_at_hotel ? (
          <div style={{ lineHeight: 1.25 }}>
            <strong style={{ color: "#b91c1c", fontSize: 11.5 }}>
              Due: {formatINR(tx.commission_due)}
            </strong>
            <div style={{ fontSize: 10, color: "#64748b" }}>Pay at hotel</div>
          </div>
        ) : (
          <strong style={{ color: "#15803d", fontSize: 12 }}>
            {formatINR(tx.vendor_payable)}
          </strong>
        ),
    },
    {
      title: "Payout Status",
      key: "payout_status",
      width: "18%",
      render: (_, tx) => {
        const meta = payoutStatusMeta(tx.payout_status);
        const hasRealUtr =
          tx.references_id && String(tx.references_id) !== String(tx.booking_id);
        return (
          <div style={{ lineHeight: 1.3 }}>
            <Tag color={meta.color} style={{ margin: 0, fontWeight: 600, fontSize: 10 }}>
              {meta.label}
            </Tag>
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
      title: "Slip",
      key: "actions",
      align: "right",
      width: "8%",
      render: (_, tx) => (
        <Button
          size="small"
          className="cnr-bk-table-btn"
          icon={<FaFileInvoice size={10.5} />}
          onClick={() => setSelectedTx(tx)}
        >
          Slip
        </Button>
      ),
    },
  ];

  const activeSummaryMeta = useMemo(() => {
    const active = rows.filter(
      (r) => String(r.payout_status || "").toLowerCase() !== "cancelled"
    );
    const gstSum = active.reduce((sum, r) => sum + Number(r.tax_amount || 0), 0);
    return { count: active.length, gstSum };
  }, [rows]);

  const commDueVal = Number(summary?.commission_due ?? 0);

  const kpis = [
    {
      label: "Gross Bookings",
      value: formatINR(summary?.gross_collected ?? 0),
      color: "#16284c",
      sub: `${activeSummaryMeta.count} ${
        activeSummaryMeta.count === 1 ? "booking" : "bookings"
      } · GST ${formatINR(activeSummaryMeta.gstSum)}`,
    },
    {
      label: `Commission${summary?.commission_percent ? ` (${summary.commission_percent}%)` : ""}`,
      value: formatINR(summary?.total_commission ?? 0),
      color: "#13478a",
    },
    { label: "Pending Payout", value: formatINR(summary?.pending_payout ?? 0), color: "#b45309" },
    { label: "Received", value: formatINR(summary?.completed_payout ?? 0), color: "#15803d" },
    {
      label: "Comm. Due",
      value: formatINR(commDueVal),
      color: commDueVal > 0 ? "#b91c1c" : "#64748b",
    },
  ];

  return (
    <div className="cnr-page cnr-booking-page">
      <div className="row g-2 mb-2">
        {kpis.map((k) => (
          <div className="col-6 col-md-4 col-lg" key={k.label}>
            <div className="cnr-kpi-card h-100">
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                {k.label}
              </div>
              <div style={{ fontSize: 17, fontWeight: 800, color: k.color, marginTop: 2 }}>
                {k.value}
              </div>
              {k.sub && (
                <div style={{ fontSize: 10.5, color: "#64748b", marginTop: 2 }}>
                  {k.sub}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="cnr-bk-toolbar">
        <div className="cnr-bk-toolbar-group">
          <Segmented
            size="small"
            value={periodPreset === "custom" ? null : periodPreset}
            onChange={handlePresetChange}
            options={[
              { label: "All", value: "all" },
              { label: "7D", value: "7d" },
              { label: "This Month", value: "this_month" },
              { label: "Last Month", value: "last_month" },
            ]}
          />
          <RangePicker
            value={dateRange}
            onChange={handleRangeChange}
            format="DD MMM YY"
            className="cnr-bk-range"
            allowClear
          />
          <Input
            placeholder="Invoice, Booking ID..."
            prefix={<FiSearch size={12} color="#94a3b8" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            className="cnr-bk-search"
            style={{ width: 175 }}
          />
          <Select
            value={payoutStatus}
            onChange={setPayoutStatus}
            className="cnr-bk-select"
            style={{ width: 155 }}
            options={STATUS_OPTIONS}
          />
          {rooms.length >= 2 && (
            <Select
              value={roomFilter}
              onChange={setRoomFilter}
              className="cnr-bk-select"
              style={{ width: 185 }}
              options={[
                { label: `All Properties (${rooms.length})`, value: "all" },
                ...rooms.map((rm) => ({
                  label: `${rm.room_villa_name}${rm.city ? ` — ${rm.city}` : ""}`,
                  value: String(rm.id),
                })),
              ]}
            />
          )}
        </div>

        <div className="d-flex align-items-center gap-1.5">
          <Button
            size="small"
            className="cnr-bk-icon-btn"
            icon={<FiRefreshCcw size={12} />}
            title="Refresh"
            onClick={fetchEarnings}
          />
          <Button
            size="small"
            className="cnr-bk-table-btn"
            loading={exporting}
            icon={<FaDownload size={10.5} />}
            onClick={handleDownloadStatement}
          >
            CSV
          </Button>
          <Button
            size="small"
            type="primary"
            icon={<FaFilePdf size={10.5} />}
            onClick={handleDownloadPdf}
            style={{
              height: 28,
              borderRadius: 5,
              background: "#16284c",
              borderColor: "#16284c",
              fontSize: 11.5,
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            Statement PDF
          </Button>
        </div>
      </div>

      <div className="cnr-bk-legend-bar">
        <span className="cnr-bk-legend-txt">
          Showing <strong>{payoutStats.total}</strong>{" "}
          {payoutStats.total === 1 ? "payout" : "payouts"} &middot;{" "}
          <strong>{periodLabel}</strong>
        </span>
        <div className="d-flex flex-wrap align-items-center gap-2 cnr-bk-stats">
          <span>
            Released <strong>{payoutStats.released}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Pending <strong>{payoutStats.pending}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Comm. Due <strong>{payoutStats.commDue}</strong>
          </span>
        </div>
      </div>

      <Spin spinning={loading}>
        {rows.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No payout records found" />
          </div>
        ) : (
          <div className="cnr-table-card">
            <Table
              rowKey={(r) => `py-${r.booking_row_id}-${r.id}`}
              size="small"
              columns={columns}
              dataSource={rows}
              pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
              scroll={{ x: 760 }}
            />
          </div>
        )}
      </Spin>

      <PayoutSlipModal
        open={Boolean(selectedTx)}
        record={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
