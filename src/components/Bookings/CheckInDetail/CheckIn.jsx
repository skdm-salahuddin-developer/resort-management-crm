import React, { useMemo, useState } from "react";
import { Button, Dropdown, Empty, Modal, Table, Tag, message } from "antd";
import { FaEllipsisV, FaIdCard, FaSignInAlt, FaSignOutAlt } from "react-icons/fa";
import moment from "moment";
import { post } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import ContactIcons from "../../Common/ContactIcons";
import FrontDeskDetailModal from "./modals/FrontDeskDetailModal";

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

const normStatus = (s) => {
  const v = String(s || "").toLowerCase().trim();
  if (v === "check in") return "check-in";
  if (v === "check out") return "check-out";
  return v || "booked";
};

const getNights = (from, to) =>
  from && to
    ? Math.max(1, moment(to).startOf("day").diff(moment(from).startOf("day"), "days"))
    : 1;

const getBadgeMeta = (row, selectedDate) => {
  const st = normStatus(row.status);
  const co = row.to ? moment(row.to).format("YYYY-MM-DD") : "";
  if (st === "check-out") return { color: "default", label: "Checked Out" };
  if (st === "check-in" && co === selectedDate) {
    return { color: "orange", label: "Due Out" };
  }
  if (st === "check-in") return { color: "green", label: "In-House" };
  return { color: "blue", label: "Arriving" };
};

const getPaymentMeta = (row) => {
  const ps = String(row.payment_status || "").toLowerCase();
  const mode = String(row.payment_mode || row.payment_method || "").toLowerCase();
  if (["paid", "success", "completed"].includes(ps)) {
    return { color: "green", label: "Paid" };
  }
  if (mode.includes("hotel") || mode.includes("property") || mode.includes("arrival")) {
    return { color: "gold", label: "Pay at Hotel" };
  }
  if (ps === "cancelled") return { color: "red", label: "Cancelled" };
  return { color: "gold", label: "Pending" };
};

