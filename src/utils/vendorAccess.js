export function resolveVendorCategory(profile, liveCategory = null) {
  const raw =
    liveCategory ??
    profile?.account_category ??
    profile?.account?.account_category ??
    "";
  return String(raw || "").trim().toLowerCase();
}

export function getVendorMenuFlags(category = "") {
  const cat = String(category || "").trim().toLowerCase();

  // 1 vendor = 1 primary stay type (Villa OR Rooms); Events & Business are common for all vendors
  if (cat === "villa" || cat === "villas") {
    return {
      category: "villa",
      isVillaOnly: true,
      showRooms: false,
      showVillas: true,
      showEvents: true,
      showBusiness: true,
      useFlatMenu: false,
    };
  }

  if (cat === "hotel" || cat === "hotels") {
    return {
      category: "hotel",
      isVillaOnly: false,
      showRooms: true,
      showVillas: false,
      showEvents: true,
      showBusiness: true,
      useFlatMenu: false,
    };
  }

  if (cat.includes("event") || cat.includes("business")) {
    return {
      category: "event",
      isVillaOnly: false,
      showRooms: false,
      showVillas: false,
      showEvents: true,
      showBusiness: true,
      useFlatMenu: true,
    };
  }

  // Resort (or unset): Rooms + common Events & Business (no Villas)
  return {
    category: cat || "resort",
    isVillaOnly: false,
    showRooms: true,
    showVillas: false,
    showEvents: true,
    showBusiness: true,
    useFlatMenu: false,
  };
}
