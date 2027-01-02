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
import {
  FaCheckCircle,
  FaFileInvoice,
  FaFilePdf,
  FaPercent,
  FaReceipt,
} from "react-icons/fa";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";
import dayjs from "dayjs";
import moment from "moment";
import { get } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import GuestTaxInvoiceModal from "../../../components/Common/GuestTaxInvoiceModal";
import PayoutSlipModal from "../../../components/Common/PayoutSlipModal";
import ContactIcons from "../../../components/Common/ContactIcons";
import { downloadPayoutStatementPdf } from "../../../components/Common/payoutStatementPdf";
import ReleasePayoutModal from "./modals/ReleasePayoutModal";
import VendorCommissionModal from "./modals/VendorCommissionModal";
import "../../../components/Bookings/Calender/BookingCalendar.css";

const { RangePicker } = DatePicker;

const STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "pending", label: "Pending" },
  { value: "commission_due", label: "Comm. Due" },
  { value: "released", label: "Released / Settled" },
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

const fmt = (val) =>
  "₹" +
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const payoutBadge = (st) => {
  const s = String(st || "").toLowerCase();
  if (s === "released" || s === "completed" || s === "paid") {
    return { color: "green", label: "Released" };
  }
  if (s === "settled") return { color: "green", label: "Comm. Settled" };
  if (s === "commission_due") return { color: "volcano", label: "Comm. Due" };
  if (s === "cancelled") return { color: "red", label: "Cancelled" };
  return { color: "gold", label: "Pending" };
};

