import React, { useEffect, useMemo, useState } from "react";
import {
  Avatar,
  Button,
  Empty,
  Input,
  Popconfirm,
  Segmented,
  Select,
  Spin,
  Tag,
  message,
} from "antd";
import {
  FaCheck,
  FaEdit,
  FaLink,
  FaPlus,
  FaSyncAlt,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { del, get, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import {
  HOSPITALITY_SVG_ICONS,
  SVG_COLOR_THEMES,
  buildSvgDataUri,
  getPresetIconUri,
} from "../../../utils/amenityIcons";

export default function Aminities() {
  const { access_token } = getToken();
  const { profile } = getProfile();
  const [data, setData] = useState([]);
  const [roomsList, setRoomsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState("");

  // Form state
  const [editingItem, setEditingItem] = useState(null);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [iconSource, setIconSource] = useState("svg"); // 'svg' | 'local' | 'link'
  const [iconKey, setIconKey] = useState("pool");
  const [themeKey, setThemeKey] = useState("navy");
  const [customUrl, setCustomUrl] = useState("");
  const [localFile, setLocalFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [linkedRoomIds, setLinkedRoomIds] = useState([]);

  // Quick room-linking inline row
  const [linkingId, setLinkingId] = useState(null);
  const [linkingRooms, setLinkingRooms] = useState([]);
  const [savingLink, setSavingLink] = useState(false);

  const fetchAmenitiesAndRooms = async (q = searchText) => {
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const [amResp, rmResp] = await Promise.all([
        get(
          `/aminities-detail${q.trim() ? "/" + encodeURIComponent(q.trim()) : ""}`,
          header
        ),
        profile?.account_id
          ? get(`/rooms-detail/${profile.account_id}/0/100`, header)
          : Promise.resolve({ data: [] }),
      ]);
      setData(Array.isArray(amResp?.data) ? amResp.data : []);
      setRoomsList(Array.isArray(rmResp?.data) ? rmResp.data : []);
    } catch (err) {
      console.error(err);
      message.error("Could not load amenities");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchAmenitiesAndRooms(searchText), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [searchText, profile?.account_id]);

  const activeTheme =
    SVG_COLOR_THEMES.find((t) => t.key === themeKey) || SVG_COLOR_THEMES[0];
  const activeIcon =
    HOSPITALITY_SVG_ICONS.find((i) => i.key === iconKey) || HOSPITALITY_SVG_ICONS[0];

  const previewUri = useMemo(() => {
    if (iconSource === "local") {
      return localPreview || editingItem?.aminites_image || buildSvgDataUri(activeIcon.paths, activeTheme.stroke, activeTheme.bg);
    }
    if (iconSource === "link") {
      return customUrl.trim() || buildSvgDataUri(activeIcon.paths, activeTheme.stroke, activeTheme.bg);
    }
    return buildSvgDataUri(activeIcon.paths, activeTheme.stroke, activeTheme.bg);
  }, [iconSource, localPreview, customUrl, activeIcon, activeTheme, editingItem]);

  const resetForm = () => {
    setEditingItem(null);
    setName("");
    setDesc("");
    setIconSource("svg");
    setIconKey("pool");
    setThemeKey("navy");
    setCustomUrl("");
    setLocalFile(null);
    setLocalPreview("");
    setLinkedRoomIds([]);
  };

  const handlePickLocalFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalFile(file);
    setLocalPreview(URL.createObjectURL(file));
    setIconSource("local");
    e.target.value = "";
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      message.warning("Amenity name is required");
      return;
    }
    if (iconSource === "link" && !customUrl.trim()) {
      message.warning("Please enter an icon image or SVG URL");
      return;
    }
    if (iconSource === "local" && !localFile && !editingItem) {
      message.warning("Please choose a local SVG/PNG icon file");
      return;
    }

    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const formData = new FormData();
      formData.append("aminities_name", name.trim());
      formData.append("aminties_desc", desc.trim());
      formData.append("account_id", String(profile?.account_id || 1));
      formData.append("room_ids", JSON.stringify(linkedRoomIds));

      if (iconSource === "local" && localFile) {
        formData.append("icon_file", localFile);
      } else if (iconSource === "link") {
        formData.append("aminites_image", customUrl.trim());
      } else {
        formData.append(
          "aminites_image",
          buildSvgDataUri(activeIcon.paths, activeTheme.stroke, activeTheme.bg)
        );
      }

      if (editingItem) {
        formData.append("_method", "put");
        await post(`/aminities-detail/${editingItem.id}`, formData, header);
        message.success("Amenity updated");
      } else {
        await post("/aminities-detail", formData, header);
        message.success("Amenity added");
      }

      resetForm();
      fetchAmenitiesAndRooms(searchText);
    } catch (err) {
      console.error(err);
      message.error(err?.data?.message || "Failed to save amenity");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await del(`/aminities-detail/${id}`, { Authorization: "Bearer " + access_token });
      message.success("Amenity deleted");
      if (editingItem?.id === id) resetForm();
      fetchAmenitiesAndRooms(searchText);
    } catch {
      message.error("Could not delete amenity");
    }
  };

  const handleSaveLinks = async (amenityId) => {
    try {
      setSavingLink(true);
      await put(
        `/aminities-link/${amenityId}`,
        {
          account_id: profile?.account_id || 1,
          room_ids: linkingRooms,
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success("Room links updated live");
      setLinkingId(null);
      fetchAmenitiesAndRooms(searchText);
    } catch {
      message.error("Could not update stay links");
    } finally {
      setSavingLink(false);
    }
  };

  return (
    <div className="cnr-modern-form">
      <form
        onSubmit={handleSave}
        className="p-3 rounded-3 border mb-3"
        style={{ background: "#f8fafc", borderColor: "#dbe2ee" }}
      >
        <div className="d-flex justify-content-between align-items-center mb-2">
          <strong style={{ fontSize: 13, color: "#16284c" }}>
            {editingItem ? `Edit: ${editingItem.aminities_name}` : "Add New Amenity"}
          </strong>
          {editingItem && (
            <Button size="small" type="link" onClick={resetForm}>
              Cancel Edit
            </Button>
          )}
        </div>

        <div className="d-flex align-items-center gap-2 mb-2">
          <Avatar
            shape="square"
            size={40}
            src={previewUri}
            style={{ background: "#fff", border: "1px solid #cbd5e1", flexShrink: 0 }}
          />
          <Input
            placeholder="Amenity title (e.g., Heated Infinity Pool)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <Input
          placeholder="Short description for guests (optional)"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="mb-2"
        />

        {/* 3-Way Icon Source: Built-in SVG Library | Local Upload | External Link URL */}
        <Segmented
          block
          size="small"
          value={iconSource}
          onChange={setIconSource}
          options={[
            { label: "Hospitality SVGs", value: "svg" },
            { label: "Upload Local", value: "local" },
            { label: "Paste Link (URL)", value: "link" },
          ]}
          className="mb-2"
        />

        {iconSource === "svg" && (
          <>
            <div className="d-flex flex-wrap align-items-center gap-1 mb-2">
              <span style={{ fontSize: 11, fontWeight: 600, color: "#475569", marginRight: 4 }}>
                Tint:
              </span>
              {SVG_COLOR_THEMES.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setThemeKey(t.key)}
                  title={t.label}
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    border: themeKey === t.key ? "2px solid #0f172a" : "1px solid #cbd5e1",
                    background: t.bg,
                    color: t.stroke,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  {themeKey === t.key ? <FaCheck size={9} /> : null}
                </button>
              ))}
            </div>

            <div className="d-flex flex-wrap gap-1 mb-2" style={{ maxHeight: 145, overflowY: "auto" }}>
              {HOSPITALITY_SVG_ICONS.map((ic) => (
                <button
                  key={ic.key}
                  type="button"
                  onClick={() => {
                    setIconKey(ic.key);
                    if (!name.trim()) setName(ic.label);
                  }}
                  title={ic.label}
                  style={{
                    border: iconKey === ic.key ? "1.5px solid #1d57a8" : "1px solid #e2e8f0",
                    background: iconKey === ic.key ? "#eff6ff" : "#ffffff",
                    borderRadius: 8,
                    padding: "4px 6px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    cursor: "pointer",
                  }}
                >
                  <img src={getPresetIconUri(ic.key, themeKey)} alt={ic.label} style={{ width: 22, height: 22 }} />
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: "#334155" }}>{ic.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {iconSource === "local" && (
          <div className="p-2 rounded-3 border bg-white mb-2" style={{ borderColor: "#e2e8f0" }}>
            <label
              className="w-100 d-flex align-items-center justify-content-center gap-2 py-2 rounded-2"
              style={{
                border: "1.5px dashed #93c5fd",
                background: "#f8fbff",
                color: "#1d57a8",
                fontWeight: 600,
                fontSize: 12,
                cursor: "pointer",
                margin: 0,
              }}
            >
              <FaUpload size={12} />
              <span>{localFile ? localFile.name : "Choose Local SVG / PNG / WebP Icon"}</span>
              <input
                type="file"
                accept=".svg,.png,.jpg,.jpeg,.webp"
                onChange={handlePickLocalFile}
                style={{ display: "none" }}
              />
            </label>
          </div>
        )}

        {iconSource === "link" && (
          <Input
            prefix={<FaLink size={11} style={{ color: "#64748b" }} />}
            placeholder="https://example.com/icons/pool.svg"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            className="mb-2"
          />
        )}

        {/* Assign / Link to Stays & Rooms */}
        <div className="mb-2">
          <div style={{ fontSize: 11, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
            Link to Rooms (optional):
          </div>
          <Select
            mode="multiple"
            value={linkedRoomIds}
            onChange={setLinkedRoomIds}
            placeholder="Select stays to show this amenity..."
            style={{ width: "100%" }}
            options={roomsList.map((r) => ({
              value: Number(r.id),
              label: r.room_villa_name,
            }))}
          />
        </div>

        <Button
          type="primary"
          htmlType="submit"
          loading={saving}
          block
          icon={<FaPlus size={11} />}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 700 }}
        >
          {editingItem ? "Update Amenity" : "Save Amenity"}
        </Button>
      </form>

      <div className="d-flex gap-2 mb-2">
        <Input
          placeholder="Search amenities..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          allowClear
        />
        <Button icon={<FaSyncAlt size={12} />} onClick={() => fetchAmenitiesAndRooms(searchText)} />
      </div>

      <Spin spinning={loading}>
        {data.length === 0 ? (
          <Empty description="No amenities found" />
        ) : (
          <div className="d-flex flex-column gap-2">
            {data.map((item) => {
              const linkedCount = Array.isArray(item.linked_room_ids) ? item.linked_room_ids.length : 0;
              return (
                <div
                  key={item.id}
                  className="p-2 rounded-3 border bg-white"
                  style={{ borderColor: "#e2e8f0" }}
                >
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2 min-w-0">
                      <img
                        src={item.aminites_image}
                        alt={item.aminities_name}
                        style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, objectFit: "contain" }}
                      />
                      <div className="min-w-0">
                        <div className="text-truncate" style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
                          {item.aminities_name}
                        </div>
                        <div className="text-truncate" style={{ fontSize: 11, color: "#64748b" }}>
                          {linkedCount > 0 ? `Linked to ${linkedCount} stay(s)` : item.aminties_desc || "Global SVG icon"}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <Tag
                        color={linkedCount > 0 ? "blue" : "default"}
                        onClick={() => {
                          setLinkingId(linkingId === item.id ? null : item.id);
                          setLinkingRooms(item.linked_room_ids || []);
                        }}
                        style={{ margin: 0, fontSize: 10.5, cursor: "pointer", fontWeight: 600 }}
                      >
                        <FaLink size={9} className="me-1" />
                        Link ({linkedCount})
                      </Tag>
                      <Button
                        size="small"
                        icon={<FaEdit size={11} />}
                        onClick={() => {
                          setEditingItem(item);
                          setName(item.aminities_name || "");
                          setDesc(item.aminties_desc || "");
                          setLinkedRoomIds(item.linked_room_ids || []);
                          const img = item.aminites_image || "";
                          if (img.startsWith("http://") || img.startsWith("https://")) {
                            setIconSource("link");
                            setCustomUrl(img);
                          } else {
                            setIconSource("svg");
                          }
                        }}
                      />
                      <Popconfirm
                        title="Delete this amenity?"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => handleDelete(item.id)}
                      >
                        <Button size="small" danger icon={<FaTrash size={11} />} />
                      </Popconfirm>
                    </div>
                  </div>

                  {linkingId === item.id && (
                    <div className="mt-2 pt-2 border-top d-flex flex-column gap-2" style={{ borderColor: "#f1f5f9" }}>
                      <Select
                        mode="multiple"
                        value={linkingRooms}
                        onChange={setLinkingRooms}
                        placeholder="Select rooms for this amenity"
                        style={{ width: "100%" }}
                        options={roomsList.map((r) => ({
                          value: Number(r.id),
                          label: r.room_villa_name,
                        }))}
                      />
                      <div className="d-flex justify-content-end gap-2">
                        <Button size="small" onClick={() => setLinkingId(null)}>
                          Cancel
                        </Button>
                        <Button
                          size="small"
                          type="primary"
                          loading={savingLink}
                          onClick={() => handleSaveLinks(item.id)}
                          style={{ background: "#16284c", borderColor: "#16284c" }}
                        >
                          Save Links
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Spin>
    </div>
  );
}
