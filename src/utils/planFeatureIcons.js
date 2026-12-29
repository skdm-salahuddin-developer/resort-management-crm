import React from "react";
import {
  FiCheck,
  FiCheckCircle,
  FiCoffee,
  FiHome,
  FiTv,
  FiWifi,
} from "react-icons/fi";
import {
  FaParking,
  FaSwimmingPool,
  FaUtensils,
  FaWind,
} from "react-icons/fa";

/**
 * Matches customer website RoomRateCard.jsx icons 1-to-1 for consistent
 * real-time amenity & package feature previews inside the Vendor CRM.
 */
export function getPlanFeatureIcon(label = "", size = 13, color = "#13478a") {
  const t = String(label).toLowerCase();
  const style = { width: size, height: size, color, flexShrink: 0 };
  if (t.includes("cancel") || t.includes("refund")) {
    return <FiCheckCircle style={{ ...style, color: "#15803d" }} />;
  }
  if (t.includes("parking") || t.includes("valet")) return <FaParking style={style} />;
  if (t.includes("tv")) return <FiTv style={style} />;
  if (t.includes("ac") || t.includes("air") || t.includes("dryer")) return <FaWind style={style} />;
  if (t.includes("wifi") || t.includes("wi-fi") || t.includes("internet")) return <FiWifi style={style} />;
  if (t.includes("pool") || t.includes("swim")) return <FaSwimmingPool style={style} />;
  if (t.includes("breakfast") || t.includes("coffee") || t.includes("kettle") || t.includes("tea")) {
    return <FiCoffee style={style} />;
  }
  if (t.includes("kitchen") || t.includes("dining") || t.includes("dinner") || t.includes("lunch") || t.includes("meal")) {
    return <FaUtensils style={style} />;
  }
  if (t.includes("bedroom") || t.includes("living") || t.includes("balcony")) {
    return <FiHome style={style} />;
  }
  return <FiCheck style={style} />;
}

export function findMatchingAmenityIcon(label = "", allAmenities = []) {
  const clean = String(label || "").trim().toLowerCase();
  if (!clean || !Array.isArray(allAmenities)) return null;
  const exact = allAmenities.find(
    (a) => String(a?.name || a?.aminities_name || "").trim().toLowerCase() === clean
  );
  if (exact && (exact.icon || exact.aminites_image)) {
    return exact.icon || exact.aminites_image;
  }
  return null;
}
