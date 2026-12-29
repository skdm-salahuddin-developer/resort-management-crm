import React, { useEffect, useState } from "react";
import {
  Button,
  Empty,
  Input,
  InputNumber,
  Popconfirm,
  Spin,
  Table,
  message,
} from "antd";
import {
  FaArrowDown,
  FaArrowUp,
  FaEdit,
  FaPlus,
  FaTrash,
} from "react-icons/fa";
import { post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import VillaIconPicker from "../components/VillaIconPicker";
import { VillaShowcaseIcon } from "../components/villaShowcaseIcons";

const DEFAULT_TITLE = "Villa Facilities & Amenities";

function InlineFacilityForm({
  draft,
  onChangeDraft,
  maxOrder,
  saving,
  submitLabel,
  onSave,
  onCancel,
}) {
  return (
    <div
      className="p-3 rounded-3 border"
      style={{ background: "#f8fafc", borderColor: "#e2e8f0" }}
    >
      <div className="row g-2 align-items-end mb-3">
        <div className="col-12 col-md-8">
          <label
            className="form-label mb-1"
            style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
          >
            Facility Name *
          </label>
          <div className="d-flex align-items-center gap-2">
            <span
              style={{
                width: 34,
                height: 32,
                borderRadius: 6,
                border: "1px solid #d9d9d9",
                background: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <VillaShowcaseIcon iconKey={draft.icon} size={15} color="#13478a" />
            </span>
            <Input
              value={draft.label}
              onChange={(e) =>
                onChangeDraft((prev) => ({ ...prev, label: e.target.value }))
              }
              onPressEnter={onSave}
              placeholder="e.g. Swimming pool"
            />
          </div>
        </div>

        <div className="col-6 col-md-2">
          <label
            className="form-label mb-1"
            style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
          >
            Order
          </label>
          <InputNumber
            className="w-100"
            min={1}
            max={Math.max(1, maxOrder)}
            value={draft.order}
            onChange={(val) =>
              onChangeDraft((prev) => ({ ...prev, order: val ?? 1 }))
            }
          />
        </div>

        <div className="col-6 col-md-2 d-flex justify-content-end gap-1">
          <Button size="small" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button
            size="small"
            type="primary"
            loading={saving}
            onClick={onSave}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
            }}
          >
            {submitLabel}
          </Button>
        </div>
      </div>

      <VillaIconPicker
        inline
        value={draft.icon}
        onChange={(nextIcon) =>
          onChangeDraft((prev) => ({ ...prev, icon: nextIcon }))
        }
      />
    </div>
  );
}

export default function VillaFacilitiesTab({
  roomId = null,
  sections = [],
  loading = false,
  onReload,
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const existingSection =
    sections.find((s) =>
      String(s?.title || "").toLowerCase().includes("facilit")
    ) ||
    sections[0] ||
    null;

  const [heading, setHeading] = useState(DEFAULT_TITLE);
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  const [editingHeading, setEditingHeading] = useState(false);
  const [headingDraft, setHeadingDraft] = useState(DEFAULT_TITLE);

  const [addingNew, setAddingNew] = useState(false);
  const [editingIdx, setEditingIdx] = useState(null);
  const [draft, setDraft] = useState({ icon: "home", label: "", order: 1 });

  useEffect(() => {
    setHeading(existingSection?.title || DEFAULT_TITLE);
    const src = Array.isArray(existingSection?.items)
      ? existingSection.items
      : [];
    setItems(
      src.map((it) => ({
        icon: it?.icon || "home",
        label: String(it?.label || ""),
      }))
    );
  }, [existingSection]);

  const persist = async (nextHeading, nextItems, successText) => {
    const cleanItems = nextItems
      .map((it) => ({
        icon: it.icon || "home",
        label: String(it.label || "").trim(),
      }))
      .filter((it) => it.label !== "");
    const cleanHeading = String(nextHeading || "").trim() || DEFAULT_TITLE;

    try {
      setSaving(true);
      const headers = { Authorization: "Bearer " + access_token };
      const payload = {
        account_id: profile?.account_id,
        room_id: existingSection?.room_id ?? roomId ?? null,
        title: cleanHeading,
        filter_key: "all",
        items: cleanItems,
        sort_order: 1,
        is_active: true,
      };
      if (existingSection?.id) {
        await put(`/villa-showcase/${existingSection.id}`, payload, headers);
      } else {
        await post("/villa-showcase", payload, headers);
      }
      setHeading(cleanHeading);
      setItems(cleanItems);
      message.success(successText);
      onReload?.();
      return true;
    } catch {
      message.error("Could not save villa facilities");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditingIdx(null);
    setAddingNew(true);
    setDraft({ icon: "home", label: "", order: items.length + 1 });
  };

  const toggleEdit = (idx) => {
    setAddingNew(false);
    if (editingIdx === idx) {
      setEditingIdx(null);
      return;
    }
    const row = items[idx];
    if (!row) return;
    setEditingIdx(idx);
    setDraft({
      icon: row.icon || "home",
      label: row.label || "",
      order: idx + 1,
    });
  };

  const handleSaveNew = async () => {
    const cleanLabel = String(draft.label || "").trim();
    if (!cleanLabel) {
      message.warning("Please enter a facility name");
      return;
    }
    const next = [...items];
    const targetIdx = Math.max(0, Math.min(next.length, Number(draft.order || 1) - 1));
    next.splice(targetIdx, 0, { icon: draft.icon || "home", label: cleanLabel });
    const ok = await persist(heading, next, "Facility added");
    if (ok) setAddingNew(false);
  };

  const handleSaveEdit = async () => {
    if (editingIdx === null) return;
    const cleanLabel = String(draft.label || "").trim();
    if (!cleanLabel) {
      message.warning("Please enter a facility name");
      return;
    }
    const next = [...items];
    const targetIdx = Math.max(0, Math.min(next.length - 1, Number(draft.order || 1) - 1));
    next.splice(editingIdx, 1);
    next.splice(targetIdx, 0, { icon: draft.icon || "home", label: cleanLabel });
    const ok = await persist(heading, next, "Facility updated");
    if (ok) setEditingIdx(null);
  };

  const handleDelete = async (idx) => {
    const next = items.filter((_, i) => i !== idx);
    if (editingIdx === idx) setEditingIdx(null);
    await persist(heading, next, "Facility removed");
  };

  const handleMove = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setEditingIdx(null);
    await persist(heading, next, "Order updated");
  };

  const handleSaveHeading = async () => {
    const clean = String(headingDraft || "").trim() || DEFAULT_TITLE;
    const ok = await persist(clean, items, "Section heading updated");
    if (ok) setEditingHeading(false);
  };

  const tableData = items.map((it, idx) => ({ ...it, _idx: idx }));

  const columns = [
    {
      title: "Order",
      key: "order",
      width: 112,
      align: "center",
      render: (_, row) => {
        const idx = row._idx;
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <span
              style={{
                minWidth: 22,
                fontSize: 12,
                fontWeight: 600,
                color: "#64748b",
              }}
            >
              {idx + 1}
            </span>
            <Button
              size="small"
              type="text"
              disabled={idx === 0 || saving}
              icon={<FaArrowUp size={10} />}
              onClick={() => handleMove(idx, -1)}
              aria-label="Move up"
            />
            <Button
              size="small"
              type="text"
              disabled={idx === items.length - 1 || saving}
              icon={<FaArrowDown size={10} />}
              onClick={() => handleMove(idx, 1)}
              aria-label="Move down"
            />
          </div>
        );
      },
    },
    {
      title: "Facility",
      key: "facility",
      render: (_, row) => (
        <div className="d-flex align-items-center gap-2">
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 6,
              border: "1px solid #e8e1d7",
              background: "#f8fafc",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <VillaShowcaseIcon iconKey={row.icon} size={15} color="#13478a" />
          </span>
          <span style={{ fontWeight: 600, fontSize: 13, color: "#16284c" }}>
            {row.label}
          </span>
        </div>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 124,
      align: "center",
      render: (_, row) => {
        const idx = row._idx;
        const isEditing = editingIdx === idx;
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="small"
              type={isEditing ? "primary" : "default"}
              icon={<FaEdit size={11} />}
              onClick={() => toggleEdit(idx)}
              style={
                isEditing
                  ? { background: "#16284c", borderColor: "#16284c" }
                  : undefined
              }
            >
              {isEditing ? "Close" : "Edit"}
            </Button>
            <Popconfirm
              title="Delete this facility?"
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={() => handleDelete(idx)}
            >
              <Button
                size="small"
                danger
                disabled={saving}
                icon={<FaTrash size={10} />}
                aria-label="Delete facility"
              />
            </Popconfirm>
          </div>
        );
      },
    },
  ];

  return (
    <Spin spinning={loading || saving}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span style={{ fontSize: 15, fontWeight: 700, color: "#16284c" }}>
            {heading || DEFAULT_TITLE} ({items.length})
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
            Shows Below Villa Packages
          </span>
        </div>

        <div className="d-flex align-items-center gap-2">
          <Button
            icon={<FaEdit size={10} />}
            onClick={() => {
              setHeadingDraft(heading || DEFAULT_TITLE);
              setEditingHeading((prev) => !prev);
            }}
          >
            Edit Heading
          </Button>
          <Button
            type="primary"
            icon={<FaPlus size={10} />}
            onClick={openAdd}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
            }}
          >
            Add Facility
          </Button>
        </div>
      </div>

      {/* Inline Heading Editor (no popup / no sidebar) */}
      {editingHeading && (
        <div
          className="bg-white rounded-3 border p-3 mb-3 d-flex flex-wrap align-items-center gap-2"
          style={{ borderColor: "#e8e1d7" }}
        >
          <Input
            value={headingDraft}
            onChange={(e) => setHeadingDraft(e.target.value)}
            onPressEnter={handleSaveHeading}
            placeholder="Villa Facilities & Amenities"
            style={{ flex: 1, minWidth: 220 }}
          />
          <Button size="small" onClick={() => setEditingHeading(false)}>
            Cancel
          </Button>
          <Button
            size="small"
            type="primary"
            loading={saving}
            onClick={handleSaveHeading}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save
          </Button>
        </div>
      )}

      {/* Inline Add Facility Form (opens right above table — no popup / no sidebar) */}
      {addingNew && (
        <div className="mb-3">
          <InlineFacilityForm
            draft={draft}
            onChangeDraft={setDraft}
            maxOrder={items.length + 1}
            saving={saving}
            submitLabel="Add"
            onSave={handleSaveNew}
            onCancel={() => setAddingNew(false)}
          />
        </div>
      )}

      {/* Table with inline expand-below editor right under the clicked row */}
      <div className="cnr-table-card">
        {items.length === 0 ? (
          <div className="py-5">
            <Empty description="No facilities added yet." />
          </div>
        ) : (
          <Table
            rowKey="_idx"
            size="middle"
            columns={columns}
            dataSource={tableData}
            pagination={false}
            expandable={{
              showExpandColumn: false,
              expandedRowKeys: editingIdx !== null ? [editingIdx] : [],
              expandedRowRender: () => (
                <InlineFacilityForm
                  draft={draft}
                  onChangeDraft={setDraft}
                  maxOrder={items.length}
                  saving={saving}
                  submitLabel="Save"
                  onSave={handleSaveEdit}
                  onCancel={() => setEditingIdx(null)}
                />
              ),
            }}
          />
        )}
      </div>
    </Spin>
  );
}
