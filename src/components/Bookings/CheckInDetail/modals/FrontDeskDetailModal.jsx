import React, { useEffect, useRef, useState } from "react";
import { Button, Input, Modal, Select, Tag, message } from "antd";
import { FaCheckCircle, FaIdCard } from "react-icons/fa";
import moment from "moment";
import { post } from "../../../../services/ApiRouting";
import { getToken } from "../../../../services/Authentication";
import ContactIcons from "../../../Common/ContactIcons";

const ID_TYPE_OPTIONS = [
  { value: "Aadhaar", label: "Aadhaar" },
  { value: "Passport", label: "Passport" },
  { value: "Driving License", label: "Driving License" },
  { value: "Voter ID", label: "Voter ID" },
];

const getNights = (from, to) =>
  from && to
    ? Math.max(1, moment(to).startOf("day").diff(moment(from).startOf("day"), "days"))
    : 1;

export default function FrontDeskDetailModal({ open, record, onSaved, onClose }) {
  const { access_token } = getToken();
  const lastRecordRef = useRef(record);
  if (record) lastRecordRef.current = record;
  const row = record || lastRecordRef.current;

  const [idType, setIdType] = useState("Aadhaar");
  const [idNumber, setIdNumber] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !record) return;
    setIdType(record.id_type || "Aadhaar");
    setIdNumber(record.id_number || "");
  }, [open, record]);

  const handleVerifyId = async () => {
    if (!row || !idType || !idNumber.trim()) {
      message.warning("Select ID type and enter ID number");
      return;
    }
    try {
      setSaving(true);
      const formData = new FormData();
      formData.append("_method", "put");
      formData.append("action", "verifyId");
      formData.append("id", row.id);
      formData.append("id_type", idType);
      formData.append("id_number", idNumber.trim());

      const resp = await post("/booking", formData, {
        Authorization: "Bearer " + access_token,
      });
      if (resp) {
        message.success("Guest ID verified");
        await onSaved?.();
        onClose?.();
      }
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not verify ID");
    } finally {
      setSaving(false);
    }
  };

  const isVisible = Boolean(open && record);
  const nights = row ? getNights(row.from, row.to) : 1;
  const guests = Array.isArray(row?.guests) ? row.guests : [];
  const adults = Math.max(1, Number(row?.adults || 1));
  const childrenCount = Math.max(0, Number(row?.children_count ?? row?.children ?? 0));

  return (
    <Modal
      open={isVisible}
      centered
      destroyOnClose
      maskClosable
      keyboard
      width={500}
      onCancel={onClose}
      title={
        <div className="d-flex align-items-center gap-2">
          <FaIdCard size={14} color="#13478a" />
          <span style={{ color: "#16284c", fontWeight: 700 }}>
            Front Desk Details &mdash; {row?.booking_id || ""}
          </span>
        </div>
      }
      footer={
        <div className="d-flex justify-content-end gap-2">
          <Button onClick={onClose}>Close</Button>
          <Button
            type="primary"
            loading={saving}
            icon={<FaCheckCircle size={11} />}
            onClick={handleVerifyId}
            style={{ background: "#15803d", borderColor: "#15803d", fontWeight: 600 }}
          >
            {row?.id_verified_at ? "Update ID" : "Verify ID"}
          </Button>
        </div>
      }
    >
      {row && (
        <div className="cnr-modern-form d-flex flex-column gap-3" style={{ fontSize: 12.5, color: "#334155" }}>
          <div
            className="pb-2.5"
            style={{ borderBottom: "1px solid #f1ede6" }}
          >
            <div className="d-flex justify-content-between align-items-start gap-2">
              <div>
                <div className="d-flex align-items-center gap-1.5">
                  <strong style={{ fontSize: 14, color: "#16284c" }}>
                    {row.booking_for_other && row.staying_guest_name
                      ? row.staying_guest_name
                      : row.name || "Guest"}
                  </strong>
                  <ContactIcons
                    phone={
                      row.booking_for_other && row.staying_guest_phone
                        ? row.staying_guest_phone
                        : row.booker_phone || row.phone
                    }
                    email={
                      row.booking_for_other && row.staying_guest_email
                        ? row.staying_guest_email
                        : row.booker_email || row.email
                    }
                  />
                </div>
                {row.booking_for_other && row.staying_guest_name && (
                  <div className="d-flex align-items-center gap-1.5" style={{ fontSize: 11, color: "#64748b", marginTop: 1 }}>
                    <span>Booked by {row.booker_name || row.name}</span>
                    <ContactIcons
                      phone={row.booker_phone || row.phone}
                      email={row.booker_email || row.email}
                    />
                  </div>
                )}
                <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                  {adults} {adults === 1 ? "Adult" : "Adults"}
                  {childrenCount > 0 ? `, ${childrenCount} ${childrenCount === 1 ? "Child" : "Children"}` : ""}
                  {" · "}
                  {row.room}
                  {row.room_no ? ` · Unit #${row.room_no}` : ""}
                </div>
              </div>
              {row.id_verified_at ? (
                <Tag color="green" style={{ margin: 0, fontWeight: 600 }}>
                  ID Verified
                </Tag>
              ) : (
                <Tag color="gold" style={{ margin: 0, fontWeight: 600 }}>
                  ID Pending
                </Tag>
              )}
            </div>

            <div className="row g-2 mt-2" style={{ fontSize: 11.5 }}>
              <div className="col-6">
                <span style={{ color: "#64748b" }}>Stay: </span>
                <strong style={{ color: "#16284c" }}>
                  {row.from ? moment(row.from).format("DD MMM") : "—"} →{" "}
                  {row.to ? moment(row.to).format("DD MMM YYYY") : "—"} ({nights} {nights === 1 ? "night" : "nights"})
                </strong>
              </div>
              <div className="col-6">
                <span style={{ color: "#64748b" }}>Arrival: </span>
                <strong style={{ color: "#16284c" }}>
                  {row.arrival_time || (row.from ? moment(row.from).format("h:mm A") : "—")}
                </strong>
              </div>
              {row.actual_check_in_at && (
                <div className="col-6">
                  <span style={{ color: "#64748b" }}>Checked In: </span>
                  <strong style={{ color: "#15803d" }}>
                    {moment(row.actual_check_in_at).format("DD MMM, h:mm A")}
                  </strong>
                </div>
              )}
              {row.actual_check_out_at && (
                <div className="col-6">
                  <span style={{ color: "#64748b" }}>Checked Out: </span>
                  <strong style={{ color: "#475569" }}>
                    {moment(row.actual_check_out_at).format("DD MMM, h:mm A")}
                  </strong>
                </div>
              )}
            </div>
          </div>

          {guests.length > 0 && (
            <div className="pb-2.5" style={{ borderBottom: "1px solid #f1ede6" }}>
              <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#64748b", fontWeight: 700, marginBottom: 4 }}>
                Additional Guests ({guests.length})
              </div>
              <div className="d-flex flex-wrap gap-2">
                {guests.map((g, i) => (
                  <Tag key={i} style={{ margin: 0, fontSize: 11.5 }}>
                    {g.name}
                    {g.age ? ` (${g.age} yrs)` : ""}
                  </Tag>
                ))}
              </div>
            </div>
          )}

          {row.special_requests && (
            <div className="pb-2.5" style={{ borderBottom: "1px solid #f1ede6" }}>
              <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#64748b", fontWeight: 700, marginBottom: 2 }}>
                Special Requests
              </div>
              <div style={{ fontSize: 12, color: "#334155" }}>{row.special_requests}</div>
            </div>
          )}

          <div>
            <div style={{ fontSize: 10.5, textTransform: "uppercase", color: "#64748b", fontWeight: 700, marginBottom: 6 }}>
              Government Photo ID Verification
            </div>
            <div className="row g-2">
              <div className="col-5">
                <Select
                  value={idType}
                  onChange={setIdType}
                  options={ID_TYPE_OPTIONS}
                  style={{ width: "100%" }}
                />
              </div>
              <div className="col-7">
                <Input
                  placeholder="ID Number / Last 4 digits"
                  value={idNumber}
                  onChange={(e) => setIdNumber(e.target.value)}
                  maxLength={80}
                />
              </div>
            </div>
            {row.id_verified_at && (
              <div style={{ fontSize: 11, color: "#15803d", marginTop: 6 }}>
                Verified on {moment(row.id_verified_at).format("DD MMM YYYY, h:mm A")}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
