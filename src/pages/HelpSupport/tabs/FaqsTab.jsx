import React from "react";
import { Collapse } from "antd";

const PARTNER_FAQS = [
  {
    key: "1",
    label: "How do blocked or maintenance dates affect customer bookings?",
    children:
      "When you mark dates as Blocked or Maintenance in the Booking Desk Availability Calendar, those dates immediately show as unavailable on Check-N-Rest and prevent conflicting reservations.",
  },
  {
    key: "2",
    label: "How are room prices updated on the customer website?",
    children:
      "Standard, weekend, and holiday rates are managed through Rooms & Suites and Price Rules. Specific date overrides can be set from the Availability Calendar.",
  },
  {
    key: "3",
    label: "How do payouts and commissions work?",
    children:
      "Guest payments are collected by Check-N-Rest first. After verification, the net payout after platform commission is transferred to your account and reflected in Earnings & Payments.",
  },
  {
    key: "4",
    label: "How do I show or hide optional services and add-ons?",
    children:
      "Use Dining & Add-ons to toggle Availability and Active status. Only services that are both Active and Available appear on your listing.",
  },
  {
    key: "5",
    label: "How should I respond to guest enquiries?",
    children:
      "Open any enquiry in the Enquiries page, review the message history, send a reply directly inside Check-N-Rest, and update the enquiry status.",
  },
];

export default function FaqsTab() {
  return (
    <div className="pt-1">
      <Collapse ghost items={PARTNER_FAQS} defaultActiveKey={["1"]} />
    </div>
  );
}
