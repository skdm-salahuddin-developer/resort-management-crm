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
import { FaFileInvoice } from "react-icons/fa";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";
import moment from "moment";
import { get } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import GuestTaxInvoiceModal from "../Common/GuestTaxInvoiceModal";
import ContactIcons from "../Common/ContactIcons";

const { RangePicker } = DatePicker;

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

const statusTagColor = (st) => {
  const s = String(st || "").toLowerCase();
  if (["paid", "completed", "released", "settled", "success"].includes(s)) return "green";
  if (["pending", "initiated", "processing"].includes(s)) return "gold";
  if (["cancelled", "failed", "refunded"].includes(s)) return "red";
  return "default";
};

export default function AllBookingsTab() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomFilter, setRoomFilter] = useState("all");
  const [searchText, setSearchText] = useState("");
  const [dateRange, setDateRange] = useState(null);
  const [txStatus, setTxStatus] = useState("all");
  const [selectedTx, setSelectedTx] = useState(null);

  const fetchBookings = useCallback(async () => {
    if (!access_token) return;
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (profile?.account_id) params.set("account_id", String(profile.account_id));
      if (roomFilter !== "all") params.set("room_id", String(roomFilter));
      if (searchText.trim()) params.set("search", searchText.trim());
      if (txStatus !== "all") params.set("transaction_status", txStatus);
      if (dateRange?.[0]) params.set("from", dateRange[0].format("YYYY-MM-DD"));
      if (dateRange?.[1]) params.set("to", dateRange[1].format("YYYY-MM-DD"));

      const resp = await get(`/vendor-earnings?${params.toString()}`, {
        Authorization: "Bearer " + access_token,
      });
      setRows(Array.isArray(resp?.data) ? resp.data : []);
      if (Array.isArray(resp?.rooms)) setRooms(resp.rooms);
    } catch {
      message.error("Could not load bookings");
    } finally {
      setLoading(false);
    }
  }, [access_token, profile?.account_id, roomFilter, searchText, txStatus, dateRange]);

  useEffect(() => {
    const t = setTimeout(fetchBookings, searchText ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchBookings, searchText]);

  const columns = [
    {
      title: "Booking / Ref",
      key: "booking_id",
      width: "22%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12 }}>
            {tx.booking_id}
          </div>
          <div style={{ fontSize: 10.5, color: "#64748b" }}>
            {tx.invoice_no || "—"}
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
      title: "Guest",
      key: "guest",
      width: "20%",
      render: (_, tx) => {
        const isOther = Boolean(tx.booking_for_other && tx.staying_guest_name);
        return (
          <div style={{ lineHeight: 1.35 }}>
            <div className="d-flex align-items-center flex-wrap gap-1" style={{ fontSize: 12.5 }}>
              <span style={{ fontWeight: 600, color: "#16284c" }}>
                {isOther ? tx.staying_guest_name : tx.guest_name}
              </span>
              <ContactIcons phone={tx.guest_phone} email={tx.guest_email} />
            </div>
            {isOther && (
              <div style={{ fontSize: 10.5, color: "#64748b" }}>
                Booked by {tx.guest_name}
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Property & Package",
      key: "property",
      width: "24%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.3 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
            {tx.property_name}
          </div>
          {tx.package_details &&
            String(tx.package_details).trim().toLowerCase() !==
              String(tx.property_name || "").trim().toLowerCase() && (
              <div style={{ fontSize: 11, color: "#13478a", fontWeight: 600 }}>
                {tx.package_details}
              </div>
            )}
          {tx.room_no && (
            <div style={{ fontSize: 10.5, color: "#64748b" }}>Unit #{tx.room_no}</div>
          )}
        </div>
      ),
    },
    {
      title: "Stay Dates",
      key: "stay",
      width: "14%",
      render: (_, tx) => {
        const nights =
          tx.check_in && tx.check_out
            ? Math.max(1, moment(tx.check_out).diff(moment(tx.check_in), "days"))
            : 1;
        return (
          <div style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.3 }}>
            <div>
              {tx.check_in ? moment(tx.check_in).format("DD MMM") : "—"} →{" "}
              {tx.check_out ? moment(tx.check_out).format("DD MMM YY") : "—"}
            </div>
            <div style={{ fontSize: 10.5, color: "#64748b" }}>
              {nights} {nights === 1 ? "night" : "nights"}
            </div>
          </div>
        );
      },
    },
    {
      title: "Total & Mode",
      key: "total",
      align: "right",
      width: "12%",
      render: (_, tx) => (
        <div style={{ lineHeight: 1.25 }}>
          <strong style={{ color: "#16284c", fontSize: 12 }}>
            {formatINR(tx.customer_amount)}
          </strong>
          <div style={{ fontSize: 10, color: "#64748b" }}>
            {tx.payment_gateway || "—"}
          </div>
          <Tag
            color={statusTagColor(tx.transaction_status)}
            style={{
              margin: "2px 0 0",
              fontSize: 9.5,
              lineHeight: "15px",
              textTransform: "capitalize",
              fontWeight: 600,
            }}
          >
            {tx.transaction_status}
          </Tag>
        </div>
      ),
    },
    {
      title: "Invoice",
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
          View
        </Button>
      ),
    },
  ];

  const bookingStats = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let cancelled = 0;
    rows.forEach((r) => {
      const s = String(r.transaction_status || "").toLowerCase();
      if (["paid", "completed", "released", "settled", "success"].includes(s)) paid += 1;
      else if (["cancelled", "failed", "refunded"].includes(s)) cancelled += 1;
      else pending += 1;
    });
    return { total: rows.length, paid, pending, cancelled };
  }, [rows]);

  return (
    <div>
      <div className="cnr-bk-toolbar">
        <div className="cnr-bk-toolbar-group">
          <Segmented
            size="small"
            value={txStatus}
            onChange={setTxStatus}
            options={[
              { label: "All", value: "all" },
              { label: "Paid", value: "paid" },
              { label: "Pending", value: "pending" },
              { label: "Cancelled", value: "cancelled" },
            ]}
          />
          <RangePicker
            value={dateRange}
            onChange={setDateRange}
            format="DD MMM YY"
            className="cnr-bk-range"
            allowClear
          />
          <Input
            placeholder="Booking, Invoice, Guest..."
            prefix={<FiSearch size={12} color="#94a3b8" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            className="cnr-bk-search"
            style={{ width: 190 }}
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
        <Button
          size="small"
          className="cnr-bk-icon-btn"
          icon={<FiRefreshCcw size={12} />}
          title="Refresh"
          onClick={fetchBookings}
        />
      </div>

      <div className="cnr-bk-legend-bar">
        <span className="cnr-bk-legend-txt">
          Showing <strong>{bookingStats.total}</strong>{" "}
          {bookingStats.total === 1 ? "booking" : "bookings"}
        </span>
        <div className="d-flex flex-wrap align-items-center gap-2 cnr-bk-stats">
          <span>
            Paid <strong>{bookingStats.paid}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Pending <strong>{bookingStats.pending}</strong>
          </span>
          <span className="cnr-bk-dot">&bull;</span>
          <span>
            Cancelled <strong>{bookingStats.cancelled}</strong>
          </span>
        </div>
      </div>

      <Spin spinning={loading}>
        {rows.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No bookings found for the selected filters" />
          </div>
        ) : (
          <div className="cnr-table-card">
            <Table
              rowKey={(r) => `bk-${r.booking_row_id}-${r.id}`}
              size="small"
              columns={columns}
              dataSource={rows}
              pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
              scroll={{ x: 760 }}
            />
          </div>
        )}
      </Spin>

      <GuestTaxInvoiceModal
        open={Boolean(selectedTx)}
        record={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
}
