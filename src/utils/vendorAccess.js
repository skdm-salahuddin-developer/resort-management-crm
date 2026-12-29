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

  if (cat === "villa" || cat === "villas") {
    return {
      category: "villa",
      isVillaOnly: true,
      showRooms: false,
      showVillas: true,
      showEvents: false,
      showBusiness: false,
      useFlatMenu: true,
    };
  }

  if (cat === "hotel" || cat === "hotels") {
    return {
      category: "hotel",
      isVillaOnly: false,
      showRooms: true,
      showVillas: false,
      showEvents: false,
      showBusiness: false,
      useFlatMenu: true,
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

  // Resort, All, or unset keeps every module available inside the grouped menu
  return {
    category: cat || "all",
    isVillaOnly: false,
    showRooms: true,
    showVillas: true,
    showEvents: true,
    showBusiness: true,
    useFlatMenu: false,
  };
}
