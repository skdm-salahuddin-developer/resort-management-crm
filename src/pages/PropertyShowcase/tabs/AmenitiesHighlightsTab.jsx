import React, { useEffect, useState } from "react";
import { Button, Empty, Popconfirm, Spin, Table, message } from "antd";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { getProfile, getToken } from "../../../services/Authentication";
import { get, post, put } from "../../../services/ApiRouting";
import {
  detectPresetKeyFromUri,
  getHighlightIconSrc,
  getPresetIconUri,
  guessHighlightIcon,
  isLegacyBoxedSvgUri,
  matchAmenityIconUri,
  normalizeHighlightRow,
} from "../../../utils/amenityIcons";
import { FittedIcon } from "../components/IconGridPicker";
import AmenityModal from "../modals/AmenityModal";
import HighlightModal from "../modals/HighlightModal";

export default function AmenitiesHighlightsTab({ roomId }) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [savingAmenity, setSavingAmenity] = useState(false);
  const [savingHighlight, setSavingHighlight] = useState(false);

  // Amenities State
  const [amenities, setAmenities] = useState([]);
  const [selectedAmenityIds, setSelectedAmenityIds] = useState([]);
  const [amenityModalOpen, setAmenityModalOpen] = useState(false);
  const [amenityModalMode, setAmenityModalMode] = useState("existing");
  const [pickedExistingAmenityIds, setPickedExistingAmenityIds] = useState([]);
  const [editingAmenity, setEditingAmenity] = useState(null);
  const [amenityName, setAmenityName] = useState("");
  const [amenityDesc, setAmenityDesc] = useState("");
  const [iconSource, setIconSource] = useState("svg");
  const [iconKey, setIconKey] = useState("pool");
  const [customUrl, setCustomUrl] = useState("");
  const [localFile, setLocalFile] = useState(null);
  const [localPreview, setLocalPreview] = useState("");

  // Highlights State
  const [highlights, setHighlights] = useState([]);
  const [highlightsCatalog, setHighlightsCatalog] = useState([]);
  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [highlightModalMode, setHighlightModalMode] = useState("existing");
  const [pickedExistingLabels, setPickedExistingLabels] = useState([]);
  const [editingHighlightOldLabel, setEditingHighlightOldLabel] = useState(null);
  const [highlightIcon, setHighlightIcon] = useState("villa");
  const [highlightLabel, setHighlightLabel] = useState("");
  const [hlIconSource, setHlIconSource] = useState("svg");
  const [hlCustomUrl, setHlCustomUrl] = useState("");
  const [hlLocalFile, setHlLocalFile] = useState(null);
  const [hlLocalPreview, setHlLocalPreview] = useState("");
  const [hlManualIconPicked, setHlManualIconPicked] = useState(false);

  const loadData = async () => {
    if (!profile?.account_id || !roomId) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const [amResp, metaResp] = await Promise.all([
        get("/aminities-detail", header),
        get(`/property-meta/${profile.account_id}?room_id=${roomId}`, header),
      ]);
      setAmenities(Array.isArray(amResp?.data) ? amResp.data : []);
      setSelectedAmenityIds(
        Array.isArray(metaResp?.data?.selected_amenity_ids)
          ? metaResp.data.selected_amenity_ids.map(Number)
          : []
      );
      const rawHl = Array.isArray(metaResp?.data?.account?.highlights)
        ? metaResp.data.account.highlights
        : [];
      setHighlights(rawHl.map(normalizeHighlightRow).filter((h) => h.label));
      const rawCat = Array.isArray(metaResp?.data?.master_highlights)
        ? metaResp.data.master_highlights
        : [];
      setHighlightsCatalog(rawCat.map(normalizeHighlightRow).filter((h) => h.label));
    } catch (err) {
      console.error(err);
      message.error("Could not load amenities & highlights");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line
  }, [profile?.account_id, roomId]);

  const updateLinkedAmenities = async (nextIds) => {
    if (!profile?.account_id || !roomId) return;
    const cleanIds = nextIds.map(Number);
    setSelectedAmenityIds(cleanIds);
    try {
      await put(
        `/property-meta/${profile.account_id}`,
        { room_id: roomId, amenity_ids: cleanIds },
        { Authorization: "Bearer " + access_token }
      );
      message.success("Room amenities updated");
    } catch {
      message.error("Could not update room amenities");
      loadData();
    }
  };

  const addedAmenities = amenities.filter((am) =>
    selectedAmenityIds.includes(Number(am.id))
  );
  const availableAmenitiesToPick = amenities.filter(
    (am) => !selectedAmenityIds.includes(Number(am.id))
  );
  const hlLowerSet = new Set(highlights.map((h) => h.label.trim().toLowerCase()));
  const availableHighlightsToPick = highlightsCatalog.filter(
    (h) => !hlLowerSet.has(h.label.trim().toLowerCase())
  );

  const amenityPreviewUrl =
    iconSource === "local"
      ? localPreview || getPresetIconUri(iconKey)
      : iconSource === "link"
      ? customUrl.trim() || getPresetIconUri(iconKey)
      : getPresetIconUri(iconKey);

  const hlPreviewUrl =
    hlIconSource === "local"
      ? hlLocalPreview || getPresetIconUri(highlightIcon)
      : hlIconSource === "link"
      ? hlCustomUrl.trim() || getPresetIconUri(highlightIcon)
      : getPresetIconUri(highlightIcon);

  const openAddAmenity = () => {
    setEditingAmenity(null);
    setAmenityName("");
    setAmenityDesc("");
    setIconSource("svg");
    setIconKey("pool");
    setCustomUrl("");
    setLocalFile(null);
    setLocalPreview("");
    setPickedExistingAmenityIds([]);
    setAmenityModalMode(availableAmenitiesToPick.length > 0 ? "existing" : "new");
    setAmenityModalOpen(true);
  };

  const openEditAmenity = (am) => {
    setEditingAmenity(am);
    setAmenityName(am.aminities_name || "");
    setAmenityDesc(am.aminties_desc || "");
    const rawIcon = String(am.aminites_image || "");
    const detected = detectPresetKeyFromUri(rawIcon, am.aminities_name);
    if (
      detected &&
      (isLegacyBoxedSvgUri(rawIcon) || !rawIcon || rawIcon.startsWith("data:image/svg+xml"))
    ) {
      setIconSource("svg");
      setIconKey(detected);
      setCustomUrl("");
    } else {
      setIconSource("link");
      setCustomUrl(rawIcon);
    }
    setLocalFile(null);
    setLocalPreview("");
    setAmenityModalOpen(true);
  };

  const handleSaveAmenity = async () => {
    if (!editingAmenity && amenityModalMode === "existing") {
      if (pickedExistingAmenityIds.length === 0) {
        message.warning("Please select at least one amenity");
        return;
      }
      setSavingAmenity(true);
      await updateLinkedAmenities(
        Array.from(new Set([...selectedAmenityIds, ...pickedExistingAmenityIds.map(Number)]))
      );
      setSavingAmenity(false);
      setAmenityModalOpen(false);
      return;
    }

    if (!amenityName.trim()) {
      message.warning("Please enter amenity name");
      return;
    }
    if (iconSource === "link" && !customUrl.trim()) {
      message.warning("Please enter icon URL");
      return;
    }
    if (iconSource === "local" && !localFile && !editingAmenity) {
      message.warning("Please choose an icon file");
      return;
    }
    try {
      setSavingAmenity(true);
      const header = { Authorization: "Bearer " + access_token };
      const fd = new FormData();
      fd.append("aminities_name", amenityName.trim());
      fd.append("aminties_desc", amenityDesc.trim());
      fd.append("account_id", String(profile?.account_id || 1));
      if (iconSource === "local" && localFile) fd.append("icon_file", localFile);
      else fd.append("aminites_image", amenityPreviewUrl);

      if (editingAmenity) {
        fd.append("_method", "put");
        await post(`/aminities-detail/${editingAmenity.id}`, fd, header);
        message.success("Amenity updated");
      } else {
        const created = await post("/aminities-detail", fd, header);
        const newId = Number(created?.id || created?.data?.id || 0);
        if (newId > 0 && roomId) {
          await put(
            `/property-meta/${profile.account_id}`,
            { room_id: roomId, amenity_ids: Array.from(new Set([...selectedAmenityIds, newId])) },
            header
          );
        }
        message.success("Amenity added");
      }
      setAmenityModalOpen(false);
      await loadData();
    } catch (err) {
      message.error(err?.data?.message || "Could not save amenity");
    } finally {
      setSavingAmenity(false);
    }
  };

  const persistHighlights = async (nextList, msg) => {
    if (!roomId) return;
    try {
      setSavingHighlight(true);
      const clean = nextList
        .filter((h) => h.label && h.label.trim())
        .map((h) => {
          const item = { label: h.label.trim(), icon: h.icon || guessHighlightIcon(h.label) };
          if (h.iconUrl) item.iconUrl = h.iconUrl;
          return item;
        });
      await put(
        `/property-meta/${profile.account_id}`,
        { room_id: roomId, highlights: clean },
        { Authorization: "Bearer " + access_token }
      );
      message.success(msg);
      await loadData();
    } catch {
      message.error("Could not save highlight");
    } finally {
      setSavingHighlight(false);
    }
  };

  const openAddHighlight = () => {
    setEditingHighlightOldLabel(null);
    setHighlightIcon("villa");
    setHighlightLabel("");
    setHlIconSource("svg");
    setHlCustomUrl("");
    setHlLocalFile(null);
    setHlLocalPreview("");
    setHlManualIconPicked(false);
    setPickedExistingLabels([]);
    setHighlightModalMode(availableHighlightsToPick.length > 0 ? "existing" : "new");
    setHighlightModalOpen(true);
  };

  const openEditHighlight = (row) => {
    setEditingHighlightOldLabel(row.label);
    setHighlightIcon(row.icon || guessHighlightIcon(row.label));
    setHighlightLabel(row.label || "");
    if (row.iconUrl) {
      setHlIconSource("link");
      setHlCustomUrl(row.iconUrl);
    } else {
      setHlIconSource("svg");
      setHlCustomUrl("");
    }
    setHlLocalFile(null);
    setHlLocalPreview("");
    setHlManualIconPicked(true);
    setHighlightModalOpen(true);
  };

  const handleSaveHighlight = async () => {
    if (editingHighlightOldLabel === null && highlightModalMode === "existing") {
      if (pickedExistingLabels.length === 0) {
        message.warning("Please select at least one highlight");
        return;
      }
      const pickedRows = availableHighlightsToPick.filter((h) =>
        pickedExistingLabels.includes(h.label)
      );
      await persistHighlights(
        [...highlights, ...pickedRows],
        `${pickedRows.length} highlight${pickedRows.length === 1 ? "" : "s"} added`
      );
      setHighlightModalOpen(false);
      return;
    }

    const cleanLabel = highlightLabel.trim();
    if (!cleanLabel) {
      message.warning("Please enter highlight text");
      return;
    }

    let resolvedIconUrl = "";
    if (hlIconSource === "local") {
      if (!hlLocalFile) {
        message.warning("Please select an SVG or image file");
        return;
      }
      try {
        setSavingHighlight(true);
        const fd = new FormData();
        fd.append("icon_file", hlLocalFile);
        const upRes = await post("/highlight-icon-upload", fd, {
          Authorization: "Bearer " + access_token,
          "Content-Type": "multipart/form-data",
        });
        resolvedIconUrl = upRes?.url || upRes?.path || "";
      } catch (err) {
        setSavingHighlight(false);
        message.error(err?.data?.message || "Could not upload icon file");
        return;
      }
    } else if (hlIconSource === "link") {
      resolvedIconUrl = hlCustomUrl.trim();
      if (!resolvedIconUrl) {
        message.warning("Please paste an icon image URL");
        return;
      }
    }

    const chosenIcon = highlightIcon || guessHighlightIcon(cleanLabel);
    const entry = resolvedIconUrl
      ? { label: cleanLabel, icon: chosenIcon, iconUrl: resolvedIconUrl }
      : { label: cleanLabel, icon: chosenIcon };

    const isEdit = editingHighlightOldLabel !== null;
    const oldLower = isEdit ? editingHighlightOldLabel.trim().toLowerCase() : "";
    const nextList = isEdit
      ? highlights.map((item) =>
          item.label.trim().toLowerCase() === oldLower ? entry : item
        )
      : [...highlights, entry];

    await persistHighlights(nextList, isEdit ? "Highlight updated" : "Highlight added");
    setHighlightModalOpen(false);
  };

  const amenityColumns = [
    {
      title: "Icon",
      key: "icon",
      width: 60,
      render: (_, am) => {
        const raw = am.aminites_image || "";
        return (
          <FittedIcon
            src={raw && !isLegacyBoxedSvgUri(raw) ? raw : matchAmenityIconUri(am.aminities_name)}
          />
        );
      },
    },
    {
      title: "Amenity",
      dataIndex: "aminities_name",
      key: "name",
      render: (txt) => (
        <span style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>{txt}</span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, am) => (
        <div className="d-flex align-items-center gap-1">
          <Button size="small" icon={<FaEdit size={11} />} onClick={() => openEditAmenity(am)} />
          <Popconfirm
            title="Remove this amenity?"
            okText="Remove"
            okButtonProps={{ danger: true }}
            onConfirm={() =>
              updateLinkedAmenities(
                selectedAmenityIds.filter((aid) => Number(aid) !== Number(am.id))
              )
            }
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const highlightColumns = [
    {
      title: "Icon",
      key: "icon",
      width: 60,
      render: (_, hl) => {
        const src = getHighlightIconSrc(hl);
        return (
          <FittedIcon
            src={
              src && !isLegacyBoxedSvgUri(src)
                ? src
                : getPresetIconUri(hl.icon || guessHighlightIcon(hl.label))
            }
          />
        );
      },
    },
    {
      title: "Highlight",
      dataIndex: "label",
      key: "label",
      render: (txt) => (
        <span style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>{txt}</span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, hl) => (
        <div className="d-flex align-items-center gap-1">
          <Button size="small" icon={<FaEdit size={11} />} onClick={() => openEditHighlight(hl)} />
          <Popconfirm
            title="Delete this highlight?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() =>
              persistHighlights(
                highlights.filter(
                  (item) => item.label.trim().toLowerCase() !== hl.label.trim().toLowerCase()
                ),
                "Highlight deleted"
              )
            }
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-column gap-3">
        <div className="cnr-table-card">
          <div
            className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
            style={{ borderColor: "#f1f5f9" }}
          >
            <strong style={{ fontSize: 14, color: "#16284c" }}>
              Amenities ({addedAmenities.length})
            </strong>
            <Button
              type="primary"
              size="small"
              icon={<FaPlus size={10} />}
              onClick={openAddAmenity}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Add Amenity
            </Button>
          </div>
          {addedAmenities.length === 0 ? (
            <div className="py-4">
              <Empty description="No amenities added to this room yet" />
            </div>
          ) : (
            <Table
              rowKey="id"
              size="middle"
              columns={amenityColumns}
              dataSource={addedAmenities}
              pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </div>

        <div className="cnr-table-card">
          <div
            className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom"
            style={{ borderColor: "#f1f5f9" }}
          >
            <strong style={{ fontSize: 14, color: "#16284c" }}>
              Highlights ({highlights.length})
            </strong>
            <Button
              type="primary"
              size="small"
              icon={<FaPlus size={10} />}
              onClick={openAddHighlight}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Add Highlight
            </Button>
          </div>
          {highlights.length === 0 ? (
            <div className="py-4">
              <Empty description="No highlights added to this room yet" />
            </div>
          ) : (
            <Table
              rowKey={(r, i) => `${r.label}-${i}`}
              size="middle"
              columns={highlightColumns}
              dataSource={highlights}
              pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }}
            />
          )}
        </div>
      </div>

      <AmenityModal
        open={amenityModalOpen}
        editingAmenity={editingAmenity}
        modalMode={amenityModalMode}
        onChangeMode={setAmenityModalMode}
        availableAmenities={availableAmenitiesToPick}
        pickedExistingIds={pickedExistingAmenityIds}
        onToggleExistingId={(aid, checked) =>
          setPickedExistingAmenityIds((prev) =>
            checked ? [...prev, aid] : prev.filter((id) => id !== aid)
          )
        }
        amenityName={amenityName}
        onChangeName={setAmenityName}
        iconSource={iconSource}
        onChangeIconSource={setIconSource}
        iconKey={iconKey}
        onChangeIconKey={setIconKey}
        customUrl={customUrl}
        onChangeCustomUrl={setCustomUrl}
        localFile={localFile}
        onSelectLocalFile={(file, preview) => {
          setLocalFile(file);
          setLocalPreview(preview);
        }}
        previewUrl={amenityPreviewUrl}
        saving={savingAmenity}
        onCancel={() => setAmenityModalOpen(false)}
        onSave={handleSaveAmenity}
      />

      <HighlightModal
        open={highlightModalOpen}
        editingOldLabel={editingHighlightOldLabel}
        modalMode={highlightModalMode}
        onChangeMode={setHighlightModalMode}
        availableHighlights={availableHighlightsToPick}
        pickedLabels={pickedExistingLabels}
        onToggleLabel={(label, checked) =>
          setPickedExistingLabels((prev) =>
            checked ? [...prev, label] : prev.filter((l) => l !== label)
          )
        }
        highlightLabel={highlightLabel}
        onChangeLabel={(val) => {
          setHighlightLabel(val);
          if (!hlManualIconPicked && editingHighlightOldLabel === null) {
            setHighlightIcon(guessHighlightIcon(val));
          }
        }}
        iconSource={hlIconSource}
        onChangeIconSource={setHlIconSource}
        iconKey={highlightIcon}
        onChangeIconKey={(val) => {
          setHighlightIcon(val);
          setHlManualIconPicked(true);
        }}
        customUrl={hlCustomUrl}
        onChangeCustomUrl={setHlCustomUrl}
        localFile={hlLocalFile}
        onSelectLocalFile={(file, preview) => {
          setHlLocalFile(file);
          setHlLocalPreview(preview);
        }}
        previewUrl={hlPreviewUrl}
        saving={savingHighlight}
        onCancel={() => setHighlightModalOpen(false)}
        onSave={handleSaveHighlight}
      />
    </Spin>
  );
}
