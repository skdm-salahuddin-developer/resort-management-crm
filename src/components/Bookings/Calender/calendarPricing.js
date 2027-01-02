import dayjs from "dayjs";

export function flattenRoomsWithCategories(rawRooms = []) {
  if (!Array.isArray(rawRooms) || !rawRooms.length) return [];
  const seen = new Set();
  const result = [];

  for (const room of rawRooms) {
    if (!room || seen.has(room.id)) continue;
    const children = Array.isArray(room.child_rooms) ? room.child_rooms : [];
    const hasOwnUnits = Array.isArray(room.rooms) && room.rooms.length > 0;
    const parentType = String(room.typeName || "").trim();

    if (children.length === 0 || hasOwnUnits) {
      seen.add(room.id);
      result.push({
        ...room,
        categoryLabel: parentType || "Standard",
        parentName: null,
        isChild: false,
      });
    }

    for (const child of children) {
      if (!child || seen.has(child.id)) continue;
      seen.add(child.id);
      const childType = String(child.typeName || "").trim();
      result.push({
        ...child,
        categoryLabel: childType || parentType || "Room Category",
        parentName: room.room_villa_name || null,
        isChild: true,
      });
    }
  }

  return result;
}

export function getNightRate(room, dateStr, override = null) {
  const base = Number(room?.price || 0);
  const minStay =
    override && Number(override.min_stay || 0) > 1
      ? Number(override.min_stay)
      : 1;

  if (
    override &&
    override.daily_price !== null &&
    override.daily_price !== undefined &&
    Number(override.daily_price) > 0
  ) {
    return { price: Number(override.daily_price), kind: "override", minStay };
  }

  const dow = dayjs(dateStr).day();
  if (dow === 5 && Number(room?.friday_price || 0) > 0) {
    return {
      price: Number(room.friday_price),
      kind: Number(room.friday_price) !== base ? "weekend" : "base",
      minStay,
    };
  }
  if (dow === 6 && Number(room?.saturday_price || 0) > 0) {
    return {
      price: Number(room.saturday_price),
      kind: Number(room.saturday_price) !== base ? "weekend" : "base",
      minStay,
    };
  }
  if (dow === 0 && Number(room?.sunday_price || 0) > 0) {
    return {
      price: Number(room.sunday_price),
      kind: Number(room.sunday_price) !== base ? "weekend" : "base",
      minStay,
    };
  }

  return { price: base, kind: "base", minStay };
}

export function getRateSubtitle(room) {
  const base = Number(room?.price || 0);
  const fri = Number(room?.friday_price || 0);
  const sat = Number(room?.saturday_price || 0);
  const sun = Number(room?.sunday_price || 0);
  const parts = [`Base ₹${base.toLocaleString("en-IN")}`];

  const hasFri = fri > 0 && fri !== base;
  const hasSat = sat > 0 && sat !== base;
  const hasSun = sun > 0 && sun !== base;

  if (hasFri && fri === sat && sat === sun) {
    parts.push(`Wknd ₹${fri.toLocaleString("en-IN")}`);
  } else {
    if (hasFri) parts.push(`Fri ₹${fri.toLocaleString("en-IN")}`);
    if (hasSat) parts.push(`Sat ₹${sat.toLocaleString("en-IN")}`);
    if (hasSun) parts.push(`Sun ₹${sun.toLocaleString("en-IN")}`);
  }

  const units = getRoomUnitsList(room);
  if (units.length > 0) {
    parts.push(`${units.length} ${units.length === 1 ? "unit" : "units"}`);
  }
  return parts.join(" · ");
}

export function getRatePlanNightPrice(baseNightPrice, plan) {
  const base = Number(baseNightPrice || 0);
  const amt = Number(plan?.price_amount || 0);
  if (String(plan?.price_mode || "offset").toLowerCase() === "fixed") {
    return amt;
  }
  return base + amt;
}

export function getActiveRatePlans(room) {
  if (!Array.isArray(room?.rate_plans)) return [];
  return room.rate_plans.filter(
    (p) => p && (p.is_active === true || p.is_active === 1 || p.is_active === undefined)
  );
}

export function bookingCoversDate(booking, dateStr) {
  if (!booking?.from) return false;
  const checkIn = dayjs(booking.from).format("YYYY-MM-DD");
  const checkOut = booking.to ? dayjs(booking.to).format("YYYY-MM-DD") : checkIn;
  if (checkOut > checkIn) {
    return dateStr >= checkIn && dateStr < checkOut;
  }
  return dateStr === checkIn;
}

export function countBookedUnitsOnDate(roomBookings, dateStr) {
  if (!Array.isArray(roomBookings) || !roomBookings.length) return 0;
  return roomBookings.reduce((sum, b) => {
    if (String(b.status || "").toLowerCase() === "cancel") return sum;
    return bookingCoversDate(b, dateStr)
      ? sum + Math.max(1, Number(b.quantity || 1))
      : sum;
  }, 0);
}

