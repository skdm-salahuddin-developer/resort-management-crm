import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Spin,
  Switch,
  Table,
  Tag,
  message,
} from "antd";
import {
  FaCloudUploadAlt,
  FaEdit,
  FaExpand,
  FaList,
  FaPlus,
  FaThLarge,
  FaTrash,
} from "react-icons/fa";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";
import { del, get, post, put } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import MediaLightbox from "../../components/Common/MediaLightbox";
import fallbackResortImg from "../../assets/6321602.jpg";
import "../../components/Bookings/Calender/BookingCalendar.css";

const { TextArea } = Input;

const SERVICE_CATEGORY_PRESETS = [
  "Dining & Meals",
  "Breakfast Packages",
  "Transfers & Arrival",
  "Spa & Wellness",
  "Stay Extras",
  "Activities & Experiences",
];

const PRICING_TYPES = [
  { label: "Per Person", value: "Per Person" },
  { label: "Per Booking", value: "Per Booking" },
  { label: "Per Hour", value: "Per Hour" },
];

const isNonFoodService = (item) => {
  const t = String(item?.type || "").toLowerCase().trim();
  if (t === "service" || t === "non-food") return true;
  const nameLower = String(item?.name || "").toLowerCase();
  if (/breakfast|lunch|dinner|buffet|meal|chef|dining|bbq|platter|tea|coffee|snack|drink|cocktail|bar/.test(nameLower)) {
    return false;
  }
  return /transfer|airport|station|check-in|check-out|spa|massage|decor|pool|cabana|chauffeur|parking|tour|activity/.test(nameLower);
};

const shortUnit = (pricingType = "") => {
  const p = String(pricingType || "").toLowerCase();
  if (p.includes("hour")) return "hr";
  if (p.includes("booking") || p.includes("stay")) return "booking";
  return "person";
};

