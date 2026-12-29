import React, { useEffect, useRef, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Spin,
  Tag,
  message,
} from "antd";
import {
  FaCheck,
  FaCloudUploadAlt,
  FaEdit,
  FaExpand,
  FaFolderPlus,
  FaPlus,
  FaTimes,
  FaTrash,
} from "react-icons/fa";
import { getProfile, getToken } from "../../services/Authentication";
import { del, get, post, put } from "../../services/ApiRouting";
import MediaLightbox from "../Common/MediaLightbox";
import fallbackResortImg from "../../assets/6321602.jpg";

const DEFAULT_PHOTO_CATEGORIES = [
  "Exterior",
  "Interior & Rooms",
  "Pool & Outdoor",
  "Washroom",
  "Banquet & Lawn",
];

export default function Images({ roomId = null }) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imagesList, setImagesList] = useState([]);
  const [galleryCategories, setGalleryCategories] = useState(DEFAULT_PHOTO_CATEGORIES);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [activeCategory, setActiveCategory] = useState("All Photos");

  const fileInputRef = useRef(null);

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Category CRUD modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [editingCat, setEditingCat] = useState(null);
  const [editingCatVal, setEditingCatVal] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  const fetchImages = async (category = activeCategory) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const params = new URLSearchParams();
      if (category && category !== "All Photos") {
        params.set("category", category);
      }
      if (roomId) {
        params.set("room_id", String(roomId));
      }
      const q = params.toString() ? `?${params.toString()}` : "";
      const resp = await get(
        `/account-images/${profile.account_id}/0/100${q}`,
        header
      );
      if (resp?.data) {
        setImagesList(resp.data);
        setCategoryCounts(resp.categories_summary || {});
      }
      if (Array.isArray(resp?.gallery_categories) && resp.gallery_categories.length > 0) {
        setGalleryCategories(resp.gallery_categories);
      }
    } catch (error) {
      console.error(error);
      message.error("Could not load room gallery");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActiveCategory("All Photos");
  }, [roomId]);

  useEffect(() => {
    fetchImages(activeCategory);
    // eslint-disable-next-line
  }, [profile?.account_id, activeCategory, roomId]);

  const handleFileChangeAndUpload = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (!selected.length) return;
    const targetCategory =
      activeCategory && activeCategory !== "All Photos"
        ? activeCategory
        : galleryCategories[0] || "Exterior";
    try {
      setUploading(true);
      const formData = new FormData();
      selected.forEach((file) => formData.append("images[]", file));
      formData.append("account_id", profile.account_id);
      if (roomId) {
        formData.append("room_id", String(roomId));
      }
      formData.append("category", targetCategory);

      const header = { Authorization: "Bearer " + access_token };
      const resp = await post("/upload-images", formData, header);
      if (resp) {
        message.success(`${selected.length} photo(s) uploaded to ${targetCategory}`);
        fetchImages(activeCategory);
      }
    } catch (error) {
      console.error(error);
      message.error("Failed to upload images");
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateImage = async (target, updates) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await put(`/account-images/${target.id}`, updates, header);
      message.success("Photo updated");
      fetchImages(activeCategory);
    } catch (error) {
      console.error(error);
      message.error("Could not update photo");
    }
  };

  const handleSetPrimary = async (target) => {
    await handleUpdateImage(target, { is_primary: true });
  };

  const handleDeleteImage = async (target) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await del(`/delete-image/${target.id}`, header);
      message.success("Photo deleted");
      fetchImages(activeCategory);
    } catch (error) {
      console.error(error);
      message.error("Could not delete photo");
    }
  };

  // ================= Photo Category CRUD =================
  const handleAddCategory = async () => {
    const clean = newCatName.trim();
    if (!clean) {
      message.warning("Enter a category name");
      return;
    }
    try {
      setSavingCat(true);
      const resp = await post(
        `/gallery-categories/${profile.account_id}`,
        { name: clean, ...(roomId ? { room_id: roomId } : {}) },
        { Authorization: "Bearer " + access_token }
      );
      if (Array.isArray(resp?.data)) {
        setGalleryCategories(resp.data);
      }
      setNewCatName("");
      setActiveCategory(clean);
      message.success("Category added");
      fetchImages(clean);
    } catch (err) {
      message.error(err?.data?.message || "Could not add category");
    } finally {
      setSavingCat(false);
    }
  };

  const handleRenameCategory = async (oldName) => {
    const clean = editingCatVal.trim();
    if (!clean) {
      message.warning("Enter a valid category name");
      return;
    }
    if (clean === oldName) {
      setEditingCat(null);
      return;
    }
    try {
      setSavingCat(true);
      const resp = await put(
        `/gallery-categories/${profile.account_id}`,
        { old_name: oldName, name: clean, ...(roomId ? { room_id: roomId } : {}) },
        { Authorization: "Bearer " + access_token }
      );
      if (Array.isArray(resp?.data)) {
        setGalleryCategories(resp.data);
      }
      if (activeCategory === oldName) {
        setActiveCategory(clean);
      } else {
        fetchImages(activeCategory);
      }
      setEditingCat(null);
      message.success("Category updated");
    } catch (err) {
      message.error(err?.data?.message || "Could not update category");
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (catName) => {
    try {
      setSavingCat(true);
      const q = new URLSearchParams({ name: catName });
      if (roomId) q.set("room_id", String(roomId));
      const resp = await del(
        `/gallery-categories/${profile.account_id}?${q.toString()}`,
        { Authorization: "Bearer " + access_token }
      );
      if (Array.isArray(resp?.data)) {
        setGalleryCategories(resp.data);
      }
      if (activeCategory === catName) {
        setActiveCategory("All Photos");
      } else {
        fetchImages(activeCategory);
      }
      message.success("Category deleted");
    } catch (err) {
      message.error(err?.data?.message || "Could not delete category");
    } finally {
      setSavingCat(false);
    }
  };

  const filterTabs = ["All Photos", ...galleryCategories];
  const targetUploadCategory =
    activeCategory && activeCategory !== "All Photos"
      ? activeCategory
      : galleryCategories[0] || "Exterior";

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,.avif"
        onChange={handleFileChangeAndUpload}
        style={{ display: "none" }}
      />

      {/* Category Filter Pills + Categories Button (right side) */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <div className="d-flex flex-wrap align-items-center gap-2">
          {filterTabs.map((cat) => {
            const count =
              cat === "All Photos"
                ? categoryCounts["All Photos"] ?? imagesList.length
                : categoryCounts[cat] ?? 0;
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                className={`cnr-filter-pill ${active ? "active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                <span>{cat}</span>
                <span className="cnr-pill-count">{count}</span>
              </button>
            );
          })}
        </div>

        <Button
          size="small"
          icon={<FaFolderPlus size={12} />}
          onClick={() => {
            setEditingCat(null);
            setCatModalOpen(true);
          }}
          className="ms-auto"
          style={{
            borderColor: "#cbd5e1",
            color: "#16284c",
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          Categories
        </Button>
      </div>

      {/* Direct Add Photo Button (right side) */}
      <div className="d-flex justify-content-end mb-3">
        <Button
          size="small"
          type="primary"
          loading={uploading}
          icon={<FaCloudUploadAlt size={12} />}
          onClick={() => fileInputRef.current?.click()}
          style={{
            background: "#16284c",
            borderColor: "#16284c",
            fontWeight: 600,
          }}
        >
          {uploading
            ? "Uploading..."
            : activeCategory !== "All Photos"
            ? `Add Photo to ${targetUploadCategory}`
            : "Add Photo"}
        </Button>
      </div>

      {/* Modern Clean Photo Grid (Primary / Secondary + Delete only) */}
      <Spin spinning={loading || uploading}>
        {imagesList.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description={`No photos in ${activeCategory} yet`}>
              {activeCategory !== "All Photos" && (
                <Button
                  type="primary"
                  icon={<FaCloudUploadAlt size={13} />}
                  onClick={() => fileInputRef.current?.click()}
                  style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
                >
                  Add Photo to {targetUploadCategory}
                </Button>
              )}
            </Empty>
          </div>
        ) : (
          <div className="row g-3">
            {imagesList.map((imgItem, idx) => (
              <div className="col-12 col-sm-6 col-md-4 col-xl-3" key={imgItem.id}>
                <div
                  className="bg-white overflow-hidden h-100 d-flex flex-column justify-content-between"
                  style={{
                    borderRadius: "12px",
                    border: imgItem.is_primary ? "1.5px solid #16284c" : "1px solid #e2e8f0",
                    boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
                  }}
                >
                  <div
                    className="cnr-card-media"
                    style={{ height: 185 }}
                    onClick={() => {
                      setLightboxIndex(idx);
                      setLightboxOpen(true);
                    }}
                  >
                    <img
                      src={imgItem.image || fallbackResortImg}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackResortImg;
                      }}
                    />
                    <div className="cnr-card-media-overlay">
                      <span className="cnr-zoom-chip">
                        <FaExpand size={10} /> View
                      </span>
                    </div>
                    <Tag
                      style={{
                        position: "absolute",
                        top: 8,
                        left: 8,
                        margin: 0,
                        border: "none",
                        background: "rgba(15, 23, 42, 0.78)",
                        color: "#ffffff",
                        fontSize: "10.5px",
                        fontWeight: 600,
                        borderRadius: "6px",
                      }}
                    >
                      {imgItem.category || galleryCategories[0] || "Exterior"}
                    </Tag>
                    <Tag
                      style={{
                        position: "absolute",
                        top: 8,
                        right: 8,
                        margin: 0,
                        border: "none",
                        background: imgItem.is_primary ? "#16284c" : "rgba(15, 23, 42, 0.65)",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 700,
                        borderRadius: "6px",
                      }}
                    >
                      {imgItem.is_primary ? "Primary" : "Secondary"}
                    </Tag>
                  </div>

                  {/* Clean Primary / Secondary toggle + Delete */}
                  <div
                    className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 border-top"
                    style={{ borderColor: "#f1f5f9", background: "#ffffff" }}
                  >
                    {imgItem.is_primary ? (
                      <span
                        style={{
                          fontSize: "11.5px",
                          fontWeight: 700,
                          color: "#16284c",
                          background: "#eef4ff",
                          border: "1px solid #cbdcf7",
                          borderRadius: "6px",
                          padding: "3px 10px",
                        }}
                      >
                        Primary
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(imgItem)}
                        style={{
                          fontSize: "11.5px",
                          fontWeight: 600,
                          color: "#475569",
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "3px 10px",
                          cursor: "pointer",
                        }}
                      >
                        Set Primary
                      </button>
                    )}

                    <Popconfirm
                      title="Delete this photo?"
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteImage(imgItem)}
                    >
                      <button
                        type="button"
                        title="Delete photo"
                        style={{
                          border: "none",
                          background: "transparent",
                          padding: "4px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#ef4444",
                          cursor: "pointer",
                          flexShrink: 0,
                        }}
                      >
                        <FaTrash size={13} />
                      </button>
                    </Popconfirm>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Spin>

      {/* Lightbox (no caption text clutter) */}
      <MediaLightbox
        open={lightboxOpen}
        items={imagesList}
        initialIndex={lightboxIndex}
        categories={galleryCategories}
        hideCaption
        onClose={() => setLightboxOpen(false)}
        editable
        onUpdateItem={handleUpdateImage}
        onSetPrimary={handleSetPrimary}
        onDeleteItem={handleDeleteImage}
      />

      {/* Photo Categories CRUD Modal */}
      <Modal
        open={catModalOpen}
        title="Photo Categories"
        onCancel={() => {
          setCatModalOpen(false);
          setEditingCat(null);
        }}
        footer={null}
        width={430}
      >
        <div className="d-flex flex-column gap-3 py-2">
          <div className="d-flex align-items-center gap-2">
            <Input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onPressEnter={handleAddCategory}
              placeholder="New category name (e.g., Dining & Rooftop)"
            />
            <Button
              type="primary"
              loading={savingCat}
              icon={<FaPlus size={10} />}
              onClick={handleAddCategory}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Add
            </Button>
          </div>

          <div className="d-flex flex-column gap-2">
            {galleryCategories.map((cat) => {
              const isEditing = editingCat === cat;
              const count = categoryCounts[cat] ?? 0;
              return (
                <div
                  key={cat}
                  className="d-flex align-items-center justify-content-between gap-2 px-3 py-2 rounded-3 border"
                  style={{ borderColor: "#e2e8f0", background: "#f8fafc" }}
                >
                  {isEditing ? (
                    <Input
                      size="small"
                      value={editingCatVal}
                      onChange={(e) => setEditingCatVal(e.target.value)}
                      onPressEnter={() => handleRenameCategory(cat)}
                      autoFocus
                    />
                  ) : (
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <span className="text-truncate" style={{ fontWeight: 600, fontSize: 13, color: "#16284c" }}>
                        {cat}
                      </span>
                      <Tag style={{ margin: 0, fontSize: 11 }}>{count}</Tag>
                    </div>
                  )}

                  <div className="d-flex align-items-center gap-1 shrink-0">
                    {isEditing ? (
                      <>
                        <Button
                          size="small"
                          type="primary"
                          loading={savingCat}
                          icon={<FaCheck size={10} />}
                          onClick={() => handleRenameCategory(cat)}
                          style={{ background: "#16284c", borderColor: "#16284c" }}
                        />
                        <Button
                          size="small"
                          icon={<FaTimes size={10} />}
                          onClick={() => setEditingCat(null)}
                        />
                      </>
                    ) : (
                      <>
                        <Button
                          size="small"
                          icon={<FaEdit size={11} />}
                          onClick={() => {
                            setEditingCat(cat);
                            setEditingCatVal(cat);
                          }}
                        />
                        <Popconfirm
                          title={`Delete "${cat}"? Photos will move to ${galleryCategories.find((c) => c !== cat) || "Exterior"}.`}
                          okText="Delete"
                          okButtonProps={{ danger: true }}
                          disabled={galleryCategories.length <= 1}
                          onConfirm={() => handleDeleteCategory(cat)}
                        >
                          <Button
                            size="small"
                            danger
                            disabled={galleryCategories.length <= 1}
                            icon={<FaTrash size={11} />}
                          />
                        </Popconfirm>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Modal>
    </div>
  );
}