export function getRoomUnitsList(room) {
  if (!Array.isArray(room?.rooms)) return [];
  return room.rooms.map((u) => String(u?.room_no || "").trim()).filter(Boolean);
}

export function getRoomBookings(bookingsByRoom, room) {
  const byId = bookingsByRoom.get(String(room.id)) || [];
  const byName = (bookingsByRoom.get(String(room.room_villa_name)) || []).filter(
    (b) => !b.room_id
  );
  return byName.length ? [...byId, ...byName] : byId;
}

export function getUnitBlockCountOnDate(room, roomBookings, unitOverrideMap, dateStr) {
  if (!unitOverrideMap || !room) return 0;
  const units = getRoomUnitsList(room);
  if (!units.length) return 0;
  const bookedUnits = new Set();
  for (const b of roomBookings || []) {
    if (String(b.status || "").toLowerCase() === "cancel") continue;
    if (bookingCoversDate(b, dateStr) && b.room_no) {
      bookedUnits.add(String(b.room_no).trim());
    }
  }
  let blocked = 0;
  for (const u of units) {
    if (bookedUnits.has(u)) continue;
    const ov = unitOverrideMap.get(`${room.id}::${u}::${dateStr}`);
    if (ov && (ov.status === "blocked" || ov.status === "maintenance")) {
      blocked += 1;
    }
  }
  return blocked;
}

export function getOccupancySummary(rooms, bookingsByRoom, overrideMap, dateStr, unitOverrideMap = null) {
  let totalUnits = 0;
  let bookedUnits = 0;
  let blockedUnits = 0;

  for (const room of rooms) {
    const cap = Math.max(1, getRoomUnitsList(room).length || 1);
    totalUnits += cap;
    const ov = overrideMap.get(`${room.id}::${dateStr}`);
    const st = ov?.status || "available";
    if (st === "blocked" || st === "maintenance") {
      blockedUnits += cap;
    } else {
      const rBookings = getRoomBookings(bookingsByRoom, room);
      const bQty = Math.min(cap, countBookedUnitsOnDate(rBookings, dateStr));
      const uBlocked = Math.min(
        Math.max(0, cap - bQty),
        getUnitBlockCountOnDate(room, rBookings, unitOverrideMap, dateStr)
      );
      bookedUnits += bQty;
      blockedUnits += uBlocked;
    }
  }

  const availableUnits = Math.max(0, totalUnits - bookedUnits - blockedUnits);
  const sellable = Math.max(0, totalUnits - blockedUnits);
  const occupancyPct =
    sellable > 0 ? Math.min(100, Math.round((bookedUnits / sellable) * 100)) : 0;

  return { totalUnits, bookedUnits, blockedUnits, availableUnits, occupancyPct };
}

export function buildRoomLanes(roomBookings, calenderList) {
  if (!calenderList.length || !roomBookings.length) return { laneCount: 0, bars: [] };
  const rangeStart = dayjs(calenderList[0]).startOf("day");
  const rangeEnd = dayjs(calenderList[calenderList.length - 1]).startOf("day");

  const segments = [];
  for (const b of roomBookings) {
    if (!b.from) continue;
    const checkIn = dayjs(b.from).startOf("day");
    const rawOut = b.to ? dayjs(b.to).startOf("day") : checkIn;
    const lastNight = rawOut.isAfter(checkIn) ? rawOut.subtract(1, "day") : checkIn;

    if (lastNight.isBefore(rangeStart) || checkIn.isAfter(rangeEnd)) continue;

    const startIdx = Math.max(0, checkIn.diff(rangeStart, "day"));
    const endIdx = Math.min(calenderList.length - 1, lastNight.diff(rangeStart, "day"));
    const totalNights = Math.max(1, rawOut.diff(checkIn, "day"));

    segments.push({
      ...b,
      startIdx,
      endIdx,
      span: endIdx - startIdx + 1,
      totalNights,
      clippedLeft: checkIn.isBefore(rangeStart),
      clippedRight: lastNight.isAfter(rangeEnd),
    });
  }

  segments.sort((a, b) => a.startIdx - b.startIdx || b.span - a.span);

  const laneEnds = [];
  const bars = segments.map((seg) => {
    let laneIdx = laneEnds.findIndex((end) => end < seg.startIdx);
    if (laneIdx === -1) {
      laneIdx = laneEnds.length;
      laneEnds.push(seg.endIdx);
    } else {
      laneEnds[laneIdx] = seg.endIdx;
    }
    return { ...seg, laneIdx };
  });

  return { laneCount: laneEnds.length, bars };
}
