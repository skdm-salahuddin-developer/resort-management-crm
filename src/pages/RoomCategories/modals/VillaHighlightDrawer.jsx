import React, { useEffect, useState } from "react";
import {
  Button,
  Drawer,
  Input,
  InputNumber,
  Select,
  Switch,
  message,
} from "antd";
import { FaArrowDown, FaArrowUp, FaPlus, FaTrash } from "react-icons/fa";
import { post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import {
  VILLA_PACKAGE_FILTER_OPTIONS,
  VillaShowcaseIcon,
} from "../components/villaShowcaseIcons";
import VillaIconPicker from "../components/VillaIconPicker";

export default function VillaHighlightDrawer({
  open,
  section,
  nextSortOrder = 1,
  onClose,
  onSaved,
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [title, setTitle] = useState("");
  const [filterKey, setFilterKey] = useState("all");
  const [sortOrder, setSortOrder] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [items, setItems] = useState([{ icon: "home", label: "" }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (section) {
      setTitle(section.title || "");
      setFilterKey(section.filter_key || "all");
      setSortOrder(Number(section.sort_order || 1));
      setIsActive(section.is_active !== false);
      setItems(
        Array.isArray(section.items) && section.items.length > 0
          ? section.items.map((it) => ({
              icon: it.icon || "home",
              label: it.label || "",
            }))
          : [{ icon: "home", label: "" }]
      );
    } else {
      setTitle("");
      setFilterKey("all");
      setSortOrder(nextSortOrder);
      setIsActive(true);
      setItems([
        { icon: "home", label: "" },
        { icon: "wifi", label: "" },
      ]);
    }
  }, [open, section, nextSortOrder]);

  const updateItem = (idx, patch) => {
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const removeItem = (idx) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveItem = (idx, dir) => {
    setItems((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      message.warning("Please enter a section heading");
      return;
    }
    const cleanItems = items
      .map((it) => ({
        icon: it.icon || "home",
        label: String(it.label || "").trim(),
      }))
      .filter((it) => it.label !== "");
    if (cleanItems.length === 0) {
      message.warning("Add at least one amenity / feature item");
      return;
    }

    try {
      setSaving(true);
      const headers = { Authorization: "Bearer " + access_token };
      const payload = {
        account_id: profile?.account_id,
        title: cleanTitle,
        filter_key: filterKey || "all",
        sort_order: Number(sortOrder || 0),
        is_active: isActive,
        items: cleanItems,
      };
      if (section?.id) {
        await put(`/villa-showcase/${section.id}`, payload, headers);
        message.success("Highlight section updated");
      } else {
        await post("/villa-showcase", payload, headers);
        message.success("Highlight section added");
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      console.error(err);
      message.error("Could not save highlight section");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={section ? `Edit — ${section.title}` : "Add Villa Highlight Group"}
      open={open}
      width={520}
      onClose={onClose}
      destroyOnClose
      extra={
        <div className="d-flex align-items-center gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="primary"
            loading={saving}
            onClick={handleSave}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save Section
          </Button>
        </div>
      }
    >
      <div className="d-flex flex-column gap-3">
        {/* Live Preview mirroring customer website */}
        <div
          style={{
            borderTop: "1px solid #e8e1d7",
            borderBottom: "1px solid #e8e1d7",
            padding: "12px 0",
          }}
        >
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#64748b",
              marginBottom: 6,
            }}
          >
            Live Website Preview
          </div>
          <div
            style={{
              fontFamily: "Georgia, serif",
              fontSize: 18,
              fontWeight: 600,
              color: "#16284c",
              marginBottom: 8,
            }}
          >
            {title.trim() || "Section Heading"}
          </div>
          <div className="d-flex flex-column gap-1">
            {items
              .filter((it) => String(it.label || "").trim() !== "")
              .map((it, idx) => (
                <div
                  key={`${it.icon}-${idx}`}
                  className="d-flex align-items-center gap-2"
                  style={{ fontSize: 12.5, color: "#334155" }}
                >
                  <VillaShowcaseIcon iconKey={it.icon} size={14} color="#13478a" />
                  <span>{it.label}</span>
                </div>
              ))}
          </div>
        </div>

        <div>
          <label
            style={{
              display: "block",
              fontSize: 12,
              fontWeight: 600,
              color: "#334155",
              marginBottom: 4,
            }}
          >
            Section Heading *
          </label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Private Stays & Suites"
          />
        </div>

        <div className="row g-2">
          <div className="col-8">
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#334155",
                marginBottom: 4,
              }}
            >
              View More Link Target
            </label>
            <Select
              value={filterKey}
              onChange={setFilterKey}
              options={VILLA_PACKAGE_FILTER_OPTIONS}
              style={{ width: "100%" }}
            />
          </div>
          <div className="col-4">
            <label
              style={{
                display: "block",
                fontSize: 12,
                fontWeight: 600,
                color: "#334155",
                marginBottom: 4,
              }}
            >
              Order
            </label>
            <InputNumber
              min={0}
              value={sortOrder}
              onChange={(val) => setSortOrder(val ?? 0)}
              style={{ width: "100%" }}
            />
          </div>
        </div>

        <div className="d-flex align-items-center justify-content-between pt-1">
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "#334155" }}>
            Visible on Villa page
          </span>
          <Switch checked={isActive} onChange={setIsActive} />
        </div>

        <div style={{ borderTop: "1px solid #f1ede6", paddingTop: 12 }}>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#16284c" }}>
              Items ({items.length})
            </span>
            <Button
              size="small"
              icon={<FaPlus size={10} />}
              onClick={() =>
                setItems((prev) => [...prev, { icon: "home", label: "" }])
              }
            >
              Add Item
            </Button>
          </div>

          <div className="d-flex flex-column gap-2">
            {items.map((row, idx) => (
              <div key={idx} className="d-flex align-items-center gap-2">
                <VillaIconPicker
                  value={row.icon}
                  onChange={(nextIcon) => updateItem(idx, { icon: nextIcon })}
                />
                <Input
                  value={row.label}
                  onChange={(e) => updateItem(idx, { label: e.target.value })}
                  placeholder="Feature label (e.g. Private Villa)"
                  style={{ flex: 1 }}
                />
                <Button
                  size="small"
                  disabled={idx === 0}
                  icon={<FaArrowUp size={10} />}
                  onClick={() => moveItem(idx, -1)}
                />
                <Button
                  size="small"
                  disabled={idx === items.length - 1}
                  icon={<FaArrowDown size={10} />}
                  onClick={() => moveItem(idx, 1)}
                />
                <Button
                  size="small"
                  danger
                  disabled={items.length <= 1}
                  icon={<FaTrash size={10} />}
                  onClick={() => removeItem(idx)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Drawer>
  );
}