export default function CheckIn({
  data = [],
  filterKey = "all",
  selectedDate,
  setLoading,
  onRefresh,
}) {
  const { access_token } = getToken();
  const [busyId, setBusyId] = useState(null);
  const [detailRow, setDetailRow] = useState(null);

  const updateRoomStatus = async (status, id) => {
    try {
      setBusyId(id);
      setLoading?.(true);
      const formData = new FormData();
      formData.append("_method", "put");
      formData.append("id", id);
      formData.append("status", status);
      formData.append("action", "updateRoomStatus");

      const resp = await post("/booking", formData, {
        Authorization: "Bearer " + access_token,
      });
      if (resp) {
        const text =
          status === "check-in"
            ? "Guest checked in"
            : status === "check-out"
            ? "Guest checked out"
            : "Booking cancelled";
        message.success(text);
        await onRefresh?.();
      }
    } catch (error) {
      console.error(error);
      message.error("Unable to update status");
    } finally {
      setBusyId(null);
      setLoading?.(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (filterKey === "all") return data;
    return data.filter((row) => {
      const st = normStatus(row.status);
      const co = row.to ? moment(row.to).format("YYYY-MM-DD") : "";
      if (filterKey === "arrivals") return st === "booked";
      if (filterKey === "in_house") return st === "check-in";
      if (filterKey === "departures") return co === selectedDate;
      return true;
    });
  }, [data, filterKey, selectedDate]);

  const columns = [
    {
      title: "Booking / Status",
      key: "booking",
      width: "15%",
      render: (_, row) => {
        const meta = getBadgeMeta(row, selectedDate);
        return (
          <div style={{ lineHeight: 1.3 }}>
            <div style={{ fontWeight: 700, color: "#16284c", fontSize: 12 }}>
              {row.booking_id}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
              <Tag
                color={meta.color}
                style={{ margin: 0, fontSize: 10, fontWeight: 600, lineHeight: "16px" }}
              >
                {meta.label}
              </Tag>
              {row.id_verified_at && (
                <Tag
                  color="cyan"
                  style={{ margin: 0, fontSize: 9.5, fontWeight: 600, lineHeight: "15px" }}
                >
                  ID OK
                </Tag>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Guest",
      key: "guest",
      width: "19%",
      render: (_, row) => {
        const adults = Math.max(1, Number(row.adults || 1));
        const children = Math.max(0, Number(row.children_count ?? row.children ?? 0));
        const isOther = Boolean(row.booking_for_other && row.staying_guest_name);
        const primaryPhone = isOther ? row.staying_guest_phone || row.booker_phone || row.phone : row.phone;
        const primaryEmail = isOther ? row.staying_guest_email || row.booker_email || row.email : row.email;
        return (
          <div style={{ lineHeight: 1.35 }}>
            <div className="d-flex align-items-center flex-wrap gap-1" style={{ fontSize: 12.5 }}>
              <span style={{ fontWeight: 600, color: "#16284c" }}>
                {isOther ? row.staying_guest_name : row.name || "Guest"}
              </span>
              <ContactIcons phone={primaryPhone} email={primaryEmail} />
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              {adults} {adults === 1 ? "Adult" : "Adults"}
              {children > 0 ? `, ${children} ${children === 1 ? "Child" : "Children"}` : ""}
              {isOther ? ` · Booked by ${row.booker_name || row.name}` : ""}
            </div>
          </div>
        );
      },
    },
    {
      title: "Room & Unit",
      key: "room",
      width: "17%",
      render: (_, row) => {
        const showPkg =
          row.package_name &&
          String(row.package_name).trim().toLowerCase() !==
            String(row.room || "").trim().toLowerCase();
        return (
          <div style={{ lineHeight: 1.35 }}>
            <div style={{ fontWeight: 600, color: "#334155", fontSize: 12 }}>
              {row.room || "—"}
            </div>
            <div style={{ fontSize: 11, color: "#13478a", fontWeight: 600 }}>
              {row.room_no ? `Unit #${row.room_no}` : `Qty: ${row.quantity || 1}`}
            </div>
            {showPkg && (
              <div style={{ fontSize: 10.5, color: "#64748b" }}>{row.package_name}</div>
            )}
          </div>
        );
      },
    },
    {
      title: "Stay",
      key: "stay",
      width: "17%",
      render: (_, row) => {
        const nights = getNights(row.from, row.to);
        const inTime = row.from ? moment(row.from).format("h:mm A") : "";
        const outTime = row.to ? moment(row.to).format("h:mm A") : "";
        return (
          <div style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.35 }}>
            <div>
              {row.from ? moment(row.from).format("DD MMM") : "—"} →{" "}
              {row.to ? moment(row.to).format("DD MMM YY") : "—"}
            </div>
            <div style={{ fontSize: 10.5, color: "#64748b" }}>
              {nights} {nights === 1 ? "night" : "nights"}
              {inTime && outTime ? ` · ${inTime} / ${outTime}` : ""}
            </div>
            {row.actual_check_in_at ? (
              <div style={{ fontSize: 10, color: "#15803d", fontWeight: 600 }}>
                In: {moment(row.actual_check_in_at).format("DD MMM, h:mm A")}
              </div>
            ) : row.arrival_time ? (
              <div style={{ fontSize: 10, color: "#13478a" }}>
                ETA: {row.arrival_time}
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      title: "Payment",
      key: "payment",
      align: "right",
      width: "13%",
      render: (_, row) => {
        const pay = getPaymentMeta(row);
        return (
          <div style={{ lineHeight: 1.3 }}>
            <strong style={{ color: "#16284c", fontSize: 12 }}>
              {formatINR(row.total)}
            </strong>
            <div>
              <Tag
                color={pay.color}
                style={{ margin: "2px 0 0", fontSize: 9.5, lineHeight: "15px", fontWeight: 600 }}
              >
                {pay.label}
              </Tag>
            </div>
          </div>
        );
      },
    },
    {
      title: "Action",
      key: "action",
      align: "right",
      width: "19%",
      render: (_, row) => {
        const st = normStatus(row.status);
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="small"
              className="cnr-bk-table-btn"
              icon={<FaIdCard size={10.5} />}
              onClick={() => setDetailRow(row)}
              title="Guest details & ID verification"
            >
              Details
            </Button>
            {st === "booked" ? (
              <Button
                size="small"
                type="primary"
                className="cnr-bk-table-btn"
                loading={busyId === row.id}
                icon={<FaSignInAlt size={10} />}
                onClick={() => updateRoomStatus("check-in", row.id)}
                style={{ background: "#13478a", borderColor: "#13478a", fontWeight: 600 }}
              >
                Check In
              </Button>
            ) : st === "check-in" ? (
              <Button
                size="small"
                type="primary"
                className="cnr-bk-table-btn"
                loading={busyId === row.id}
                icon={<FaSignOutAlt size={10} />}
                onClick={() => updateRoomStatus("check-out", row.id)}
                style={{ background: "#15803d", borderColor: "#15803d", fontWeight: 600 }}
              >
                Check Out
              </Button>
            ) : (
              <span style={{ fontSize: 11, fontWeight: 600, color: "#64748b", padding: "0 4px" }}>
                Done
              </span>
            )}
            {st !== "check-out" && (
              <Dropdown
                trigger={["click"]}
                placement="bottomRight"
                menu={{
                  onClick: ({ key }) => {
                    if (key === "cancel") {
                      Modal.confirm({
                        title: "Cancel this room booking?",
                        centered: true,
                        okText: "Yes, Cancel",
                        okButtonProps: { danger: true },
                        onOk: () => updateRoomStatus("cancel", row.id),
                      });
                    }
                  },
                  items: [
                    {
                      key: "cancel",
                      label: (
                        <span style={{ color: "#b91c1c", fontWeight: 600 }}>Cancel Room</span>
                      ),
                    },
                  ],
                }}
              >
                <Button
                  size="small"
                  type="text"
                  icon={<FaEllipsisV size={11} color="#64748b" />}
                />
              </Dropdown>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      {filteredRows.length === 0 ? (
        <div className="cnr-dash-card py-5">
          <Empty description="No stays found for this date and filter" />
        </div>
      ) : (
        <div className="cnr-table-card">
          <Table
            rowKey="id"
            size="small"
            columns={columns}
            dataSource={filteredRows}
            expandable={{ childrenColumnName: "__nested_children" }}
            pagination={{ pageSize: 10, showSizeChanger: false, hideOnSinglePage: true }}
            scroll={{ x: 740 }}
          />
        </div>
      )}

      <FrontDeskDetailModal
        open={Boolean(detailRow)}
        record={detailRow}
        onSaved={onRefresh}
        onClose={() => setDetailRow(null)}
      />
    </div>
  );
}
