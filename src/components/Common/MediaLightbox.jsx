import React, { useEffect, useState } from "react";
import { Modal, Tag, Button, Input, Select, message } from "antd";
import {
  FaChevronLeft,
  FaChevronRight,
  FaTimes,
  FaStar,
  FaEdit,
  FaTrash,
  FaCheck,
} from "react-icons/fa";
import fallbackResortImg from "../../assets/6321602.jpg";

const DEFAULT_CATEGORIES = [
  "Exterior",
  "Interior & Rooms",
  "Pool & Outdoor",
  "Washroom",
  "Banquet & Lawn",
];

export default function MediaLightbox({
  open,
  items = [],
  initialIndex = 0,
  onClose,
  editable = false,
  categories = DEFAULT_CATEGORIES,
  hideCaption = false,
  onUpdateItem,
  onSetPrimary,
  onDeleteItem,
}) {
  const [index, setIndex] = useState(initialIndex || 0);
  const [editing, setEditing] = useState(false);
  const [captionVal, setCaptionVal] = useState("");
  const [categoryVal, setCategoryVal] = useState("Exterior");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const safe = Math.min(Math.max(initialIndex || 0, 0), Math.max(items.length - 1, 0));
      setIndex(safe);
      setEditing(false);
    }
  }, [open, initialIndex, items.length]);

  const current = items[index] || null;

  useEffect(() => {
    if (current) {
      setCaptionVal(current.caption || current.images_desc || "");
      setCategoryVal(current.category || "Exterior");
    }
  }, [current]);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("cnr-lock-bg-scroll");
    document.documentElement.classList.add("cnr-lock-bg-scroll");
    const handleKey = (e) => {
      if (e.key === "Escape") onClose?.();
      if (e.key === "ArrowRight" && items.length > 1) {
        setIndex((prev) => (prev + 1) % items.length);
        setEditing(false);
      }
      if (e.key === "ArrowLeft" && items.length > 1) {
        setIndex((prev) => (prev - 1 + items.length) % items.length);
        setEditing(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.classList.remove("cnr-lock-bg-scroll");
      document.documentElement.classList.remove("cnr-lock-bg-scroll");
    };
  }, [open, items.length, onClose]);

  const handleSaveMeta = async () => {
    if (!current || !onUpdateItem) return;
    try {
      setSaving(true);
      await onUpdateItem(
        current,
        hideCaption
          ? { category: categoryVal }
          : { images_desc: captionVal, category: categoryVal }
      );
      setEditing(false);
    } catch (err) {
      message.error("Could not update image info");
    } finally {
      setSaving(false);
    }
  };

  if (!open || !current) return null;

  const src = current.url || current.image || fallbackResortImg;
  const label = current.caption || current.images_desc || "Room Image";

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      centered
      width={920}
      styles={{
        content: {
          background: "#0f172a",
          borderRadius: "14px",
          padding: "14px",
          border: "1px solid rgba(255,255,255,0.12)",
        },
        mask: { backgroundColor: "rgba(10, 17, 32, 0.85)" },
      }}
      destroyOnClose
    >
      {/* Header Bar */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <Tag
            style={{
              background: "rgba(255,255,255,0.12)",
              color: "#e2e8f0",
              border: "none",
              borderRadius: "6px",
              margin: 0,
              fontSize: "11px",
              fontWeight: 600,
            }}
          >
            {index + 1} / {items.length}
          </Tag>
          {current.category && (
            <Tag
              color="blue"
              style={{ margin: 0, borderRadius: "6px", fontSize: "11px", fontWeight: 600 }}
            >
              {current.category}
            </Tag>
          )}
          {current.is_primary && (
            <Tag
              color="gold"
              style={{ margin: 0, borderRadius: "6px", fontSize: "11px", fontWeight: 600 }}
            >
              Primary Cover
            </Tag>
          )}
        </div>

        <div className="d-flex align-items-center gap-2">
          {editable && onSetPrimary && !current.is_primary && (
            <Button
              size="small"
              icon={<FaStar />}
              onClick={() => onSetPrimary(current)}
              style={{
                background: "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)",
                color: "#fde047",
                fontSize: "11.5px",
              }}
            >
              Set Primary
            </Button>
          )}
          {editable && onUpdateItem && (
            <Button
              size="small"
              icon={<FaEdit />}
              onClick={() => setEditing((prev) => !prev)}
              style={{
                background: editing ? "#1d57a8" : "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)",
                color: "#ffffff",
                fontSize: "11.5px",
              }}
            >
              {editing ? "Cancel" : hideCaption ? "Category" : "Edit Info"}
            </Button>
          )}
          {editable && onDeleteItem && (
            <Button
              size="small"
              danger
              icon={<FaTrash />}
              onClick={async () => {
                await onDeleteItem(current);
                if (items.length <= 1) onClose?.();
                else setIndex((prev) => Math.max(0, prev - 1));
              }}
              style={{ fontSize: "11.5px" }}
            >
              Delete
            </Button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            style={{
              width: 30,
              height: 30,
              borderRadius: "8px",
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.08)",
              color: "#ffffff",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <FaTimes size={13} />
          </button>
        </div>
      </div>

      {/* Main Image Frame */}
      <div
        className="position-relative d-flex align-items-center justify-content-center"
        style={{
          background: "#020617",
          borderRadius: "10px",
          overflow: "hidden",
          height: "54vh",
          minHeight: 300,
          maxHeight: 520,
        }}
      >
        <img
          src={src}
          alt={label}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = fallbackResortImg;
          }}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            objectFit: "contain",
            display: "block",
            transition: "opacity 0.2s ease",
          }}
        />

        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                setIndex((prev) => (prev - 1 + items.length) % items.length);
                setEditing(false);
              }}
              aria-label="Previous image"
              style={{
                position: "absolute",
                left: 12,
                top: "50%",
                transform: "translateY(-50%)",
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.22)",
                background: "rgba(15, 23, 42, 0.72)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <FaChevronLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                setIndex((prev) => (prev + 1) % items.length);
                setEditing(false);
              }}
              aria-label="Next image"
              style={{
                position: "absolute",
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.22)",
                background: "rgba(15, 23, 42, 0.72)",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <FaChevronRight size={13} />
            </button>
          </>
        )}
      </div>

      {/* Category / Inline Edit Strip */}
      {(editing || !hideCaption) && (
        <div className="mt-3">
          {editing ? (
            <div className="row g-2 align-items-center">
              <div className={hideCaption ? "col-12 col-md-8" : "col-12 col-md-4"}>
                <Select
                  value={categoryVal}
                  onChange={setCategoryVal}
                  style={{ width: "100%" }}
                  options={(categories?.length ? categories : DEFAULT_CATEGORIES).map((c) => ({
                    label: c,
                    value: c,
                  }))}
                />
              </div>
              {!hideCaption && (
                <div className="col-12 col-md-6">
                  <Input
                    value={captionVal}
                    onChange={(e) => setCaptionVal(e.target.value)}
                    placeholder="Photo caption..."
                  />
                </div>
              )}
              <div className={hideCaption ? "col-12 col-md-4" : "col-12 col-md-2"}>
                <Button
                  type="primary"
                  icon={<FaCheck />}
                  loading={saving}
                  onClick={handleSaveMeta}
                  className="w-100"
                  style={{ background: "#1d57a8", borderColor: "#1d57a8" }}
                >
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <div style={{ color: "#e2e8f0", fontSize: "13px", fontWeight: 500 }}>
              {label}
            </div>
          )}
        </div>
      )}

      {/* Thumbnail Strip */}
      {items.length > 1 && (
        <div
          className="d-flex align-items-center gap-2 mt-3 pt-2"
          style={{
            overflowX: "auto",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {items.map((thumb, idx) => (
            <button
              key={thumb.id || idx}
              type="button"
              onClick={() => {
                setIndex(idx);
                setEditing(false);
              }}
              style={{
                width: 64,
                height: 44,
                padding: 0,
                borderRadius: "6px",
                overflow: "hidden",
                flexShrink: 0,
                cursor: "pointer",
                border:
                  idx === index
                    ? "2px solid #60a5fa"
                    : "1px solid rgba(255,255,255,0.16)",
                opacity: idx === index ? 1 : 0.6,
                background: "#020617",
              }}
            >
              <img
                src={thumb.url || thumb.image || fallbackResortImg}
                alt={thumb.caption || thumb.images_desc || "Thumbnail"}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallbackResortImg;
                }}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
