import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Popconfirm,
  Select,
  Spin,
  Tag,
  message,
} from "antd";
import TextArea from "antd/es/input/TextArea";
import {
  FaArrowLeft,
  FaBed,
  FaCheck,
  FaMapMarkerAlt,
  FaPlus,
  FaStar,
  FaTags,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { MdMeetingRoom } from "react-icons/md";
import { useNavigate, useParams } from "react-router-dom";
import { del, get, post } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import { useDrawerContext } from "../context/DrawerControlContext";
import {
  getHighlightIconSrc,
  matchAmenityIconUri,
  normalizeHighlightRow,
} from "../utils/amenityIcons";
import fallbackResortImg from "../assets/6321602.jpg";

const PHOTO_CATEGORIES = [
  "Exterior",
  "Interior & Rooms",
  "Pool & Outdoor",
  "Washroom",
  "Banquet & Lawn",
];

const THEME_OPTIONS = [
  "Beach & Coastal",
  "Royal Heritage",
  "Mountain & Forest",
  "Family Retreat",
  "Wellness & Spa",
];

export default function RoomEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { profile } = getProfile();
  const { access_token } = getToken();
  const { drawerData, setDrawerData } = useDrawerContext();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Dropdown master lists
  const [categories, setCategories] = useState([]);
  const [priceRules, setPriceRules] = useState([]);
  const [amenitiesMaster, setAmenitiesMaster] = useState([]);
  const [highlightsMaster, setHighlightsMaster] = useState([]);

  // Room fields
  const [roomName, setRoomName] = useState("");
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
  const [childSpace, setChildSpace] = useState(1);
  const [tagsList, setTagsList] = useState([]);
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([]);
  const [highlights, setHighlights] = useState([]);
  const [units, setUnits] = useState([{ room_no: "101", room_clean_status: "clean" }]);

  // Gallery state
  const [existingImages, setExistingImages] = useState([]);
  const [pendingImages, setPendingImages] = useState([]);

  const loadMasterOptions = async () => {
    if (!profile?.account_id) return;
    const header = { Authorization: "Bearer " + access_token };
    try {
      const [catResp, priceResp, amResp, metaResp] = await Promise.all([
        get(`/room-other-detail/categorie/${profile.account_id}/0/50`, header),
        get(`/room-other-detail/price/${profile.account_id}/0/50`, header),
        get("/aminities-detail", header),
        get(`/property-meta/${profile.account_id}`, header),
      ]);
      const cats = Array.isArray(catResp?.data) ? catResp.data : [];
      const prs = Array.isArray(priceResp?.data) ? priceResp.data : [];
      const ams = Array.isArray(amResp?.data) ? amResp.data : [];
      const rawMasterHls = Array.isArray(metaResp?.data?.master_highlights)
        ? metaResp.data.master_highlights
        : [];
      setCategories(cats);
      setPriceRules(prs);
      setAmenitiesMaster(ams);
      setHighlightsMaster(rawMasterHls.map(normalizeHighlightRow).filter((h) => h.label));
      if (!isEdit && cats.length && !typeId) setTypeId(cats[0].id);
      if (!isEdit && prs.length && !priceId) setPriceId(prs[0].id);
    } catch (err) {
      console.error(err);
    }
  };

  const loadRoomDetail = async () => {
    if (!isEdit || !id) return;
    try {
      setLoading(true);
      const resp = await get(`/rooms-single/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      const r = resp?.data;
      if (!r) {
        message.error("Room not found");
        return;
      }
      setRoomName(r.room_villa_name || "");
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
      setChildSpace(Number(r.child_space ?? 0));
      setTagsList(Array.isArray(r.tags) ? r.tags : []);
      setSelectedAmenityIds(
        Array.isArray(r.aminities)
          ? r.aminities.map((a) => Number(a.aminties_id || a.id)).filter(Boolean)
          : []
      );
      if (Array.isArray(r.highlights) && r.highlights.length > 0) {
        setHighlights(r.highlights.map(normalizeHighlightRow).filter((h) => h.label));
      }
      setUnits(
        Array.isArray(r.rooms) && r.rooms.length > 0
          ? r.rooms.map((u) => ({
              room_no: u.room_no || "",
              room_clean_status: u.room_clean_status || "clean",
            }))
          : [{ room_no: "101", room_clean_status: "clean" }]
      );
      setExistingImages(Array.isArray(r.images) ? r.images : []);
    } catch (err) {
      console.error(err);
      message.error("Could not load room details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterOptions();
    loadRoomDetail();
    // eslint-disable-next-line
  }, [id, profile?.account_id]);

  // Reload categories/price rules when quick drawer closes
  useEffect(() => {
    if (!drawerData.isOpen) {
      loadMasterOptions();
    }
    // eslint-disable-next-line
  }, [drawerData.isOpen]);

  const activeCategory = useMemo(
    () => categories.find((c) => Number(c.id) === Number(typeId)),
    [categories, typeId]
  );

  const activePriceRule = useMemo(
    () => priceRules.find((p) => Number(p.id) === Number(priceId)),
    [priceRules, priceId]
  );

  const activeAmenityObjects = useMemo(
    () => amenitiesMaster.filter((a) => selectedAmenityIds.includes(Number(a.id))),
    [amenitiesMaster, selectedAmenityIds]
  );

  const toggleAmenity = (amId) => {
    const numId = Number(amId);
    setSelectedAmenityIds((prev) =>
      prev.includes(numId) ? prev.filter((v) => v !== numId) : [...prev, numId]
    );
  };

  const handleFilePick = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const added = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      category: "Exterior",
      name: file.name,
    }));
    setPendingImages((prev) => [...prev, ...added]);
    e.target.value = "";
  };

  const handleRemoveExistingImage = async (imgId) => {
    try {
      await del(`/room-image-remove/${imgId}`, {
        Authorization: "Bearer " + access_token,
      });
      setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
      message.success("Photo removed");
    } catch (err) {
      console.error(err);
      message.error("Could not remove photo");
    }
  };

  const handleSave = async () => {
    if (!roomName.trim()) {
      message.warning("Please enter Room Name");
      return;
    }
    if (!typeId || !priceId) {
      message.warning("Please select a Category and Price Rule");
      return;
    }

    try {
      setSaving(true);
      const formData = new FormData();
      if (isEdit) {
        formData.append("id", String(id));
        formData.append("_method", "put");
      }
      formData.append("room_villa_name", roomName.trim());
      formData.append("room_villa_type_id", String(typeId));
      formData.append("room_villa_price_id", String(priceId));
      formData.append("badge", badge.trim() || activeCategory?.name || "LUXURY STAY");
      formData.append("theme", theme);
      formData.append("headline", headline.trim());
      formData.append("room_villa_description", description.trim());
      formData.append("overview_secondary", overviewSecondary.trim());
      formData.append("city", city.trim());
      formData.append("state", stateName.trim());
      formData.append("room_villa_address", address.trim());
      formData.append("adult_space", String(adultSpace || 2));
      formData.append("child_space", String(childSpace || 0));
      formData.append("priority", String(Math.max(1, units.length)));
      formData.append("account_id", String(profile.account_id));
      formData.append("tags", JSON.stringify(tagsList));
      formData.append(
        "highlights",
        JSON.stringify(
          highlights
            .filter((h) => h.label && h.label.trim())
            .map((h) => ({ label: h.label.trim(), icon: h.icon || "villa" }))
        )
      );
      formData.append("rooms", JSON.stringify(units.filter((u) => u.room_no.trim())));

      selectedAmenityIds.forEach((amId) => {
        formData.append("aminities[]", String(amId));
      });

      pendingImages.forEach((item) => {
        formData.append("images[]", item.file);
        formData.append("image_categories[]", item.category || "Exterior");
      });

      const header = { Authorization: "Bearer " + access_token };

      if (isEdit) {
        await post("/room-detail-update", formData, header);
        message.success("Room updated successfully");
        setPendingImages([]);
        await loadRoomDetail();
      } else {
        const resp = await post("/rooms-detail", formData, header);
        message.success("Room added successfully");
        if (resp?.id) {
          navigate(`/rooms/edit/${resp.id}`, { replace: true });
        } else {
          navigate("/rooms");
        }
      }
    } catch (err) {
      console.error(err);
      message.error(err?.data?.message || "Could not save room details");
    } finally {
      setSaving(false);
    }
  };

  const heroPreview =
    existingImages[0]?.image || pendingImages[0]?.preview || fallbackResortImg;
  const nightlyNum = Number(activePriceRule?.price || 12500);

  return (
    <div className="cnr-page cnr-modern-form">
      {/* Top Sticky Action Bar */}
      <div className="cnr-toolbar mb-3">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <Button icon={<FaArrowLeft size={11} />} onClick={() => navigate("/rooms")}>
            Back
          </Button>
          <div className="text-truncate" style={{ fontWeight: 800, color: "#16284c", fontSize: 15 }}>
            {isEdit ? roomName || "Edit Room" : "Add New Room"}
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <Button
            type="primary"
            loading={saving}
            icon={<FaCheck size={11} />}
            onClick={handleSave}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 700, paddingInline: 18 }}
          >
            {isEdit ? "Save Changes" : "Save Room"}
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        <div className="row g-3 align-items-start">
          {/* Left Main Editor Columns */}
          <div className="col-12 col-xl-8 d-flex flex-column gap-3">
            {/* 1. Identity, Category & Location */}
            <div className="cnr-dash-card">
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
                <span className="d-flex align-items-center gap-2" style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}>
                  <FaBed style={{ color: "#1d57a8" }} /> Stay Identity, Category & Location
                </span>
                <Tag color="blue" style={{ margin: 0, fontWeight: 600 }}>
                  {activeCategory?.name || "Select Category"}
                </Tag>
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-7">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Room Name *
                  </label>
                  <Input
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g., Alpine Cedar Chalet Room — Wildflower Spa"
                  />
                </div>
                <div className="col-12 col-md-5">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label m-0" style={{ fontSize: 12, fontWeight: 600 }}>
                      Category *
                    </label>
                  </div>
                  <Select
                    value={typeId}
                    onChange={setTypeId}
                    style={{ width: "100%" }}
                    placeholder="Choose category"
                    options={categories.map((c) => ({
                      value: Number(c.id),
                      label: c.name,
                    }))}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <label className="form-label m-0" style={{ fontSize: 12, fontWeight: 600 }}>
                      Price Rule & Nightly Tier *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setDrawerData({ title: "Price Rules", width: 520, type: "PriceRules", isOpen: true })
                      }
                      style={{ border: "none", background: "transparent", color: "#1d57a8", fontSize: 11, fontWeight: 600, cursor: "pointer" }}
                    >
                      + Configure Rules
                    </button>
                  </div>
                  <Select
                    value={priceId}
                    onChange={setPriceId}
                    style={{ width: "100%" }}
                    placeholder="Select nightly rate rule"
                    options={priceRules.map((p) => ({
                      value: Number(p.id),
                      label: `${p.name} — ₹${Number(p.price || 0).toLocaleString("en-IN")}/night`,
                    }))}
                  />
                </div>

                <div className="col-6 col-md-3">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Adult Capacity
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={adultSpace}
                    onChange={(e) => setAdultSpace(Number(e.target.value || 1))}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Child Capacity
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={childSpace}
                    onChange={(e) => setChildSpace(Number(e.target.value || 0))}
                  />
                </div>

                <div className="col-6 col-md-3">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Display Badge
                  </label>
                  <Input value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="MOUNTAIN VILLA" />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Stay Theme
                  </label>
                  <Select
                    value={theme}
                    onChange={setTheme}
                    style={{ width: "100%" }}
                    options={THEME_OPTIONS.map((t) => ({ label: t, value: t }))}
                  />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    City
                  </label>
                  <Input value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="col-6 col-md-3">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    State
                  </label>
                  <Input value={stateName} onChange={(e) => setStateName(e.target.value)} />
                </div>

                <div className="col-12">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Headline Subtitle (Hero Tagline)
                  </label>
                  <Input
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g., Elevated cedar chalets nestled among misty Himalayan pines"
                  />
                </div>
                <div className="col-12">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Street Address
                  </label>
                  <Input
                    prefix={<FaMapMarkerAlt size={11} style={{ color: "#64748b" }} />}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Overview Paragraph 1
                  </label>
                  <TextArea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                    Overview Paragraph 2
                  </label>
                  <TextArea
                    rows={3}
                    value={overviewSecondary}
                    onChange={(e) => setOverviewSecondary(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* 2. Real-Time Amenities & Place Highlights with SVG Icons */}
            <div className="cnr-dash-card">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
                <span className="d-flex align-items-center gap-2" style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}>
                  <FaStar style={{ color: "#e59819" }} /> Amenities &amp; Highlights
                </span>
              </div>

              <div className="mb-3">
                <div className="mb-2" style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
                  Select Amenities Shown on Check-N-Rest ({selectedAmenityIds.length} active)
                </div>
                <div className="row g-2">
                  {amenitiesMaster.map((am) => {
                    const active = selectedAmenityIds.includes(Number(am.id));
                    const iconSrc = am.aminites_image || matchAmenityIconUri(am.aminities_name);
                    return (
                      <div className="col-12 col-sm-6 col-md-4" key={am.id}>
                        <button
                          type="button"
                          onClick={() => toggleAmenity(am.id)}
                          className={`cnr-amenity-tile ${active ? "is-active" : ""}`}
                        >
                          <img src={iconSrc} alt={am.aminities_name} className="cnr-amenity-svg-badge" />
                          <div className="min-w-0 flex-grow-1">
                            <div className="text-truncate" style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
                              {am.aminities_name}
                            </div>
                            <div className="text-truncate" style={{ fontSize: 10.5, color: "#64748b" }}>
                              {active ? "Visible to guests" : "Click to enable"}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-top" style={{ borderColor: "#f1f5f9" }}>
                <div className="mb-2">
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#16284c" }}>
                    Added Highlights
                  </span>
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
                        return (
                          <div className="col-12 col-sm-6 col-md-4" key={keyLower}>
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
                              <img
                                src={getHighlightIconSrc(hl)}
                                alt={hl.label}
                                className="cnr-amenity-svg-badge"
                              />
                              <div className="min-w-0 flex-grow-1">
                                <div className="text-truncate" style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
                                  {hl.label}
                                </div>
                                <div className="text-truncate" style={{ fontSize: 10.5, color: "#64748b" }}>
                                  {active ? "Visible to guests" : "Click to enable"}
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
                <label className="form-label mb-1 d-flex align-items-center gap-1" style={{ fontSize: 12, fontWeight: 600 }}>
                  <FaTags size={11} style={{ color: "#1d57a8" }} /> Feature Tags (shown under title)
                </label>
                <Select
                  mode="tags"
                  value={tagsList}
                  onChange={(vals) => setTagsList(vals.map((v) => String(v).toUpperCase()))}
                  style={{ width: "100%" }}
                  placeholder="Type a tag and press Enter (e.g., PRIVATE POOL, VALLEY VIEW)"
                />
              </div>
            </div>

            {/* 3. Physical Room Units */}
            <div className="cnr-dash-card">
              <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
                <span className="d-flex align-items-center gap-2" style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}>
                  <MdMeetingRoom style={{ color: "#1d57a8" }} /> Physical Units & Housekeeping ({units.length})
                </span>
                <Button
                  size="small"
                  icon={<FaPlus size={10} />}
                  onClick={() =>
                    setUnits((prev) => [...prev, { room_no: "", room_clean_status: "clean" }])
                  }
                >
                  Add Unit
                </Button>
              </div>
              <div className="row g-2">
                {units.map((u, idx) => (
                  <div className="col-12 col-sm-6" key={idx}>
                    <div className="d-flex align-items-center gap-2 p-2 rounded-3 border bg-white" style={{ borderColor: "#e2e8f0" }}>
                      <Input
                        placeholder="Unit # (e.g. 301)"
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

            {/* 4. Categorized Photos */}
            <div className="cnr-dash-card">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
                <span style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}>
                  Room Gallery & Section Tabs
                </span>
                <label className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2 mb-0" style={{ fontWeight: 600 }}>
                  <FaUpload size={11} /> Upload Photos
                  <input type="file" multiple accept="image/*" onChange={handleFilePick} style={{ display: "none" }} />
                </label>
              </div>

              {existingImages.length === 0 && pendingImages.length === 0 ? (
                <Empty description="Upload photos for Exterior, Interior & Rooms, Pool & Outdoor, Washroom, or Banquet" />
              ) : (
                <div className="row g-2">
                  {existingImages.map((img) => (
                    <div className="col-6 col-md-4 col-lg-3" key={img.id}>
                      <div className="border rounded-3 overflow-hidden bg-white h-100 d-flex flex-column justify-content-between" style={{ borderColor: "#e2e8f0" }}>
                        <img
                          src={img.image || fallbackResortImg}
                          alt={img.images_desc || roomName}
                          style={{ width: "100%", height: 112, objectFit: "cover" }}
                        />
                        <div className="p-2 d-flex align-items-center justify-content-between gap-1">
                          <Tag color="blue" style={{ margin: 0, fontSize: 10 }}>
                            {img.category || "Exterior"}
                          </Tag>
                          <Popconfirm
                            title="Delete photo?"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleRemoveExistingImage(img.id)}
                          >
                            <Button size="small" danger icon={<FaTrash size={10} />} />
                          </Popconfirm>
                        </div>
                      </div>
                    </div>
                  ))}

                  {pendingImages.map((item, idx) => (
                    <div className="col-6 col-md-4 col-lg-3" key={`new-${idx}`}>
                      <div className="border rounded-3 overflow-hidden bg-white h-100 d-flex flex-column justify-content-between" style={{ borderColor: "#93c5fd" }}>
                        <img
                          src={item.preview}
                          alt={item.name}
                          style={{ width: "100%", height: 112, objectFit: "cover" }}
                        />
                        <div className="p-2 d-flex align-items-center justify-content-between gap-1">
                          <Select
                            size="small"
                            value={item.category}
                            onChange={(val) =>
                              setPendingImages((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, category: val } : row))
                              )
                            }
                            style={{ flex: 1 }}
                            options={PHOTO_CATEGORIES.map((c) => ({ label: c, value: c }))}
                          />
                          <Button
                            size="small"
                            danger
                            icon={<FaTrash size={10} />}
                            onClick={() =>
                              setPendingImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Preview */}
          <div className="col-12 col-xl-4">
            <div className="cnr-dash-card" style={{ position: "sticky", top: 10 }}>
              <div className="mb-2">
                <strong style={{ fontSize: 13, color: "#16284c" }}>
                  Room Preview
                </strong>
              </div>

              <div className="rounded-3 overflow-hidden border mb-3" style={{ borderColor: "#e2e8f0" }}>
                <div style={{ position: "relative", height: 165, background: "#0f172a" }}>
                  <img
                    src={heroPreview}
                    alt={roomName}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  <Tag
                    style={{
                      position: "absolute",
                      top: 10,
                      left: 10,
                      margin: 0,
                      background: "#e59819",
                      color: "#fff",
                      border: "none",
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {badge || activeCategory?.name || "STAY"}
                  </Tag>
                  <div
                    style={{
                      position: "absolute",
                      bottom: 10,
                      left: 10,
                      background: "#ffffff",
                      color: "#16284c",
                      borderRadius: 7,
                      padding: "3px 10px",
                      fontWeight: 800,
                      fontSize: 13,
                    }}
                  >
                    ₹{nightlyNum.toLocaleString("en-IN")} / night
                  </div>
                </div>
                <div className="p-3 bg-white">
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>
                    {city || "India"}{stateName ? `, ${stateName}` : ""} &bull; {activeCategory?.name || "Stay"}
                  </div>
                  <div style={{ fontWeight: 700, color: "#16284c", fontSize: 14.5, marginTop: 2 }}>
                    {roomName || "Untitled Room"}
                  </div>
                  {headline && (
                    <div style={{ fontSize: 11.5, color: "#475569", marginTop: 4 }}>
                      {headline}
                    </div>
                  )}
                </div>
              </div>

              {activePriceRule && (
                <div className="p-2 rounded-3 mb-3" style={{ background: "#f8fafc", border: "1px solid #e2e8f0", fontSize: 11.5 }}>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted">Fri–Sun Rate</span>
                    <strong>₹{Number(activePriceRule.friday_price || nightlyNum).toLocaleString("en-IN")}</strong>
                  </div>
                  <div className="d-flex justify-content-between mb-1">
                    <span className="text-muted">Holiday Rate</span>
                    <strong>₹{Number(activePriceRule.holiday_price || nightlyNum).toLocaleString("en-IN")}</strong>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-muted">Extra Adult / Child</span>
                    <strong>
                      ₹{Number(activePriceRule.exctra_adult_price || 2500).toLocaleString("en-IN")} / ₹
                      {Number(activePriceRule.extra_child_price || 1500).toLocaleString("en-IN")}
                    </strong>
                  </div>
                </div>
              )}

              <div className="mb-3">
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "#16284c", marginBottom: 6 }}>
                  Highlights Preview
                </div>
                <div className="d-flex flex-column gap-1">
                  {highlights.filter((h) => h.label.trim()).slice(0, 6).map((hl, idx) => (
                    <div key={idx} className="d-flex align-items-center gap-2">
                      <img
                        src={getHighlightIconSrc(hl)}
                        alt={hl.label}
                        style={{ width: 22, height: 22, borderRadius: 6 }}
                      />
                      <span style={{ fontSize: 12, color: "#1e293b", fontWeight: 500 }}>
                        {hl.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "#16284c", marginBottom: 6 }}>
                  Amenities ({activeAmenityObjects.length})
                </div>
                <div className="d-flex flex-wrap gap-2">
                  {activeAmenityObjects.map((am) => (
                    <span
                      key={am.id}
                      className="d-inline-flex align-items-center gap-1 px-2 py-1 rounded-pill border"
                      style={{ background: "#fff", borderColor: "#e2e8f0", fontSize: 11, fontWeight: 600, color: "#16284c" }}
                    >
                      <img
                        src={am.aminites_image || matchAmenityIconUri(am.aminities_name)}
                        alt={am.aminities_name}
                        style={{ width: 16, height: 16, borderRadius: 4 }}
                      />
                      {am.aminities_name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Spin>
    </div>
  );
}
