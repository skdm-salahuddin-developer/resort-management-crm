import React from "react";

export default function ContactSupportTab({ accountId }) {
  return (
    <div
      className="pt-2"
      style={{ fontSize: 13.5, color: "#334155", lineHeight: 1.9 }}
    >
      <div>
        <strong>Email:</strong> partners@checknrest.in
      </div>
      <div>
        <strong>Phone:</strong> +91 98765 43210 (Mon–Sat, 9:00 AM – 8:00 PM IST)
      </div>
      <div>
        <strong>Account ID:</strong> CNR-VND-{String(accountId || 1).padStart(3, "0")}
      </div>
    </div>
  );
}
