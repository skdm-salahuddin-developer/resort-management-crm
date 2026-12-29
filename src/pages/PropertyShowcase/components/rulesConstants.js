import { guessHighlightIcon } from "../../../utils/amenityIcons";

export const ATTRACTION_CATEGORIES = [
  "Famous Place",
  "Resort & Coastal Highlight",
  "Local Market",
  "Restaurant & Dining",
  "Transit & Arrival",
];

export const DEFAULT_HOUSE_RULES = [
  {
    icon: "clock",
    label: "Check-in",
    value: "From 2:00 PM",
    note: "Early check-in is subject to room availability on arrival.",
  },
  {
    icon: "logout",
    label: "Check-out",
    value: "Until 11:00 AM",
    note: "Late check-out can be requested at the front desk and may carry additional charges.",
  },
  {
    icon: "info",
    label: "Cancellation & Refunds",
    value:
      "Free cancellation (100% refund) up to 24 hours before check-in. Non-refundable thereafter.",
    note: "Eligible online refunds are returned to the original payment method within 5–7 business days.",
  },
  {
    icon: "users",
    label: "Children & Age Policy",
    value:
      "Children aged 0–14 years (14 and below) follow child pricing and occupancy limits. Guests aged 15 years and above are treated as adults.",
    note: "Age 15+ counts toward adult occupancy and stay/meal pricing (legal ID proof remains 18+).",
  },
  {
    icon: "usercheck",
    label: "Age Restriction",
    value: "The primary guest checking in must be at least 18 years of age.",
    note: "",
  },
  {
    icon: "shield",
    label: "ID Proof Required",
    value:
      "Valid government photo ID is mandatory for all adult guests (18+) at check-in.",
    note: "Accepted: Aadhaar, Passport, Driving Licence, or Voter ID. PAN cards are not accepted.",
  },
  {
    icon: "pets",
    label: "Pets",
    value: "Pets are not allowed.",
    note: "",
  },
  {
    icon: "quiet",
    label: "Smoking & Quiet Hours",
    value:
      "Smoking is not permitted inside rooms; designated outdoor areas are available. Quiet hours apply from 10:00 PM to 7:00 AM.",
    note: "",
  },
];

export const DEFAULT_FACILITIES = {
  popular: [
    { label: "Free Wi-Fi", icon: "wifi" },
    { label: "Private Parking", icon: "parking" },
    { label: "Breakfast Available", icon: "breakfast" },
    { label: "24-hour Front Desk", icon: "concierge" },
    { label: "Air Conditioning", icon: "ac" },
    { label: "Room Service", icon: "chef" },
  ],
  groups: [
    {
      title: "Room & Bath",
      icon: "tub",
      items: [
        { label: "Private bathroom" },
        { label: "Shower" },
        { label: "Toiletries & hairdryer" },
        { label: "Air conditioning" },
      ],
    },
    {
      title: "Food & Drink",
      icon: "chef",
      items: [
        { label: "Breakfast in room" },
        { label: "Tea / Coffee maker" },
        { label: "Kids' meals" },
      ],
    },
    {
      title: "Internet, Parking & TV",
      icon: "wifi",
      items: [
        { label: "Free Wi-Fi" },
        { label: "Private parking" },
        { label: "Flat-screen TV" },
        { label: "Work desk" },
      ],
    },
    {
      title: "Guest Services",
      icon: "concierge",
      items: [
        { label: "24-hour front desk" },
        { label: "Luggage storage" },
        { label: "Room service" },
        { label: "Laundry" },
      ],
    },
    {
      title: "Safety & Security",
      icon: "security",
      items: [
        { label: "24-hour security" },
        { label: "CCTV in common areas" },
        { label: "Fire extinguishers & smoke alarms" },
      ],
    },
    {
      title: "Languages Spoken",
      icon: "family",
      items: [{ label: "English" }, { label: "Hindi" }],
    },
  ],
};

export function guessFacilityIconKey(title = "") {
  const l = String(title).toLowerCase();
  if (l.includes("bath") || l.includes("tub") || l.includes("shower")) return "tub";
  if (l.includes("bed") || l.includes("living")) return "bedroom";
  if (
    l.includes("food") ||
    l.includes("drink") ||
    l.includes("dining") ||
    l.includes("restaurant")
  )
    return "chef";
  if (l.includes("breakfast") || l.includes("coffee") || l.includes("tea"))
    return "breakfast";
  if (l.includes("wifi") || l.includes("wi-fi") || l.includes("internet"))
    return "wifi";
  if (l.includes("parking") || l.includes("valet")) return "parking";
  if (
    l.includes("service") ||
    l.includes("desk") ||
    l.includes("reception") ||
    l.includes("concierge")
  )
    return "concierge";
  if (l.includes("safety") || l.includes("security")) return "security";
  if (l.includes("pool") || l.includes("swim")) return "pool";
  if (l.includes("spa") || l.includes("wellness")) return "spa";
  if (l.includes("outdoor") || l.includes("garden") || l.includes("lawn"))
    return "garden";
  if (l.includes("ac") || l.includes("air")) return "ac";
  if (l.includes("transfer") || l.includes("shuttle") || l.includes("airport"))
    return "transfer";
  if (l.includes("event") || l.includes("banquet")) return "event";
  if (l.includes("language")) return "family";
  return guessHighlightIcon(title);
}

export function normalizePopularEntry(entry) {
  if (entry && typeof entry === "object") {
    const label = String(entry.label || "").trim();
    const icon = String(entry.icon || "").trim() || guessFacilityIconKey(label);
    return label ? { label, icon } : null;
  }
  const label = String(entry || "").trim();
  return label ? { label, icon: guessFacilityIconKey(label) } : null;
}

export function normalizeGroupEntry(g) {
  if (!g || typeof g !== "object") return null;
  const title = String(g.title || "").trim();
  if (!title) return null;
  const icon = String(g.icon || "").trim() || guessFacilityIconKey(title);
  const items = (Array.isArray(g.items) ? g.items : [])
    .map((it) => {
      const lbl = typeof it === "string" ? it.trim() : String(it?.label || "").trim();
      const note = it && typeof it === "object" && it.note ? String(it.note).trim() : "";
      if (!lbl) return null;
      return note ? { label: lbl, note } : { label: lbl };
    })
    .filter(Boolean);
  return { title, icon, items };
}
