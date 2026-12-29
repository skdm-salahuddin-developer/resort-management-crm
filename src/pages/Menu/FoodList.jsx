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
  FaSyncAlt,
  FaThLarge,
  FaTrash,
} from "react-icons/fa";
import { TbCategoryPlus } from "react-icons/tb";
import { useNavigate } from "react-router-dom";
import { del, get, post, put } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import MediaLightbox from "../../components/Common/MediaLightbox";
import fallbackResortImg from "../../assets/6321602.jpg";

const { TextArea } = Input;

const SERVICE_CATEGORY_PRESETS = [
  "Restaurant and Dining",
  "Breakfast Packages",
  "Spa and Wellness",
  "Swimming Pool Access",
  "Adventure Activities",
  "Wedding and Event Facilities",
];

const PRICING_TYPES = [
  { label: "Per Person", value: "Per Person" },
  { label: "Per Booking", value: "Per Booking" },
  { label: "Per Hour", value: "Per Hour" },
];

export default function FoodList() {
  const [foodsRaw, setFoodsRaw] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [dietFilter, setDietFilter] = useState("All");
  const [viewMode, setViewMode] = useState("table");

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
  const navigate = useNavigate();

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
      if (dietFilter !== "All" && (f.type || "").toLowerCase() !== dietFilter.toLowerCase()) {
        return false;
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
      category_id: categories[0]?.id,
      description: "",
      quantities: [{ quantity: "Per Person", price: "650" }],
    });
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

  const handleToggleService = async (food, field) => {
    const nextVal = field === "status"
      ? (Number(food.status) === 1 ? 0 : 1)
      : (Number(food.is_available) === 1 ? 0 : 1);
    try {
      await put(
        `/food-service-status/${food.id}`,
        { [field]: nextVal },
        { Authorization: "Bearer " + access_token }
      );
      message.success("Service updated");
      fetchData(searchText);
    } catch {
      message.error("Could not update service");
    }
  };

  const handleSaveFood = async () => {
    if (!formState.name.trim() || !formState.category_id) {
      message.warning("Please enter dish/add-on name and select a category");
      return;
    }

    try {
      setSaving(true);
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
      fd.append("category_id", formState.category_id);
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

      const header = { Authorization: "Bearer " + access_token };
      await post("/main-food-details", fd, header);
      message.success(editingFood ? "Menu item updated" : "Menu item added");
      setModalOpen(false);
      fetchData(searchText);
    } catch (error) {
      console.error(error);
      message.error("Could not save menu item");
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
      render: (_, f) => (
        <div className="d-flex align-items-center gap-3">
          <div
            onClick={() => openLightbox(f)}
            style={{
              width: 52,
              height: 38,
              borderRadius: "7px",
              overflow: "hidden",
              cursor: "pointer",
              background: "#f1f5f9",
              flexShrink: 0,
            }}
          >
            <img
              src={f.image || fallbackResortImg}
              alt={f.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackResortImg;
              }}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div className="min-w-0">
            <div style={{ fontWeight: 700, color: "#16284c", fontSize: "13px" }}>
              {f.name}
            </div>
            <div className="text-truncate" style={{ fontSize: "11px", color: "#64748b", maxWidth: 260 }}>
              {f.description}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Category",
      dataIndex: "categoryName",
      key: "categoryName",
      render: (c) => <Tag color="blue" style={{ margin: 0 }}>{c || "Dining"}</Tag>,
    },
    {
      title: "Diet",
      dataIndex: "type",
      key: "type",
      render: (t) => <Tag color={dietColor(t)} style={{ margin: 0 }}>{t || "Veg"}</Tag>,
    },
    {
      title: "Portions & Rates",
      key: "detail",
      render: (_, f) => (
        <div className="d-flex flex-wrap gap-1">
          {(f.detail || []).map((d, i) => (
            <Tag key={i} style={{ margin: 0, fontSize: "11px" }}>
              {d.quantity}: <strong>{formatINR(d.price)}</strong>
            </Tag>
          ))}
        </div>
      ),
    },
    {
      title: "Pricing Type",
      key: "pricing_type",
      render: (_, f) => (
        <Tag style={{ margin: 0 }}>{f.pricing_type || "Per Person"}</Tag>
      ),
    },
    {
      title: "Availability",
      key: "is_available",
      width: 112,
      render: (_, f) => (
        <Switch
          size="small"
          checked={f.is_available !== 0 && f.is_available !== false}
          checkedChildren="Available"
          unCheckedChildren="Off"
          onChange={() => handleToggleService(f, "is_available")}
        />
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 96,
      render: (_, f) => (
        <Switch
          size="small"
          checked={f.status !== 0 && f.status !== false}
          checkedChildren="Active"
          unCheckedChildren="Off"
          onChange={() => handleToggleService(f, "status")}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 110,
      render: (_, f) => (
        <div className="d-flex align-items-center gap-1">
          <Button size="small" icon={<FaEdit size={11} />} onClick={() => openEditModal(f)} />
          <Popconfirm
            title="Delete menu item?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(f.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page">
      {/* Toolbar */}
      <div className="cnr-toolbar mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Input
            placeholder="Search dining or add-on..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            style={{ width: 220 }}
          />
          <div className="d-flex flex-wrap gap-1">
            {["All", ...categories.map((c) => c.name)].map((cName) => (
              <button
                key={cName}
                type="button"
                className={`cnr-filter-pill ${catFilter === cName ? "active" : ""}`}
                onClick={() => setCatFilter(cName)}
              >
                {cName}
              </button>
            ))}
          </div>
          <Select
            size="small"
            value={dietFilter}
            onChange={setDietFilter}
            style={{ width: 105 }}
            options={[
              { label: "All Diets", value: "All" },
              { label: "Veg", value: "Veg" },
              { label: "Non-Veg", value: "Non-Veg" },
              { label: "Vegan", value: "Vegan" },
            ]}
          />
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="cnr-view-switch">
            <button
              type="button"
              className={viewMode === "table" ? "active" : ""}
              onClick={() => setViewMode("table")}
            >
              <FaList size={11} /> Table
            </button>
            <button
              type="button"
              className={viewMode === "grid" ? "active" : ""}
              onClick={() => setViewMode("grid")}
            >
              <FaThLarge size={11} /> Cards
            </button>
          </div>
          <Button icon={<TbCategoryPlus size={14} />} onClick={() => navigate("/categories")}>
            Categories
          </Button>
          <Button icon={<FaSyncAlt size={12} />} onClick={() => fetchData(searchText)} />
          <Button
            type="primary"
            icon={<FaPlus size={11} />}
            onClick={openAddModal}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Add Item
          </Button>
        </div>
      </div>

      {/* Content */}
      <Spin spinning={loading}>
        {filteredFoods.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No menu items found" />
          </div>
        ) : viewMode === "table" ? (
          <div className="cnr-table-card">
            <Table
              rowKey="id"
              columns={columns}
              dataSource={filteredFoods}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              scroll={{ x: "max-content" }}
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
                          alt={food.name}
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
                      className="d-flex align-items-center justify-content-end gap-2 px-3 py-2 border-top"
                      style={{ borderColor: "#f1f5f9", background: "#fafbfd" }}
                    >
                      <button type="button" className="cnr-icon-btn" onClick={() => openEditModal(food)}>
                        <FaEdit size={11} /> Edit
                      </button>
                      <Popconfirm
                        title="Delete menu item?"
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

      {/* Add/Edit Dish Modal */}
      <Modal
        open={modalOpen}
        title={editingFood ? "Edit Menu / Add-on Item" : "Add Menu / Add-on Item"}
        onCancel={() => setModalOpen(false)}
        onOk={handleSaveFood}
        confirmLoading={saving}
        okText="Save Item"
        width={600}
        okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      >
        <div className="d-flex flex-column gap-3 py-2">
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
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Dietary Type</label>
              <Select
                value={formState.type}
                onChange={(val) => setFormState({ ...formState, type: val })}
                style={{ width: "100%" }}
                options={[
                  { label: "Veg", value: "Veg" },
                  { label: "Non-Veg", value: "Non-Veg" },
                  { label: "Vegan", value: "Vegan" },
                  { label: "Service", value: "Service" },
                ]}
              />
            </div>
          </div>

          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Category *</label>
              <Select
                value={formState.category_id}
                onChange={(val) => setFormState({ ...formState, category_id: val })}
                style={{ width: "100%" }}
                placeholder="Select service category"
                options={[
                  ...categories.map((c) => ({ label: c.name, value: c.id })),
                  ...SERVICE_CATEGORY_PRESETS
                    .filter((p) => !categories.some((c) => c.name.toLowerCase() === p.toLowerCase()))
                    .map((p) => ({ label: `${p} (create in Categories)`, value: `preset:${p}`, disabled: true })),
                ]}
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
                <span>Available</span>
                <Switch
                  size="small"
                  checked={formState.is_available}
                  onChange={(val) => setFormState({ ...formState, is_available: val })}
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
