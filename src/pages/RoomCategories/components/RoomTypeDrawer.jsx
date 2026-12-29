import React, { useCallback, useEffect, useState } from "react";
import {
  Button,
  Col,
  Drawer,
  Input,
  InputNumber,
  Row,
  Select,
  Spin,
  Switch,
  Tabs,
  message,
} from "antd";
import { FaImages, FaListUl, FaStar, FaTags } from "react-icons/fa";
import { get, post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import { BED_TYPE_OPTIONS, BHK_TYPE_OPTIONS } from "../../../utils/amenityIcons";
import RoomTypeRatePlansSection from "./RoomTypeRatePlansSection";
import RoomTypeAmenitiesSection from "./RoomTypeAmenitiesSection";
import RoomTypePhotosSection from "./RoomTypePhotosSection";

const UNIT_CATEGORY_OPTIONS = [
  { value: 3, label: "Room / Suite" },
  { value: 8, label: "Resort Villa" },
  { value: 1, label: "Resort Stay" },
];

const buildDraft = (room, defaultParentId, defaultUnitTypeId = 3) => ({
  parent_room_id: room?.parent_room_id || room?.parentId || defaultParentId,
  room_villa_type_id: Number(room?.room_villa_type_id || defaultUnitTypeId),
  name: room?.room_villa_name || "",
  bhk_type: room?.bhk_type || (defaultUnitTypeId === 8 ? "2 BHK" : "Studio"),
  bed_type: room?.bed_type || "King Bed",
  area_sqft: Number(room?.area_sqft || (defaultUnitTypeId === 8 ? 1450 : 420)),
  base_price: Number(room?.price || (defaultUnitTypeId === 8 ? 18500 : 8500)),
  units_count: Math.max(
    1,
    Number(room?.units_count || room?.rooms?.length || room?.priority || 2)
  ),
  adult_space: Number(room?.adult_space || 2),
  max_adults_per_room: Number(room?.max_adults_per_room || 3),
  child_space: Number(room?.child_space ?? 0),
  max_children_per_room: Number(room?.max_children_per_room ?? 1),
  status: room?.status !== undefined ? Number(room.status) : 1,
});

export default function RoomTypeDrawer({
  open,
  room = null,
  properties = [],
  defaultUnitTypeId = 3,
  entityLabel = "Room",
  onClose,
  onSaved,
}) {
  const { access_token } = getToken();
  const [activeTab, setActiveTab] = useState("details");
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [draft, setDraft] = useState(() =>
    buildDraft(null, properties[0]?.id, defaultUnitTypeId)
  );
  const [saving, setSaving] = useState(false);
  const [savingAmenities, setSavingAmenities] = useState(false);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [plans, setPlans] = useState([]);
  const [images, setImages] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [allAmenities, setAllAmenities] = useState([]);
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([]);

  const loadRoomDetails = useCallback(
    async (roomId, isExisting = true) => {
      if (!roomId) return;
      try {
        setLoadingMeta(true);
        const res = await get(
          `/room-rate-plans/${roomId}`,
          { Authorization: "Bearer " + access_token },
          { force: true }
        );
        const d = res?.data || {};
        setAllAmenities(Array.isArray(d.all_amenities) ? d.all_amenities : []);
        setCoupons(Array.isArray(d.coupons) ? d.coupons : []);
        if (isExisting) {
          setPlans(Array.isArray(d.rate_plans) ? d.rate_plans : []);
          setImages(Array.isArray(d.images) ? d.images : []);
          if (Array.isArray(d.amenity_ids)) {
            setSelectedAmenityIds(d.amenity_ids.map((id) => Number(id)));
          }
          if (d.room_villa_type_id) {
            setDraft((prev) => ({
              ...prev,
              room_villa_type_id: Number(d.room_villa_type_id),
            }));
          }
        }
      } catch {
        if (isExisting) {
          message.error("Could not load room details");
        }
      } finally {
        setLoadingMeta(false);
      }
    },
    [access_token]
  );

  useEffect(() => {
    if (!open) return;
    setActiveTab("details");
    const initialId = room?.id || null;
    setCurrentRoomId(initialId);
    setDraft(buildDraft(room, properties[0]?.id, defaultUnitTypeId));
    setPlans(Array.isArray(room?.rate_plans) ? room.rate_plans : []);
    setImages(
      Array.isArray(room?.images)
        ? room.images.map((im) => ({
            id: im.id,
            url: im.url || im.image,
            image: im.image || im.url,
            caption: im.images_desc || im.caption || "",
            is_primary: Boolean(im.is_primary),
          }))
        : []
    );
    const seedAmenities = Array.isArray(room?.amenities)
      ? room.amenities.map((a) => Number(a.id)).filter(Boolean)
      : [];
    setSelectedAmenityIds(seedAmenities);

    if (initialId) {
      loadRoomDetails(initialId, true);
    } else if (properties[0]?.id) {
      loadRoomDetails(properties[0].id, false);
    } else {
      setCoupons([]);
      setAllAmenities([]);
    }
  }, [open, room, properties, defaultUnitTypeId, loadRoomDetails]);

  const updateField = (key, val) =>
    setDraft((prev) => ({ ...prev, [key]: val }));

  const handleToggleAmenity = async (amenityId) => {
    const idNum = Number(amenityId);
    const nextIds = selectedAmenityIds.includes(idNum)
      ? selectedAmenityIds.filter((id) => id !== idNum)
      : [...selectedAmenityIds, idNum];
    setSelectedAmenityIds(nextIds);

    if (!currentRoomId) return;

    try {
      setSavingAmenities(true);
      await put(
        `/room-sub-types/${currentRoomId}`,
        { amenity_ids: nextIds },
        { Authorization: "Bearer " + access_token }
      );
      onSaved?.();
    } catch {
      setSelectedAmenityIds(selectedAmenityIds);
      message.error("Could not update amenity selection");
    } finally {
      setSavingAmenities(false);
    }
  };

  const handleSave = async () => {
    if (!draft.parent_room_id) {
      message.warning("Please select a linked property");
      return;
    }
    if (!draft.name?.trim()) {
      message.warning(`Please enter a ${entityLabel} name`);
      return;
    }
    if (!draft.base_price || Number(draft.base_price) < 100) {
      message.warning("Please enter a valid Price / Night (₹100+)");
      return;
    }

    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const payload = {
        parent_room_id: Number(draft.parent_room_id),
        room_villa_type_id: Number(draft.room_villa_type_id || defaultUnitTypeId),
        name: draft.name.trim(),
        bhk_type: draft.bhk_type,
        bed_type: draft.bed_type,
        area_sqft: Number(draft.area_sqft || 0) || null,
        base_price: Number(draft.base_price),
        units_count: Math.max(1, Number(draft.units_count || 1)),
        adult_space: Math.max(1, Number(draft.adult_space || 2)),
        max_adults_per_room: Math.max(
          Number(draft.adult_space || 2),
          Number(draft.max_adults_per_room || 3)
        ),
        child_space: Math.max(0, Number(draft.child_space || 0)),
        max_children_per_room: Math.max(
          Number(draft.child_space || 0),
          Number(draft.max_children_per_room || 0)
        ),
        max_guests_per_room:
          Math.max(Number(draft.adult_space || 2), Number(draft.max_adults_per_room || 3)) +
          Math.max(Number(draft.child_space || 0), Number(draft.max_children_per_room || 0)),
        amenity_ids: selectedAmenityIds,
        status: draft.status ? 1 : 0,
      };

      if (currentRoomId) {
        await put(`/room-sub-types/${currentRoomId}`, payload, header);
        message.success(`${entityLabel} updated`);
        onSaved?.();
      } else {
        const res = await post("/room-sub-types", payload, header);
        const created = res?.data;
        if (created?.id) {
          setCurrentRoomId(created.id);
          await loadRoomDetails(created.id, true);
        }
        message.success(`${entityLabel} created — now you can upload photos and add rate plans`);
        onSaved?.();
      }
    } catch (err) {
      message.error(err?.response?.data?.message || `Could not save ${entityLabel.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="68%"
      destroyOnClose={false}
      title={currentRoomId ? `Edit ${entityLabel} — ${draft.name || entityLabel}` : `Add ${entityLabel}`}
      extra={
        <div className="d-flex align-items-center gap-2">
          <Button onClick={onClose}>Close</Button>
          <Button
            type="primary"
            loading={saving}
            onClick={handleSave}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
            }}
          >
            {currentRoomId ? "Save Changes" : `Create ${entityLabel}`}
          </Button>
        </div>
      }
      styles={{ body: { background: "#f7f8fb", paddingTop: 10 } }}
    >
      <Spin spinning={loadingMeta}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          className="cnr-compact-tabs"
          items={[
            {
              key: "details",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaListUl size={11} /> Details &amp; Pricing
                </span>
              ),
              children: (
                <div className="d-flex flex-column gap-3 pb-4 cnr-modern-form">
                  <div
                    className="bg-white rounded-3 border p-3"
                    style={{ borderColor: "#e8e1d7" }}
                  >
                    <div
                      className="mb-2"
                      style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}
                    >
                      {entityLabel} Details &amp; Pricing
                    </div>

                    <Row gutter={[12, 12]}>
                      <Col xs={24} md={properties.length > 1 ? 10 : 14}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          {entityLabel} Name *
                        </label>
                        <Input
                          placeholder={
                            defaultUnitTypeId === 8
                              ? "e.g. Private Pool Resort Villa"
                              : "e.g. Deluxe Sea-View Room"
                          }
                          value={draft.name}
                          onChange={(e) => updateField("name", e.target.value)}
                        />
                      </Col>

                      <Col xs={12} md={properties.length > 1 ? 7 : 5}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Unit Type
                        </label>
                        <Select
                          className="w-100"
                          value={Number(draft.room_villa_type_id)}
                          onChange={(val) => updateField("room_villa_type_id", Number(val))}
                          options={UNIT_CATEGORY_OPTIONS}
                        />
                      </Col>

                      {properties.length > 1 && (
                        <Col xs={12} md={7}>
                          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                            Property *
                          </label>
                          <Select
                            className="w-100"
                            placeholder="Select property"
                            value={draft.parent_room_id}
                            onChange={(val) => updateField("parent_room_id", val)}
                            showSearch
                            optionFilterProp="label"
                            options={properties.map((p) => ({
                              value: p.id,
                              label: `${p.room_villa_name}${p.city ? ` (${p.city})` : ""}`,
                            }))}
                          />
                        </Col>
                      )}

                      <Col xs={12} md={5}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Price / Night (₹) *
                        </label>
                        <InputNumber
                          className="w-100"
                          min={100}
                          step={100}
                          value={draft.base_price}
                          onChange={(val) => updateField("base_price", Number(val || 0))}
                        />
                      </Col>

                      <Col xs={12} md={6}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Layout / BHK
                        </label>
                        <Select
                          className="w-100"
                          value={draft.bhk_type}
                          onChange={(val) => updateField("bhk_type", val)}
                          options={BHK_TYPE_OPTIONS}
                        />
                      </Col>

                      <Col xs={12} md={6}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Bed Type
                        </label>
                        <Select
                          className="w-100"
                          value={draft.bed_type}
                          onChange={(val) => updateField("bed_type", val)}
                          options={BED_TYPE_OPTIONS}
                        />
                      </Col>

                      <Col xs={12} md={6}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Area (sq. ft.)
                        </label>
                        <InputNumber
                          className="w-100"
                          min={50}
                          value={draft.area_sqft}
                          onChange={(val) => updateField("area_sqft", Number(val || 0))}
                        />
                      </Col>

                      <Col xs={8} md={6}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Max Adults
                        </label>
                        <InputNumber
                          className="w-100"
                          min={1}
                          max={20}
                          value={draft.max_adults_per_room}
                          onChange={(val) => updateField("max_adults_per_room", Number(val || 1))}
                        />
                      </Col>

                      <Col xs={8} md={6}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Max Children
                        </label>
                        <InputNumber
                          className="w-100"
                          min={0}
                          max={10}
                          value={draft.max_children_per_room}
                          onChange={(val) => updateField("max_children_per_room", Number(val || 0))}
                        />
                      </Col>

                      <Col xs={8} md={6}>
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Units Available
                        </label>
                        <InputNumber
                          className="w-100"
                          min={1}
                          max={100}
                          value={draft.units_count}
                          onChange={(val) => updateField("units_count", Number(val || 1))}
                        />
                      </Col>

                      <Col xs={24} md={6} className="d-flex flex-column justify-content-end pb-1">
                        <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                          Active
                        </label>
                        <Switch
                          checked={Boolean(draft.status)}
                          onChange={(checked) => updateField("status", checked ? 1 : 0)}
                          style={{ width: 46 }}
                        />
                      </Col>
                    </Row>
                  </div>
                </div>
              ),
            },
            {
              key: "plans",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaTags size={11} /> Rate Plans ({plans.length})
                </span>
              ),
              children: (
                <div className="pb-4 cnr-modern-form">
                  <RoomTypeRatePlansSection
                    roomId={currentRoomId}
                    roomName={draft.name}
                    basePrice={draft.base_price}
                    plans={plans}
                    coupons={coupons}
                    onReload={async () => {
                      await loadRoomDetails(currentRoomId, true);
                      onSaved?.();
                    }}
                  />
                </div>
              ),
            },
            {
              key: "amenities",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaStar size={11} /> Amenities &amp; Features ({selectedAmenityIds.length})
                </span>
              ),
              children: (
                <div className="pb-4 cnr-modern-form">
                  <RoomTypeAmenitiesSection
                    allAmenities={allAmenities}
                    selectedIds={selectedAmenityIds}
                    saving={savingAmenities}
                    onToggle={handleToggleAmenity}
                  />
                </div>
              ),
            },
            {
              key: "photos",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaImages size={12} /> Photos ({images.length})
                </span>
              ),
              children: (
                <div className="pb-4 cnr-modern-form">
                  <RoomTypePhotosSection
                    roomId={currentRoomId}
                    roomName={draft.name}
                    images={images}
                    onImagesChange={(nextImgs) => {
                      setImages(nextImgs);
                      onSaved?.();
                    }}
                  />
                </div>
              ),
            },
          ]}
        />
      </Spin>
    </Drawer>
  );
}
