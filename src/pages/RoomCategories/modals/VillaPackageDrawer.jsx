import React, { useEffect, useState } from "react";
import {
  Button,
  Col,
  Drawer,
  Input,
  InputNumber,
  Row,
  Select,
  Switch,
  Tabs,
  Upload,
  message,
} from "antd";
import {
  FaCalendarAlt,
  FaImages,
  FaListUl,
  FaStar,
  FaTags,
  FaUpload,
} from "react-icons/fa";
import { post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import { VILLA_PACKAGE_FILTER_OPTIONS } from "../components/villaShowcaseIcons";
import VillaPackagePlansEditor from "../components/VillaPackagePlansEditor";
import VillaPackageDatesEditor from "../components/VillaPackageDatesEditor";
import VillaPackageSpecsEditor from "../components/VillaPackageSpecsEditor";
import fallbackResortImg from "../../../assets/6321602.jpg";

const DEFAULT_MEAL_PLANS = [
  { key: "villa-only", plan_name: "Villa Only", meal_type: "none", price_mode: "flat", price_amount: 0, cancellation: "free", is_active: true },
  { key: "villa-breakfast", plan_name: "Villa + Breakfast", meal_type: "breakfast", price_mode: "flat", price_amount: 2000, cancellation: "free", is_active: true },
  { key: "villa-all-meals", plan_name: "Villa + All Meals", meal_type: "all_meals", price_mode: "flat", price_amount: 5000, cancellation: "non_refundable", is_active: true },
];

const CATEGORY_OPTIONS = VILLA_PACKAGE_FILTER_OPTIONS.filter(
  (o) => o.value !== "all"
);

export default function VillaPackageDrawer({
  open,
  pkg,
  roomId = null,
  nextSortOrder = 1,
  onClose,
  onSaved,
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [activeTab, setActiveTab] = useState("details");
  const [name, setName] = useState("");
  const [eyebrow, setEyebrow] = useState("");
  const [categoryKey, setCategoryKey] = useState("luxury");
  const [inclusions, setInclusions] = useState("");
  const [areaSqft, setAreaSqft] = useState(null);
  const [maxGuests, setMaxGuests] = useState(null);
  const [bhkType, setBhkType] = useState("");
  const [parkingLabel, setParkingLabel] = useState("Valet Parking");
  const [isNonSmoking, setIsNonSmoking] = useState(true);
  const [basePrice, setBasePrice] = useState(0);
  const [weekendPrice, setWeekendPrice] = useState(null);
  const [holidayPrice, setHolidayPrice] = useState(null);
  const [holidayDates, setHolidayDates] = useState([]);
  const [blockedDates, setBlockedDates] = useState([]);
  const [maxExtraAdults, setMaxExtraAdults] = useState(0);
  const [maxExtraChildren, setMaxExtraChildren] = useState(0);
  const [extraAdultPrice, setExtraAdultPrice] = useState(0);
  const [extraChildPrice, setExtraChildPrice] = useState(0);
  const [childAgeLimit, setChildAgeLimit] = useState(14);
  const [extraMattressPrice, setExtraMattressPrice] = useState(0);
  const [mealPlans, setMealPlans] = useState(DEFAULT_MEAL_PLANS);
  const [imageUrl, setImageUrl] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [features, setFeatures] = useState([{ icon: "pool", label: "" }]);
  const [seatingLayouts, setSeatingLayouts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setActiveTab("details");
    setPendingFile(null);
    if (pkg) {
      setName(pkg.name || "");
      setEyebrow(pkg.eyebrow || "");
      setCategoryKey(pkg.category_key || "luxury");
      setInclusions(pkg.inclusions || "");
      setAreaSqft(pkg.area_sqft ?? null);
      setMaxGuests(pkg.max_guests ?? null);
      setBhkType(pkg.bhk_type || "");
      setParkingLabel(pkg.parking_label || "");
      setIsNonSmoking(pkg.is_non_smoking !== false);
      setBasePrice(Number(pkg.base_price || 0));
      setWeekendPrice(pkg.weekend_price ?? null);
      setHolidayPrice(pkg.holiday_price ?? null);
      setHolidayDates(Array.isArray(pkg.holiday_dates) ? [...pkg.holiday_dates] : []);
      setBlockedDates(Array.isArray(pkg.blocked_dates) ? [...pkg.blocked_dates] : []);
      setMaxExtraAdults(Number(pkg.max_extra_adults || 0));
      setMaxExtraChildren(Number(pkg.max_extra_children || 0));
      setExtraAdultPrice(Number(pkg.extra_adult_price || 0));
      setExtraChildPrice(Number(pkg.extra_child_price || 0));
      setChildAgeLimit(Math.max(5, Math.min(18, Number(pkg.child_age_limit ?? 14))));
      setExtraMattressPrice(Math.max(0, Number(pkg.extra_mattress_price ?? 0)));
      setMealPlans(
        Array.isArray(pkg.meal_plans) && pkg.meal_plans.length > 0
          ? pkg.meal_plans.map((pl) => ({ ...pl }))
          : DEFAULT_MEAL_PLANS.map((pl) => ({ ...pl }))
      );
      setImageUrl(pkg.image || "");
      setSortOrder(Number(pkg.sort_order || 1));
      setIsActive(pkg.is_active !== false);
      setFeatures(
        Array.isArray(pkg.features) && pkg.features.length > 0
          ? pkg.features.map((f) => ({
              icon: f.icon || "home",
              label: f.label || "",
            }))
          : [{ icon: "home", label: "" }]
      );
      setSeatingLayouts(
        Array.isArray(pkg.seating_layouts)
          ? pkg.seating_layouts.map((st) => ({
              label: st.label || "Boardroom",
              count: Number(st.count || 0),
            }))
          : []
      );
    } else {
      setName("");
      setEyebrow("");
      setCategoryKey("luxury");
      setInclusions("");
      setAreaSqft(null);
      setMaxGuests(4);
      setBhkType("2 BHK Villa");
      setParkingLabel("Valet Parking");
      setIsNonSmoking(true);
      setBasePrice(20000);
      setWeekendPrice(null);
      setHolidayPrice(null);
      setHolidayDates([]);
      setBlockedDates([]);
      setMaxExtraAdults(2);
      setMaxExtraChildren(2);
      setExtraAdultPrice(2000);
      setExtraChildPrice(1200);
      setChildAgeLimit(14);
      setExtraMattressPrice(800);
      setMealPlans(DEFAULT_MEAL_PLANS.map((pl) => ({ ...pl })));
      setImageUrl("");
      setSortOrder(nextSortOrder);
      setIsActive(true);
      setFeatures([
        { icon: "pool", label: "Private plunge pool" },
        { icon: "heart", label: "" },
      ]);
      setSeatingLayouts([]);
    }
  }, [open, pkg, nextSortOrder]);

  const uploadImageForId = async (packageId, file) => {
    const fd = new FormData();
    fd.append("image", file);
    const res = await post(`/villa-packages/${packageId}/image`, fd, {
      Authorization: "Bearer " + access_token,
      "Content-Type": "multipart/form-data",
    });
    return res?.data?.image || "";
  };

  const handleSelectImage = async (file) => {
    if (!file) return false;
    if (pkg?.id) {
      try {
        setUploading(true);
        const url = await uploadImageForId(pkg.id, file);
        if (url) setImageUrl(url);
        message.success("Package photo uploaded");
        onSaved?.();
      } catch {
        message.error("Could not upload package photo");
      } finally {
        setUploading(false);
      }
      return false;
    }

    setPendingFile(file);
    setImageUrl(URL.createObjectURL(file));
    return false;
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setActiveTab("details");
      message.warning("Please enter a package name");
      return;
    }
    const cleanFeatures = features
      .map((f) => ({
        icon: f.icon || "home",
        label: String(f.label || "").trim(),
      }))
      .filter((f) => f.label !== "");

    try {
      setSaving(true);
      const headers = { Authorization: "Bearer " + access_token };
      const payload = {
        account_id: profile?.account_id,
        room_id: pkg?.room_id ?? roomId ?? null,
        category_key: categoryKey,
        eyebrow: eyebrow.trim().toUpperCase(),
        name: cleanName,
        inclusions: inclusions.trim(),
        area_sqft: areaSqft !== null && areaSqft !== "" ? Number(areaSqft) : null,
        max_guests: maxGuests !== null && maxGuests !== "" ? Number(maxGuests) : null,
        bhk_type: bhkType.trim(),
        parking_label: parkingLabel.trim(),
        is_non_smoking: isNonSmoking,
        base_price: Math.max(0, Number(basePrice || 0)),
        weekend_price:
          weekendPrice !== null && weekendPrice !== "" ? Number(weekendPrice) : null,
        holiday_price:
          holidayPrice !== null && holidayPrice !== "" ? Number(holidayPrice) : null,
        holiday_dates: holidayDates,
        blocked_dates: blockedDates,
        max_extra_adults: Math.max(0, Number(maxExtraAdults || 0)),
        max_extra_children: Math.max(0, Number(maxExtraChildren || 0)),
        extra_adult_price: Math.max(0, Number(extraAdultPrice || 0)),
        extra_child_price: Math.max(0, Number(extraChildPrice || 0)),
        child_age_limit: Math.max(5, Math.min(18, Number(childAgeLimit || 14))),
        extra_mattress_price: Math.max(0, Number(extraMattressPrice || 0)),
        meal_plans: mealPlans
          .filter((pl) => String(pl.plan_name || "").trim() !== "")
          .map((pl) => ({
            ...pl,
            plan_name: String(pl.plan_name).trim(),
            price_amount: Math.max(0, Number(pl.price_amount || 0)),
          })),
        image_alt: pkg?.image_alt || cleanName,
        features: cleanFeatures,
        seating_layouts: seatingLayouts
          .map((st) => ({
            label: String(st.label || "").trim(),
            count: Math.max(0, Number(st.count || 0)),
          }))
          .filter((st) => st.label && st.count > 0),
        sort_order: Number(sortOrder || 0),
        is_active: isActive,
      };

      if (pkg?.id) {
        await put(`/villa-packages/${pkg.id}`, payload, headers);
        message.success("Villa package updated");
      } else {
        const res = await post("/villa-packages", payload, headers);
        const createdId = res?.data?.id;
        if (createdId && pendingFile) {
          await uploadImageForId(createdId, pendingFile);
        }
        message.success("Villa package created");
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      console.error(err);
      message.error("Could not save villa package");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="68%"
      destroyOnClose
      title={pkg ? `Edit Package — ${name || pkg.name}` : "Add Villa Package"}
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
            {pkg ? "Save Changes" : "Create Package"}
          </Button>
        </div>
      }
      styles={{ body: { background: "#f7f8fb", paddingTop: 10 } }}
    >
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
                    Package Info &amp; Specs
                  </div>

                  <Row gutter={[12, 12]}>
                    <Col xs={24} md={10}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Package Name *
                      </label>
                      <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Romantic Escape"
                      />
                    </Col>
                    <Col xs={12} md={8}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Eyebrow Label
                      </label>
                      <Input
                        value={eyebrow}
                        onChange={(e) => setEyebrow(e.target.value.toUpperCase())}
                        placeholder="COUPLES & HONEYMOON"
                      />
                    </Col>
                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Filter Category
                      </label>
                      <Select
                        className="w-100"
                        value={categoryKey}
                        onChange={setCategoryKey}
                        options={CATEGORY_OPTIONS}
                      />
                    </Col>

                    <Col xs={24} md={16}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Inclusions Summary
                      </label>
                      <Input
                        value={inclusions}
                        onChange={(e) => setInclusions(e.target.value)}
                        placeholder="e.g. Private Suite + Plunge Pool + Couple Spa"
                      />
                    </Col>
                    <Col xs={12} md={4}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Order
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        value={sortOrder}
                        onChange={(val) => setSortOrder(val ?? 0)}
                      />
                    </Col>
                    <Col xs={12} md={4} className="d-flex flex-column justify-content-end pb-1">
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Visible
                      </label>
                      <Switch
                        checked={isActive}
                        onChange={setIsActive}
                        style={{ width: 46 }}
                      />
                    </Col>

                    <Col xs={12} md={8}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Layout / BHK
                      </label>
                      <Input
                        value={bhkType}
                        onChange={(e) => setBhkType(e.target.value)}
                        placeholder="e.g. 2 BHK, 1 Bedroom Suite"
                      />
                    </Col>
                    <Col xs={12} md={8}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Parking Label
                      </label>
                      <Input
                        value={parkingLabel}
                        onChange={(e) => setParkingLabel(e.target.value)}
                        placeholder="e.g. Valet Parking"
                      />
                    </Col>
                    <Col xs={24} md={8} className="d-flex flex-column justify-content-end pb-1">
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Non-smoking
                      </label>
                      <Switch
                        checked={isNonSmoking}
                        onChange={setIsNonSmoking}
                        style={{ width: 46 }}
                      />
                    </Col>
                  </Row>
                </div>

                <div
                  className="bg-white rounded-3 border p-3"
                  style={{ borderColor: "#e8e1d7" }}
                >
                  <div
                    className="mb-2"
                    style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}
                  >
                    Base Pricing &amp; Occupancy
                  </div>

                  <Row gutter={[12, 12]}>
                    <Col xs={12} md={8}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Base Price / Night (₹) *
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        prefix="₹"
                        value={basePrice}
                        onChange={(val) => setBasePrice(val ?? 0)}
                      />
                    </Col>
                    <Col xs={12} md={8}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Area (sq. ft.)
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        value={areaSqft}
                        onChange={(val) => setAreaSqft(val ?? null)}
                      />
                    </Col>
                    <Col xs={12} md={8}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Included Guests
                      </label>
                      <InputNumber
                        className="w-100"
                        min={1}
                        value={maxGuests}
                        onChange={(val) => setMaxGuests(val ?? null)}
                      />
                    </Col>

                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Extra Adults Limit
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        value={maxExtraAdults}
                        onChange={(val) => setMaxExtraAdults(val ?? 0)}
                      />
                    </Col>
                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Extra Adult Fee (₹)
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        prefix="₹"
                        value={extraAdultPrice}
                        onChange={(val) => setExtraAdultPrice(val ?? 0)}
                      />
                    </Col>
                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Extra Children Limit
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        value={maxExtraChildren}
                        onChange={(val) => setMaxExtraChildren(val ?? 0)}
                      />
                    </Col>
                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Extra Child Fee (₹)
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        prefix="₹"
                        value={extraChildPrice}
                        onChange={(val) => setExtraChildPrice(val ?? 0)}
                      />
                    </Col>
                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Child Age (≤ yrs)
                      </label>
                      <InputNumber
                        className="w-100"
                        min={5}
                        max={18}
                        addonAfter="yrs"
                        value={childAgeLimit}
                        onChange={(val) => setChildAgeLimit(val ?? 14)}
                      />
                      <div className="text-muted mt-1" style={{ fontSize: 10.5 }}>
                        Child: 0–{childAgeLimit} yrs · Adult: {Number(childAgeLimit) + 1}+
                      </div>
                    </Col>
                    <Col xs={12} md={6}>
                      <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                        Extra Mattress Fee (₹ / night)
                      </label>
                      <InputNumber
                        className="w-100"
                        min={0}
                        prefix="₹"
                        value={extraMattressPrice}
                        onChange={(val) => setExtraMattressPrice(val ?? 0)}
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
                <FaTags size={11} /> Meal Plans ({mealPlans.length})
              </span>
            ),
            children: (
              <div className="pb-4 cnr-modern-form">
                <VillaPackagePlansEditor
                  plans={mealPlans}
                  basePrice={basePrice}
                  packageName={name}
                  onChange={setMealPlans}
                />
              </div>
            ),
          },
          {
            key: "dates",
            label: (
              <span className="d-inline-flex align-items-center gap-2">
                <FaCalendarAlt size={11} /> Rates &amp; Dates
              </span>
            ),
            children: (
              <div
                className="bg-white rounded-3 border p-3 mb-4 cnr-modern-form"
                style={{ borderColor: "#e8e1d7" }}
              >
                <VillaPackageDatesEditor
                  weekendPrice={weekendPrice}
                  holidayPrice={holidayPrice}
                  holidayDates={holidayDates}
                  blockedDates={blockedDates}
                  onWeekendPriceChange={setWeekendPrice}
                  onHolidayPriceChange={setHolidayPrice}
                  onHolidayDatesChange={setHolidayDates}
                  onBlockedDatesChange={setBlockedDates}
                />
              </div>
            ),
          },
          {
            key: "perks",
            label: (
              <span className="d-inline-flex align-items-center gap-2">
                <FaStar size={11} /> Package Perks ({features.length})
              </span>
            ),
            children: (
              <div className="cnr-modern-form">
                <VillaPackageSpecsEditor
                  section="perks"
                  features={features}
                  seatingLayouts={seatingLayouts}
                  showSeating={categoryKey === "corporate"}
                  onChangeFeatures={setFeatures}
                  onChangeSeatingLayouts={setSeatingLayouts}
                />
              </div>
            ),
          },
          {
            key: "photo",
            label: (
              <span className="d-inline-flex align-items-center gap-2">
                <FaImages size={12} /> Photo
              </span>
            ),
            children: (
              <div
                className="bg-white rounded-3 border p-3 mb-4 cnr-modern-form"
                style={{ borderColor: "#e8e1d7" }}
              >
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div className="d-flex align-items-center gap-2">
                    <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
                      Package Photo
                    </span>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 600,
                        color: "#13478a",
                        background: "#eef4fc",
                        padding: "2px 8px",
                        borderRadius: 4,
                      }}
                    >
                      Shows on Villa Package Card
                    </span>
                  </div>
                  <Upload
                    accept="image/*"
                    showUploadList={false}
                    beforeUpload={handleSelectImage}
                  >
                    <Button
                      loading={uploading}
                      icon={<FaUpload size={11} />}
                      style={{ fontWeight: 600 }}
                    >
                      {imageUrl ? "Change Photo" : "Upload Photo"}
                    </Button>
                  </Upload>
                </div>

                <div
                  className="rounded-3 overflow-hidden"
                  style={{
                    maxWidth: 460,
                    background: "#f4f1ec",
                    border: "1px solid #e2dad0",
                  }}
                >
                  <img
                    src={imageUrl || fallbackResortImg}
                    alt={name || "Package photo"}
                    style={{
                      width: "100%",
                      height: 260,
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </div>
              </div>
            ),
          },
        ]}
      />
    </Drawer>
  );
}
