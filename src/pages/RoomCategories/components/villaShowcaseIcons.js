import React from "react";
import {
  FiAward,
  FiBriefcase,
  FiCamera,
  FiClock,
  FiCoffee,
  FiHeart,
  FiHome,
  FiKey,
  FiLayers,
  FiMapPin,
  FiMic,
  FiMonitor,
  FiMusic,
  FiShield,
  FiSmile,
  FiStar,
  FiSun,
  FiUsers,
  FiWifi,
} from "react-icons/fi";
import {
  FaChalkboardTeacher,
  FaDumbbell,
  FaGamepad,
  FaParking,
  FaSpa,
  FaSwimmingPool,
  FaTree,
  FaUtensils,
} from "react-icons/fa";
import { MdEventSeat, MdTableRestaurant } from "react-icons/md";

export const VILLA_ICON_OPTIONS = [
  { key: "home", label: "Private Villa", icon: FiHome },
  { key: "users", label: "Family Suite", icon: FiUsers },
  { key: "layers", label: "Garden Cottage", icon: FiLayers },
  { key: "coffee", label: "Restaurant & Café", icon: FiCoffee },
  { key: "spa", label: "Spa & Wellness", icon: FaSpa },
  { key: "utensils", label: "Private Dining", icon: FaUtensils },
  { key: "pool", label: "Swimming Pool", icon: FaSwimmingPool },
  { key: "smile", label: "Kids' Play Area", icon: FiSmile },
  { key: "tree", label: "Garden & Outdoors", icon: FaTree },
  { key: "dumbbell", label: "Gym & Fitness", icon: FaDumbbell },
  { key: "gamepad", label: "Indoor Games", icon: FaGamepad },
  { key: "wifi", label: "Wi-Fi & Connectivity", icon: FiWifi },
  { key: "parking", label: "Parking", icon: FaParking },
  { key: "heart", label: "Romantic", icon: FiHeart },
  { key: "star", label: "Signature", icon: FiStar },
  { key: "briefcase", label: "Corporate / Work", icon: FiBriefcase },
  { key: "shield", label: "Security", icon: FiShield },
  { key: "clock", label: "24/7 Service", icon: FiClock },
  { key: "music", label: "Music & Lounge", icon: FiMusic },
  { key: "camera", label: "Scenic Views", icon: FiCamera },
  { key: "award", label: "Luxury", icon: FiAward },
  { key: "sun", label: "Sun Deck", icon: FiSun },
  { key: "key", label: "Private Access", icon: FiKey },
  { key: "mappin", label: "Location", icon: FiMapPin },
  { key: "projector", label: "Projector & Screen", icon: FiMonitor },
  { key: "chair", label: "Chairs & Seating", icon: MdEventSeat },
  { key: "table", label: "Tables & Desks", icon: MdTableRestaurant },
  { key: "mic", label: "Mic & Audio", icon: FiMic },
  { key: "whiteboard", label: "Whiteboard", icon: FaChalkboardTeacher },
  { key: "stage", label: "Stage & Podium", icon: FiLayers },
];

export const VILLA_ICON_MAP = VILLA_ICON_OPTIONS.reduce((acc, opt) => {
  acc[opt.key] = opt.icon;
  return acc;
}, {});

const ICONIFY_ID_RE = /^[a-z0-9-]+:[a-z0-9-]+$/i;

export function isIconifyId(key = "") {
  return ICONIFY_ID_RE.test(String(key || "").trim());
}

export function getIconifySvgUrl(id = "", color = "#13478a", size = 16) {
  const clean = String(id || "").trim();
  if (!isIconifyId(clean)) return "";
  const [prefix, name] = clean.split(":");
  const hex = encodeURIComponent(color || "#13478a");
  return `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(
    name
  )}.svg?color=${hex}&width=${size}&height=${size}`;
}

export function VillaShowcaseIcon({ iconKey = "home", size = 14, color = "#13478a" }) {
  const raw = String(iconKey || "home").trim();
  if (isIconifyId(raw)) {
    return (
      <img
        src={getIconifySvgUrl(raw, color, Math.max(16, Math.round(size * 2)))}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={{
          width: size,
          height: size,
          objectFit: "contain",
          display: "block",
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
    );
  }
  const Icon = VILLA_ICON_MAP[raw.toLowerCase()] || FiHome;
  return <Icon size={size} style={{ color, flexShrink: 0 }} aria-hidden="true" />;
}

export const VILLA_PACKAGE_FILTER_OPTIONS = [
  { value: "all", label: "All Packages" },
  { value: "luxury", label: "Luxury Villa Stay" },
  { value: "romantic", label: "Romantic Escape" },
  { value: "family", label: "Family Package" },
  { value: "corporate", label: "Corporate Retreat" },
];

export function getPackageFilterLabel(key = "all") {
  return (
    VILLA_PACKAGE_FILTER_OPTIONS.find((opt) => opt.value === key)?.label ||
    "All Packages"
  );
}
