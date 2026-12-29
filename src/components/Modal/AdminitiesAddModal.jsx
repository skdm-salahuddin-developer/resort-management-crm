import React, { useEffect, useMemo, useState } from "react";
import { PlusOutlined } from "@ant-design/icons";
import {
  Button,
  Divider,
  Input,
  Modal,
  Segmented,
  Spin,
  Tooltip,
  message,
} from "antd";
import { FiCheck, FiEdit2, FiLink, FiSearch, FiTrash2, FiUpload } from "react-icons/fi";
import { del, get, post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import {
  HOSPITALITY_SVG_ICONS,
  SVG_COLOR_THEMES,
  buildSvgDataUri,
  getPresetIconUri,
} from "../../utils/amenityIcons";

const AdminitiesAddModal = ({
  setAminitiesList,
  aminitiesList,
  fetchAminties,
  triggerLabel = "Add Amenity",
  compact = false,
}) => {
  const { access_token } = getToken();
  const { profile } = getProfile();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchIcon, setSearchIcon] = useState("");
  const [iconSource, setIconSource] = useState("svg"); // 'svg' | 'local' | 'link'
  const [selectedIconKey, setSelectedIconKey] = useState("pool");
  const [selectedThemeKey, setSelectedThemeKey] = useState("navy");
  const [remoteIcons, setRemoteIcons] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [customUrl, setCustomUrl] = useState("");
  const [localFile, setLocalFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [amenityName, setAmenityName] = useState("");
  const [amenityDesc, setAmenityDesc] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [localList, setLocalList] = useState(aminitiesList || []);

  useEffect(() => {
    if (Array.isArray(aminitiesList)) {
      setLocalList(aminitiesList);
    }
  }, [aminitiesList]);

  const loadMasterList = async () => {
    try {
      const resp = await get("/aminities-detail", {
        Authorization: "Bearer " + access_token,
      });
      if (Array.isArray(resp?.data)) {
        setLocalList(resp.data);
        if (typeof setAminitiesList === "function") {
          setAminitiesList(resp.data);
        }
      }
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    if (isModalOpen) {
      loadMasterList();
    }
    // eslint-disable-next-line
  }, [isModalOpen]);

  const filteredIcons = useMemo(() => {
    const q = searchIcon.trim().toLowerCase();
    if (!q) return HOSPITALITY_SVG_ICONS;
    return HOSPITALITY_SVG_ICONS.filter(
      (i) => i.label.toLowerCase().includes(q) || i.keywords.toLowerCase().includes(q)
    );
  }, [searchIcon]);

  const activeTheme =
    SVG_COLOR_THEMES.find((t) => t.key === selectedThemeKey) || SVG_COLOR_THEMES[0];

  useEffect(() => {
    const term = searchIcon.trim();
    if (!isModalOpen || iconSource !== "svg" || term.length < 2) {
      setRemoteIcons([]);
      setSearchingRemote(false);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSearchingRemote(true);
        const resp = await fetch(
          `https://api.iconify.design/search?query=${encodeURIComponent(
            term
          )}&limit=30&prefixes=lucide,mdi,tabler,fa6-solid`,
          { signal: controller.signal }
        );
        if (!resp.ok) throw new Error("Icon search failed");
        const data = await resp.json();
        setRemoteIcons(Array.isArray(data?.icons) ? data.icons : []);
      } catch (err) {
        if (err?.name !== "AbortError") setRemoteIcons([]);
      } finally {
        setSearchingRemote(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isModalOpen, iconSource, searchIcon]);

  const previewImageUrl = useMemo(() => {
    const icon =
      HOSPITALITY_SVG_ICONS.find((i) => i.key === selectedIconKey) ||
      HOSPITALITY_SVG_ICONS[0];
    if (iconSource === "local") {
      return localPreview || buildSvgDataUri(icon.paths, activeTheme.stroke);
    }
    if (iconSource === "link") {
      return customUrl.trim() || buildSvgDataUri(icon.paths, activeTheme.stroke);
    }
    if (String(selectedIconKey || "").includes(":")) {
      return getPresetIconUri(selectedIconKey, activeTheme.stroke);
    }
    return buildSvgDataUri(icon.paths, activeTheme.stroke);
  }, [iconSource, localPreview, customUrl, selectedIconKey, activeTheme]);

  const resetForm = () => {
    setEditingId(null);
    setAmenityName("");
    setAmenityDesc("");
    setCustomUrl("");
    setLocalFile(null);
    setLocalPreview("");
    setIconSource("svg");
    setSelectedIconKey("pool");
    setSelectedThemeKey("navy");
  };

  const handleSave = async () => {
    if (!amenityName.trim()) {
      message.warning("Please enter an amenity name");
      return;
    }
    if (iconSource === "link" && !customUrl.trim()) {
      message.warning("Please enter an icon link URL");
      return;
    }
    if (iconSource === "local" && !localFile && !editingId) {
      message.warning("Please upload a local SVG/PNG icon file");
      return;
    }

    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const formData = new FormData();
      formData.append("aminities_name", amenityName.trim());
      formData.append("aminties_desc", amenityDesc.trim());
      formData.append("account_id", String(profile?.account_id || 1));

      if (iconSource === "local" && localFile) {
        formData.append("icon_file", localFile);
      } else {
        formData.append("aminites_image", previewImageUrl);
      }

      if (editingId) {
        formData.append("_method", "put");
        const resp = await post(`/aminities-detail/${editingId}`, formData, header);
        if (resp?.data) {
          const updated = localList.map((a) => (a.id === editingId ? resp.data : a));
          setLocalList(updated);
          if (typeof setAminitiesList === "function") setAminitiesList(updated);
        }
        message.success("Amenity updated");
      } else {
        const resp = await post("/aminities-detail", formData, header);
        const created = resp?.data || {
          id: resp?.id,
          aminities_name: amenityName.trim(),
          aminties_desc: amenityDesc.trim(),
          aminites_image: previewImageUrl,
        };
        const updated = [...localList, created];
        setLocalList(updated);
        if (typeof setAminitiesList === "function") setAminitiesList(updated);
        message.success("Amenity created");
      }

      if (typeof fetchAminties === "function") {
        fetchAminties("");
      }
      resetForm();
    } catch (err) {
      console.error(err);
      message.error(err?.data?.message || "Could not save amenity");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAmenity = async (id) => {
    try {
      setSaving(true);
      await del(`/aminities-detail/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      const updated = localList.filter((a) => a.id !== id);
      setLocalList(updated);
      if (typeof setAminitiesList === "function") setAminitiesList(updated);
      if (typeof fetchAminties === "function") fetchAminties("");
      if (editingId === id) resetForm();
      message.success("Amenity deleted");
    } catch (err) {
      console.error(err);
      message.error("Could not delete amenity");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setIsModalOpen(true)}
        size={compact ? "small" : "middle"}
        type={compact ? "default" : "dashed"}
        icon={<PlusOutlined />}
      >
        {triggerLabel}
      </Button>

      <Modal
        title={editingId ? "Edit Amenity" : "Amenities Manager"}
        open={isModalOpen}
        onCancel={() => {
          resetForm();
          setIsModalOpen(false);
        }}
        footer={null}
        width={840}
        centered
      >
        <Spin spinning={saving}>
          <div className="row g-3 pt-2">
            {/* Left: Create / Edit + Local File Upload + External Link + SVG Library */}
            <div className="col-12 col-lg-7">
              <div className="p-3 rounded-3 border" style={{ background: "#fafbfd", borderColor: "#e2e8f0" }}>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <strong style={{ fontSize: 13, color: "#16284c" }}>
                    {editingId ? "Update Amenity" : "New Amenity (SVG, Local Upload, or URL Link)"}
                  </strong>
                  {editingId && (
                    <Button size="small" type="link" onClick={resetForm}>
                      + New Instead
                    </Button>
                  )}
                </div>

                <div className="d-flex align-items-center gap-3 mb-2">
                  <img
                    src={previewImageUrl}
                    alt="Amenity Preview"
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      objectFit: "contain",
                      flexShrink: 0,
                    }}
                  />
                  <div className="flex-grow-1">
                    <Input
                      placeholder="Amenity name (e.g., Heated Infinity Pool)"
                      value={amenityName}
                      onChange={(e) => setAmenityName(e.target.value)}
                      className="mb-2"
                    />
                    <Input
                      placeholder="Short guest description (optional)"
                      value={amenityDesc}
                      onChange={(e) => setAmenityDesc(e.target.value)}
                    />
                  </div>
                </div>

                <Segmented
                  block
                  size="small"
                  value={iconSource}
                  onChange={setIconSource}
                  options={[
                    { label: "Built-in SVGs", value: "svg" },
                    { label: "Upload Local Icon", value: "local" },
                    { label: "Paste Icon Link", value: "link" },
                  ]}
                  className="mb-2"
                />

                {iconSource === "svg" && (
                  <>
                    <div className="d-flex flex-wrap align-items-center gap-2 my-2">
                      <span style={{ fontSize: 11.5, fontWeight: 600, color: "#475569" }}>
                        SVG Tint:
                      </span>
                      {SVG_COLOR_THEMES.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => setSelectedThemeKey(t.key)}
                          title={t.label}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            border: selectedThemeKey === t.key ? "2px solid #0f172a" : "1px solid #cbd5e1",
                            background: t.bg,
                            color: t.stroke,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                          }}
                        >
                          {selectedThemeKey === t.key ? <FiCheck size={11} /> : ""}
                        </button>
                      ))}
                    </div>

                    <Input
                      placeholder="Search SVG icons (e.g., pool, wifi, spa, chef, bonfire, view)..."
                      prefix={<FiSearch />}
                      value={searchIcon}
                      onChange={(e) => setSearchIcon(e.target.value)}
                      className="mb-2"
                      allowClear
                    />

                    <div
                      style={{
                        maxHeight: 205,
                        overflowY: "auto",
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))",
                        gap: 8,
                        padding: "2px",
                      }}
                    >
                      {filteredIcons.map((ic) => {
                        const uri = getPresetIconUri(ic.key, activeTheme.stroke);
                        const active = selectedIconKey === ic.key;
                        return (
                          <button
                            key={ic.key}
                            type="button"
                            onClick={() => {
                              setSelectedIconKey(ic.key);
                              if (!amenityName.trim()) setAmenityName(ic.label);
                            }}
                            style={{
                              border: active ? "1.5px solid #1d57a8" : "1px solid #e2e8f0",
                              background: active ? "#eff6ff" : "#ffffff",
                              borderRadius: 10,
                              padding: "8px 6px",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 4,
                              cursor: "pointer",
                            }}
                          >
                            <img src={uri} alt={ic.label} style={{ width: 28, height: 28, objectFit: "contain" }} />
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 600,
                                color: "#334155",
                                textAlign: "center",
                                lineHeight: 1.15,
                              }}
                            >
                              {ic.label}
                            </span>
                          </button>
                        );
                      })}
                      {searchingRemote && (
                        <div className="d-flex align-items-center justify-content-center py-2" style={{ gridColumn: "1 / -1" }}>
                          <Spin size="small" />
                        </div>
                      )}
                      {remoteIcons.map((iconId) => {
                        const uri = getPresetIconUri(iconId, activeTheme.stroke);
                        const active = selectedIconKey === iconId;
                        const shortName = String(iconId.split(":")[1] || iconId).replace(/-/g, " ");
                        return (
                          <button
                            key={iconId}
                            type="button"
                            title={iconId}
                            onClick={() => {
                              setSelectedIconKey(iconId);
                              if (!amenityName.trim()) setAmenityName(shortName);
                            }}
                            style={{
                              border: active ? "1.5px solid #1d57a8" : "1px solid #e2e8f0",
                              background: active ? "#eff6ff" : "#ffffff",
                              borderRadius: 10,
                              padding: "8px 6px",
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 4,
                              cursor: "pointer",
                            }}
                          >
                            <img src={uri} alt={shortName} loading="lazy" style={{ width: 24, height: 24, objectFit: "contain" }} />
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 600,
                                color: "#334155",
                                textAlign: "center",
                                lineHeight: 1.15,
                                maxWidth: "100%",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {shortName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {iconSource === "local" && (
                  <div className="p-3 rounded-3 border bg-white my-2" style={{ borderColor: "#e2e8f0" }}>
                    <label
                      className="w-100 d-flex flex-column align-items-center justify-content-center gap-2 py-4 rounded-3"
                      style={{
                        border: "1.5px dashed #93c5fd",
                        background: "#f8fbff",
                        color: "#1d57a8",
                        fontWeight: 600,
                        fontSize: 12.5,
                        cursor: "pointer",
                        margin: 0,
                      }}
                    >
                      <FiUpload size={20} />
                      <span>
                        {localFile ? localFile.name : "Upload local .SVG, .PNG, .JPG or .WEBP icon"}
                      </span>
                      <input
                        type="file"
                        accept=".svg,.png,.jpg,.jpeg,.webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setLocalFile(file);
                          setLocalPreview(URL.createObjectURL(file));
                          e.target.value = "";
                        }}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>
                )}

                {iconSource === "link" && (
                  <div className="my-2">
                    <Input
                      prefix={<FiLink />}
                      placeholder="https://example.com/icons/infinity-pool.svg"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                    />
                  </div>
                )}

                <Divider style={{ margin: "12px 0" }} />

                <Button
                  type="primary"
                  block
                  loading={saving}
                  onClick={handleSave}
                  style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 700 }}
                >
                  {editingId ? "Update Amenity" : "Save Amenity"}
                </Button>
              </div>
            </div>

            {/* Right: Live DB Amenities List */}
            <div className="col-12 col-lg-5">
              <div className="p-3 rounded-3 border h-100" style={{ borderColor: "#e2e8f0" }}>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <strong style={{ fontSize: 13, color: "#16284c" }}>
                    Active Amenities ({localList.length})
                  </strong>
                </div>

                <div style={{ maxHeight: 370, overflowY: "auto" }} className="d-flex flex-column gap-2">
                  {localList.map((item) => (
                    <div
                      key={item.id}
                      className="d-flex align-items-center justify-content-between gap-2 p-2 rounded-2 border"
                      style={{ borderColor: "#f1f5f9", background: "#ffffff" }}
                    >
                      <div className="d-flex align-items-center gap-2 min-w-0">
                        <img
                          src={item.aminites_image}
                          alt={item.aminities_name}
                          style={{ width: 28, height: 28, borderRadius: 7, flexShrink: 0, objectFit: "contain" }}
                        />
                        <div className="min-w-0">
                          <div className="text-truncate" style={{ fontSize: 12, fontWeight: 600, color: "#1e293b" }}>
                            {item.aminities_name}
                          </div>
                          {item.aminties_desc && (
                            <div className="text-truncate" style={{ fontSize: 10.5, color: "#64748b" }}>
                              {item.aminties_desc}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        <Tooltip title="Edit">
                          <Button
                            size="small"
                            icon={<FiEdit2 size={11} />}
                            onClick={() => {
                              setEditingId(item.id);
                              setAmenityName(item.aminities_name || "");
                              setAmenityDesc(item.aminties_desc || "");
                              const img = item.aminites_image || "";
                              if (img.startsWith("http://") || img.startsWith("https://")) {
                                setIconSource("link");
                                setCustomUrl(img);
                              } else {
                                setIconSource("svg");
                              }
                            }}
                          />
                        </Tooltip>
                        <Tooltip title="Delete">
                          <Button
                            size="small"
                            danger
                            icon={<FiTrash2 size={11} />}
                            onClick={() => handleDeleteAmenity(item.id)}
                          />
                        </Tooltip>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Spin>
      </Modal>
    </>
  );
};

export default AdminitiesAddModal;
