import React, { useState } from "react";
import {
  Button,
  Col,
  Drawer,
  Empty,
  Input,
  Popconfirm,
  Row,
  Spin,
  Switch,
  Table,
  Tag,
  message,
} from "antd";
import {
  FaArrowDown,
  FaArrowUp,
  FaEdit,
  FaPlus,
  FaSave,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import { put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import VillaIconPicker from "../components/VillaIconPicker";
import {
  VillaShowcaseIcon,
  getPackageFilterLabel,
} from "../components/villaShowcaseIcons";

function guessGroupIconKey(title = "") {
  const l = String(title || "").toLowerCase();
  if (l.includes("bath") || l.includes("room")) return "home";
  if (l.includes("food") || l.includes("drink") || l.includes("dining")) return "utensils";
  if (l.includes("kid") || l.includes("family")) return "smile";
  if (l.includes("workspace") || l.includes("av") || l.includes("meeting")) return "projector";
  if (l.includes("outdoor") || l.includes("pool") || l.includes("garden")) return "tree";
  return "star";
}

function InlinePackageKnowMoreEditor({ pkg, onSaved, onCancel }) {
  const { access_token } = getToken();
  const [bhkType, setBhkType] = useState(pkg.bhk_type || "");
  const [parkingLabel, setParkingLabel] = useState(pkg.parking_label || "");
  const [isNonSmoking, setIsNonSmoking] = useState(pkg.is_non_smoking !== false);
  const [features, setFeatures] = useState(
    Array.isArray(pkg.features)
      ? pkg.features.map((f) => ({
          icon: f?.icon || "home",
          label: String(f?.label || ""),
        }))
      : []
  );
  const [groups, setGroups] = useState(
    Array.isArray(pkg.spec_groups)
      ? pkg.spec_groups.map((g) => ({
          icon: g?.icon || guessGroupIconKey(g?.title),
          title: String(g?.title || ""),
          items: Array.isArray(g?.items) ? g.items.map((it) => String(it || "")) : [],
        }))
      : []
  );
  const [saving, setSaving] = useState(false);

  // Inline expand-below editor for perks
  const [addingPerk, setAddingPerk] = useState(false);
  const [editingPerkIdx, setEditingPerkIdx] = useState(null);
  const [perkDraft, setPerkDraft] = useState({ icon: "home", label: "" });

  // Inline expand-below editor for detail groups
  const [addingGroup, setAddingGroup] = useState(false);
  const [editingGroupIdx, setEditingGroupIdx] = useState(null);
  const [groupDraft, setGroupDraft] = useState({ icon: "home", title: "", items: [""] });

  const openAddPerk = () => {
    setEditingPerkIdx(null);
    setAddingPerk(true);
    setPerkDraft({ icon: "home", label: "" });
  };

  const toggleEditPerk = (idx) => {
    setAddingPerk(false);
    if (editingPerkIdx === idx) {
      setEditingPerkIdx(null);
      return;
    }
    const row = features[idx];
    if (!row) return;
    setEditingPerkIdx(idx);
    setPerkDraft({ icon: row.icon || "home", label: row.label || "" });
  };

  const applyPerk = () => {
    const cleanLabel = String(perkDraft.label || "").trim();
    if (!cleanLabel) {
      message.warning("Please enter a perk label");
      return;
    }
    const cleanRow = { icon: perkDraft.icon || "home", label: cleanLabel };
    if (addingPerk) {
      setFeatures((prev) => [...prev, cleanRow]);
      setAddingPerk(false);
    } else if (editingPerkIdx !== null) {
      setFeatures((prev) => prev.map((r, i) => (i === editingPerkIdx ? cleanRow : r)));
      setEditingPerkIdx(null);
    }
  };

  const movePerk = (idx, dir) => {
    setEditingPerkIdx(null);
    setFeatures((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = tmp;
      return copy;
    });
  };

  const openAddGroup = () => {
    setEditingGroupIdx(null);
    setAddingGroup(true);
    setGroupDraft({ icon: "home", title: "", items: [""] });
  };

  const toggleEditGroup = (idx) => {
    setAddingGroup(false);
    if (editingGroupIdx === idx) {
      setEditingGroupIdx(null);
      return;
    }
    const row = groups[idx];
    if (!row) return;
    setEditingGroupIdx(idx);
    setGroupDraft({
      icon: row.icon || guessGroupIconKey(row.title),
      title: row.title || "",
      items: Array.isArray(row.items) && row.items.length > 0 ? [...row.items] : [""],
    });
  };

  const applyGroup = () => {
    const cleanTitle = String(groupDraft.title || "").trim();
    const cleanItems = (Array.isArray(groupDraft.items) ? groupDraft.items : [])
      .map((it) => String(it || "").trim())
      .filter(Boolean);
    if (!cleanTitle) {
      message.warning("Please enter a group title");
      return;
    }
    if (cleanItems.length === 0) {
      message.warning("Add at least one item in this group");
      return;
    }
    const cleanRow = {
      icon: groupDraft.icon || guessGroupIconKey(cleanTitle),
      title: cleanTitle,
      items: cleanItems,
    };
    if (addingGroup) {
      setGroups((prev) => [...prev, cleanRow]);
      setAddingGroup(false);
    } else if (editingGroupIdx !== null) {
      setGroups((prev) => prev.map((g, i) => (i === editingGroupIdx ? cleanRow : g)));
      setEditingGroupIdx(null);
    }
  };

  const moveGroup = (gIdx, dir) => {
    setEditingGroupIdx(null);
    setGroups((prev) => {
      const target = gIdx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[gIdx];
      copy[gIdx] = copy[target];
      copy[target] = tmp;
      return copy;
    });
  };

  const handleSaveAll = async () => {
    const cleanFeatures = features
      .map((f) => ({ icon: f.icon || "home", label: String(f.label || "").trim() }))
      .filter((f) => f.label !== "");
    const cleanSpecGroups = groups
      .map((g) => ({
        icon: g.icon || guessGroupIconKey(g.title),
        title: String(g.title || "").trim(),
        items: (Array.isArray(g.items) ? g.items : [])
          .map((it) => String(it || "").trim())
          .filter(Boolean),
      }))
      .filter((g) => g.title !== "" && g.items.length > 0);

    try {
      setSaving(true);
      await put(
        `/villa-packages/${pkg.id}`,
        {
          name: pkg.name,
          bhk_type: bhkType.trim(),
          parking_label: parkingLabel.trim(),
          is_non_smoking: isNonSmoking,
          features: cleanFeatures,
          spec_groups: cleanSpecGroups,
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success(`${pkg.name} Know More updated`);
      onSaved?.();
    } catch {
      message.error("Could not save Know More details");
    } finally {
      setSaving(false);
    }
  };

  const renderPerkEditor = (onClose) => (
    <div
      className="p-3 rounded-3 border"
      style={{ background: "#ffffff", borderColor: "#cbd5e1" }}
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
        <span
          style={{
            width: 34,
            height: 32,
            borderRadius: 6,
            border: "1px solid #d9d9d9",
            background: "#f8fafc",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <VillaShowcaseIcon iconKey={perkDraft.icon} size={15} color="#13478a" />
        </span>
        <Input
          value={perkDraft.label}
          onChange={(e) => setPerkDraft((prev) => ({ ...prev, label: e.target.value }))}
          onPressEnter={applyPerk}
          placeholder="e.g. Board games & kids welcome kit"
          style={{ flex: 1, minWidth: 200 }}
        />
        <Button size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="small"
          type="primary"
          onClick={applyPerk}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          Done
        </Button>
      </div>
      <VillaIconPicker
        inline
        value={perkDraft.icon}
        onChange={(nextIcon) => setPerkDraft((prev) => ({ ...prev, icon: nextIcon }))}
      />
    </div>
  );

  const renderGroupEditor = (onClose) => (
    <div
      className="p-3 rounded-3 border d-flex flex-column gap-2"
      style={{ background: "#ffffff", borderColor: "#cbd5e1" }}
    >
      <div className="d-flex flex-wrap align-items-center gap-2">
        <span
          style={{
            width: 34,
            height: 32,
            borderRadius: 6,
            border: "1px solid #d9d9d9",
            background: "#f8fafc",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <VillaShowcaseIcon iconKey={groupDraft.icon} size={15} color="#13478a" />
        </span>
        <Input
          value={groupDraft.title}
          onChange={(e) => setGroupDraft((prev) => ({ ...prev, title: e.target.value }))}
          placeholder="Group title (e.g. Room & Bath, Food & Drink, Kids)"
          style={{ flex: 1, minWidth: 200 }}
        />
        <Button size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button
          size="small"
          type="primary"
          onClick={applyGroup}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          Done
        </Button>
      </div>

      <VillaIconPicker
        inline
        value={groupDraft.icon}
        onChange={(nextIcon) => setGroupDraft((prev) => ({ ...prev, icon: nextIcon }))}
      />

      <div className="pt-1">
        <div className="d-flex align-items-center justify-content-between mb-1">
          <span style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}>
            Items ({(groupDraft.items || []).length})
          </span>
          <Button
            size="small"
            icon={<FaPlus size={10} />}
            onClick={() =>
              setGroupDraft((prev) => ({ ...prev, items: [...(prev.items || []), ""] }))
            }
          >
            Add Item
          </Button>
        </div>
        <div className="row g-2">
          {(groupDraft.items || []).map((val, iIdx) => (
            <div key={iIdx} className="col-12 col-md-6">
              <div className="d-flex align-items-center gap-1">
                <Input
                  size="small"
                  value={val}
                  onChange={(e) =>
                    setGroupDraft((prev) => ({
                      ...prev,
                      items: prev.items.map((it, j) => (j === iIdx ? e.target.value : it)),
                    }))
                  }
                  placeholder="e.g. Private bathroom"
                />
                <Button
                  size="small"
                  danger
                  disabled={(groupDraft.items || []).length <= 1}
                  icon={<FaTrash size={10} />}
                  onClick={() =>
                    setGroupDraft((prev) => ({
                      ...prev,
                      items: prev.items.filter((_, j) => j !== iIdx),
                    }))
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const perkData = features.map((f, idx) => ({ ...f, _idx: idx }));
  const groupData = groups.map((g, idx) => ({ ...g, _idx: idx }));

  return (
    <div
      className="d-flex flex-column gap-3 p-3 rounded-3 border"
      style={{ background: "#f7f8fb", borderColor: "#e2e8f0" }}
    >
      {/* Header Specs */}
      <div className="bg-white rounded-3 border p-3" style={{ borderColor: "#e8e1d7" }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <span style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
            Header Specs
          </span>
          <div className="d-flex align-items-center gap-2">
            <Button size="small" onClick={onCancel} disabled={saving}>
              Close
            </Button>
            <Button
              size="small"
              type="primary"
              loading={saving}
              icon={<FaSave size={10} />}
              onClick={handleSaveAll}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Save Changes
            </Button>
          </div>
        </div>
        <Row gutter={[12, 8]}>
          <Col xs={24} sm={9}>
            <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>
              Layout / BHK
            </label>
            <Input
              size="small"
              value={bhkType}
              onChange={(e) => setBhkType(e.target.value)}
              placeholder="e.g. 2 BHK Family Villa"
            />
          </Col>
          <Col xs={24} sm={9}>
            <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>
              Parking Label
            </label>
            <Input
              size="small"
              value={parkingLabel}
              onChange={(e) => setParkingLabel(e.target.value)}
              placeholder="e.g. Private Parking"
            />
          </Col>
          <Col xs={24} sm={6} className="d-flex flex-column justify-content-end pb-1">
            <label className="form-label mb-1" style={{ fontSize: 11.5, fontWeight: 600 }}>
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

      {/* Included Perks — inline expand-below row editor */}
      <div className="bg-white rounded-3 border p-3" style={{ borderColor: "#e8e1d7" }}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
            Included in This Package ({features.length})
          </span>
          <Button size="small" icon={<FaPlus size={10} />} onClick={openAddPerk}>
            Add Perk
          </Button>
        </div>

        {addingPerk && (
          <div className="mb-2">{renderPerkEditor(() => setAddingPerk(false))}</div>
        )}

        {perkData.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No included perks yet" />
        ) : (
          <Table
            rowKey="_idx"
            size="small"
            pagination={false}
            dataSource={perkData}
            columns={[
              {
                title: "Order",
                key: "order",
                width: 78,
                align: "center",
                render: (_, r) => (
                  <div className="d-inline-flex">
                    <Button
                      size="small"
                      type="text"
                      disabled={r._idx === 0}
                      icon={<FaArrowUp size={10} />}
                      onClick={() => movePerk(r._idx, -1)}
                    />
                    <Button
                      size="small"
                      type="text"
                      disabled={r._idx === features.length - 1}
                      icon={<FaArrowDown size={10} />}
                      onClick={() => movePerk(r._idx, 1)}
                    />
                  </div>
                ),
              },
              {
                title: "Perk",
                key: "perk",
                render: (_, r) => (
                  <div className="d-flex align-items-center gap-2">
                    <VillaShowcaseIcon iconKey={r.icon} size={14} color="#13478a" />
                    <span style={{ fontWeight: 600, fontSize: 12.5, color: "#16284c" }}>
                      {r.label}
                    </span>
                  </div>
                ),
              },
              {
                title: "Actions",
                key: "actions",
                width: 118,
                align: "center",
                render: (_, r) => (
                  <div className="d-inline-flex gap-1">
                    <Button
                      size="small"
                      type={editingPerkIdx === r._idx ? "primary" : "default"}
                      icon={<FaEdit size={10} />}
                      onClick={() => toggleEditPerk(r._idx)}
                      style={
                        editingPerkIdx === r._idx
                          ? { background: "#16284c", borderColor: "#16284c" }
                          : undefined
                      }
                    >
                      {editingPerkIdx === r._idx ? "Close" : "Edit"}
                    </Button>
                    <Popconfirm
                      title="Remove this perk?"
                      okText="Remove"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => {
                        if (editingPerkIdx === r._idx) setEditingPerkIdx(null);
                        setFeatures((prev) => prev.filter((_, i) => i !== r._idx));
                      }}
                    >
                      <Button size="small" danger icon={<FaTrash size={10} />} />
                    </Popconfirm>
                  </div>
                ),
              },
            ]}
            expandable={{
              showExpandColumn: false,
              expandedRowKeys: editingPerkIdx !== null ? [editingPerkIdx] : [],
              expandedRowRender: () => renderPerkEditor(() => setEditingPerkIdx(null)),
            }}
          />
        )}
      </div>

      {/* Detail Groups — inline expand-below row editor */}
      <div className="bg-white rounded-3 border p-3" style={{ borderColor: "#e8e1d7" }}>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <span style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
            Detail Groups ({groups.length})
          </span>
          <Button size="small" icon={<FaPlus size={10} />} onClick={openAddGroup}>
            Add Group
          </Button>
        </div>

        {addingGroup && (
          <div className="mb-2">{renderGroupEditor(() => setAddingGroup(false))}</div>
        )}

        {groupData.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No detail groups yet" />
        ) : (
          <Table
            rowKey="_idx"
            size="small"
            pagination={false}
            dataSource={groupData}
            columns={[
              {
                title: "Order",
                key: "order",
                width: 78,
                align: "center",
                render: (_, r) => (
                  <div className="d-inline-flex">
                    <Button
                      size="small"
                      type="text"
                      disabled={r._idx === 0}
                      icon={<FaArrowUp size={10} />}
                      onClick={() => moveGroup(r._idx, -1)}
                    />
                    <Button
                      size="small"
                      type="text"
                      disabled={r._idx === groups.length - 1}
                      icon={<FaArrowDown size={10} />}
                      onClick={() => moveGroup(r._idx, 1)}
                    />
                  </div>
                ),
              },
              {
                title: "Group & Items",
                key: "group",
                render: (_, r) => (
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <VillaShowcaseIcon
                        iconKey={r.icon || guessGroupIconKey(r.title)}
                        size={14}
                        color="#13478a"
                      />
                      <span style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
                        {r.title}
                      </span>
                      <Tag style={{ margin: 0, fontSize: 10 }}>
                        {(r.items || []).length} items
                      </Tag>
                    </div>
                    <div style={{ fontSize: 11.5, color: "#475569", paddingLeft: 22 }}>
                      {(r.items || []).join(" • ")}
                    </div>
                  </div>
                ),
              },
              {
                title: "Actions",
                key: "actions",
                width: 118,
                align: "center",
                render: (_, r) => (
                  <div className="d-inline-flex gap-1">
                    <Button
                      size="small"
                      type={editingGroupIdx === r._idx ? "primary" : "default"}
                      icon={<FaEdit size={10} />}
                      onClick={() => toggleEditGroup(r._idx)}
                      style={
                        editingGroupIdx === r._idx
                          ? { background: "#16284c", borderColor: "#16284c" }
                          : undefined
                      }
                    >
                      {editingGroupIdx === r._idx ? "Close" : "Edit"}
                    </Button>
                    <Popconfirm
                      title="Delete this detail group?"
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => {
                        if (editingGroupIdx === r._idx) setEditingGroupIdx(null);
                        setGroups((prev) => prev.filter((_, i) => i !== r._idx));
                      }}
                    >
                      <Button size="small" danger icon={<FaTrash size={10} />} />
                    </Popconfirm>
                  </div>
                ),
              },
            ]}
            expandable={{
              showExpandColumn: false,
              expandedRowKeys: editingGroupIdx !== null ? [editingGroupIdx] : [],
              expandedRowRender: () => renderGroupEditor(() => setEditingGroupIdx(null)),
            }}
          />
        )}
      </div>
    </div>
  );
}

export default function VillaKnowMoreTab({
  packages = [],
  loading = false,
  onReload,
}) {
  const [activePkg, setActivePkg] = useState(null);

  const totalGroups = packages.reduce(
    (sum, p) => sum + (Array.isArray(p.spec_groups) ? p.spec_groups.length : 0),
    0
  );

  const mainColumns = [
    {
      title: "Package",
      key: "package",
      width: "24%",
      render: (_, pkg) => (
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
            {pkg.name}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
            {(() => {
              const catLabel = getPackageFilterLabel(pkg.category_key);
              if (catLabel.toLowerCase() === String(pkg.name || "").trim().toLowerCase()) {
                return null;
              }
              return (
                <Tag
                  color="blue"
                  style={{
                    margin: 0,
                    fontSize: 10,
                    lineHeight: "16px",
                    padding: "0 5px",
                  }}
                >
                  {catLabel}
                </Tag>
              );
            })()}
            {pkg.bhk_type && (
              <span style={{ fontSize: 11, color: "#64748b" }}>
                {pkg.bhk_type}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Included Perks",
      key: "perks",
      width: "26%",
      render: (_, pkg) => {
        const list = Array.isArray(pkg.features) ? pkg.features : [];
        if (list.length === 0) {
          return <span style={{ fontSize: 12, color: "#94a3b8" }}>None</span>;
        }
        return (
          <div className="d-flex flex-column gap-1">
            {list.slice(0, 4).map((f, idx) => (
              <div
                key={`${f.label}-${idx}`}
                className="d-flex align-items-center gap-2"
                style={{ fontSize: 12, color: "#334155" }}
              >
                <VillaShowcaseIcon iconKey={f.icon} size={13} color="#13478a" />
                <span className="text-truncate">{f.label}</span>
              </div>
            ))}
            {list.length > 4 && (
              <span style={{ fontSize: 11, color: "#64748b" }}>
                +{list.length - 4} more
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Detail Groups",
      key: "groups",
      render: (_, pkg) => {
        const list = Array.isArray(pkg.spec_groups) ? pkg.spec_groups : [];
        if (list.length === 0) {
          return (
            <span style={{ fontSize: 12, color: "#94a3b8" }}>
              Uses property defaults
            </span>
          );
        }
        return (
          <div className="d-flex flex-column gap-1">
            {list.map((g, idx) => (
              <div
                key={`${g.title}-${idx}`}
                className="d-flex align-items-start gap-2"
                style={{ fontSize: 12, color: "#334155" }}
              >
                <span style={{ marginTop: 2, flexShrink: 0 }}>
                  <VillaShowcaseIcon
                    iconKey={g.icon || guessGroupIconKey(g.title)}
                    size={12.5}
                    color="#13478a"
                  />
                </span>
                <div>
                  <strong style={{ color: "#16284c" }}>{g.title}:</strong>{" "}
                  <span style={{ color: "#475569" }}>
                    {(Array.isArray(g.items) ? g.items : []).join(" • ")}
                  </span>
                </div>
              </div>
            ))}
          </div>
        );
      },
    },
    {
      title: "Action",
      key: "action",
      width: 100,
      align: "center",
      render: (_, pkg) => (
        <Button
          size="small"
          icon={<FaEdit size={11} />}
          onClick={() => setActivePkg(pkg)}
        >
          Edit
        </Button>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span style={{ fontSize: 15, fontWeight: 700, color: "#16284c" }}>
            Know More Details ({totalGroups} Groups)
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
            Shows in Know More Popup
          </span>
        </div>

        <Button
          size="small"
          icon={<FaSyncAlt size={11} />}
          onClick={() => onReload?.()}
        />
      </div>

      <div className="cnr-table-card">
        {packages.length === 0 ? (
          <div className="py-5">
            <Empty description="No villa packages yet." />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="middle"
            columns={mainColumns}
            dataSource={packages}
            pagination={false}
          />
        )}
      </div>

      {/* Sidebar Drawer for the package; individual perks & groups expand inline directly below their row */}
      <Drawer
        open={Boolean(activePkg)}
        width={700}
        destroyOnClose
        onClose={() => setActivePkg(null)}
        title={`Know More — ${activePkg?.name || ""}`}
        styles={{ body: { background: "#f7f8fb", padding: 14 } }}
      >
        {activePkg && (
          <InlinePackageKnowMoreEditor
            key={activePkg.id}
            pkg={activePkg}
            onCancel={() => setActivePkg(null)}
            onSaved={() => {
              setActivePkg(null);
              onReload?.();
            }}
          />
        )}
      </Drawer>
    </Spin>
  );
}