export default function Settlements() {
  const { access_token } = getToken();
  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [summary, setSummary] = useState(null);

  const [vendorFilter, setVendorFilter] = useState("all");
  const [payoutFilter, setPayoutFilter] = useState("all");
  const [periodPreset, setPeriodPreset] = useState("all");
  const [dateRange, setDateRange] = useState(null);
  const [searchText, setSearchText] = useState("");

  const [invoiceRecord, setInvoiceRecord] = useState(null);
  const [slipRecord, setSlipRecord] = useState(null);
  const [releaseRecord, setReleaseRecord] = useState(null);
  const [commModalOpen, setCommModalOpen] = useState(false);

  const handlePresetChange = (preset) => {
    setPeriodPreset(preset);
    setDateRange(getPresetRange(preset));
  };

  const handleRangeChange = (range) => {
    setDateRange(range);
    setPeriodPreset(range ? "custom" : "all");
  };

  const fetchSettlements = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (vendorFilter !== "all") params.set("account_id", vendorFilter);
      if (payoutFilter !== "all") params.set("payout_status", payoutFilter);
      if (searchText.trim()) params.set("search", searchText.trim());
      if (dateRange?.[0]) params.set("from", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("to", dateRange[1].format("YYYY-MM-DD"));
      const res = await get(`/admin/settlements?${params.toString()}`, {
        Authorization: "Bearer " + access_token,
      }, { force: true, cacheTtl: 0 });
      setRows(Array.isArray(res?.data) ? res.data : []);
      setVendors(Array.isArray(res?.vendors) ? res.vendors : []);
      setSummary(res?.summary || null);
    } catch {
      message.error("Could not load settlements");
    } finally {
      setLoading(false);
    }
  }, [access_token, vendorFilter, payoutFilter, searchText, dateRange]);

  useEffect(() => {
    const t = setTimeout(fetchSettlements, searchText ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchSettlements, searchText]);

  const periodLabel = useMemo(() => {
    if (dateRange?.[0] && dateRange?.[1]) {
      return `${dateRange[0].format("DD MMM YY")} – ${dateRange[1].format("DD MMM YY")}`;
    }
    return "All Dates";
  }, [dateRange]);

  const settlementStats = useMemo(() => {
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
      message.info("No settlement records to export");
      return;
    }
    const selectedVendor =
      vendorFilter !== "all"
        ? vendors.find((v) => String(v.id) === String(vendorFilter))
        : null;
    const statusLabel =
      STATUS_OPTIONS.find((o) => o.value === payoutFilter)?.label || "All Status";
    downloadPayoutStatementPdf({
      rows,
      summary: {
        gross_collected: summary?.gross_bookings ?? 0,
        total_commission: summary?.total_commission ?? 0,
        pending_payout: summary?.pending_payout ?? 0,
        completed_payout: summary?.released_payout ?? 0,
        commission_due: summary?.commission_due ?? 0,
      },
      periodLabel,
      vendor: selectedVendor || { account_name: "All Vendors" },
      statusLabel,
    });
  };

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
      value: fmt(summary?.gross_bookings),
      color: "#16284c",
      sub: `${activeSummaryMeta.count} ${
        activeSummaryMeta.count === 1 ? "booking" : "bookings"
      } · GST ${fmt(activeSummaryMeta.gstSum)}`,
    },
    { label: "Platform Revenue", value: fmt(summary?.total_commission), color: "#13478a" },
    { label: "Pending Payouts", value: fmt(summary?.pending_payout), color: "#b45309" },
    { label: "Released to Vendors", value: fmt(summary?.released_payout), color: "#15803d" },
    {
      label: "Comm. Due",
      value: fmt(commDueVal),
      color: commDueVal > 0 ? "#b91c1c" : "#64748b",
    },
  ];

  const columns = [
    {
      title: "Booking & Invoice",
      key: "invoice",
      width: "19%",
      render: (_, r) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, fontSize: 12, color: "#16284c" }}>
            {r.booking_id}
          </div>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            {r.invoice_no}
          </div>
          {r.created_at && (
            <div style={{ fontSize: 10, color: "#94a3b8" }}>
              {moment(r.created_at).format("DD MMM YY, h:mm A")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Vendor & Guest",
      key: "vendor",
      width: "21%",
      render: (_, r) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 600, fontSize: 12, color: "#16284c" }}>
            {r.vendor_name}
          </div>
          <div className="d-flex align-items-center flex-wrap gap-1" style={{ fontSize: 11, color: "#64748b" }}>
            <span>
              {r.booking_for_other && r.staying_guest_name
                ? `${r.staying_guest_name} (by ${r.guest_name})`
                : r.guest_name}
            </span>
            <ContactIcons phone={r.guest_phone} email={r.guest_email} />
          </div>
        </div>
      ),
    },
    {
      title: "Guest Paid",
      dataIndex: "customer_amount",
      key: "gross",
      align: "right",
      width: "12%",
      render: (val, r) => (
        <div style={{ lineHeight: 1.25 }}>
          <strong style={{ color: "#16284c", fontSize: 12 }}>{fmt(val)}</strong>
          <div style={{ fontSize: 10, color: "#64748b" }}>
            GST {fmt(r.tax_amount)}
          </div>
        </div>
      ),
    },
    {
      title: "Commission",
      key: "comm",
      align: "right",
      width: "11%",
      render: (_, r) => (
        <div style={{ lineHeight: 1.25 }}>
          <span style={{ fontWeight: 600, color: "#13478a", fontSize: 12 }}>
            {fmt(r.platform_commission)}
          </span>
          <div style={{ fontSize: 10, color: "#64748b" }}>
            {Number(r.commission_percent ?? 15)}% pre-GST
          </div>
        </div>
      ),
    },
    {
      title: "Net Payout",
      key: "payable",
      align: "right",
      width: "12%",
      render: (_, r) =>
        r.is_pay_at_hotel ? (
          <div style={{ lineHeight: 1.25 }}>
            <strong style={{ color: "#b91c1c", fontSize: 11.5 }}>
              Due: {fmt(r.commission_due)}
            </strong>
            <div style={{ fontSize: 10, color: "#64748b" }}>Pay at hotel</div>
          </div>
        ) : (
          <strong style={{ color: "#15803d", fontSize: 12 }}>
            {fmt(r.vendor_payable)}
          </strong>
        ),
    },
    {
      title: "Payout Status",
      key: "status",
      align: "center",
      width: "11%",
      render: (_, r) => {
        const b = payoutBadge(r.payout_status);
        const hasRealUtr =
          r.references_id && String(r.references_id) !== String(r.booking_id);
        return (
          <div style={{ lineHeight: 1.25 }}>
            <Tag color={b.color} style={{ margin: 0, fontWeight: 600, fontSize: 10 }}>
              {b.label}
            </Tag>
            {(r.payout_date || hasRealUtr) && (
              <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
                {r.payout_date ? moment(r.payout_date).format("DD MMM YY") : ""}
                {r.payout_date && hasRealUtr ? " · " : ""}
                {hasRealUtr ? `UTR: ${r.references_id}` : ""}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      align: "right",
      width: "14%",
      render: (_, r) => {
        const canRelease =
          r.payout_status === "pending" || r.payout_status === "commission_due";
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="small"
              className="cnr-bk-table-btn"
              icon={<FaFileInvoice size={10} />}
              onClick={() => setInvoiceRecord(r)}
            >
              Invoice
            </Button>
            <Button
              size="small"
              className="cnr-bk-table-btn"
              icon={<FaReceipt size={10} />}
              onClick={() => setSlipRecord(r)}
            >
              Slip
            </Button>
            {canRelease && (
              <Button
                size="small"
                type="primary"
                icon={<FaCheckCircle size={10} />}
                onClick={() => setReleaseRecord(r)}
                style={{
                  height: 26,
                  padding: "0 8px",
                  borderRadius: 5,
                  fontSize: 11,
                  background: "#15803d",
                  borderColor: "#15803d",
                  fontWeight: 600,
                }}
              >
                {r.is_pay_at_hotel ? "Settle" : "Release"}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="cnr-page cnr-booking-page">
      {/* Compact KPI Row */}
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

      {/* Unified Compact Toolbar */}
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
            prefix={<FiSearch size={12} color="#94a3b8" />}
            placeholder="Invoice, booking, guest..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            className="cnr-bk-search"
            style={{ width: 175 }}
          />
          <Select
            value={vendorFilter}
            onChange={setVendorFilter}
            className="cnr-bk-select"
            style={{ width: 175 }}
            options={[
              { value: "all", label: "All Vendors" },
              ...vendors.map((v) => ({
                value: String(v.id),
                label: `${v.account_name} (${Number(v.commission_percent ?? 15)}%)`,
              })),
            ]}
          />
          <Select
            value={payoutFilter}
            onChange={setPayoutFilter}
            className="cnr-bk-select"
            style={{ width: 145 }}
            options={STATUS_OPTIONS}
          />
        </div>

        <div className="d-flex align-items-center gap-1.5">
          <Button
            size="small"
            className="cnr-bk-icon-btn"
            icon={<FiRefreshCcw size={12} />}
            title="Refresh"
            onClick={fetchSettlements}
          />
          <Button
            size="small"
            className="cnr-bk-table-btn"
            icon={<FaPercent size={9.5} />}
            onClick={() => setCommModalOpen(true)}
          >
            Rates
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
          Showing <strong>{settlementStats.total}</strong>{" "}
          {settlementStats.total === 1 ? "settlement" : "settlements"} &middot;{" "}
          <strong>{periodLabel}</strong>
        </span>
        <div className="d-flex flex-wrap align-items-center gap-2 cnr-bk-stats">
          <span>
            Released <strong>{settlementStats.released}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Pending <strong>{settlementStats.pending}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Comm. Due <strong>{settlementStats.commDue}</strong>
          </span>
        </div>
      </div>

      <Spin spinning={loading}>
        <div className="cnr-table-card">
          {rows.length === 0 ? (
            <div className="py-5">
              <Empty description="No settlements found" />
            </div>
          ) : (
            <Table
              rowKey="booking_row_id"
              size="small"
              columns={columns}
              dataSource={rows}
              expandable={{ childrenColumnName: "__nested_children" }}
              scroll={{ x: 960 }}
              pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </div>
      </Spin>

      <GuestTaxInvoiceModal
        open={Boolean(invoiceRecord)}
        record={invoiceRecord}
        onClose={() => setInvoiceRecord(null)}
      />
      <PayoutSlipModal
        open={Boolean(slipRecord)}
        record={slipRecord}
        isSuperAdmin
        onReleasePayout={(rec) => {
          setSlipRecord(null);
          setReleaseRecord(rec);
        }}
        onClose={() => setSlipRecord(null)}
      />
      <ReleasePayoutModal
        open={Boolean(releaseRecord)}
        record={releaseRecord}
        onClose={() => setReleaseRecord(null)}
        onReleased={fetchSettlements}
      />
      <VendorCommissionModal
        open={commModalOpen}
        vendors={vendors}
        onClose={() => setCommModalOpen(false)}
        onUpdated={fetchSettlements}
      />
    </div>
  );
}