export default function FoodList() {
  const [foodsRaw, setFoodsRaw] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [dietFilter, setDietFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");
  const [newGroupName, setNewGroupName] = useState("");

  // Lightbox
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [formState, setFormState] = useState({
    name: "",
    type: "Veg",
    pricing_type: "Per Person",
    is_available: true,
    status: true,
    category_id: undefined,
    description: "",
    quantities: [{ quantity: "Per Guest", price: "650" }],
  });
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadPreview, setUploadPreview] = useState("");

  const { profile } = getProfile();
  const { access_token } = getToken();

  const fetchData = async (search = searchText) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const [foodResp, catResp] = await Promise.all([
        get(
          `/main-food-details/${profile.account_id}/0/100${
            search.trim() !== "" ? "/" + encodeURIComponent(search.trim()) : ""
          }?include_inactive=1`,
          header
        ),
        get(`/category-list/${profile.account_id}`, header),
      ]);
      setFoodsRaw(foodResp?.data || []);
      setCategories(catResp?.data || []);
    } catch (error) {
      console.error(error);
      message.error("Could not load dining & add-on items");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchText) {
      fetchData("");
      return undefined;
    }
    const t = setTimeout(() => fetchData(searchText), 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [profile?.account_id, searchText]);

  const filteredFoods = useMemo(() => {
    return foodsRaw.filter((f) => {
      if (catFilter !== "All" && f.categoryName !== catFilter) return false;
      if (dietFilter !== "All") {
        const nonFood = isNonFoodService(f);
        if (dietFilter === "Service") return nonFood;
        if (nonFood) return false;
        if ((f.type || "").toLowerCase() !== dietFilter.toLowerCase()) return false;
      }
      return true;
    });
  }, [foodsRaw, catFilter, dietFilter]);

  const openAddModal = () => {
    setEditingFood(null);
    setFormState({
      name: "",
      type: "Veg",
      pricing_type: "Per Person",
      is_available: true,
      status: true,
      category_id: categories[0]?.id || `preset:${SERVICE_CATEGORY_PRESETS[0]}`,
      description: "",
      quantities: [{ quantity: "Per Person", price: "650" }],
    });
    setNewGroupName("");
    setUploadFile(null);
    setUploadPreview("");
    setModalOpen(true);
  };

  const openEditModal = (food) => {
    setEditingFood(food);
    setFormState({
      name: food.name || "",
      type: food.type || "Veg",
      pricing_type: food.pricing_type || "Per Person",
      is_available: food.is_available !== 0 && food.is_available !== false,
      status: food.status !== 0 && food.status !== false,
      category_id: food.category_id,
      description: food.description || "",
      quantities:
        food.detail?.length > 0
          ? food.detail.map((d) => ({
              quantity: d.quantity,
              price: String(d.price),
            }))
          : [{ quantity: food.quantity || "Per Person", price: String(food.price || 0) }],
    });
    setUploadFile(null);
    setUploadPreview(food.image || "");
    setModalOpen(true);
  };

  const handleToggleActive = async (food) => {
    const nextVal = Number(food.status) === 1 ? 0 : 1;
    try {
      await put(
        `/food-service-status/${food.id}`,
        { status: nextVal, is_available: nextVal },
        { Authorization: "Bearer " + access_token }
      );
      message.success(nextVal === 1 ? "Item set to Active" : "Item hidden from website");
      fetchData(searchText);
    } catch {
      message.error("Could not update item status");
    }
  };

  const handleSaveFood = async () => {
    if (!formState.name.trim() || !formState.category_id) {
      message.warning("Please enter item name and select a group");
      return;
    }

    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      let resolvedCategoryId = formState.category_id;

      // Auto-create category in DB if user picked a built-in preset or added a new group inline
      if (String(resolvedCategoryId).startsWith("preset:")) {
        const groupName = String(resolvedCategoryId).slice(7).trim();
        const groupSlug = `${groupName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")}-${profile.account_id}`;
        const existing = categories.find(
          (c) => String(c.name || "").toLowerCase() === groupName.toLowerCase()
        );
        if (existing?.id) {
          resolvedCategoryId = existing.id;
        } else {
          const catFd = new FormData();
          catFd.append("name", groupName);
          catFd.append("slug", groupSlug);
          catFd.append("type", "main");
          catFd.append("description", "");
          catFd.append("account_id", String(profile.account_id));
          catFd.append("branch_id", String(profile.branch_id || 1));
          const catResp = await post("/food-and-categ-list", catFd, header);
          resolvedCategoryId = catResp?.id || catResp?.data?.id;
          if (!resolvedCategoryId) {
            throw new Error("Could not create group");
          }
        }
      }

      const slugBase = formState.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      const fd = new FormData();
      if (editingFood?.id) {
        fd.append("id", editingFood.id);
      }
      fd.append("name", formState.name.trim());
      fd.append("slug", editingFood?.slug || `${slugBase}-${profile.account_id}`);
      fd.append("type", formState.type);
      fd.append("pricing_type", formState.pricing_type || "Per Person");
      fd.append("is_available", formState.is_available ? "1" : "0");
      fd.append("status", formState.status ? "1" : "0");
      fd.append("description", formState.description || "");
      fd.append("category_id", resolvedCategoryId);
      fd.append("account_id", profile.account_id);
      fd.append("branch_id", profile.branch_id || 1);
      fd.append(
        "detail",
        JSON.stringify(
          formState.quantities.filter((q) => q.quantity.trim() !== "")
        )
      );
      fd.append("offer", JSON.stringify([]));
      if (uploadFile) {
        fd.append("upload", uploadFile);
      }

      await post("/main-food-details", fd, header);
      message.success(editingFood ? "Item updated" : "Item added");
      setModalOpen(false);
      setNewGroupName("");
      fetchData(searchText);
    } catch (error) {
      console.error(error);
      message.error("Could not save item");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      await del(`/main-food-details/${id}`, header);
      message.success("Menu item deleted");
      fetchData(searchText);
    } catch (error) {
      console.error(error);
      message.error("Could not delete menu item");
    } finally {
      setLoading(false);
    }
  };

  const formatINR = (v) => "₹" + Number(v || 0).toLocaleString("en-IN");

  const openLightbox = (food) => {
    setLightboxItems([
      {
        id: food.id,
        url: food.image || fallbackResortImg,
        category: food.categoryName || "Menu",
        caption: `${food.name}${food.description ? " — " + food.description : ""}`,
      },
    ]);
    setLightboxOpen(true);
  };

  const dietColor = (t) => {
    if ((t || "").toLowerCase() === "veg") return "green";
    if ((t || "").toLowerCase() === "vegan") return "cyan";
    return "volcano";
  };

  const columns = [
    {
      title: "Item",
      key: "item",
      width: "46%",
      render: (_, f) => (
        <div className="d-flex align-items-start gap-2.5" style={{ minWidth: 0 }}>
          <div
            onClick={() => openLightbox(f)}
            style={{
              width: 50,
              height: 38,
              borderRadius: "6px",
              overflow: "hidden",
              cursor: "pointer",
              background: "#f1f5f9",
              flexShrink: 0,
              marginTop: 2,
            }}
          >
            <img
              src={f.image || fallbackResortImg}
              alt=""
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackResortImg;
              }}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontWeight: 700,
                color: "#16284c",
                fontSize: "13px",
                lineHeight: 1.3,
              }}
            >
              {f.name}
            </div>
            {f.categoryName && (
              <div
                style={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: "#13478a",
                  lineHeight: 1.35,
                  marginTop: 1,
                }}
              >
                {f.categoryName}
              </div>
            )}
            {f.description && (
              <p
                style={{
                  margin: "3px 0 0",
                  fontSize: "11.5px",
                  color: "#64748b",
                  lineHeight: 1.42,
                  whiteSpace: "normal",
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
                title={f.description}
              >
                {f.description}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Rate",
      key: "detail",
      width: "22%",
      render: (_, f) => {
        const list =
          Array.isArray(f.detail) && f.detail.length > 0
            ? f.detail
            : [{ quantity: f.quantity || "", price: f.price || 0 }];
        const unit = shortUnit(f.pricing_type);
        if (list.length === 1) {
          return (
            <div style={{ lineHeight: 1.3, fontSize: 12 }}>
              <strong style={{ color: "#16284c" }}>{formatINR(list[0].price)}</strong>
              <span style={{ fontSize: 11, color: "#64748b" }}> / {unit}</span>
            </div>
          );
        }
        return (
          <div className="d-flex flex-column gap-0.5" style={{ fontSize: 11.5, lineHeight: 1.35 }}>
            {list.map((d, i) => (
              <div key={i} className="text-truncate" title={`${d.quantity}: ${formatINR(d.price)}`}>
                <span style={{ color: "#475569" }}>{d.quantity}: </span>
                <strong style={{ color: "#16284c" }}>{formatINR(d.price)}</strong>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      title: "Diet",
      dataIndex: "type",
      key: "type",
      width: "10%",
      align: "center",
      render: (t, f) =>
        isNonFoodService(f) ? (
          <span style={{ color: "#94a3b8", fontSize: 12 }}>—</span>
        ) : (
          <Tag color={dietColor(t)} style={{ margin: 0, fontSize: 10.5 }}>
            {t || "Veg"}
          </Tag>
        ),
    },
    {
      title: "Status",
      key: "status",
      width: "10%",
      align: "center",
      render: (_, f) => (
        <Switch
          size="small"
          checked={Number(f.status) === 1}
          checkedChildren="On"
          unCheckedChildren="Off"
          onChange={() => handleToggleActive(f)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: "12%",
      align: "right",
      render: (_, f) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button size="small" className="cnr-bk-table-btn" icon={<FaEdit size={10.5} />} onClick={() => openEditModal(f)} />
          <Popconfirm
            title="Delete item?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(f.id)}
          >
            <Button size="small" danger className="cnr-bk-table-btn" icon={<FaTrash size={10.5} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page cnr-booking-page">
      <div className="cnr-bk-toolbar mb-2">
        <div className="cnr-bk-toolbar-group">
          <Input
            placeholder="Search dining or add-on..."
            prefix={<FiSearch size={12} color="#94a3b8" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            className="cnr-bk-search"
            style={{ width: 205 }}
          />
          <Select
            value={catFilter}
            onChange={setCatFilter}
            className="cnr-bk-select"
            style={{ width: 215 }}
            options={[
              { label: `All Groups (${categories.length})`, value: "All" },
              ...categories.map((c) => ({ label: c.name, value: c.name })),
            ]}
          />
          <Select
            value={dietFilter}
            onChange={setDietFilter}
            className="cnr-bk-select"
            style={{ width: 112 }}
            options={[
              { label: "All Types", value: "All" },
              { label: "Veg", value: "Veg" },
              { label: "Non-Veg", value: "Non-Veg" },
              { label: "Vegan", value: "Vegan" },
              { label: "Service", value: "Service" },
            ]}
          />
        </div>

        <div className="cnr-bk-toolbar-group">
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="small"
              className={viewMode === "table" ? "cnr-bk-primary-btn" : "cnr-bk-chip-btn"}
              icon={<FaList size={10} />}
              onClick={() => setViewMode("table")}
            >
              Table
            </Button>
            <Button
              size="small"
              className={viewMode === "grid" ? "cnr-bk-primary-btn" : "cnr-bk-chip-btn"}
              icon={<FaThLarge size={10} />}
              onClick={() => setViewMode("grid")}
            >
              Cards
            </Button>
          </div>
          <Button
            size="small"
            className="cnr-bk-icon-btn"
            icon={<FiRefreshCcw size={12} />}
            title="Refresh"
            onClick={() => fetchData(searchText)}
          />
          <Button
            size="small"
            type="primary"
            className="cnr-bk-primary-btn"
            icon={<FaPlus size={10} />}
            onClick={openAddModal}
          >
            Add Item
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {filteredFoods.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No menu items found" />
          </div>
        ) : viewMode === "table" ? (
          <div className="cnr-table-card">
            <Table
              rowKey="id"
              size="small"
              tableLayout="fixed"
              columns={columns}
              dataSource={filteredFoods}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              scroll={{ x: 640 }}
            />
          </div>
        ) : (
          <div className="row g-3">
            {filteredFoods.map((food) => {
              const firstRate = food.detail?.[0]?.price ?? food.price ?? 0;
              return (
                <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={food.id}>
                  <div className="cnr-entity-card h-100 d-flex flex-column justify-content-between">
                    <div>
                      <div
                        className="cnr-card-media"
                        style={{ height: 145 }}
                        onClick={() => openLightbox(food)}
                      >
                        <img
                          src={food.image || fallbackResortImg}
                          alt=""
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = fallbackResortImg;
                          }}
                        />
                        <div className="cnr-card-media-overlay">
                          <span className="cnr-zoom-chip">
                            <FaExpand size={10} /> Preview
                          </span>
                        </div>
                        {!isNonFoodService(food) && (
                          <Tag
                            color={dietColor(food.type)}
                            style={{
                              position: "absolute",
                              top: 8,
                              left: 8,
                              margin: 0,
                              fontSize: "10.5px",
                              fontWeight: 600,
                              borderRadius: "6px",
                            }}
                          >
                            {food.type || "Veg"}
                          </Tag>
                        )}
                        <div
                          style={{
                            position: "absolute",
                            bottom: 8,
                            left: 8,
                            background: "#ffffff",
                            color: "#16284c",
                            borderRadius: "6px",
                            padding: "2px 8px",
                            fontSize: "12px",
                            fontWeight: 700,
                          }}
                        >
                          {formatINR(firstRate)}
                          <span style={{ fontSize: 10, fontWeight: 500, color: "#64748b" }}>
                            {" "}/ {shortUnit(food.pricing_type)}
                          </span>
                        </div>
                      </div>

                      <div className="p-3">
                        <div style={{ fontSize: "10.5px", fontWeight: 700, color: "#13478a", textTransform: "uppercase" }}>
                          {food.categoryName || "Dining"}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: "14px", color: "#16284c", marginTop: 2 }}>
                          {food.name}
                        </div>
                        <p
                          className="mb-2 mt-1"
                          style={{
                            fontSize: "11.5px",
                            color: "#64748b",
                            display: "-webkit-box",
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                          }}
                        >
                          {food.description}
                        </p>

                        <div className="d-flex flex-wrap gap-1">
                          {(food.detail || []).map((q, idx) => (
                            <span
                              key={idx}
                              style={{
                                fontSize: "10.5px",
                                background: "#f1f5f9",
                                color: "#334155",
                                padding: "2px 7px",
                                borderRadius: "5px",
                                fontWeight: 600,
                              }}
                            >
                              {q.quantity} &bull; {formatINR(q.price)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div
                      className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-top"
                      style={{ borderColor: "#f1f5f9", background: "#fafbfd" }}
                    >
                      <Switch
                        size="small"
                        checked={Number(food.status) === 1}
                        checkedChildren="Active"
                        unCheckedChildren="Off"
                        onChange={() => handleToggleActive(food)}
                      />
                      <div className="d-flex align-items-center gap-2">
                        <button type="button" className="cnr-icon-btn" onClick={() => openEditModal(food)}>
                          <FaEdit size={11} /> Edit
                        </button>
                        <Popconfirm
                          title="Delete item?"
                          okText="Delete"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleDelete(food.id)}
                        >
                          <button type="button" className="cnr-icon-btn danger">
                            <FaTrash size={11} /> Delete
                          </button>
                        </Popconfirm>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Spin>

      <MediaLightbox
        open={lightboxOpen}
        items={lightboxItems}
        initialIndex={0}
        onClose={() => setLightboxOpen(false)}
      />

      {/* Add/Edit Item Modal */}
      <Modal
        open={modalOpen}
        centered
        destroyOnClose
        title={editingFood ? "Edit Menu / Add-on Item" : "Add Menu / Add-on Item"}
        onCancel={() => setModalOpen(false)}
        onOk={handleSaveFood}
        confirmLoading={saving}
        okText="Save Item"
        width={600}
        okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      >
        <div className="cnr-modern-form d-flex flex-column gap-3 py-2">
          <div className="row g-2">
            <div className="col-12 col-md-7">
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Item Name *</label>
              <Input
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                placeholder="e.g., Daily Breakfast Buffet"
              />
            </div>
            <div className="col-6 col-md-5">
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Type</label>
              <Select
                value={formState.type}
                onChange={(val) => setFormState({ ...formState, type: val })}
                style={{ width: "100%" }}
                options={[
                  { label: "Veg", value: "Veg" },
                  { label: "Non-Veg", value: "Non-Veg" },
                  { label: "Vegan", value: "Vegan" },
                  { label: "Service (Non-food)", value: "Service" },
                ]}
              />
            </div>
          </div>

          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Group *</label>
              <Select
                value={formState.category_id}
                onChange={(val) => setFormState({ ...formState, category_id: val })}
                style={{ width: "100%" }}
                placeholder="Select or add group"
                options={[
                  ...categories.map((c) => ({ label: c.name, value: c.id })),
                  ...SERVICE_CATEGORY_PRESETS
                    .filter((p) => !categories.some((c) => c.name.toLowerCase() === p.toLowerCase()))
                    .map((p) => ({ label: p, value: `preset:${p}` })),
                  ...(String(formState.category_id || "").startsWith("preset:") &&
                  !SERVICE_CATEGORY_PRESETS.some(
                    (p) => `preset:${p}` === String(formState.category_id)
                  )
                    ? [
                        {
                          label: String(formState.category_id).slice(7),
                          value: formState.category_id,
                        },
                      ]
                    : []),
                ]}
                dropdownRender={(menu) => (
                  <>
                    {menu}
                    <div
                      className="d-flex gap-1 p-2"
                      style={{ borderTop: "1px solid #f1f5f9" }}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      <Input
                        size="small"
                        placeholder="New group name"
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                      />
                      <Button
                        size="small"
                        onClick={() => {
                          const name = newGroupName.trim();
                          if (!name) return;
                          const hit = categories.find(
                            (c) => String(c.name || "").toLowerCase() === name.toLowerCase()
                          );
                          setFormState({
                            ...formState,
                            category_id: hit ? hit.id : `preset:${name}`,
                          });
                          setNewGroupName("");
                        }}
                      >
                        Use
                      </Button>
                    </div>
                  </>
                )}
              />
            </div>
            <div className="col-6 col-md-3">
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Pricing Type</label>
              <Select
                value={formState.pricing_type}
                onChange={(val) => setFormState({ ...formState, pricing_type: val })}
                style={{ width: "100%" }}
                options={PRICING_TYPES}
              />
            </div>
            <div className="col-6 col-md-3 d-flex flex-column justify-content-end">
              <div className="d-flex align-items-center justify-content-between gap-2 pb-1" style={{ fontSize: 12 }}>
                <span>Active</span>
                <Switch
                  size="small"
                  checked={formState.status}
                  onChange={(val) =>
                    setFormState({ ...formState, status: val, is_available: val })
                  }
                />
              </div>
            </div>
          </div>

          <div className="row g-2">
            <div className="col-12 col-md-8">
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Item Photo</label>
              <div className="d-flex align-items-center gap-2">
                {uploadPreview && (
                  <img
                    src={uploadPreview}
                    alt="Preview"
                    style={{ width: 40, height: 32, borderRadius: 5, objectFit: "cover" }}
                  />
                )}
                <label
                  className="d-inline-flex align-items-center gap-2 px-3 py-1 mb-0 w-100"
                  style={{
                    border: "1px dashed #94a3b8",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  <FaCloudUploadAlt />
                  <span className="text-truncate">{uploadFile ? uploadFile.name : "Upload image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setUploadFile(f);
                        setUploadPreview(URL.createObjectURL(f));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div>
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Description</label>
            <TextArea
              rows={2}
              value={formState.description}
              onChange={(e) => setFormState({ ...formState, description: e.target.value })}
            />
          </div>

          <div>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label className="form-label m-0" style={{ fontSize: "12px", fontWeight: 600 }}>
                Portions & Pricing
              </label>
              <Button
                size="small"
                icon={<FaPlus size={10} />}
                onClick={() =>
                  setFormState({
                    ...formState,
                    quantities: [...formState.quantities, { quantity: "", price: "0" }],
                  })
                }
              >
                Add Portion
              </Button>
            </div>
            <div className="d-flex flex-column gap-2">
              {formState.quantities.map((q, idx) => (
                <div className="row g-2 align-items-center" key={idx}>
                  <div className="col-6">
                    <Input
                      placeholder="Unit / Portion (e.g. Per Adult / Night, Per Guest, Flat / Stay)"
                      value={q.quantity}
                      onChange={(e) => {
                        const next = [...formState.quantities];
                        next[idx].quantity = e.target.value;
                        setFormState({ ...formState, quantities: next });
                      }}
                    />
                  </div>
                  <div className="col-4">
                    <Input
                      type="number"
                      prefix="₹"
                      value={q.price}
                      onChange={(e) => {
                        const next = [...formState.quantities];
                        next[idx].price = e.target.value;
                        setFormState({ ...formState, quantities: next });
                      }}
                    />
                  </div>
                  <div className="col-2">
                    {formState.quantities.length > 1 && (
                      <Button
                        danger
                        icon={<FaTrash size={11} />}
                        onClick={() => {
                          const next = formState.quantities.filter((_, i) => i !== idx);
                          setFormState({ ...formState, quantities: next });
                        }}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
