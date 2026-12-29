import React from "react";
import { Tooltip } from "antd";
import { FaEnvelope, FaPhoneAlt } from "react-icons/fa";

const btnStyle = {
  width: 22,
  height: 22,
  borderRadius: 4,
  border: "1px solid #e2e8f0",
  background: "#f8fafc",
  color: "#13478a",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  textDecoration: "none",
  flexShrink: 0,
};

export default function ContactIcons({ phone, email }) {
  const cleanPhone = String(phone || "").trim();
  const cleanEmail = String(email || "").trim();
  const hasPhone = cleanPhone && cleanPhone !== "—" && cleanPhone !== "-";
  const hasEmail = cleanEmail && cleanEmail !== "—" && cleanEmail !== "-";
  const phoneDialable = hasPhone && !cleanPhone.includes("•");
  const emailClickable = hasEmail && !cleanEmail.includes("•");

  if (!hasPhone && !hasEmail) return null;

  return (
    <span className="d-inline-flex align-items-center gap-1 ms-1" style={{ verticalAlign: "middle" }}>
      {hasPhone && (
        <Tooltip title={cleanPhone}>
          {phoneDialable ? (
            <a
              href={`tel:${cleanPhone.replace(/[^\d+]/g, "")}`}
              style={btnStyle}
              aria-label={`Call ${cleanPhone}`}
              onClick={(e) => e.stopPropagation()}
            >
              <FaPhoneAlt size={9} />
            </a>
          ) : (
            <span style={{ ...btnStyle, color: "#64748b", cursor: "default" }}>
              <FaPhoneAlt size={9} />
            </span>
          )}
        </Tooltip>
      )}
      {hasEmail && (
        <Tooltip title={cleanEmail}>
          {emailClickable ? (
            <a
              href={`mailto:${cleanEmail}`}
              style={btnStyle}
              aria-label={`Email ${cleanEmail}`}
              onClick={(e) => e.stopPropagation()}
            >
              <FaEnvelope size={9.5} />
            </a>
          ) : (
            <span style={{ ...btnStyle, color: "#64748b", cursor: "default" }}>
              <FaEnvelope size={9.5} />
            </span>
          )}
        </Tooltip>
      )}
    </span>
  );
}
