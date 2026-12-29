import React, { useEffect, useState } from "react";
import { Button, Empty, Popconfirm, Spin, Table, message } from "antd";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { FiChevronRight } from "react-icons/fi";
import { getProfile, getToken } from "../../../services/Authentication";
import { get, put } from "../../../services/ApiRouting";
import { FlatPresetIcon } from "../components/IconGridPicker";
import {
  DEFAULT_FACILITIES,
  DEFAULT_HOUSE_RULES,
  guessFacilityIconKey,
  normalizeGroupEntry,
  normalizePopularEntry,
} from "../components/rulesConstants";
import HouseRuleModal from "../modals/HouseRuleModal";
import TopFacilityModal from "../modals/TopFacilityModal";
import FacilityCategoryModal from "../modals/FacilityCategoryModal";

export default function HouseRulesFacilitiesTab({ roomId }) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [savingRules, setSavingRules] = useState(false);
  const [savingFac, setSavingFac] = useState(false);

  const [rules, setRules] = useState([]);
  const [popular, setPopular] = useState([]);
  const [groups, setGroups] = useState([]);

  // Rule Modal State
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRuleIdx, setEditingRuleIdx] = useState(null);
  const [ruleForm, setRuleForm] = useState({ icon: "info", label: "", value: "", note: "" });

  // Top Facility Modal State
  const [popularModalOpen, setPopularModalOpen] = useState(false);
  const [editingPopularIdx, setEditingPopularIdx] = useState(null);
  const [popularForm, setPopularForm] = useState({ label: "", icon: "wifi" });

  // Facility Category Modal State
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroupIdx, setEditingGroupIdx] = useState(null);
  const [groupForm, setGroupForm] = useState({ title: "", icon: "tub", items: [] });
  const [newGroupItemText, setNewGroupItemText] = useState("");

  const fetchData = async () => {
    if (!profile?.account_id || !roomId) return;
    try {
      setLoading(true);
      const resp = await get(
        `/property-meta/${profile.account_id}?room_id=${roomId}`,
        { Authorization: "Bearer " + access_token }
      );
      const acc = resp?.data?.account || {};
      const loadedFac =
        acc.facilities && typeof acc.facilities === "object" ? acc.facilities : null;
      setRules(Array.isArray(acc.house_rules) ? acc.house_rules : []);
      setPopular(
        Array.isArray(loadedFac?.popular)
          ? loadedFac.popular.map(normalizePopularEntry).filter(Boolean)
          : []
      );
      setGroups(
        Array.isArray(loadedFac?.groups)
          ? loadedFac.groups.map(normalizeGroupEntry).filter(Boolean)
          : []
      );
    } catch {
      message.error("Could not load house rules & facilities");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, [profile?.account_id, roomId]);

  const persistRules = async (nextRules, msg = "House rules saved") => {
    if (!profile?.account_id || !roomId) return;
    try {
      setSavingRules(true);
      await put(
        `/property-meta/${profile.account_id}`,
        { room_id: roomId, house_rules: nextRules },
        { Authorization: "Bearer " + access_token }
      );
      setRules(nextRules);
      message.success(msg);
    } catch {
      message.error("Could not save house rules");
    } finally {
      setSavingRules(false);
    }
  };

  const persistFacilities = async (nextPopular, nextGroups, msg = "Facilities saved") => {
    if (!profile?.account_id || !roomId) return;
    try {
      setSavingFac(true);
      await put(
        `/property-meta/${profile.account_id}`,
        { room_id: roomId, facilities: { popular: nextPopular, groups: nextGroups } },
        { Authorization: "Bearer " + access_token }
      );
      setPopular(nextPopular);
      setGroups(nextGroups);
      message.success(msg);
    } catch {
      message.error("Could not save facilities");
    } finally {
      setSavingFac(false);
    }
  };

  const handleSaveRule = async () => {
    if (!ruleForm.label.trim() || !ruleForm.value.trim()) {
      message.warning("Rule title and details are required");
      return;
    }
    const clean = {
      icon: ruleForm.icon || "info",
      label: ruleForm.label.trim(),
      value: ruleForm.value.trim(),
      note: ruleForm.note.trim(),
    };
    const next =
      editingRuleIdx !== null
        ? rules.map((r, i) => (i === editingRuleIdx ? clean : r))
        : [...rules, clean];
    setRuleModalOpen(false);
    await persistRules(next, editingRuleIdx !== null ? "House rule updated" : "House rule added");
  };

  const handleSavePopular = async () => {
    const label = popularForm.label.trim();
    if (!label) {
      message.warning("Facility name is required");
      return;
    }
    const entry = { label, icon: popularForm.icon || guessFacilityIconKey(label) };
    const nextPop =
      editingPopularIdx !== null
        ? popular.map((p, i) => (i === editingPopularIdx ? entry : p))
        : [...popular, entry];
    setPopularModalOpen(false);
    await persistFacilities(
      nextPop,
      groups,
      editingPopularIdx !== null ? "Facility updated" : "Facility added"
    );
  };

  const handleSaveGroup = async () => {
    const title = groupForm.title.trim();
    if (!title) {
      message.warning("Category title is required");
      return;
    }
    const pendingLabel = newGroupItemText.trim();
    const rawItems = pendingLabel
      ? [...(groupForm.items || []), { label: pendingLabel }]
      : groupForm.items || [];
    const items = rawItems
      .map((it) => {
        const lbl = String(it?.label || "").trim();
        return lbl ? { label: lbl } : null;
      })
      .filter(Boolean);
    const icon = groupForm.icon || guessFacilityIconKey(title);
    const nextGroups =
      editingGroupIdx !== null
        ? groups.map((g, i) => (i === editingGroupIdx ? { title, icon, items } : g))
        : [...groups, { title, icon, items }];
    setGroupModalOpen(false);
    await persistFacilities(
      popular,
      nextGroups,
      editingGroupIdx !== null ? "Category updated" : "Category added"
    );
  };

  const ruleColumns = [
    {
      title: "Rule",
      dataIndex: "label",
      key: "label",
      width: 210,
      render: (txt) => (
        <span style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>{txt}</span>
      ),
    },
    {
      title: "Details",
      key: "value",
      render: (_, row) => (
        <div>
          <div style={{ color: "#1e293b", fontSize: 13 }}>{row.value}</div>
          {row.note ? (
            <div style={{ color: "#64748b", fontSize: 11.5, marginTop: 2 }}>{row.note}</div>
          ) : null}
        </div>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, row, idx) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => {
              setEditingRuleIdx(idx);
              setRuleForm({
                icon: row.icon || "info",
                label: row.label || "",
                value: row.value || "",
                note: row.note || "",
              });
              setRuleModalOpen(true);
            }}
          />
          <Popconfirm
            title="Remove this rule?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => persistRules(rules.filter((_, i) => i !== idx), "House rule removed")}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const popularColumns = [
    { title: "Icon", key: "icon", width: 60, render: (_, r) => <FlatPresetIcon iconKey={r.icon} /> },
    {
      title: "Facility",
      dataIndex: "label",
      key: "label",
      render: (txt) => (
        <span style={{ fontWeight: 600, color: "#16284c", fontSize: 13 }}>{txt}</span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, row, idx) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => {
              setEditingPopularIdx(idx);
              setPopularForm({ label: row.label || "", icon: row.icon || guessFacilityIconKey(row.label) });
              setPopularModalOpen(true);
            }}
          />
          <Popconfirm
            title="Remove facility?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() =>
              persistFacilities(popular.filter((_, i) => i !== idx), groups, "Facility removed")
            }
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const groupColumns = [
    { title: "Icon", key: "icon", width: 60, render: (_, g) => <FlatPresetIcon iconKey={g.icon} /> },
    {
      title: "Category",
      dataIndex: "title",
      key: "title",
      width: 190,
      render: (txt, g) => (
        <div>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>{txt}</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {(g.items || []).length} {(g.items || []).length === 1 ? "item" : "items"}
          </div>
        </div>
      ),
    },
    {
      title: "Facilities Included",
      key: "items",
      render: (_, g) => (
        <div className="d-flex flex-wrap align-items-center" style={{ columnGap: 14, rowGap: 5 }}>
          {(g.items || []).length === 0 ? (
            <span style={{ fontSize: 12, color: "#94a3b8" }}>No items added</span>
          ) : (
            (g.items || []).map((it, iIdx) => (
              <span
                key={`${it.label}-${iIdx}`}
                className="d-inline-flex align-items-center"
                style={{ fontSize: 12.5, color: "#334155", gap: 3 }}
              >
                <FiChevronRight size={12} style={{ color: "#13478a", flexShrink: 0 }} />
                <span>{it.label}</span>
              </span>
            ))
          )}
        </div>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 100,
      render: (_, g, gIdx) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => {
              setEditingGroupIdx(gIdx);
              setGroupForm({
                title: g.title || "",
                icon: g.icon || guessFacilityIconKey(g.title),
                items: Array.isArray(g.items) ? g.items.map((it) => ({ ...it })) : [],
              });
              setNewGroupItemText("");
              setGroupModalOpen(true);
            }}
          />
          <Popconfirm
            title="Delete this category?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() =>
              persistFacilities(popular, groups.filter((_, i) => i !== gIdx), "Category deleted")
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
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <strong style={{ fontSize: 14, color: "#16284c" }}>House Rules ({rules.length})</strong>
            <div className="d-flex align-items-center gap-2">
              {rules.length === 0 && (
                <Button size="small" loading={savingRules} onClick={() => persistRules(DEFAULT_HOUSE_RULES, "Default house rules loaded")}>
                  Load Defaults
                </Button>
              )}
              <Button
                type="primary"
                size="small"
                icon={<FaPlus size={10} />}
                onClick={() => {
                  setEditingRuleIdx(null);
                  setRuleForm({ icon: "info", label: "", value: "", note: "" });
                  setRuleModalOpen(true);
                }}
                style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
              >
                Add Rule
              </Button>
            </div>
          </div>
          {rules.length === 0 ? (
            <div className="py-4"><Empty description="No custom house rules yet" /></div>
          ) : (
            <Table rowKey={(r, i) => `${r.label}-${i}`} size="middle" columns={ruleColumns} dataSource={rules} pagination={false} />
          )}
        </div>

        <div className="cnr-table-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <strong style={{ fontSize: 14, color: "#16284c" }}>Top Facilities ({popular.length})</strong>
            <div className="d-flex align-items-center gap-2">
              {popular.length === 0 && groups.length === 0 && (
                <Button
                  size="small"
                  loading={savingFac}
                  onClick={() =>
                    persistFacilities(
                      DEFAULT_FACILITIES.popular,
                      DEFAULT_FACILITIES.groups,
                      "Default facilities loaded"
                    )
                  }
                >
                  Load Defaults
                </Button>
              )}
              <Button
                type="primary"
                size="small"
                icon={<FaPlus size={10} />}
                onClick={() => {
                  setEditingPopularIdx(null);
                  setPopularForm({ label: "", icon: "wifi" });
                  setPopularModalOpen(true);
                }}
                style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
              >
                Add Facility
              </Button>
            </div>
          </div>
          {popular.length === 0 ? (
            <div className="py-4"><Empty description="No top facilities added yet" /></div>
          ) : (
            <Table rowKey={(r, i) => `${r.label}-${i}`} size="middle" columns={popularColumns} dataSource={popular} pagination={{ pageSize: 6, showSizeChanger: false, hideOnSinglePage: true }} />
          )}
        </div>

        <div className="cnr-table-card">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-bottom" style={{ borderColor: "#f1f5f9" }}>
            <strong style={{ fontSize: 14, color: "#16284c" }}>Facility Categories ({groups.length})</strong>
            <Button
              type="primary"
              size="small"
              icon={<FaPlus size={10} />}
              onClick={() => {
                setEditingGroupIdx(null);
                setGroupForm({ title: "", icon: "tub", items: [] });
                setNewGroupItemText("");
                setGroupModalOpen(true);
              }}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              Add Category
            </Button>
          </div>
          {groups.length === 0 ? (
            <div className="py-4"><Empty description="No facility categories added yet" /></div>
          ) : (
            <Table rowKey={(g, i) => `${g.title}-${i}`} size="middle" columns={groupColumns} dataSource={groups} pagination={false} />
          )}
        </div>
      </div>

      <HouseRuleModal
        open={ruleModalOpen}
        isEditing={editingRuleIdx !== null}
        form={ruleForm}
        onChangeForm={setRuleForm}
        saving={savingRules}
        onCancel={() => setRuleModalOpen(false)}
        onSave={handleSaveRule}
      />

      <TopFacilityModal
        open={popularModalOpen}
        isEditing={editingPopularIdx !== null}
        form={popularForm}
        onChangeForm={setPopularForm}
        saving={savingFac}
        onCancel={() => setPopularModalOpen(false)}
        onSave={handleSavePopular}
      />

      <FacilityCategoryModal
        open={groupModalOpen}
        isEditing={editingGroupIdx !== null}
        form={groupForm}
        onChangeForm={setGroupForm}
        newItemText={newGroupItemText}
        onChangeNewItemText={setNewGroupItemText}
        onAddItem={() => {
          const lbl = newGroupItemText.trim();
          if (!lbl) return;
          setGroupForm((prev) => ({ ...prev, items: [...(prev.items || []), { label: lbl }] }));
          setNewGroupItemText("");
        }}
        onUpdateItem={(idx, val) =>
          setGroupForm((prev) => ({
            ...prev,
            items: (prev.items || []).map((it, i) => (i === idx ? { label: val } : it)),
          }))
        }
        onRemoveItem={(idx) =>
          setGroupForm((prev) => ({
            ...prev,
            items: (prev.items || []).filter((_, i) => i !== idx),
          }))
        }
        saving={savingFac}
        onCancel={() => setGroupModalOpen(false)}
        onSave={handleSaveGroup}
      />
    </Spin>
  );
}
