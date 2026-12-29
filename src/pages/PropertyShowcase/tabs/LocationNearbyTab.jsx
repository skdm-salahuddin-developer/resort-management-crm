import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Empty, Input, Popconfirm, Spin, Table, message } from "antd";
import {
  FaEdit,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaPlus,
  FaSave,
  FaTrash,
  FaUndo,
} from "react-icons/fa";
import { del, get, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import {
  getAttractionIconSrc,
  getPresetIconUri,
  guessAttractionIconKey,
} from "../../../utils/amenityIcons";
import { FittedIcon } from "../components/IconGridPicker";
import AttractionModal from "../modals/AttractionModal";

function resolveEmbedUrl(rawInput = "", fallbackAddress = "") {
  const trimmed = String(rawInput || "").trim();
  if (trimmed) {
    const iframeMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
    if (iframeMatch?.[1]) return iframeMatch[1].trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://maps.google.com/maps?q=${encodeURIComponent(trimmed)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
  }
  if (fallbackAddress) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(fallbackAddress)}&t=&z=13&ie=UTF8&iwloc=&output=embed`;
  }
  return "https://maps.google.com/maps?q=India&t=&z=5&ie=UTF8&iwloc=&output=embed";
}

export default function LocationNearbyTab({ roomId }) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [attractions, setAttractions] = useState([]);
  const [addressInfo, setAddressInfo] = useState({ address: "", city: "", state: "" });
  const [mapInput, setMapInput] = useState("");
  const [savingMap, setSavingMap] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalShowIcon, setModalShowIcon] = useState(true);
  const [editingAttr, setEditingAttr] = useState(null);
  const [saving, setSaving] = useState(false);
  const [attrForm, setAttrForm] = useState({
    category: "Transit & Arrival",
    name: "",
    distance: "",
  });
  const [iconSource, setIconSource] = useState("svg");
  const [iconKey, setIconKey] = useState("compass");
  const [customUrl, setCustomUrl] = useState("");
  const [localFile, setLocalFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");
  const [manualIconPicked, setManualIconPicked] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile?.account_id || !roomId) {
      setAttractions([]);
      setMapInput("");
      return;
    }
    try {
      setLoading(true);
      const resp = await get(
        `/property-meta/${profile.account_id}?room_id=${roomId}`,
        { Authorization: "Bearer " + access_token }
      );
      const data = resp?.data || {};
      setAttractions(Array.isArray(data.attractions) ? data.attractions : []);
      const acc = data.account || {};
      setAddressInfo({
        address: acc.address_one || "",
        city: acc.city || "",
        state: acc.state || "",
      });
      setMapInput(acc.map_embed_url || "");
    } catch {
      message.error("Could not load location and nearby attractions");
    } finally {
      setLoading(false);
    }
  }, [profile?.account_id, roomId, access_token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const fallbackQuery = useMemo(
    () =>
      [addressInfo.address, addressInfo.city, addressInfo.state, "India"]
        .filter(Boolean)
        .join(", "),
    [addressInfo]
  );

  const previewMapSrc = useMemo(
    () => resolveEmbedUrl(mapInput, fallbackQuery),
    [mapInput, fallbackQuery]
  );

  const previewIconUrl = useMemo(() => {
    if (iconSource === "local") {
      return localPreview || getPresetIconUri(iconKey || "compass");
    }
    if (iconSource === "link") {
      return customUrl.trim() || getPresetIconUri(iconKey || "compass");
    }
    return getPresetIconUri(iconKey || "compass");
  }, [iconSource, localPreview, customUrl, iconKey]);

  const handleSaveMap = async (overrideValue = undefined) => {
    if (!roomId || !profile?.account_id) return;
    const rawValue = overrideValue !== undefined ? overrideValue : mapInput;
    const cleaned = String(rawValue || "").trim();
    const extractedMatch = cleaned.match(/src\s*=\s*["']([^"']+)["']/i);
    const normalized = extractedMatch?.[1] ? extractedMatch[1].trim() : cleaned;

    try {
      setSavingMap(true);
      await put(
        `/property-meta/${profile.account_id}`,
        {
          room_id: roomId,
          map_embed_url: normalized,
        },
        { Authorization: "Bearer " + access_token }
      );
      setMapInput(normalized);
      message.success(normalized ? "Map location saved" : "Reset to automatic address map");
    } catch {
      message.error("Could not save map location");
    } finally {
      setSavingMap(false);
    }
  };

  const openAdd = (withIcon = true) => {
    setEditingAttr(null);
    setModalShowIcon(withIcon);
    setAttrForm({ category: "Transit & Arrival", name: "", distance: "" });
    setIconSource("svg");
    setIconKey("compass");
    setCustomUrl("");
    setLocalFile(null);
    setLocalPreview("");
    setManualIconPicked(false);
    setModalOpen(true);
  };

  const openEdit = (row, withIcon = true) => {
    setEditingAttr(row);
    setModalShowIcon(withIcon);
    const category = row.category || "Famous Place";
    const name = row.name || "";
    setAttrForm({
      category,
      name,
      distance: row.distance || "",
    });
    setIconKey(row.icon || guessAttractionIconKey(category, name));
    if (row.icon_url) {
      setIconSource("link");
      setCustomUrl(row.icon_url);
    } else {
      setIconSource("svg");
      setCustomUrl("");
    }
    setLocalFile(null);
    setLocalPreview("");
    setManualIconPicked(true);
    setModalOpen(true);
  };

  const handleSaveAttraction = async () => {
    if (!roomId) return;
    if (!attrForm.name.trim() || !attrForm.distance.trim()) {
      message.warning("Place name and travel time are required");
      return;
    }

    let resolvedIconUrl = "";
    if (modalShowIcon) {
      if (iconSource === "local") {
        if (!localFile) {
          message.warning("Please choose an SVG or image file");
          return;
        }
        try {
          setSaving(true);
          const fd = new FormData();
          fd.append("icon_file", localFile);
          const upRes = await post("/highlight-icon-upload", fd, {
            Authorization: "Bearer " + access_token,
            "Content-Type": "multipart/form-data",
          });
          resolvedIconUrl = upRes?.url || upRes?.path || "";
        } catch (err) {
          setSaving(false);
          message.error(err?.data?.message || "Could not upload icon file");
          return;
        }
      } else if (iconSource === "link") {
        resolvedIconUrl = customUrl.trim();
        if (!resolvedIconUrl) {
          message.warning("Please enter an icon URL");
          return;
        }
      }
    }

    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const chosenIcon =
        iconKey || guessAttractionIconKey(attrForm.category, attrForm.name);
      const payload = modalShowIcon
        ? {
            category: attrForm.category,
            icon: chosenIcon,
            icon_url: resolvedIconUrl || null,
            name: attrForm.name.trim(),
            distance: attrForm.distance.trim(),
          }
        : {
            category: attrForm.category,
            name: attrForm.name.trim(),
            distance: attrForm.distance.trim(),
          };
      if (editingAttr) {
        await put(`/property-attractions/${editingAttr.id}`, payload, header);
        message.success("Nearby place updated");
      } else {
        await post(
          "/property-attractions",
          { ...payload, account_id: profile.account_id, room_id: roomId },
          header
        );
        message.success("Nearby place added");
      }
      setModalOpen(false);
      await loadData();
    } catch {
      message.error("Could not save nearby place");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAttraction = async (id) => {
    try {
      await del(`/property-attractions/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Nearby place removed");
      await loadData();
    } catch {
      message.error("Could not delete nearby place");
    }
  };

  const handleFormChange = (nextForm) => {
    setAttrForm(nextForm);
    if (!manualIconPicked && !editingAttr) {
      setIconKey(guessAttractionIconKey(nextForm.category, nextForm.name));
    }
  };

  const columns = [
    {
      title: "Icon",
      key: "icon",
      width: 60,
      align: "center",
      render: (_, row) => (
        <FittedIcon src={getAttractionIconSrc(row)} size={24} />
      ),
    },
    {
      title: "Category",
      dataIndex: "category",
      key: "category",
      width: 220,
      render: (cat) => (
        <span style={{ fontSize: 12.5, fontWeight: 600, color: "#16284c" }}>
          {cat}
        </span>
      ),
    },
    {
      title: "Place Name",
      dataIndex: "name",
      key: "name",
      render: (name) => (
        <span style={{ fontSize: 13, fontWeight: 500, color: "#1e293b" }}>
          {name}
        </span>
      ),
    },
    {
      title: "Travel Time",
      dataIndex: "distance",
      key: "distance",
      width: 120,
      render: (dist) => (
        <span style={{ fontSize: 12.5, color: "#475569", fontWeight: 600 }}>
          {dist}
        </span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 98,
      render: (_, row) => (
        <div className="d-flex align-items-center gap-1">
          <Button size="small" icon={<FaEdit size={11} />} onClick={() => openEdit(row, true)} />
          <Popconfirm
            title="Remove this place?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteAttraction(row.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const cityTitle = addressInfo.city ? ` in ${addressInfo.city}` : "";

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-column gap-3">
        {/* 1. Map Location Card */}
        <div className="cnr-dash-card">
          <div
            className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom"
            style={{ borderColor: "#f1f5f9" }}
          >
            <span
              className="d-inline-flex align-items-center gap-2"
              style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}
            >
              <FaMapMarkedAlt size={14} style={{ color: "#13478a" }} />
              Map Location{addressInfo.city ? ` — ${addressInfo.city}` : ""}
            </span>

            <div className="d-flex align-items-center gap-2">
              {mapInput && (
                <Button
                  size="small"
                  icon={<FaUndo size={10} />}
                  disabled={!roomId || savingMap}
                  onClick={() => handleSaveMap("")}
                >
                  Reset to Auto
                </Button>
              )}
              <Button
                type="primary"
                size="small"
                loading={savingMap}
                disabled={!roomId}
                icon={<FaSave size={11} />}
                onClick={() => handleSaveMap()}
                style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
              >
                Save Map
              </Button>
            </div>
          </div>

          <div className="row g-3 align-items-start">
            <div className="col-12 col-lg-5">
              <label
                className="form-label mb-1"
                style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}
              >
                Google Maps Embed URL, iframe code, or address
              </label>
              <Input.TextArea
                rows={4}
                value={mapInput}
                onChange={(e) => setMapInput(e.target.value)}
                placeholder="Paste Google Maps embed URL / <iframe> code, or type an address (leave blank to use saved room address)"
                style={{ fontSize: 12.5 }}
              />
              {fallbackQuery && (
                <div className="mt-2" style={{ fontSize: 12, color: "#64748b" }}>
                  <strong style={{ color: "#334155" }}>Room Address:</strong> {fallbackQuery}
                </div>
              )}
            </div>

            <div className="col-12 col-lg-7">
              <div
                className="rounded-3 overflow-hidden border"
                style={{ borderColor: "#e2e8f0", height: 220, background: "#f8fafc" }}
              >
                <iframe
                  title={`Map preview ${addressInfo.city || ""}`}
                  src={previewMapSrc}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  style={{ width: "100%", height: "100%", border: 0, display: "block" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2. Nearby in {City} — Live 2-Column Text Layout (No Icons, Exact Website Mirror) */}
        <div className="cnr-dash-card">
          <div
            className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom"
            style={{ borderColor: "#f1f5f9" }}
          >
            <span
              className="d-inline-flex align-items-center gap-2"
              style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}
            >
              Nearby{cityTitle} ({attractions.length})
            </span>

            <Button
              type="primary"
              size="small"
              disabled={!roomId}
              icon={<FaPlus size={10} />}
              onClick={() => openAdd(false)}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Add Place
            </Button>
          </div>

          {attractions.length === 0 ? (
            <div className="py-3">
              <Empty description="No nearby places added yet" />
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                columnGap: 36,
                rowGap: 4,
              }}
            >
              {attractions.map((item) => (
                <div
                  key={item.id}
                  className="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom"
                  style={{ borderColor: "#f1f5f9", minWidth: 0 }}
                >
                  <span
                    className="text-truncate"
                    style={{ fontSize: 13, fontWeight: 500, color: "#1e293b", minWidth: 0, flex: 1 }}
                  >
                    {item.name}
                  </span>
                  <span
                    style={{ fontSize: 12.5, fontWeight: 600, color: "#64748b", whiteSpace: "nowrap" }}
                  >
                    {item.distance}
                  </span>
                  <div className="d-flex align-items-center gap-1 flex-shrink-0 ms-1">
                    <Button
                      size="small"
                      type="text"
                      icon={<FaEdit size={11} style={{ color: "#13478a" }} />}
                      onClick={() => openEdit(item, false)}
                    />
                    <Popconfirm
                      title="Remove this place?"
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteAttraction(item.id)}
                    >
                      <Button
                        size="small"
                        type="text"
                        danger
                        icon={<FaTrash size={11} />}
                      />
                    </Popconfirm>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Nearby Attractions (With Icons & Category CRUD Table) */}
        <div className="cnr-table-card">
          <div
            className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-bottom"
            style={{ borderColor: "#f1f5f9" }}
          >
            <span
              className="d-inline-flex align-items-center gap-2"
              style={{ fontWeight: 700, color: "#16284c", fontSize: 14 }}
            >
              <FaMapMarkerAlt size={13} style={{ color: "#13478a" }} />
              Nearby Attractions ({attractions.length})
            </span>

            <Button
              type="primary"
              size="small"
              disabled={!roomId}
              icon={<FaPlus size={10} />}
              onClick={() => openAdd(true)}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Add Attraction
            </Button>
          </div>

          {attractions.length === 0 ? (
            <div className="py-4">
              <Empty description="No nearby attractions added yet" />
            </div>
          ) : (
            <Table
              rowKey="id"
              size="middle"
              columns={columns}
              dataSource={attractions}
              pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </div>
      </div>

      <AttractionModal
        open={modalOpen}
        editing={Boolean(editingAttr)}
        showIconPicker={modalShowIcon}
        form={attrForm}
        onChangeForm={handleFormChange}
        iconSource={iconSource}
        onChangeIconSource={setIconSource}
        iconKey={iconKey}
        onChangeIconKey={(val) => {
          setIconKey(val);
          setManualIconPicked(true);
        }}
        customUrl={customUrl}
        onChangeCustomUrl={setCustomUrl}
        localFile={localFile}
        onSelectLocalFile={(file, preview) => {
          setLocalFile(file);
          setLocalPreview(preview);
        }}
        previewUrl={previewIconUrl}
        saving={saving}
        onCancel={() => setModalOpen(false)}
        onSave={handleSaveAttraction}
      />
    </Spin>
  );
}
