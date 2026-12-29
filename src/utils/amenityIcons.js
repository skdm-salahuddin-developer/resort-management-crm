// Crisp Hospitality Vector SVG Icons shared across CRM Rooms, Amenities, Property Studio & Live Preview

export const STANDARD_ICON_SIZE = 28;
export const STANDARD_ICON_STROKE = "#13478a";

export function buildSvgDataUri(
  innerSvg,
  stroke = STANDARD_ICON_STROKE,
  size = STANDARD_ICON_SIZE
) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="10 10 28 28" fill="none" preserveAspectRatio="xMidYMid meet">` +
    `<g stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${innerSvg}</g>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Normalizes any uploaded/pasted SVG string to fit cleanly inside the exact
 * frontend UI icon frame (28x28px, aspect ratio preserved, valid viewBox).
 */
export function normalizeSvgMarkup(rawSvg = "", size = STANDARD_ICON_SIZE) {
  let svg = String(rawSvg || "")
    .replace(/^\uFEFF/, "")
    .replace(/<\?xml[^>]*\?>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();

  const match = svg.match(/<svg\b([^>]*)>/i);
  if (!match) return svg;

  const fullOpen = match[0];
  const attrs = match[1] || "";
  const hasViewBox = /\bviewBox\s*=\s*["']([^"']+)["']/i.test(attrs);
  const wMatch = attrs.match(/\bwidth\s*=\s*["']\s*([0-9.]+)/i);
  const hMatch = attrs.match(/\bheight\s*=\s*["']\s*([0-9.]+)/i);

  let cleanAttrs = attrs.replace(
    /\s+\b(width|height|preserveAspectRatio)\s*=\s*["'][^"']*["']/gi,
    ""
  );
  if (!/\bxmlns\s*=/i.test(cleanAttrs)) {
    cleanAttrs += ' xmlns="http://www.w3.org/2000/svg"';
  }
  if (!hasViewBox) {
    const vw = wMatch && Number(wMatch[1]) > 0 ? Number(wMatch[1]) : size;
    const vh = hMatch && Number(hMatch[1]) > 0 ? Number(hMatch[1]) : size;
    cleanAttrs += ` viewBox="0 0 ${vw} ${vh}"`;
  }
  cleanAttrs += ` width="${size}" height="${size}" preserveAspectRatio="xMidYMid meet"`;

  svg = svg.replace(fullOpen, `<svg${cleanAttrs}>`);
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function isLegacyBoxedSvgUri(uri = "") {
  if (!String(uri).startsWith("data:image/svg+xml")) return false;
  try {
    const decoded = decodeURIComponent(String(uri));
    return /<rect\b[^>]*rx\s*=\s*["']12["']/i.test(decoded);
  } catch {
    return false;
  }
}

export function detectPresetKeyFromUri(uri = "", fallbackName = "") {
  const s = String(uri || "");
  if (s.startsWith("data:image/svg+xml")) {
    try {
      const decoded = decodeURIComponent(s);
      const hit = HOSPITALITY_SVG_ICONS.find((i) =>
        decoded.includes(i.paths.slice(0, 26))
      );
      if (hit) return hit.key;
    } catch {
      // fall through
    }
  }
  const n = String(fallbackName || "").toLowerCase();
  const byName = HOSPITALITY_SVG_ICONS.find((i) =>
    i.keywords.split(" ").some((kw) => n.includes(kw))
  );
  return byName ? byName.key : null;
}

export const SVG_COLOR_THEMES = [
  { key: "navy", label: "Royal Navy", stroke: "#13478a", bg: "#e8f1fd" },
  { key: "ocean", label: "Ocean Blue", stroke: "#0369a1", bg: "#e0f2fe" },
  { key: "forest", label: "Forest Green", stroke: "#15803d", bg: "#dcfce7" },
  { key: "amber", label: "Warm Amber", stroke: "#b45309", bg: "#fef3c7" },
  { key: "terracotta", label: "Terracotta", stroke: "#c2410c", bg: "#ffedd5" },
  { key: "plum", label: "Plum Indigo", stroke: "#5b21b6", bg: "#ede9fe" },
  { key: "rose", label: "Rose Tint", stroke: "#be185d", bg: "#fce7f3" },
  { key: "slate", label: "Slate Ink", stroke: "#1e293b", bg: "#f1f5f9" },
];

export const HOSPITALITY_SVG_ICONS = [
  {
    key: "pool",
    label: "Private Pool",
    keywords: "pool swim water terrace deck",
    theme: "navy",
    paths: '<path d="M12 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0"/><path d="M12 27c2-2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0"/><path d="M12 34c2-2 4-2 6 0s4 2 6 0 4-2 6 0 4 2 6 0"/><path d="M17 20v-6a3 3 0 0 1 3-3h1"/><path d="M29 20v-6a3 3 0 0 1 3-3h1"/>',
  },
  {
    key: "ocean",
    label: "Ocean / Lake View",
    keywords: "ocean sea sunset lakefront river horizon view",
    theme: "ocean",
    paths: '<circle cx="24" cy="19" r="5"/><path d="M13 24h22"/><path d="M12 30c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0 4 1.8 6 0"/><path d="M14 35c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/>',
  },
  {
    key: "chef",
    label: "Chef / Dining",
    keywords: "chef dining restaurant kitchen food meal dinner",
    theme: "amber",
    paths: '<path d="M15 30h18"/><path d="M17 30a7 7 0 0 1 14 0"/><path d="M24 23v-2"/><circle cx="24" cy="19" r="1.5"/><path d="M13 34h22"/>',
  },
  {
    key: "spa",
    label: "Spa & Wellness",
    keywords: "spa wellness ayurveda lotus calm yoga sauna massage",
    theme: "forest",
    paths: '<path d="M24 14c3 4 4 8 4 12a4 4 0 0 1-8 0c0-4 1-8 4-12z"/><path d="M20 26c-4-1-7-4-8-8 4 0 7 2 8 6"/><path d="M28 26c4-1 7-4 8-8-4 0-7 2-8 6"/><path d="M15 34h18"/>',
  },
  {
    key: "bonfire",
    label: "Bonfire & Lawns",
    keywords: "bonfire firepit fireplace lawn outdoor warm camp",
    theme: "terracotta",
    paths: '<path d="M24 13c3.5 3.5 6 7 6 10.5a6 6 0 1 1-12 0c0-2.3 1-4.5 2.5-6.5.5 1.8 1.8 2.8 3.2 3.2-.6-2.5-.2-5 .3-7.2z"/><path d="M16 34l16-3"/><path d="M16 31l16 3"/>',
  },
  {
    key: "wifi",
    label: "High-Speed Wi-Fi",
    keywords: "wifi internet fibre network wireless remote work",
    theme: "plum",
    paths: '<path d="M12 20a18 18 0 0 1 24 0"/><path d="M16 25a12 12 0 0 1 16 0"/><path d="M20 30a6 6 0 0 1 8 0"/><circle cx="24" cy="34" r="1.4" fill="#13478a"/>',
  },
  {
    key: "breakfast",
    label: "Breakfast & Café",
    keywords: "breakfast coffee tea cafe morning dining buffet",
    theme: "rose",
    paths: '<path d="M14 22h14v8a7 7 0 0 1-14 0v-8z"/><path d="M28 24h3a3 3 0 0 1 0 6h-3"/><path d="M18 15v3"/><path d="M23 14v4"/><path d="M13 36h18"/>',
  },
  {
    key: "parking",
    label: "Valet & Parking",
    keywords: "parking valet car driveway garage arrival",
    theme: "slate",
    paths: '<rect x="14" y="13" width="20" height="22" rx="4"/><path d="M21 30V18h4.5a3.8 3.8 0 0 1 0 7.6H21"/>',
  },
  {
    key: "ac",
    label: "Air Conditioning",
    keywords: "ac air conditioning cool climate snowflake heating",
    theme: "ocean",
    paths: '<path d="M24 13v22"/><path d="M13 24h22"/><path d="M16.5 16.5l15 15"/><path d="M31.5 16.5l-15 15"/>',
  },
  {
    key: "concierge",
    label: "Concierge Bell",
    keywords: "concierge service room butler 24 hour bell desk",
    theme: "navy",
    paths: '<path d="M14 31h20"/><path d="M16 31a8 8 0 0 1 16 0"/><path d="M24 23v-3"/><path d="M21 20h6"/><path d="M12 35h24"/>',
  },
  {
    key: "bedroom",
    label: "King Bedroom",
    keywords: "bed bedroom suite room sleep king queen linen",
    theme: "navy",
    paths: '<path d="M12 28h24v6H12z"/><path d="M14 28v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M16 24h6v4h-6z"/><path d="M26 24h6v4h-6z"/><path d="M14 34v3"/><path d="M34 34v3"/>',
  },
  {
    key: "villa",
    label: "Villa / Estate",
    keywords: "home villa residence suites cottage heritage palace",
    theme: "amber",
    paths: '<path d="M12 23l12-10 12 10"/><path d="M15 21v14h18V21"/><path d="M21 35v-8h6v8"/>',
  },
  {
    key: "garden",
    label: "Garden & Lawn",
    keywords: "lawn garden leaf forest nature park estate courtyard",
    theme: "forest",
    paths: '<path d="M24 35V22"/><path d="M24 22c0-7 6-10 11-9 1 5-2 11-9 11"/><path d="M24 27c0-6-5-9-10-8-1 5 2 9 8 9"/><path d="M15 35h18"/>',
  },
  {
    key: "family",
    label: "Family & Group Stays",
    keywords: "family group friends guests capacity kids event reunion",
    theme: "plum",
    paths: '<circle cx="19" cy="19" r="3.5"/><circle cx="30" cy="20" r="3"/><path d="M13 33a6 6 0 0 1 12 0"/><path d="M25 33a5 5 0 0 1 10 0"/>',
  },
  {
    key: "tub",
    label: "Soaking Tub & Bath",
    keywords: "washroom bath bathtub shower jacuzzi toiletries",
    theme: "ocean",
    paths: '<path d="M12 25h24v3a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7v-3z"/><path d="M16 25v-8a3 3 0 0 1 6 0"/><path d="M17 35v2"/><path d="M31 35v2"/>',
  },
  {
    key: "mountain",
    label: "Mountain & Valley",
    keywords: "mountain hill trek trails view ridge cedar forest",
    theme: "forest",
    paths: '<path d="M11 33l9-14 6 8 4-5 7 11H11z"/><circle cx="33" cy="16" r="2.5"/>',
  },
  {
    key: "transfer",
    label: "Airport / Transfer",
    keywords: "transfer shuttle car pickup drop travel cab transit",
    theme: "slate",
    paths: '<rect x="13" y="21" width="22" height="10" rx="3"/><path d="M16 21l3-6h10l3 6"/><circle cx="18" cy="31" r="2"/><circle cx="30" cy="31" r="2"/>',
  },
  {
    key: "event",
    label: "Banquet & Events",
    keywords: "event wedding banquet hall conference retreat stage",
    theme: "rose",
    paths: '<rect x="14" y="16" width="20" height="18" rx="3"/><path d="M14 22h20"/><path d="M20 13v5"/><path d="M28 13v5"/><path d="M20 28h8"/>',
  },
  {
    key: "gym",
    label: "Fitness & Gym",
    keywords: "gym fitness workout dumbbell health",
    theme: "slate",
    paths: '<path d="M15 24h18"/><path d="M12 20v8"/><path d="M15 18v12"/><path d="M33 18v12"/><path d="M36 20v8"/>',
  },
  {
    key: "security",
    label: "24/7 Security",
    keywords: "security gated safe lock guard privacy",
    theme: "navy",
    paths: '<path d="M24 13l10 4v7c0 6-4.2 10.6-10 12-5.8-1.4-10-6-10-12v-7l10-4z"/><path d="M20 24l3 3 5-5"/>',
  },
  {
    key: "compass",
    label: "Transit / Compass",
    keywords: "transit arrival jetty station airport ferry direction compass pier",
    theme: "navy",
    paths: '<circle cx="24" cy="24" r="11"/><polygon points="28.5,19.5 25.5,25.5 19.5,28.5 22.5,22.5"/>',
  },
  {
    key: "beach",
    label: "Beach / Coastal",
    keywords: "beach coastal umbrella coast shore sand sea island",
    theme: "ocean",
    paths: '<path d="M13 24a11 11 0 0 1 22 0H13z"/><path d="M24 24l3 10"/><path d="M12 34c3-2 6-2 9 0s6 2 9 0 4-2 6 0"/>',
  },
  {
    key: "landmark",
    label: "Landmark / Fort",
    keywords: "landmark fort palace temple heritage famous monument cave falls",
    theme: "amber",
    paths: '<path d="M12 20l12-7 12 7H12z"/><path d="M16 20v11"/><path d="M24 20v11"/><path d="M32 20v11"/><path d="M13 31h22"/><path d="M12 35h24"/>',
  },
  {
    key: "market",
    label: "Market / Shopping",
    keywords: "market bazaar shopping spice artisan mall store bag",
    theme: "rose",
    paths: '<path d="M15 20h18l-1.5 14a2 2 0 0 1-2 1.8h-11a2 2 0 0 1-2-1.8L15 20z"/><path d="M19 20v-3a5 5 0 0 1 10 0v3"/>',
  },
  {
    key: "projector",
    label: "Projector & Screen",
    keywords: "projector screen display av presentation tv monitor",
    theme: "navy",
    paths: '<rect x="11" y="15" width="26" height="15" rx="2"/><path d="M15 23h6"/><path d="M24 30v5"/><path d="M19 35h10"/><circle cx="31" cy="22.5" r="2.2"/>',
  },
  {
    key: "chair",
    label: "Chairs & Seating",
    keywords: "chair seating lounge sofa sit armchair",
    theme: "navy",
    paths: '<path d="M17 15h14v11H17z"/><path d="M14 26h20v4H14z"/><path d="M17 30v5"/><path d="M31 30v5"/>',
  },
  {
    key: "table",
    label: "Tables & Desks",
    keywords: "table desk boardroom round cluster workstation",
    theme: "amber",
    paths: '<path d="M11 21h26v3H11z"/><path d="M15 24v11"/><path d="M33 24v11"/><path d="M19 16h10"/>',
  },
  {
    key: "mic",
    label: "Mic & Sound System",
    keywords: "mic microphone audio sound speaker pa dj",
    theme: "plum",
    paths: '<rect x="20" y="13" width="8" height="13" rx="4"/><path d="M16 23a8 8 0 0 0 16 0"/><path d="M24 31v4"/><path d="M19 35h10"/>',
  },
  {
    key: "whiteboard",
    label: "Whiteboard & Flipchart",
    keywords: "whiteboard flipchart easel board marker notes",
    theme: "slate",
    paths: '<rect x="12" y="14" width="24" height="16" rx="2"/><path d="M16 20h10"/><path d="M16 24h14"/><path d="M18 30l-3 6"/><path d="M30 30l3 6"/>',
  },
  {
    key: "stage",
    label: "Stage & Podium",
    keywords: "stage mandap podium platform lighting concert",
    theme: "rose",
    paths: '<path d="M11 29h26v6H11z"/><path d="M14 29v-5l4-3h12l4 3v5"/><path d="M24 14v5"/><path d="M19 15l2 4"/><path d="M29 15l-2 4"/>',
  },
];

const ICONIFY_ID_PATTERN = /^[a-z0-9-]+:[a-z0-9-]+$/i;

export function getPresetIconUri(key, customStroke = null) {
  const raw = String(key || "").trim();
  if (ICONIFY_ID_PATTERN.test(raw)) {
    const [prefix, name] = raw.split(":");
    const strokeHex = encodeURIComponent(
      customStroke && String(customStroke).startsWith("#")
        ? customStroke
        : STANDARD_ICON_STROKE
    );
    return `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(
      name
    )}.svg?color=${strokeHex}&width=${STANDARD_ICON_SIZE}&height=${STANDARD_ICON_SIZE}`;
  }
  const icon = HOSPITALITY_SVG_ICONS.find((i) => i.key === raw) || HOSPITALITY_SVG_ICONS[0];
  return buildSvgDataUri(icon.paths, customStroke || STANDARD_ICON_STROKE, STANDARD_ICON_SIZE);
}

export function matchAmenityIconUri(name = "") {
  const n = String(name).toLowerCase();
  const match = HOSPITALITY_SVG_ICONS.find((i) =>
    i.keywords.split(" ").some((kw) => n.includes(kw))
  );
  return getPresetIconUri(match ? match.key : "concierge");
}

export const BHK_TYPE_OPTIONS = [
  { value: "Studio", label: "Studio / 1 Room" },
  { value: "1 BHK", label: "1 BHK" },
  { value: "2 BHK", label: "2 BHK" },
  { value: "3 BHK", label: "3 BHK" },
  { value: "4 BHK", label: "4 BHK" },
  { value: "5+ BHK", label: "5+ BHK Villa" },
];

export const HIGHLIGHT_ICON_OPTIONS = [
  { value: "villa", label: "Suites & Villa" },
  { value: "bedroom", label: "King Bedrooms" },
  { value: "family", label: "Family & Groups" },
  { value: "garden", label: "Lawns & Nature" },
  { value: "ocean", label: "Coastal & Waterfront" },
  { value: "mountain", label: "Mountain & Trails" },
  { value: "pool", label: "Private Pool" },
  { value: "spa", label: "Spa & Wellness" },
  { value: "chef", label: "Chef & Dining" },
  { value: "bonfire", label: "Bonfire & Lawns" },
  { value: "concierge", label: "24/7 Concierge" },
  { value: "transfer", label: "Airport & Transfers" },
  { value: "event", label: "Events & Celebrations" },
  { value: "wifi", label: "High-Speed Wi-Fi" },
  { value: "breakfast", label: "Breakfast & Café" },
  { value: "parking", label: "Valet & Parking" },
  { value: "ac", label: "Air Conditioning" },
  { value: "tub", label: "Soaking Tub & Bath" },
  { value: "gym", label: "Fitness & Gym" },
  { value: "security", label: "24/7 Security" },
];

export function guessHighlightIcon(label = "") {
  const l = String(label).toLowerCase().trim();
  if (!l) return "villa";
  if (l.includes("pool") || l.includes("swim")) return "pool";
  if (l.includes("chef") || l.includes("dining") || l.includes("cuisine") || l.includes("kitchen")) return "chef";
  if (l.includes("breakfast") || l.includes("coffee") || l.includes("tea") || l.includes("cafe")) return "breakfast";
  if (l.includes("concierge") || l.includes("butler")) return "concierge";
  if (l.includes("transfer") || l.includes("shuttle") || l.includes("pickup") || l.includes("airport") || l.includes("transit")) return "transfer";
  if (l.includes("bedroom") || l.includes("king") || l.includes("sleep")) return "bedroom";
  if (l.includes("family") || l.includes("group")) return "family";
  if (l.includes("lawn") || l.includes("garden") || l.includes("forest") || /\bnature\b/.test(l) || l.includes("estate") || l.includes("deck")) return "garden";
  if (l.includes("ocean") || l.includes("beach") || l.includes("lake") || l.includes("coastal") || /\bsea\b/.test(l) || l.includes("backwater")) return "ocean";
  if (l.includes("mountain") || l.includes("trail") || l.includes("ridge") || /\bhill/.test(l) || l.includes("alpine")) return "mountain";
  if (/\bspa\b/.test(l) || l.includes("wellness") || l.includes("yoga") || l.includes("ayurved")) return "spa";
  if (l.includes("bonfire") || l.includes("firepit") || l.includes("fireplace")) return "bonfire";
  if (l.includes("projector") || l.includes("display") || l.includes("screen") || /\bav\b/.test(l)) return "projector";
  if (l.includes("whiteboard") || l.includes("flipchart") || l.includes("easel")) return "whiteboard";
  if (l.includes("mic") || l.includes("sound") || l.includes("audio") || l.includes("speaker")) return "mic";
  if (l.includes("stage") || l.includes("mandap") || l.includes("podium")) return "stage";
  if (l.includes("chair") || l.includes("seating") || l.includes("lounge")) return "chair";
  if (l.includes("table") || l.includes("desk")) return "table";
  if (l.includes("banquet") || l.includes("event") || l.includes("wedding") || l.includes("celebration")) return "event";
  if (l.includes("wi-fi") || l.includes("wifi") || l.includes("internet")) return "wifi";
  if (l.includes("parking") || l.includes("valet")) return "parking";
  if (/\bair\b/.test(l) || l.includes("climate") || l.includes("cooled")) return "ac";
  if (l.includes("bath") || l.includes("tub") || l.includes("jacuzzi")) return "tub";
  if (/\bgym\b/.test(l) || l.includes("fitness")) return "gym";
  if (l.includes("security") || l.includes("guarded") || l.includes("gated")) return "security";
  if (l.includes("villa") || l.includes("suite") || l.includes("unit") || l.includes("stay")) return "villa";
  return "villa";
}

export function normalizeHighlightRow(item) {
  if (item && typeof item === "object" && (item.label || item.title)) {
    const label = String(item.label || item.title).trim();
    const icon = item.icon || guessHighlightIcon(label);
    const iconUrl = String(item.iconUrl || item.image || "").trim();
    return iconUrl ? { label, icon, iconUrl } : { label, icon };
  }
  const str = String(item || "").trim();
  return { label: str, icon: guessHighlightIcon(str) };
}

export function getHighlightIconSrc(item) {
  if (item && typeof item === "object" && item.iconUrl) {
    return item.iconUrl;
  }
  const label = typeof item === "object" ? item?.label : String(item || "");
  const key = (typeof item === "object" && item?.icon) || guessHighlightIcon(label);
  return getPresetIconUri(key);
}

export function guessAttractionIconKey(category = "", name = "") {
  const txt = `${category} ${name}`.toLowerCase();
  if (
    txt.includes("jetty") ||
    txt.includes("ferry") ||
    txt.includes("airport") ||
    txt.includes("station") ||
    txt.includes("transit") ||
    txt.includes("arrival") ||
    txt.includes("pier")
  ) {
    return "compass";
  }
  if (
    txt.includes("beach") ||
    txt.includes("coastal") ||
    txt.includes("resort") ||
    txt.includes("lake") ||
    txt.includes("sanctuary") ||
    txt.includes("backwater")
  ) {
    return "beach";
  }
  if (
    txt.includes("market") ||
    txt.includes("spice") ||
    txt.includes("bazaar") ||
    txt.includes("shop") ||
    txt.includes("mall")
  ) {
    return "market";
  }
  if (
    txt.includes("restaurant") ||
    txt.includes("dining") ||
    txt.includes("kitchen") ||
    txt.includes("cafe") ||
    txt.includes("food")
  ) {
    return "chef";
  }
  if (
    txt.includes("fort") ||
    txt.includes("palace") ||
    txt.includes("temple") ||
    txt.includes("cave") ||
    txt.includes("haveli") ||
    txt.includes("famous") ||
    txt.includes("landmark")
  ) {
    return "landmark";
  }
  return "compass";
}

export function getAttractionIconSrc(item) {
  if (item && typeof item === "object") {
    const rawUrl = String(item.icon_url || item.iconUrl || "").trim();
    if (rawUrl) return rawUrl;
    const key = String(item.icon || "").trim() || guessAttractionIconKey(item.category, item.name);
    return getPresetIconUri(key);
  }
  return getPresetIconUri("compass");
}

export const BED_TYPE_OPTIONS = [
  { label: "King Bed", value: "King Bed" },
  { label: "Queen Bed", value: "Queen Bed" },
  { label: "Twin Beds", value: "Twin Beds" },
  { label: "Double Bed", value: "Double Bed" },
  { label: "Single Bed", value: "Single Bed" },
  { label: "King + Sofa Bed", value: "King + Sofa Bed" },
  { label: "Multiple Beds", value: "Multiple Beds" },
];
