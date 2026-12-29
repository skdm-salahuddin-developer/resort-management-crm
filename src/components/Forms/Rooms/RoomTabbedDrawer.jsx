import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Popconfirm,
  Select,
  Spin,
  Switch,
  Tabs,
  Tag,
  message,
} from "antd";
import TextArea from "antd/es/input/TextArea";
import {
  FaArrowDown,
  FaArrowUp,
  FaBed,
  FaCheck,
  FaEdit,
  FaGripVertical,
  FaImages,
  FaPlus,
  FaStar,
  FaTags,
  FaTrash,
  FaUpload,
  FaUtensils,
} from "react-icons/fa";
import { FiChevronRight } from "react-icons/fi";
import { MdMeetingRoom } from "react-icons/md";
import { del, get, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import { useDrawerContext } from "../../../context/DrawerControlContext";
import RoomDrawerFoodsTab from "./RoomDrawerFoodsTab";
import RoomDrawerPlansTab from "./RoomDrawerPlansTab";
import HouseRulesFacilitiesTab from "../../../pages/PropertyShowcase/tabs/HouseRulesFacilitiesTab";
import {
  FittedIcon,
  FlatPresetIcon,
} from "../../../pages/PropertyShowcase/components/IconGridPicker";
import FacilityCategoryModal from "../../../pages/PropertyShowcase/modals/FacilityCategoryModal";
import {
  guessFacilityIconKey,
  normalizeGroupEntry,
  normalizePopularEntry,
} from "../../../pages/PropertyShowcase/components/rulesConstants";
import {
  BED_TYPE_OPTIONS,
  BHK_TYPE_OPTIONS,
  getHighlightIconSrc,
  getPresetIconUri,
  guessHighlightIcon,
  isLegacyBoxedSvgUri,
  matchAmenityIconUri,
  normalizeHighlightRow,
} from "../../../utils/amenityIcons";
import fallbackResortImg from "../../../assets/6321602.jpg";

const DEFAULT_GALLERY_CATEGORIES = [
  "Exterior",
  "Interior & Rooms",
  "Pool & Outdoor",
  "Washroom",
  "Banquet & Lawn",
];

export default function RoomTabbedDrawer({ initialRoom = null }) {
  const { closedDrawer } = useDrawerContext();
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [roomId, setRoomId] = useState(initialRoom?.id ? Number(initialRoom.id) : null);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(false);

  // Per-tab save states
  const [savingOverview, setSavingOverview] = useState(false);
  const [savingImages, setSavingImages] = useState(false);
  const [savingAmenities, setSavingAmenities] = useState(false);
  const [savingUnits, setSavingUnits] = useState(false);

  // Master dropdown options
  const [categories, setCategories] = useState([]);
  const [priceRules, setPriceRules] = useState([]);
  const [amenitiesMaster, setAmenitiesMaster] = useState([]);
  const [parentStays, setParentStays] = useState([]);

  // Tab 1: Overview & Pricing
  const [roomName, setRoomName] = useState("");
  const [parentRoomId, setParentRoomId] = useState(
    initialRoom?.parent_room_id
      ? Number(initialRoom.parent_room_id)
      : initialRoom?.presetParentId
      ? Number(initialRoom.presetParentId)
      : null
  );
  const [typeId, setTypeId] = useState(null);
  const [priceId, setPriceId] = useState(null);
  const [badge, setBadge] = useState("LUXURY STAY");
  const [theme, setTheme] = useState("Beach & Coastal");
  const [headline, setHeadline] = useState("");
  const [description, setDescription] = useState("");
  const [overviewSecondary, setOverviewSecondary] = useState("");
  const [city, setCity] = useState("Goa");
  const [stateName, setStateName] = useState("Goa");
  const [address, setAddress] = useState("");
  const [adultSpace, setAdultSpace] = useState(2);
  const [maxAdultsPerRoom, setMaxAdultsPerRoom] = useState(3);
  const [allowChildren, setAllowChildren] = useState(true);
  const [childSpace, setChildSpace] = useState(1);
  const [maxChildrenPerRoom, setMaxChildrenPerRoom] = useState(1);
  const [maxGuestsPerRoom, setMaxGuestsPerRoom] = useState(3);
  const [allowExtraRoom, setAllowExtraRoom] = useState(true);
  const [extraRoomPrice, setExtraRoomPrice] = useState("");
  const [areaSqft, setAreaSqft] = useState(1250);
  const [bhkType, setBhkType] = useState("1 BHK");
  const [bedType, setBedType] = useState("King Bed");
  const [tagsList, setTagsList] = useState([]);

  // Tab 2: Images (Serial & Category Wise)
  const [galleryCategories, setGalleryCategories] = useState(DEFAULT_GALLERY_CATEGORIES);
  const [imagesList, setImagesList] = useState([]);
  const [photoCatFilter, setPhotoCatFilter] = useState("All Photos");
  const [uploadCategory, setUploadCategory] = useState("Exterior");
  const [pendingPrimaryFile, setPendingPrimaryFile] = useState(null);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [draggedImgId, setDraggedImgId] = useState(null);
  const [draggedPendingIdx, setDraggedPendingIdx] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);
  const primaryInputRef = useRef(null);
  const secondaryInputRef = useRef(null);

  const readFilePreview = (file) =>
    new Promise((resolve) => {
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : URL.createObjectURL(file));
        reader.onerror = () => resolve(URL.createObjectURL(file));
        reader.readAsDataURL(file);
      } catch {
        resolve(URL.createObjectURL(file));
      }
    });

  // Tab 3: Amenities & Highlights
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([]);
  const [highlightsMaster, setHighlightsMaster] = useState([]);
  const [highlights, setHighlights] = useState([]);

  // Room Facility Categories ("Other facilities" popup matching live website UI)
  const [facilityPopular, setFacilityPopular] = useState([]);
  const [facilityGroups, setFacilityGroups] = useState([]);
  const [facilitiesInherited, setFacilitiesInherited] = useState(false);
  const [savingFacilities, setSavingFacilities] = useState(false);
  const [facModalOpen, setFacModalOpen] = useState(false);
  const [editingFacIdx, setEditingFacIdx] = useState(null);
  const [facForm, setFacForm] = useState({ title: "", icon: "tub", items: [] });
  const [newFacItemText, setNewFacItemText] = useState("");

  // Tab 4: Selected Add-ons & Services for this Property
  const [selectedFoodIds, setSelectedFoodIds] = useState([]);
  const [addonsConfigured, setAddonsConfigured] = useState(false);

  // Tab 5: Cleanliness & Units
  const [units, setUnits] = useState([{ room_no: "101", room_clean_status: "clean" }]);

  useEffect(() => {
    setRoomId(initialRoom?.id ? Number(initialRoom.id) : null);
    setParentRoomId(
      initialRoom?.parent_room_id
        ? Number(initialRoom.parent_room_id)
        : initialRoom?.presetParentId
        ? Number(initialRoom.presetParentId)
        : null
    );
    setActiveTab("overview");
  }, [initialRoom?.id, initialRoom?.parent_room_id, initialRoom?.presetParentId]);

  const isChildRoom = Boolean(
    parentRoomId || initialRoom?.parent_room_id || initialRoom?.presetParentId
  );

  useEffect(() => {
    if (
      isChildRoom &&
      ["foods", "cleanliness", "facilities", "plans"].includes(activeTab)
    ) {
      setActiveTab("overview");
    }
  }, [isChildRoom, activeTab]);

  const loadMasterLists = async () => {
    if (!profile?.account_id) return;
    const header = { Authorization: "Bearer " + access_token };
    try {
      const [catResp, priceResp, amResp, metaResp, imgCatResp] = await Promise.all([
        get(`/room-other-detail/categorie/${profile.account_id}/0/50`, header),
        get(`/room-other-detail/price/${profile.account_id}/0/50`, header),
        get("/aminities-detail", header),
        get(`/property-meta/${profile.account_id}`, header),
        get(
          `/account-images/${profile.account_id}/0/1${initialRoom?.id ? `?room_id=${initialRoom.id}` : ""}`,
          header
        ),
      ]);
      const cats = Array.isArray(catResp?.data) ? catResp.data : [];
      const prs = Array.isArray(priceResp?.data) ? priceResp.data : [];
      const ams = Array.isArray(amResp?.data) ? amResp.data : [];
      const rawMasterHls = Array.isArray(metaResp?.data?.master_highlights)
        ? metaResp.data.master_highlights
        : [];
      const metaProps = Array.isArray(metaResp?.data?.properties)
        ? metaResp.data.properties
        : [];
      setParentStays(metaProps.filter((p) => !p.parent_room_id));
      setCategories(cats);
      setPriceRules(prs);
      setAmenitiesMaster(ams);
      setHighlightsMaster(rawMasterHls.map(normalizeHighlightRow).filter((h) => h.label));
      if (Array.isArray(imgCatResp?.gallery_categories) && imgCatResp.gallery_categories.length > 0) {
        setGalleryCategories(imgCatResp.gallery_categories);
        setUploadCategory((prev) =>
          imgCatResp.gallery_categories.includes(prev) ? prev : imgCatResp.gallery_categories[0]
        );
      }
      if (!initialRoom?.id && cats.length && !typeId) {
        setTypeId(
          initialRoom?.room_villa_type_id
            ? Number(initialRoom.room_villa_type_id)
            : Number(cats[0].id)
        );
      }
      if (!initialRoom?.id && prs.length && !priceId) setPriceId(prs[0].id);
    } catch (err) {
      console.error(err);
    }
  };

  const loadRoomImages = async (targetRoomId) => {
    if (!targetRoomId || !profile?.account_id) {
      setImagesList([]);
      return;
    }
    try {
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get(
        `/account-images/${profile.account_id}/0/100?room_id=${targetRoomId}`,
        header
      );
      if (Array.isArray(resp?.data)) {
        setImagesList(resp.data);
      }
      if (Array.isArray(resp?.gallery_categories) && resp.gallery_categories.length > 0) {
        setGalleryCategories(resp.gallery_categories);
        setUploadCategory((prev) =>
          resp.gallery_categories.includes(prev) ? prev : resp.gallery_categories[0]
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const hydrateRoom = async (targetRoomId) => {
    if (!targetRoomId) {
      setRoomName("");
      setParentRoomId(initialRoom?.presetParentId ? Number(initialRoom.presetParentId) : null);
      if (initialRoom?.room_villa_type_id) {
        setTypeId(Number(initialRoom.room_villa_type_id));
      }
      setBadge("LUXURY STAY");
      setTheme("Beach & Coastal");
      setHeadline("");
      setDescription("");
      setOverviewSecondary("");
      setCity(initialRoom?.city || "Goa");
      setStateName(initialRoom?.state || "Goa");
      setAddress(initialRoom?.room_villa_address || "");
      setAdultSpace(2);
      setMaxAdultsPerRoom(3);
      setAllowChildren(true);
      setChildSpace(1);
      setMaxChildrenPerRoom(1);
      setMaxGuestsPerRoom(3);
      setAllowExtraRoom(true);
      setExtraRoomPrice("");
      setAreaSqft(1250);
      setBhkType("1 BHK");
      setBedType("King Bed");
      setTagsList([]);
      setSelectedAmenityIds([]);
      setHighlights([]);
      setFacilityPopular([]);
      setFacilityGroups([]);
      setFacilitiesInherited(false);
      setUnits([{ room_no: "101", room_clean_status: "clean" }]);
      setImagesList([]);
      setPendingPrimaryFile(null);
      setPendingFiles([]);
      setSelectedFoodIds([]);
      setAddonsConfigured(false);
      return;
    }

    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get(`/rooms-single/${targetRoomId}`, header);
      const r = resp?.data;
      if (r) {
        setRoomName(r.room_villa_name || "");
        setParentRoomId(r.parent_room_id ? Number(r.parent_room_id) : null);
        setTypeId(r.room_villa_type_id ? Number(r.room_villa_type_id) : null);
        setPriceId(r.room_villa_price_id ? Number(r.room_villa_price_id) : null);
        setBadge(r.badge || r.typeName || "RESORT");
        setTheme(r.theme || "Beach & Coastal");
        setHeadline(r.headline || "");
        setDescription(r.room_villa_description || "");
        setOverviewSecondary(r.overview_secondary || "");
        setCity(r.city || "");
        setStateName(r.state || "");
        setAddress(r.room_villa_address || "");
        setAdultSpace(Number(r.adult_space ?? 2));
        setMaxAdultsPerRoom(
          r.max_adults_per_room !== null && r.max_adults_per_room !== undefined
            ? Number(r.max_adults_per_room)
            : Math.max(Number(r.adult_space ?? 2), 3)
        );
        const loadedChildSpace = Number(r.child_space ?? 0);
        const loadedMaxChildren =
          r.max_children_per_room !== null && r.max_children_per_room !== undefined
            ? Number(r.max_children_per_room)
            : loadedChildSpace;
        setChildSpace(loadedChildSpace);
        setMaxChildrenPerRoom(loadedMaxChildren);
        setAllowChildren(loadedMaxChildren > 0);
        setMaxGuestsPerRoom(
          r.max_guests_per_room !== null && r.max_guests_per_room !== undefined
            ? Number(r.max_guests_per_room)
            : Math.max(Number(r.adult_space ?? 2) + Number(r.child_space ?? 0), 3)
        );
        setAllowExtraRoom(r.allow_extra_room !== 0 && r.allow_extra_room !== false);
        setExtraRoomPrice(
          r.extra_room_price !== null && r.extra_room_price !== undefined
            ? String(r.extra_room_price)
            : ""
        );
        setAreaSqft(r.area_sqft ? Number(r.area_sqft) : "");
        setBhkType(r.bhk_type || "1 BHK");
        setBedType(r.bed_type || "");
        setTagsList(Array.isArray(r.tags) ? r.tags : []);
        setSelectedAmenityIds(
          Array.isArray(r.aminities)
            ? r.aminities.map((a) => Number(a.aminties_id || a.id)).filter(Boolean)
            : []
        );
        setHighlights(
          Array.isArray(r.highlights)
            ? r.highlights.map(normalizeHighlightRow).filter((h) => h.label)
            : []
        );
        try {
          const ownMeta = await get(
            `/property-meta/${profile.account_id}?room_id=${targetRoomId}`,
            header
          );
          const ownFac = ownMeta?.data?.account?.facilities;
          const ownPop = Array.isArray(ownFac?.popular)
            ? ownFac.popular.map(normalizePopularEntry).filter(Boolean)
            : [];
          const ownGroups = Array.isArray(ownFac?.groups)
            ? ownFac.groups.map(normalizeGroupEntry).filter(Boolean)
            : [];

          if (ownGroups.length > 0 || ownPop.length > 0) {
            setFacilityPopular(ownPop);
            setFacilityGroups(ownGroups);
            setFacilitiesInherited(false);
          } else if (r.parent_room_id) {
            const parentMeta = await get(
              `/property-meta/${profile.account_id}?room_id=${r.parent_room_id}`,
              header
            );
            const pFac = parentMeta?.data?.account?.facilities;
            setFacilityPopular(
              Array.isArray(pFac?.popular)
                ? pFac.popular.map(normalizePopularEntry).filter(Boolean)
                : []
            );
            setFacilityGroups(
              Array.isArray(pFac?.groups)
                ? pFac.groups.map(normalizeGroupEntry).filter(Boolean)
                : []
            );
            setFacilitiesInherited(
              Array.isArray(pFac?.groups) && pFac.groups.length > 0
            );
          } else {
            setFacilityPopular([]);
            setFacilityGroups([]);
            setFacilitiesInherited(false);
          }
        } catch {
          setFacilityPopular([]);
          setFacilityGroups([]);
          setFacilitiesInherited(false);
        }
        setAddonsConfigured(Boolean(r.addons_configured));
        setSelectedFoodIds(
          Array.isArray(r.foods)
            ? r.foods.map((f) => Number(f.food_id || f.id)).filter(Boolean)
            : []
        );
        setUnits(
          Array.isArray(r.rooms) && r.rooms.length > 0
            ? r.rooms.map((u) => ({
                room_no: u.room_no || "",
                room_clean_status: u.room_clean_status || "clean",
              }))
            : [{ room_no: "101", room_clean_status: "clean" }]
        );
        if (Array.isArray(r.images)) {
          setImagesList(r.images);
        }
      }
      await loadRoomImages(targetRoomId);
    } catch (err) {
      console.error(err);
      message.error("Could not load room details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterLists();
    hydrateRoom(roomId);
    // eslint-disable-next-line
  }, [roomId, profile?.account_id]);

  const activeCategory = useMemo(
    () => categories.find((c) => Number(c.id) === Number(typeId)),
    [categories, typeId]
  );

  const activePriceRule = useMemo(
    () => priceRules.find((p) => Number(p.id) === Number(priceId)),
    [priceRules, priceId]
  );

  const occupancyError = useMemo(() => {
    const incA = Number(adultSpace);
    const maxA = Number(maxAdultsPerRoom);
    const incC = allowChildren ? Number(childSpace) : 0;
    const maxC = allowChildren ? Number(maxChildrenPerRoom) : 0;
    const maxG = Number(maxGuestsPerRoom);

    if (!Number.isFinite(incA) || incA < 1) return "Included Adults must be at least 1.";
    if (!Number.isFinite(maxA) || maxA < 1) return "Max Adults / Room must be at least 1.";
    if (incA > maxA) return "Included Adults cannot exceed Max Adults / Room.";
    if (allowChildren) {
      if (!Number.isFinite(maxC) || maxC < 1) {
        return "Max Children / Room must be at least 1 when Allow Children is on.";
      }
      if (!Number.isFinite(incC) || incC < 0) return "Included Children cannot be negative.";
      if (incC > maxC) return "Included Children cannot exceed Max Children / Room.";
    }
    if (!Number.isFinite(maxG) || maxG < 1) return "Max Total Guests / Room must be at least 1.";
    if (maxG < maxA) return "Max Total Guests / Room must be at least Max Adults / Room.";
    if (maxG < incA + incC) {
      return "Max Total Guests / Room cannot be less than Included Adults + Included Children.";
    }
    if (maxG > maxA + maxC) {
      return "Max Total Guests / Room cannot exceed Max Adults + Max Children.";
    }
    return "";
  }, [adultSpace, maxAdultsPerRoom, allowChildren, childSpace, maxChildrenPerRoom, maxGuestsPerRoom]);

  // ================= Tab 1 Save =================
  const handleSaveOverview = async () => {
    if (!roomName.trim()) {
      message.warning("Please enter Room Name");
      return;
    }
    if (!typeId || !priceId) {
      message.warning("Please choose a Category and Price Rule");
      return;
    }
    if (occupancyError) {
      message.error(occupancyError);
      return;
    }
    try {
      setSavingOverview(true);
      const fd = new FormData();
      if (roomId) {
        fd.append("id", String(roomId));
        fd.append("_method", "put");
      }
      fd.append("room_villa_name", roomName.trim());
      fd.append("parent_room_id", parentRoomId ? String(parentRoomId) : "");
      fd.append("room_villa_type_id", String(typeId));
      fd.append("room_villa_price_id", String(priceId));
      fd.append("badge", badge.trim() || activeCategory?.name || "RESORT");
      fd.append("theme", theme);
      fd.append("headline", headline.trim());
      fd.append("room_villa_description", description.trim());
      fd.append("overview_secondary", overviewSecondary.trim());
      fd.append("city", city.trim());
      fd.append("state", stateName.trim());
      fd.append("room_villa_address", address.trim());
      const safeMaxChildren = allowChildren ? Math.max(0, Number(maxChildrenPerRoom || 0)) : 0;
      const safeIncChildren = allowChildren ? Math.min(safeMaxChildren, Math.max(0, Number(childSpace || 0))) : 0;
      fd.append("adult_space", String(Math.max(1, adultSpace || 1)));
      fd.append("max_adults_per_room", String(Math.max(1, maxAdultsPerRoom || adultSpace || 1)));
      fd.append("child_space", String(safeIncChildren));
      fd.append("max_children_per_room", String(safeMaxChildren));
      fd.append("max_guests_per_room", String(Math.max(1, maxGuestsPerRoom || maxAdultsPerRoom || 1)));
      fd.append("allow_extra_room", allowExtraRoom ? "1" : "0");
      if (allowExtraRoom && extraRoomPrice !== "" && extraRoomPrice !== null && extraRoomPrice !== undefined) {
        fd.append("extra_room_price", String(extraRoomPrice));
      }
      if (areaSqft !== "" && areaSqft !== null && areaSqft !== undefined) {
        fd.append("area_sqft", String(areaSqft));
      }
      if (bhkType) {
        fd.append("bhk_type", bhkType);
      }
      if (bedType) {
        fd.append("bed_type", bedType);
      }
      fd.append("priority", String(Math.max(1, units.length)));
      fd.append("account_id", String(profile.account_id));
      fd.append("tags", JSON.stringify(tagsList));
      fd.append(
        "highlights",
        JSON.stringify(
          highlights
            .filter((h) => h.label && h.label.trim())
            .map((h) => {
              const entry = {
                label: h.label.trim(),
                icon: h.icon || guessHighlightIcon(h.label),
              };
              if (h.iconUrl) entry.iconUrl = h.iconUrl;
              return entry;
            })
        )
      );
      fd.append("rooms", JSON.stringify(units.filter((u) => u.room_no.trim())));
      selectedAmenityIds.forEach((amId) => fd.append("aminities[]", String(amId)));

      const header = { Authorization: "Bearer " + access_token };
      if (roomId) {
        await post("/room-detail-update", fd, header);
        message.success("Overview & pricing saved");
      } else {
        const resp = await post("/rooms-detail", fd, header);
        if (resp?.id) {
          const createdId = Number(resp.id);
          await uploadQueuedFilesForRoom(createdId, header);
          setRoomId(createdId);
          message.success("Room created");
        }
      }
    } catch (err) {
      console.error(err);
      message.error(err?.data?.message || "Could not save overview");
    } finally {
      setSavingOverview(false);
    }
  };

  // ================= Tab 2 Save (Primary Full-Width + Draggable Secondary Serial Images) =================
  const primaryImg = useMemo(
    () => imagesList.find((img) => Boolean(img.is_primary)) || imagesList[0] || null,
    [imagesList]
  );

  const secondaryImages = useMemo(
    () => (primaryImg ? imagesList.filter((img) => img.id !== primaryImg.id) : []),
    [imagesList, primaryImg]
  );

  const showPrimarySection =
    Boolean(pendingPrimaryFile) ||
    photoCatFilter === "All Photos" ||
    (primaryImg && (primaryImg.category || "Exterior") === photoCatFilter);

  const visibleSecondaryImages = useMemo(() => {
    if (photoCatFilter === "All Photos") return secondaryImages;
    return secondaryImages.filter((img) => (img.category || "Exterior") === photoCatFilter);
  }, [secondaryImages, photoCatFilter]);

  const rebuildNormalizedImages = (nextPrimary, nextSecondaryList) => {
    const ordered = [];
    if (nextPrimary) {
      ordered.push({ ...nextPrimary, is_primary: 1, sort_order: 1 });
    }
    nextSecondaryList.forEach((item, idx) => {
      ordered.push({ ...item, is_primary: 0, sort_order: idx + 2 });
    });
    return ordered;
  };

  const moveSecondarySerial = (imgId, dir) => {
    setImagesList((prev) => {
      const currPrimary = prev.find((i) => Boolean(i.is_primary)) || prev[0] || null;
      const currSec = currPrimary ? prev.filter((i) => i.id !== currPrimary.id) : [...prev];
      const idx = currSec.findIndex((i) => i.id === imgId);
      const swapIdx = idx + dir;
      if (idx === -1 || swapIdx < 0 || swapIdx >= currSec.length) return prev;
      const copy = [...currSec];
      const [moved] = copy.splice(idx, 1);
      copy.splice(swapIdx, 0, moved);
      return rebuildNormalizedImages(currPrimary, copy);
    });
  };

  const handleSetPrimaryLocal = (imgId) => {
    setPendingPrimaryFile(null);
    setImagesList((prev) => {
      const target = prev.find((i) => i.id === imgId);
      if (!target) return prev;
      const others = prev.filter((i) => i.id !== imgId);
      return rebuildNormalizedImages(target, others);
    });
  };

  const handleDropSecondaryOnSecondary = (targetImgId) => {
    if (!draggedImgId || draggedImgId === targetImgId) {
      setDraggedImgId(null);
      setDragOverTarget(null);
      return;
    }
    setImagesList((prev) => {
      const currPrimary = prev.find((i) => Boolean(i.is_primary)) || prev[0] || null;
      const currSec = currPrimary ? prev.filter((i) => i.id !== currPrimary.id) : [...prev];
      const fromIdx = currSec.findIndex((i) => i.id === draggedImgId);
      const toIdx = currSec.findIndex((i) => i.id === targetImgId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const copy = [...currSec];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return rebuildNormalizedImages(currPrimary, copy);
    });
    setDraggedImgId(null);
    setDragOverTarget(null);
  };

  const handleDropPendingOnPending = (targetIdx) => {
    if (draggedPendingIdx === null || draggedPendingIdx === targetIdx) {
      setDraggedPendingIdx(null);
      setDragOverTarget(null);
      return;
    }
    setPendingFiles((prev) => {
      if (
        draggedPendingIdx < 0 ||
        draggedPendingIdx >= prev.length ||
        targetIdx < 0 ||
        targetIdx >= prev.length
      ) {
        return prev;
      }
      const copy = [...prev];
      const [moved] = copy.splice(draggedPendingIdx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
    setDraggedPendingIdx(null);
    setDragOverTarget(null);
  };

  const handleDeleteExistingImage = async (imgId) => {
    try {
      await del(`/delete-image/${imgId}`, { Authorization: "Bearer " + access_token });
      setImagesList((prev) => {
        const remaining = prev.filter((img) => img.id !== imgId);
        if (!remaining.length) return [];
        const nextPrimary = remaining.find((i) => Boolean(i.is_primary)) || remaining[0];
        const nextSec = remaining.filter((i) => i.id !== nextPrimary.id);
        return rebuildNormalizedImages(nextPrimary, nextSec);
      });
      message.success("Photo deleted");
    } catch {
      message.error("Could not remove photo");
    }
  };

  const uploadQueuedFilesForRoom = async (targetRoomId, header) => {
    if (pendingPrimaryFile) {
      const pfd = new FormData();
      pfd.append("images[]", pendingPrimaryFile.file);
      pfd.append("account_id", String(profile.account_id));
      pfd.append("room_id", String(targetRoomId));
      pfd.append("category", pendingPrimaryFile.category || "Exterior");
      pfd.append("caption", pendingPrimaryFile.caption || "");
      pfd.append("is_primary", "1");
      await post("/upload-images", pfd, header);
      setPendingPrimaryFile(null);
    }

    if (pendingFiles.length > 0) {
      for (const item of pendingFiles) {
        const fd = new FormData();
        fd.append("images[]", item.file);
        fd.append("account_id", String(profile.account_id));
        fd.append("room_id", String(targetRoomId));
        fd.append("category", item.category || uploadCategory);
        if (item.caption) fd.append("caption", item.caption);
        await post("/upload-images", fd, header);
      }
      setPendingFiles([]);
    }
  };

  const handleSaveImages = async () => {
    if (!roomId) {
      message.warning("Please save Overview & Pricing tab first to create the room.");
      setActiveTab("overview");
      return;
    }
    try {
      setSavingImages(true);
      const header = { Authorization: "Bearer " + access_token };

      // 1. Update serial order, categories, captions, primary cover on existing images
      if (imagesList.length > 0) {
        const orderedItems = pendingPrimaryFile
          ? imagesList.map((img, idx) => ({
              id: img.id,
              sort_order: idx + 2,
              category: img.category || "Exterior",
              images_desc: img.images_desc || "",
              is_primary: false,
            }))
          : rebuildNormalizedImages(primaryImg, secondaryImages).map((img, idx) => ({
              id: img.id,
              sort_order: idx + 1,
              category: img.category || "Exterior",
              images_desc: img.images_desc || "",
              is_primary: idx === 0,
            }));

        await put("/account-images-reorder", { items: orderedItems }, header);
      }

      // 2. Upload any queued Primary / Secondary files
      await uploadQueuedFilesForRoom(roomId, header);

      message.success("Images saved");
      await loadRoomImages(roomId);
    } catch (err) {
      console.error(err);
      message.error("Could not save image changes");
    } finally {
      setSavingImages(false);
    }
  };

  // ================= Tab 3 Save (Amenities & Highlights) =================
  const handleSaveAmenitiesAndHighlights = async () => {
    if (!roomId) {
      message.warning("Please save Overview & Pricing tab first to create the room.");
      setActiveTab("overview");
      return;
    }
    try {
      setSavingAmenities(true);
      const fd = new FormData();
      fd.append("id", String(roomId));
      fd.append("_method", "put");
      fd.append("amenities_only", "1");
      fd.append("room_villa_name", roomName.trim() || "Suite");
      fd.append("room_villa_type_id", String(typeId || 1));
      fd.append("room_villa_price_id", String(priceId || 1));
      fd.append("account_id", String(profile.account_id));
      fd.append(
        "highlights",
        JSON.stringify(
          highlights
            .filter((h) => h.label && h.label.trim())
            .map((h) => {
              const entry = {
                label: h.label.trim(),
                icon: h.icon || guessHighlightIcon(h.label),
              };
              if (h.iconUrl) entry.iconUrl = h.iconUrl;
              return entry;
            })
        )
      );
      selectedAmenityIds.forEach((amId) => fd.append("aminities[]", String(amId)));

      await post("/room-detail-update", fd, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Amenities & highlights saved");
    } catch (err) {
      console.error(err);
      message.error("Could not save amenities & highlights");
    } finally {
      setSavingAmenities(false);
    }
  };

  const persistFacilityGroups = async (nextGroups, msg = "Facility categories saved") => {
    if (!roomId) {
      message.warning("Please save Overview & Pricing tab first to create the room.");
      setActiveTab("overview");
      return;
    }
    try {
      setSavingFacilities(true);
      await put(
        `/property-meta/${profile.account_id}`,
        {
          room_id: roomId,
          facilities: {
            popular: facilityPopular,
            groups: nextGroups,
          },
        },
        { Authorization: "Bearer " + access_token }
      );
      setFacilityGroups(nextGroups);
      setFacilitiesInherited(false);
      message.success(msg);
    } catch {
      message.error("Could not save facility categories");
    } finally {
      setSavingFacilities(false);
    }
  };

  const handleSaveFacilityGroup = async () => {
    const title = facForm.title.trim();
    if (!title) {
      message.warning("Category title is required");
      return;
    }
    const pendingLabel = newFacItemText.trim();
    const rawItems = pendingLabel
      ? [...(facForm.items || []), { label: pendingLabel }]
      : facForm.items || [];
    const items = rawItems
      .map((it) => {
        const lbl = String(it?.label || "").trim();
        if (!lbl) return null;
        const note = it?.note ? String(it.note).trim() : "";
        return note ? { label: lbl, note } : { label: lbl };
      })
      .filter(Boolean);
    const icon = facForm.icon || guessFacilityIconKey(title);
    const nextGroups =
      editingFacIdx !== null
        ? facilityGroups.map((g, i) => (i === editingFacIdx ? { title, icon, items } : g))
        : [...facilityGroups, { title, icon, items }];
    setFacModalOpen(false);
    await persistFacilityGroups(
      nextGroups,
      editingFacIdx !== null ? "Facility category updated" : "Facility category added"
    );
  };

  // ================= Tab 5 Save (Cleanliness & Units) =================
  const handleSaveUnits = async () => {
    if (!roomId) {
      message.warning("Please save Overview & Pricing tab first to create the room.");
      setActiveTab("overview");
      return;
    }
    const cleanUnits = units.filter((u) => u.room_no.trim());
    if (cleanUnits.length === 0) {
      message.warning("Add at least one unit number");
      return;
    }
    try {
      setSavingUnits(true);
      await put(
        `/room-units-sync/${roomId}`,
        { rooms: cleanUnits },
        { Authorization: "Bearer " + access_token }
      );
      message.success("Cleanliness & units saved");
    } catch {
      message.error("Could not save unit statuses");
    } finally {
      setSavingUnits(false);
    }
  };

  const tabItems = [
    {
      key: "overview",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <FaBed size={12} /> Overview &amp; Pricing
        </span>
      ),
      children: (
        <div className="cnr-dash-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13.5 }}>
              Room &amp; Pricing Details
            </div>
            <Button
              type="primary"
              loading={savingOverview}
              icon={<FaCheck size={11} />}
              onClick={handleSaveOverview}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Save Overview &amp; Pricing
            </Button>
          </div>

          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Room Name *</label>
              <Input
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g., One-Bedroom Apartment"
              />
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Category *</label>
              <Select
                value={typeId}
                onChange={setTypeId}
                style={{ width: "100%" }}
                options={categories.map((c) => ({ label: c.name, value: Number(c.id) }))}
              />
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Parent Stay</label>
              <Select
                allowClear
                placeholder="Main Stay"
                value={parentRoomId || undefined}
                onChange={(val) => setParentRoomId(val ? Number(val) : null)}
                style={{ width: "100%" }}
                options={parentStays
                  .filter((p) => Number(p.id) !== Number(roomId))
                  .map((p) => ({
                    label: `${p.name}${p.city ? ` (${p.city})` : ""}`,
                    value: Number(p.id),
                  }))}
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Price Rule *</label>
              <Select
                value={priceId}
                onChange={setPriceId}
                style={{ width: "100%" }}
                options={priceRules.map((p) => ({
                  label: `${p.name}`,
                  value: Number(p.id),
                }))}
              />
            </div>

            {activePriceRule && (
              <div className="col-12 col-md-8 d-flex align-items-end">
                <div className="d-flex flex-wrap gap-3 px-3 py-2 rounded-3 border w-100" style={{ background: "#f8fafc", borderColor: "#e2e8f0", fontSize: 11.5 }}>
                  <span>Standard: <strong style={{ color: "#16284c" }}>₹{Number(activePriceRule.price || 0).toLocaleString("en-IN")} / night</strong></span>
                  <span>Fri–Sun: <strong>₹{Number(activePriceRule.friday_price || activePriceRule.price || 0).toLocaleString("en-IN")}</strong></span>
                  <span>Holiday: <strong>₹{Number(activePriceRule.holiday_price || activePriceRule.price || 0).toLocaleString("en-IN")}</strong></span>
                  <span>Extra Adult / Child: <strong>₹{Number(activePriceRule.exctra_adult_price || 0).toLocaleString("en-IN")} / ₹{Number(activePriceRule.extra_child_price || 0).toLocaleString("en-IN")}</strong></span>
                  <span>Check-in / Out: <strong>{activePriceRule.check_in_time?.slice(0, 5)} – {activePriceRule.check_out_time?.slice(0, 5)}</strong></span>
                </div>
              </div>
            )}

            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Included Adults</label>
              <Input
                type="number"
                min={1}
                max={Math.max(1, maxAdultsPerRoom)}
                value={adultSpace}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value || 1));
                  setAdultSpace(val);
                  if (val > maxAdultsPerRoom) setMaxAdultsPerRoom(val);
                }}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Max Adults / Room</label>
              <Input
                type="number"
                min={1}
                value={maxAdultsPerRoom}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value || 1));
                  setMaxAdultsPerRoom(val);
                  if (adultSpace > val) setAdultSpace(val);
                  const maxC = allowChildren ? maxChildrenPerRoom : 0;
                  if (maxGuestsPerRoom < val) setMaxGuestsPerRoom(val);
                  else if (maxGuestsPerRoom > val + maxC) setMaxGuestsPerRoom(val + maxC);
                }}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Included Children</label>
              <Input
                type="number"
                min={0}
                max={allowChildren ? maxChildrenPerRoom : 0}
                disabled={!allowChildren}
                value={allowChildren ? childSpace : 0}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value || 0));
                  setChildSpace(val);
                  if (val > maxChildrenPerRoom) setMaxChildrenPerRoom(val);
                }}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Max Children / Room</label>
              <Input
                type="number"
                min={allowChildren ? 1 : 0}
                disabled={!allowChildren}
                value={allowChildren ? maxChildrenPerRoom : 0}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value || 0));
                  setMaxChildrenPerRoom(val);
                  if (childSpace > val) setChildSpace(val);
                  if (maxGuestsPerRoom > maxAdultsPerRoom + val) {
                    setMaxGuestsPerRoom(maxAdultsPerRoom + val);
                  }
                }}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Max Total Guests / Room</label>
              <Input
                type="number"
                min={Math.max(1, maxAdultsPerRoom)}
                max={maxAdultsPerRoom + (allowChildren ? maxChildrenPerRoom : 0)}
                value={maxGuestsPerRoom}
                onChange={(e) => setMaxGuestsPerRoom(Number(e.target.value || 1))}
              />
            </div>
            <div className="col-6 col-md-3 d-flex flex-column justify-content-end">
              <div className="d-flex align-items-center justify-content-between px-2 py-1 rounded border" style={{ borderColor: "#dbe2ee", height: 38, fontSize: 12 }}>
                <span style={{ fontWeight: 600, color: "#16284c" }}>Allow Children</span>
                <Switch
                  size="small"
                  checked={allowChildren}
                  onChange={(checked) => {
                    setAllowChildren(checked);
                    if (!checked) {
                      setChildSpace(0);
                      setMaxChildrenPerRoom(0);
                      setMaxGuestsPerRoom(Math.min(maxGuestsPerRoom, maxAdultsPerRoom));
                    } else {
                      const nextMaxC = Math.max(1, maxChildrenPerRoom || 1);
                      setMaxChildrenPerRoom(nextMaxC);
                      if (maxGuestsPerRoom < maxAdultsPerRoom) setMaxGuestsPerRoom(maxAdultsPerRoom);
                    }
                  }}
                />
              </div>
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Extra Room Rate (₹ / night)</label>
              <Input
                type="number"
                min={0}
                disabled={!allowExtraRoom}
                value={allowExtraRoom ? extraRoomPrice : ""}
                onChange={(e) => setExtraRoomPrice(e.target.value)}
                placeholder={allowExtraRoom ? "Blank = base rate" : "Disabled"}
              />
            </div>
            <div className="col-6 col-md-3 d-flex flex-column justify-content-end">
              <div className="d-flex align-items-center justify-content-between px-2 py-1 rounded border" style={{ borderColor: "#dbe2ee", height: 38, fontSize: 12 }}>
                <span style={{ fontWeight: 600, color: "#16284c" }}>Allow Extra Rooms</span>
                <Switch size="small" checked={allowExtraRoom} onChange={setAllowExtraRoom} />
              </div>
            </div>

            <div className="col-12">
              {occupancyError ? (
                <div
                  className="px-3 py-1 rounded"
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    color: "#b91c1c",
                    fontSize: 11.5,
                    fontWeight: 500,
                  }}
                >
                  {occupancyError}
                </div>
              ) : (
                <div style={{ fontSize: 11.5, color: "#475569" }}>
                  Per room: max <strong>{maxGuestsPerRoom}</strong> guests (up to{" "}
                  <strong>{maxAdultsPerRoom}</strong> adults
                  {allowChildren
                    ? `, ${maxChildrenPerRoom} ${maxChildrenPerRoom === 1 ? "child" : "children"}`
                    : ", adults only"}
                  ) &bull; Base rate covers <strong>{adultSpace}</strong>{" "}
                  {adultSpace === 1 ? "adult" : "adults"}
                  {allowChildren && childSpace > 0
                    ? ` + ${childSpace} ${childSpace === 1 ? "child" : "children"}`
                    : ""}
                  {activePriceRule && (
                    <>
                      {" "}
                      &bull; Extra adult ₹{Number(activePriceRule.exctra_adult_price || 0).toLocaleString("en-IN")} / night
                      {allowChildren
                        ? ` • Extra child ₹${Number(activePriceRule.extra_child_price || 0).toLocaleString("en-IN")} / night`
                        : ""}
                    </>
                  )}
                  {allowExtraRoom && (
                    <>
                      {" "}
                      &bull; Extra room ₹
                      {Number(extraRoomPrice || activePriceRule?.price || 0).toLocaleString("en-IN")} / night
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>BHK Type</label>
              <Select
                value={bhkType}
                onChange={setBhkType}
                style={{ width: "100%" }}
                options={BHK_TYPE_OPTIONS}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Area (Sq. Ft.)</label>
              <Input
                type="number"
                min={100}
                step={50}
                value={areaSqft}
                onChange={(e) => setAreaSqft(e.target.value ? Number(e.target.value) : "")}
                placeholder="e.g., 1250"
                addonAfter="sq. ft."
              />
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Bed Type</label>
              <Select
                value={bedType || undefined}
                onChange={setBedType}
                allowClear
                placeholder="Select bed type"
                style={{ width: "100%" }}
                options={BED_TYPE_OPTIONS}
              />
            </div>

            <div className="col-12">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Description (Overview Paragraph 1)</label>
              <TextArea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Primary overview paragraph shown on the room detail page"
              />
            </div>
            <div className="col-12">
              <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>Additional Overview (Paragraph 2)</label>
              <TextArea
                rows={3}
                value={overviewSecondary}
                onChange={(e) => setOverviewSecondary(e.target.value)}
                placeholder="Second overview paragraph shown on the room detail page"
              />
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "images",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <FaImages size={12} /> Images ({imagesList.length})
        </span>
      ),
      children: (
        <div className="cnr-dash-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <div className="d-flex flex-wrap gap-1">
              {["All Photos", ...galleryCategories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cnr-filter-pill ${photoCatFilter === cat ? "active" : ""}`}
                  onClick={() => setPhotoCatFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Button
              type="primary"
              loading={savingImages}
              icon={<FaCheck size={11} />}
              onClick={handleSaveImages}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Save Images &amp; Serial Order
            </Button>
          </div>

          {/* Primary Image — Full-Width Hero Card */}
          {showPrimarySection && (
            <div
              className="mb-3 p-3 rounded-3 bg-white"
              style={{
                border:
                  dragOverTarget === "primary"
                    ? "2px dashed #1d57a8"
                    : "1.5px solid #cbd5e1",
                background: dragOverTarget === "primary" ? "#eff6ff" : "#ffffff",
                transition: "border-color 0.15s ease, background-color 0.15s ease",
              }}
              onDragOver={(e) => {
                if (!draggedImgId) return;
                e.preventDefault();
                setDragOverTarget("primary");
              }}
              onDragLeave={() => {
                if (dragOverTarget === "primary") setDragOverTarget(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedImgId) {
                  handleSetPrimaryLocal(draggedImgId);
                }
                setDraggedImgId(null);
                setDragOverTarget(null);
              }}
            >
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <Tag color="#16284c" style={{ margin: 0, fontWeight: 700, fontSize: 11 }}>
                  Primary Image
                </Tag>
                <div className="d-flex align-items-center gap-2">
                  <input
                    ref={primaryInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      const preview = await readFilePreview(file);
                      setPendingPrimaryFile({
                        file,
                        preview,
                        name: file.name,
                        category: primaryImg?.category || uploadCategory || "Exterior",
                        caption: primaryImg?.images_desc || file.name.replace(/\.[^/.]+$/, ""),
                      });
                    }}
                  />
                  <Button
                    size="small"
                    icon={<FaUpload size={11} />}
                    onClick={() => primaryInputRef.current?.click()}
                  >
                    {primaryImg || pendingPrimaryFile ? "Replace Primary" : "Choose Image"}
                  </Button>
                  {pendingPrimaryFile && (
                    <Button
                      size="small"
                      danger
                      onClick={() => setPendingPrimaryFile(null)}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>

              {pendingPrimaryFile ? (
                <div>
                  <div
                    className="rounded-3 overflow-hidden mb-2"
                    style={{ position: "relative", width: "100%", height: 225, background: "#e2e8f0" }}
                  >
                    <img
                      src={pendingPrimaryFile.preview}
                      alt=""
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </div>
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <Select
                      style={{ width: 220 }}
                      value={pendingPrimaryFile.category}
                      onChange={(val) =>
                        setPendingPrimaryFile((prev) => (prev ? { ...prev, category: val } : prev))
                      }
                      options={galleryCategories.map((c) => ({ label: c, value: c }))}
                    />
                  </div>
                </div>
              ) : primaryImg ? (
                <div>
                  <div
                    className="rounded-3 overflow-hidden mb-2"
                    style={{ position: "relative", width: "100%", height: 225, background: "#e2e8f0" }}
                  >
                    <img
                      src={primaryImg.image || fallbackResortImg}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackResortImg;
                      }}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </div>
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <Select
                      style={{ width: 220 }}
                      value={primaryImg.category || galleryCategories[0] || "Exterior"}
                      onChange={(val) =>
                        setImagesList((prev) =>
                          prev.map((row) => (row.id === primaryImg.id ? { ...row, category: val } : row))
                        )
                      }
                      options={galleryCategories.map((c) => ({ label: c, value: c }))}
                    />
                    <Popconfirm
                      title="Delete primary photo?"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteExistingImage(primaryImg.id)}
                    >
                      <Button danger size="small" icon={<FaTrash size={11} />}>
                        Delete
                      </Button>
                    </Popconfirm>
                  </div>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => primaryInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      primaryInputRef.current?.click();
                    }
                  }}
                  className="rounded-3 d-flex align-items-center justify-content-center py-4 text-center"
                  style={{ border: "1.5px dashed #cbd5e1", background: "#f8fafc", cursor: "pointer" }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: "#475569" }}>
                    <FaUpload size={11} className="me-2" />
                    Choose Primary Image
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Secondary Gallery Upload Bar */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 p-2 rounded-3 border mb-3" style={{ background: "#f8fafc", borderColor: "#e2e8f0" }}>
            <strong style={{ fontSize: 13, color: "#16284c" }}>
              Secondary Images ({visibleSecondaryImages.length + pendingFiles.length})
            </strong>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <Select
                size="small"
                value={uploadCategory}
                onChange={setUploadCategory}
                style={{ width: 165 }}
                options={galleryCategories.map((c) => ({ label: c, value: c }))}
              />
              <input
                ref={secondaryInputRef}
                type="file"
                multiple
                accept="image/*"
                style={{ display: "none" }}
                onChange={async (e) => {
                  const rawFiles = Array.from(e.target.files || []);
                  e.target.value = "";
                  if (!rawFiles.length) return;
                  const picked = await Promise.all(
                    rawFiles.map(async (file) => ({
                      file,
                      preview: await readFilePreview(file),
                      name: file.name,
                      category: uploadCategory,
                      caption: file.name.replace(/\.[^/.]+$/, ""),
                    }))
                  );
                  setPendingFiles((prev) => [...prev, ...picked]);
                }}
              />
              <Button
                size="small"
                icon={<FaUpload size={11} />}
                onClick={() => secondaryInputRef.current?.click()}
              >
                Choose Images
              </Button>
            </div>
          </div>

          {visibleSecondaryImages.length === 0 && pendingFiles.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No secondary images"
            />
          ) : (
            <div className="row g-2">
              {visibleSecondaryImages.map((img) => {
                const secIdx = secondaryImages.findIndex((i) => i.id === img.id);
                const serialNumber = secIdx + 2;
                const isDragging = draggedImgId === img.id;
                const isDropTarget = dragOverTarget === img.id;
                return (
                  <div
                    className="col-12 col-sm-6 col-md-4 col-lg-3"
                    key={img.id}
                    onDragOver={(e) => {
                      if (!draggedImgId || draggedImgId === img.id) return;
                      e.preventDefault();
                      setDragOverTarget(img.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverTarget === img.id) setDragOverTarget(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropSecondaryOnSecondary(img.id);
                    }}
                  >
                    <div
                      className="rounded-3 overflow-hidden bg-white h-100 d-flex flex-column justify-content-between"
                      style={{
                        border: isDropTarget
                          ? "2px dashed #1d57a8"
                          : "1px solid #cbd5e1",
                        opacity: isDragging ? 0.5 : 1,
                        transform: isDropTarget ? "scale(1.01)" : "none",
                        transition: "transform 0.12s ease, border-color 0.12s ease, opacity 0.12s ease",
                      }}
                    >
                      <div
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", String(img.id));
                          setDraggedPendingIdx(null);
                          setDraggedImgId(img.id);
                        }}
                        onDragEnd={() => {
                          setDraggedImgId(null);
                          setDragOverTarget(null);
                        }}
                        style={{
                          position: "relative",
                          height: 122,
                          background: "#e2e8f0",
                          cursor: "grab",
                        }}
                        title="Drag to reorder or drop onto Primary Image above"
                      >
                        <img
                          src={img.image || fallbackResortImg}
                          alt=""
                          draggable={false}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = fallbackResortImg;
                          }}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                        <Tag
                          color="#16284c"
                          style={{ position: "absolute", top: 6, left: 6, margin: 0, fontSize: 10.5, fontWeight: 700 }}
                        >
                          #{serialNumber}
                        </Tag>
                        <span
                          className="d-inline-flex align-items-center gap-1 px-2 py-1 rounded-2"
                          style={{
                            position: "absolute",
                            top: 6,
                            right: 6,
                            background: "rgba(15, 23, 42, 0.72)",
                            color: "#ffffff",
                            fontSize: 10,
                            fontWeight: 600,
                          }}
                        >
                          <FaGripVertical size={9} /> Drag
                        </span>
                      </div>

                      <div className="p-2 d-flex flex-column gap-1.5">
                        <Select
                          size="small"
                          value={img.category || galleryCategories[0] || "Exterior"}
                          onChange={(val) =>
                            setImagesList((prev) =>
                              prev.map((row) => (row.id === img.id ? { ...row, category: val } : row))
                            )
                          }
                          options={galleryCategories.map((c) => ({ label: c, value: c }))}
                        />
                        <div className="d-flex align-items-center justify-content-between pt-1">
                          <div className="d-flex gap-1">
                            <Button
                              size="small"
                              disabled={secIdx <= 0}
                              icon={<FaArrowUp size={10} />}
                              onClick={() => moveSecondarySerial(img.id, -1)}
                              title="Move earlier in serial"
                            />
                            <Button
                              size="small"
                              disabled={secIdx === secondaryImages.length - 1}
                              icon={<FaArrowDown size={10} />}
                              onClick={() => moveSecondarySerial(img.id, 1)}
                              title="Move later in serial"
                            />
                          </div>
                          <div className="d-flex gap-1">
                            <Button
                              size="small"
                              onClick={() => handleSetPrimaryLocal(img.id)}
                            >
                              Make Primary
                            </Button>
                            <Popconfirm
                              title="Delete photo?"
                              okButtonProps={{ danger: true }}
                              onConfirm={() => handleDeleteExistingImage(img.id)}
                            >
                              <Button size="small" danger icon={<FaTrash size={10} />} />
                            </Popconfirm>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {pendingFiles.map((item, idx) => (
                <div
                  className="col-12 col-sm-6 col-md-4 col-lg-3"
                  key={`p-${item.name}-${idx}`}
                  onDragOver={(e) => {
                    if (draggedPendingIdx === null || draggedPendingIdx === idx) return;
                    e.preventDefault();
                    setDragOverTarget(`p-${idx}`);
                  }}
                  onDragLeave={() => {
                    if (dragOverTarget === `p-${idx}`) setDragOverTarget(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropPendingOnPending(idx);
                  }}
                >
                  <div
                    className="rounded-3 overflow-hidden bg-white h-100 d-flex flex-column justify-content-between"
                    style={{
                      border:
                        dragOverTarget === `p-${idx}`
                          ? "2px dashed #1d57a8"
                          : "1.5px solid #93c5fd",
                    }}
                  >
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        setDraggedImgId(null);
                        setDraggedPendingIdx(idx);
                      }}
                      onDragEnd={() => {
                        setDraggedPendingIdx(null);
                        setDragOverTarget(null);
                      }}
                      style={{ position: "relative", height: 122, cursor: "grab" }}
                    >
                      <img
                        src={item.preview}
                        alt=""
                        draggable={false}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                      <Tag
                        color="blue"
                        style={{ position: "absolute", top: 6, left: 6, margin: 0, fontSize: 10 }}
                      >
                        New #{secondaryImages.length + idx + 2}
                      </Tag>
                    </div>
                    <div className="p-2 d-flex align-items-center justify-content-between gap-1">
                      <Select
                        size="small"
                        style={{ flex: 1, minWidth: 0 }}
                        value={item.category || uploadCategory}
                        onChange={(val) =>
                          setPendingFiles((prev) =>
                            prev.map((row, rIdx) => (rIdx === idx ? { ...row, category: val } : row))
                          )
                        }
                        options={galleryCategories.map((c) => ({ label: c, value: c }))}
                      />
                      <Button
                        size="small"
                        danger
                        icon={<FaTrash size={10} />}
                        onClick={() => setPendingFiles((prev) => prev.filter((_, i) => i !== idx))}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "amenities",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <FaStar size={12} /> Amenities &amp; Highlights
        </span>
      ),
      children: (
        <div className="cnr-dash-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <span style={{ fontWeight: 700, color: "#16284c", fontSize: 13.5 }}>
              Amenities ({selectedAmenityIds.length} Selected) &amp; Highlights ({highlights.length} Selected)
            </span>
            <Button
              type="primary"
              loading={savingAmenities}
              icon={<FaCheck size={11} />}
              onClick={handleSaveAmenitiesAndHighlights}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Save Amenities &amp; Highlights
            </Button>
          </div>

          <div className="row g-2 mb-3">
            {amenitiesMaster.map((am) => {
              const active = selectedAmenityIds.includes(Number(am.id));
              const rawIcon = String(am.aminites_image || "").trim();
              const iconSrc =
                rawIcon && !isLegacyBoxedSvgUri(rawIcon)
                  ? rawIcon
                  : matchAmenityIconUri(am.aminities_name);
              return (
                <div className="col-6 col-md-4 col-lg-3" key={am.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedAmenityIds((prev) =>
                        prev.includes(Number(am.id))
                          ? prev.filter((id) => id !== Number(am.id))
                          : [...prev, Number(am.id)]
                      )
                    }
                    className={`cnr-amenity-tile ${active ? "is-active" : ""}`}
                  >
                    <FittedIcon src={iconSrc} size={28} />
                    <div className="min-w-0 flex-grow-1">
                      <div className="text-truncate" style={{ fontWeight: 700, fontSize: 12, color: "#16284c" }}>
                        {am.aminities_name}
                      </div>
                      <div style={{ fontSize: 10.5, color: "#64748b" }}>
                        {active ? "Selected" : "Click to select"}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-top" style={{ borderColor: "#f1f5f9" }}>
            <div className="mb-2">
              <strong style={{ fontSize: 12.5, color: "#16284c" }}>Added Highlights</strong>
            </div>
            {(() => {
              const map = new Map();
              [...highlightsMaster, ...highlights].forEach((hl) => {
                const norm = normalizeHighlightRow(hl);
                if (norm.label) {
                  const k = norm.label.trim().toLowerCase();
                  if (!map.has(k)) map.set(k, norm);
                }
              });
              const options = Array.from(map.values());
              if (options.length === 0) {
                return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No highlights added yet" />;
              }
              return (
                <div className="row g-2">
                  {options.map((hl) => {
                    const keyLower = hl.label.trim().toLowerCase();
                    const active = highlights.some(
                      (cur) => cur.label && cur.label.trim().toLowerCase() === keyLower
                    );
                    const rawHlIcon = getHighlightIconSrc(hl);
                    const hlIconSrc =
                      rawHlIcon && !isLegacyBoxedSvgUri(rawHlIcon)
                        ? rawHlIcon
                        : getPresetIconUri(hl.icon || guessHighlightIcon(hl.label));
                    return (
                      <div className="col-6 col-md-4 col-lg-3" key={keyLower}>
                        <button
                          type="button"
                          onClick={() =>
                            setHighlights((prev) =>
                              active
                                ? prev.filter((cur) => cur.label.trim().toLowerCase() !== keyLower)
                                : [...prev, hl]
                            )
                          }
                          className={`cnr-amenity-tile ${active ? "is-active" : ""}`}
                        >
                          <FittedIcon src={hlIconSrc} size={28} />
                          <div className="min-w-0 flex-grow-1">
                            <div className="text-truncate" style={{ fontWeight: 700, fontSize: 12, color: "#16284c" }}>
                              {hl.label}
                            </div>
                            <div style={{ fontSize: 10.5, color: "#64748b" }}>
                              {active ? "Selected" : "Click to select"}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <div className="pt-3 mt-3 border-top" style={{ borderColor: "#f1f5f9" }}>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
              <div className="d-flex align-items-center flex-wrap gap-2">
                <strong style={{ fontSize: 12.5, color: "#16284c" }}>
                  Other Facilities ({facilityGroups.length} Categories)
                </strong>
                {facilitiesInherited && (
                  <Tag color="blue" style={{ margin: 0, fontSize: 10.5 }}>
                    Showing Parent Stay
                  </Tag>
                )}
              </div>
              <Button
                size="small"
                type="primary"
                icon={<FaPlus size={10} />}
                loading={savingFacilities}
                onClick={() => {
                  setEditingFacIdx(null);
                  setFacForm({ title: "", icon: "tub", items: [] });
                  setNewFacItemText("");
                  setFacModalOpen(true);
                }}
                style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
              >
                Add Category
              </Button>
            </div>

            {facilityGroups.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No facility categories added yet"
              />
            ) : (
              <div className="row g-2">
                {facilityGroups.map((group, gIdx) => (
                  <div className="col-12 col-md-6" key={`${group.title}-${gIdx}`}>
                    <div
                      className="rounded-3 border bg-white p-3 h-100"
                      style={{ borderColor: "#e2e8f0" }}
                    >
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <FlatPresetIcon iconKey={group.icon} size={24} />
                          <span
                            className="text-truncate"
                            style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}
                          >
                            {group.title}
                          </span>
                        </div>
                        <div className="d-flex align-items-center gap-1 flex-shrink-0">
                          <Button
                            size="small"
                            icon={<FaEdit size={11} />}
                            onClick={() => {
                              setEditingFacIdx(gIdx);
                              setFacForm({
                                title: group.title || "",
                                icon: group.icon || guessFacilityIconKey(group.title),
                                items: Array.isArray(group.items)
                                  ? group.items.map((it) => ({ ...it }))
                                  : [],
                              });
                              setNewFacItemText("");
                              setFacModalOpen(true);
                            }}
                          />
                          <Popconfirm
                            title="Delete this category?"
                            okText="Delete"
                            okButtonProps={{ danger: true }}
                            onConfirm={() =>
                              persistFacilityGroups(
                                facilityGroups.filter((_, i) => i !== gIdx),
                                "Facility category deleted"
                              )
                            }
                          >
                            <Button size="small" danger icon={<FaTrash size={11} />} />
                          </Popconfirm>
                        </div>
                      </div>
                      <ul
                        className="m-0 p-0 d-flex flex-column gap-1"
                        style={{ listStyle: "none" }}
                      >
                        {(group.items || []).map((it, iIdx) => (
                          <li
                            key={`${it.label}-${iIdx}`}
                            className="d-flex align-items-start gap-1"
                            style={{ fontSize: 12.5, color: "#334155", lineHeight: 1.35 }}
                          >
                            <FiChevronRight
                              size={13}
                              style={{ color: "#13478a", flexShrink: 0, marginTop: 2 }}
                            />
                            <span>
                              {it.label}
                              {it.note ? (
                                <span style={{ color: "#64748b", fontSize: 11, marginLeft: 4 }}>
                                  ({it.note})
                                </span>
                              ) : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "foods",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <FaUtensils size={12} /> Add-ons &amp; Services ({selectedFoodIds.length})
        </span>
      ),
      children: (
        <RoomDrawerFoodsTab
          roomId={roomId}
          initialFoodIds={selectedFoodIds}
          addonsConfigured={addonsConfigured}
          onSavedFoods={(ids) => {
            setSelectedFoodIds(ids);
            setAddonsConfigured(true);
          }}
        />
      ),
    },
    {
      key: "cleanliness",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <MdMeetingRoom size={13} /> Cleanliness &amp; Units ({units.length})
        </span>
      ),
      children: (
        <div className="cnr-dash-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <strong style={{ fontSize: 13.5, color: "#16284c" }}>
              Physical Room Units &amp; Housekeeping Status
            </strong>
            <div className="d-flex gap-2">
              <Button
                icon={<FaPlus size={10} />}
                onClick={() =>
                  setUnits((prev) => [...prev, { room_no: "", room_clean_status: "clean" }])
                }
              >
                Add Unit
              </Button>
              <Button
                type="primary"
                loading={savingUnits}
                icon={<FaCheck size={11} />}
                onClick={handleSaveUnits}
                style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
              >
                Save Cleanliness &amp; Units
              </Button>
            </div>
          </div>

          <div className="row g-2">
            {units.map((u, idx) => (
              <div className="col-12 col-sm-6 col-md-4" key={idx}>
                <div className="d-flex align-items-center gap-2 p-2 rounded-3 border bg-white" style={{ borderColor: "#e2e8f0" }}>
                  <Input
                    placeholder="Unit # (e.g., 301)"
                    value={u.room_no}
                    onChange={(e) =>
                      setUnits((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, room_no: e.target.value } : row))
                      )
                    }
                  />
                  <Select
                    value={u.room_clean_status}
                    onChange={(val) =>
                      setUnits((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, room_clean_status: val } : row))
                      )
                    }
                    style={{ width: 120 }}
                    options={[
                      { label: "Clean", value: "clean" },
                      { label: "Cleaning", value: "cleaning" },
                      { label: "Unclean", value: "unclean" },
                    ]}
                  />
                  <Button
                    size="small"
                    danger
                    disabled={units.length <= 1}
                    icon={<FaTrash size={11} />}
                    onClick={() => setUnits((prev) => prev.filter((_, i) => i !== idx))}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      key: "facilities",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <FaCheck size={11} /> Facilities &amp; Rules
        </span>
      ),
      children: roomId ? (
        <HouseRulesFacilitiesTab roomId={roomId} />
      ) : (
        <div className="cnr-dash-card py-4">
          <Empty description="Save Overview & Pricing tab first to manage facilities & rules" />
        </div>
      ),
    },
    {
      key: "plans",
      label: (
        <span className="d-inline-flex align-items-center gap-1">
          <FaTags size={12} /> Rate Plans
        </span>
      ),
      children: <RoomDrawerPlansTab roomId={roomId} roomName={roomName} />,
    },
  ];

  const visibleTabItems = isChildRoom
    ? tabItems.filter((t) => ["overview", "images", "amenities"].includes(t.key))
    : tabItems;

  return (
    <div className="cnr-modern-form">
      <Spin spinning={loading}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          className="cnr-room-drawer-tabs"
          items={visibleTabItems}
        />

        <div className="d-flex justify-content-end mt-3 pt-2 border-top" style={{ borderColor: "#e2e8f0" }}>
          <Button onClick={closedDrawer}>Cancel / Close</Button>
        </div>
      </Spin>

      <FacilityCategoryModal
        open={facModalOpen}
        isEditing={editingFacIdx !== null}
        form={facForm}
        onChangeForm={setFacForm}
        newItemText={newFacItemText}
        onChangeNewItemText={setNewFacItemText}
        onAddItem={() => {
          const lbl = newFacItemText.trim();
          if (!lbl) return;
          setFacForm((prev) => ({
            ...prev,
            items: [...(prev.items || []), { label: lbl }],
          }));
          setNewFacItemText("");
        }}
        onUpdateItem={(idx, val) =>
          setFacForm((prev) => ({
            ...prev,
            items: (prev.items || []).map((it, i) =>
              i === idx ? { ...it, label: val } : it
            ),
          }))
        }
        onRemoveItem={(idx) =>
          setFacForm((prev) => ({
            ...prev,
            items: (prev.items || []).filter((_, i) => i !== idx),
          }))
        }
        saving={savingFacilities}
        onCancel={() => setFacModalOpen(false)}
        onSave={handleSaveFacilityGroup}
      />
    </div>
  );
}
