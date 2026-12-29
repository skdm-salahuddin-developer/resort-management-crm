import React, { useCallback, useEffect, useState } from "react";
import { Button, Empty, Input, Select, Spin, Table, Tag, message } from "antd";
import {
  FaCheckCircle,
  FaFileInvoice,
  FaPercent,
  FaSearch,
  FaSyncAlt,
} from "react-icons/fa";
import moment from "moment";
import { get } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import BookingInvoiceModal from "../../../components/Common/BookingInvoiceModal";
import ContactIcons from "../../../components/Common/ContactIcons";
import ReleasePayoutModal from "./modals/ReleasePayoutModal";
import VendorCommissionModal from "./modals/VendorCommissionModal";

const fmt = (val) =>
  "₹" + Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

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
  const [searchText, setSearchText] = useState("");

  const [invoiceRecord, setInvoiceRecord] = useState(null);
  const [releaseRecord, setReleaseRecord] = useState(null);
  const [commModalOpen, setCommModalOpen] = useState(false);

  const fetchSettlements = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (vendorFilter !== "all") params.set("account_id", vendorFilter);
      if (payoutFilter !== "all") params.set("payout_status", payoutFilter);
      if (searchText.trim()) params.set("search", searchText.trim());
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
  }, [access_token, vendorFilter, payoutFilter, searchText]);

  useEffect(() => {
    const t = setTimeout(fetchSettlements, searchText ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchSettlements, searchText]);

  const kpis = [
    { label: "Total Booking Value", value: fmt(summary?.gross_bookings), color: "#16284c" },
    { label: "Platform Commission", value: fmt(summary?.total_commission), color: "#13478a" },
    { label: "Pending Vendor Payout", value: fmt(summary?.pending_payout), color: "#b45309" },
    { label: "Released to Vendors", value: fmt(summary?.released_payout), color: "#15803d" },
    { label: "Pay-at-Hotel Comm. Due", value: fmt(summary?.commission_due), color: "#b91c1c" },
  ];

  const columns = [
    {
      title: "Invoice & Booking",
      key: "invoice",
      render: (_, r) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
            {r.invoice_no}
          </div>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            {r.booking_id}
            {r.created_at ? ` · ${moment(r.created_at).format("DD MMM YY, h:mm A")}` : ""}
          </div>
        </div>
      ),
    },
    {
      title: "Vendor & Guest",
      key: "vendor",
      render: (_, r) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 600, fontSize: 12.5, color: "#16284c" }}>
            {r.vendor_name}
          </div>
          <div className="d-flex align-items-center flex-wrap gap-1" style={{ fontSize: 11, color: "#64748b" }}>
            <span>{r.guest_name} · {r.payment_gateway}</span>
            <ContactIcons phone={r.guest_phone} email={r.guest_email} />
          </div>
        </div>
      ),
    },
    {
      title: "Gross (₹)",
      dataIndex: "customer_amount",
      key: "gross",
      align: "right",
      render: (val, r) => (
        <div style={{ lineHeight: 1.25 }}>
          <strong style={{ color: "#16284c", fontSize: 12.5 }}>{fmt(val)}</strong>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            GST {fmt(r.tax_amount)}
          </div>
        </div>
      ),
    },
    {
      title: "Commission",
      key: "comm",
      align: "right",
      render: (_, r) => (
        <div style={{ lineHeight: 1.25 }}>
          <span style={{ fontWeight: 600, color: "#13478a", fontSize: 12.5 }}>
            {fmt(r.platform_commission)}
          </span>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            {Number(r.commission_percent ?? 15)}% pre-GST
          </div>
        </div>
      ),
    },
    {
      title: "Net Payout",
      key: "payable",
      align: "right",
      render: (_, r) =>
        r.is_pay_at_hotel ? (
          <div style={{ lineHeight: 1.25 }}>
            <strong style={{ color: "#b91c1c", fontSize: 12 }}>
              Due: {fmt(r.commission_due)}
            </strong>
            <div style={{ fontSize: 10, color: "#64748b" }}>Paid at hotel</div>
          </div>
        ) : (
          <strong style={{ color: "#15803d", fontSize: 12.5 }}>
            {fmt(r.vendor_payable)}
          </strong>
        ),
    },
    {
      title: "Payout Status",
      key: "status",
      align: "center",
      render: (_, r) => {
        const b = payoutBadge(r.payout_status);
        const hasRealUtr =
          r.references_id && String(r.references_id) !== String(r.booking_id);
        return (
          <div style={{ lineHeight: 1.25 }}>
            <Tag color={b.color} style={{ margin: 0, fontWeight: 600, fontSize: 10.5 }}>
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
      render: (_, r) => {
        const canRelease =
          r.payout_status === "pending" || r.payout_status === "commission_due";
        return (
          <div className="d-inline-flex align-items-center gap-1.5">
            <Button
              size="small"
              icon={<FaFileInvoice size={11} />}
              onClick={() => setInvoiceRecord(r)}
            >
              Invoice
            </Button>
            {canRelease && (
              <Button
                size="small"
                type="primary"
                icon={<FaCheckCircle size={11} />}
                onClick={() => setReleaseRecord(r)}
                style={{ background: "#15803d", borderColor: "#15803d", fontWeight: 600 }}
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
    <div className="cnr-page cnr-modern-form">
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2"
        style={{ borderBottom: "1px solid #ece6de" }}
      >
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#16284c" }}>
            Settlements &amp; Invoices
          </div>
          <div style={{ fontSize: 12, color: "#64748b" }}>
            Indian OTA standard: commission applied on pre-GST amount (default 15%).
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Button
            icon={<FaPercent size={10} />}
            onClick={() => setCommModalOpen(true)}
            style={{ fontWeight: 600 }}
          >
            Commission Rates
          </Button>
          <Button
            icon={<FaSyncAlt size={11} />}
            onClick={fetchSettlements}
          />
        </div>
      </div>

      {/* Compact KPI Row */}
      <div className="row g-2 mb-3">
        {kpis.map((k) => (
          <div className="col-6 col-md-4 col-lg" key={k.label}>
            <div
              className="bg-white rounded-3 px-3 py-2.5 border"
              style={{ borderColor: "#e8e1d7" }}
            >
              <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                {k.label}
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: k.color, marginTop: 2 }}>
                {k.value}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <Input
          prefix={<FaSearch size={11} color="#94a3b8" />}
          placeholder="Search invoice, booking, guest..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          allowClear
          style={{ width: 250 }}
        />
        <Select
          value={vendorFilter}
          onChange={setVendorFilter}
          style={{ minWidth: 200 }}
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
          style={{ minWidth: 165 }}
          options={[
            { value: "all", label: "All Payout States" },
            { value: "pending", label: "Pending Payout" },
            { value: "commission_due", label: "Comm. Due (Pay at Hotel)" },
            { value: "released", label: "Released / Settled" },
          ]}
        />
      </div>

      <Spin spinning={loading}>
        <div className="cnr-table-card">
          {rows.length === 0 ? (
            <div className="py-5">
              <Empty description="No booking settlements match these filters." />
            </div>
          ) : (
            <Table
              rowKey="booking_row_id"
              size="middle"
              columns={columns}
              dataSource={rows}
              scroll={{ x: 900 }}
              pagination={{ pageSize: 10 }}
            />
          )}
        </div>
      </Spin>

      <BookingInvoiceModal
        open={Boolean(invoiceRecord)}
        record={invoiceRecord}
        onClose={() => setInvoiceRecord(null)}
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
