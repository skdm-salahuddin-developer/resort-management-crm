import React, { useState } from "react";
import {
  Button,
  Empty,
  Input,
  InputNumber,
  Popconfirm,
  Spin,
  Switch,
  Table,
  Upload,
  message,
} from "antd";
import {
  FaArrowDown,
  FaArrowUp,
  FaEdit,
  FaPlus,
  FaSyncAlt,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { del, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import fallbackImg from "../../../assets/6321602.jpg";

function InlineExperienceForm({
  draft,
  onChangeDraft,
  uploading,
  saving,
  submitLabel,
  onPickImage,
  onSave,
  onCancel,
}) {
  return (
    <div
      className="p-3 rounded-3 border"
      style={{ background: "#f8fafc", borderColor: "#e2e8f0" }}
    >
      <div className="row g-3 align-items-start">
        <div className="col-12 col-md-4 col-lg-3">
          <div
            className="rounded-2 overflow-hidden border mb-2"
            style={{
              width: "100%",
              aspectRatio: "16 / 10",
              background: "#f4f1ec",
              borderColor: "#e2dad0",
            }}
          >
            <img
              src={draft.image || fallbackImg}
              alt={draft.title || "Experience"}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          </div>
          <Upload
            accept="image/*"
            showUploadList={false}
            beforeUpload={onPickImage}
          >
            <Button
              size="small"
              block
              loading={uploading}
              icon={<FaUpload size={10} />}
            >
              {draft.image ? "Change Photo" : "Upload Photo"}
            </Button>
          </Upload>
        </div>

        <div className="col-12 col-md-8 col-lg-9">
          <div className="row g-2">
            <div className="col-12 col-md-6">
              <label
                className="form-label mb-1"
                style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
              >
                Title *
              </label>
              <Input
                value={draft.title}
                onChange={(e) =>
                  onChangeDraft((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="e.g. Private Bartender"
              />
            </div>

            <div className="col-6 col-md-3">
              <label
                className="form-label mb-1"
                style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
              >
                Starting Price (₹)
              </label>
              <InputNumber
                className="w-100"
                min={0}
                prefix="₹"
                value={draft.price_amount}
                onChange={(val) =>
                  onChangeDraft((p) => ({ ...p, price_amount: val ?? 0 }))
                }
              />
            </div>

            <div className="col-6 col-md-3">
              <label
                className="form-label mb-1"
                style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
              >
                Duration / Unit
              </label>
              <Input
                value={draft.duration_label}
                onChange={(e) =>
                  onChangeDraft((p) => ({
                    ...p,
                    duration_label: e.target.value,
                  }))
                }
                placeholder="e.g. 5 Hours, 1 Hour"
              />
            </div>

            <div className="col-12 col-md-8">
              <label
                className="form-label mb-1"
                style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
              >
                Short Description
              </label>
              <Input
                value={draft.detail}
                onChange={(e) =>
                  onChangeDraft((p) => ({ ...p, detail: e.target.value }))
                }
                placeholder="e.g. Crafted mocktails, cocktails & bar setup"
              />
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
                value={draft.sort_order}
                onChange={(val) =>
                  onChangeDraft((p) => ({ ...p, sort_order: val ?? 1 }))
                }
              />
            </div>

            <div className="col-6 col-md-2 d-flex flex-column justify-content-end pb-1">
              <label
                className="form-label mb-1"
                style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c" }}
              >
                Active
              </label>
              <Switch
                checked={draft.is_active !== false}
                onChange={(checked) =>
                  onChangeDraft((p) => ({ ...p, is_active: checked }))
                }
                style={{ width: 46 }}
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 mt-3">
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
      </div>
    </div>
  );
}

const EMPTY_DRAFT = (order = 1) => ({
  title: "",
  detail: "",
  price_amount: 3000,
  duration_label: "Session",
  image: "",
  sort_order: order,
  is_active: true,
});

export default function VillaExperiencesTab({
  roomId = null,
  experiences = [],
  loading = false,
  onReload,
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [addingNew, setAddingNew] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT(1));
  const [pendingFile, setPendingFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const authHeaders = { Authorization: "Bearer " + access_token };

  const uploadImageForId = async (id, file) => {
    const fd = new FormData();
    fd.append("image", file);
    const res = await post(`/villa-experiences/${id}/image`, fd, {
      Authorization: "Bearer " + access_token,
      "Content-Type": "multipart/form-data",
    });
    return res?.data?.image || "";
  };

  const openAdd = () => {
    setEditingId(null);
    setPendingFile(null);
    setDraft(EMPTY_DRAFT(experiences.length + 1));
    setAddingNew(true);
  };

  const toggleEdit = (row) => {
    setAddingNew(false);
    setPendingFile(null);
    if (editingId === row.id) {
      setEditingId(null);
      return;
    }
    setEditingId(row.id);
    setDraft({
      title: row.title || "",
      detail: row.detail || "",
      price_amount: Number(row.price_amount || 0),
      duration_label: row.duration_label || "Session",
      image: row.image || "",
      sort_order: Number(row.sort_order || 1),
      is_active: row.is_active !== false,
    });
  };

  const handlePickImage = async (file) => {
    if (!file) return false;
    if (editingId) {
      try {
        setUploading(true);
        const url = await uploadImageForId(editingId, file);
        if (url) setDraft((p) => ({ ...p, image: url }));
        message.success("Experience photo uploaded");
        onReload?.();
      } catch {
        message.error("Could not upload photo");
      } finally {
        setUploading(false);
      }
      return false;
    }
    setPendingFile(file);
    setDraft((p) => ({ ...p, image: URL.createObjectURL(file) }));
    return false;
  };

  const handleSaveNew = async () => {
    const cleanTitle = String(draft.title || "").trim();
    if (!cleanTitle) {
      message.warning("Please enter an experience title");
      return;
    }
    try {
      setSaving(true);
      const res = await post(
        "/villa-experiences",
        {
          account_id: profile?.account_id,
          room_id: roomId || null,
          title: cleanTitle,
          detail: String(draft.detail || "").trim(),
          price_amount: Math.max(0, Number(draft.price_amount || 0)),
          duration_label: String(draft.duration_label || "Session").trim() || "Session",
          image_alt: cleanTitle,
          sort_order: Number(draft.sort_order || experiences.length + 1),
          is_active: draft.is_active !== false,
        },
        authHeaders
      );
      const createdId = res?.data?.id;
      if (createdId && pendingFile) {
        await uploadImageForId(createdId, pendingFile);
      }
      message.success("Experience added");
      setAddingNew(false);
      setPendingFile(null);
      onReload?.();
    } catch {
      message.error("Could not add experience");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingId) return;
    const cleanTitle = String(draft.title || "").trim();
    if (!cleanTitle) {
      message.warning("Please enter an experience title");
      return;
    }
    try {
      setSaving(true);
      await put(
        `/villa-experiences/${editingId}`,
        {
          title: cleanTitle,
          detail: String(draft.detail || "").trim(),
          price_amount: Math.max(0, Number(draft.price_amount || 0)),
          duration_label: String(draft.duration_label || "Session").trim() || "Session",
          image_alt: cleanTitle,
          sort_order: Number(draft.sort_order || 1),
          is_active: draft.is_active !== false,
        },
        authHeaders
      );
      message.success("Experience updated");
      setEditingId(null);
      onReload?.();
    } catch {
      message.error("Could not update experience");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (row) => {
    try {
      setSaving(true);
      await put(`/villa-experiences/${row.id}/toggle`, {}, authHeaders);
      onReload?.();
    } catch {
      message.error("Could not update visibility");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setSaving(true);
      await del(`/villa-experiences/${id}`, authHeaders);
      if (editingId === id) setEditingId(null);
      message.success("Experience deleted");
      onReload?.();
    } catch {
      message.error("Could not delete experience");
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= experiences.length) return;
    const a = experiences[idx];
    const b = experiences[target];
    try {
      setSaving(true);
      await Promise.all([
        put(
          `/villa-experiences/${a.id}`,
          { title: a.title, sort_order: target + 1 },
          authHeaders
        ),
        put(
          `/villa-experiences/${b.id}`,
          { title: b.title, sort_order: idx + 1 },
          authHeaders
        ),
      ]);
      onReload?.();
    } catch {
      message.error("Could not reorder experiences");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Order",
      key: "order",
      width: 108,
      align: "center",
      render: (_, __, idx) => (
        <div className="d-inline-flex align-items-center gap-1">
          <span style={{ minWidth: 20, fontSize: 12, fontWeight: 600, color: "#64748b" }}>
            {idx + 1}
          </span>
          <Button
            size="small"
            type="text"
            disabled={idx === 0 || saving}
            icon={<FaArrowUp size={10} />}
            onClick={() => handleMove(idx, -1)}
          />
          <Button
            size="small"
            type="text"
            disabled={idx === experiences.length - 1 || saving}
            icon={<FaArrowDown size={10} />}
            onClick={() => handleMove(idx, 1)}
          />
        </div>
      ),
    },
    {
      title: "Experience",
      key: "experience",
      render: (_, row) => (
        <div className="d-flex align-items-center gap-2">
          <img
            src={row.image || fallbackImg}
            alt={row.title}
            style={{
              width: 68,
              height: 44,
              borderRadius: 5,
              objectFit: "cover",
              border: "1px solid #e2dad0",
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
              {row.title}
            </div>
            {row.detail && (
              <div
                className="text-truncate"
                style={{ fontSize: 11.5, color: "#64748b", maxWidth: 340 }}
              >
                {row.detail}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Starting Price",
      key: "price",
      width: 165,
      render: (_, row) => (
        <span style={{ fontSize: 12.5, color: "#16284c", fontWeight: 600 }}>
          ₹{Number(row.price_amount || 0).toLocaleString("en-IN")}{" "}
          <span style={{ fontWeight: 400, color: "#64748b", fontSize: 11.5 }}>
            / {row.duration_label || "Session"}
          </span>
        </span>
      ),
    },
    {
      title: "Active",
      key: "is_active",
      width: 72,
      align: "center",
      render: (_, row) => (
        <Switch
          size="small"
          checked={row.is_active !== false}
          onChange={() => handleToggle(row)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 124,
      align: "center",
      render: (_, row) => {
        const isEditing = editingId === row.id;
        return (
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="small"
              type={isEditing ? "primary" : "default"}
              icon={<FaEdit size={11} />}
              onClick={() => toggleEdit(row)}
              style={
                isEditing
                  ? { background: "#16284c", borderColor: "#16284c" }
                  : undefined
              }
            >
              {isEditing ? "Close" : "Edit"}
            </Button>
            <Popconfirm
              title="Delete this experience?"
              okText="Delete"
              okButtonProps={{ danger: true }}
              onConfirm={() => handleDelete(row.id)}
            >
              <Button size="small" danger icon={<FaTrash size={10} />} />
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
            Experiences ({experiences.length})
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
            size="small"
            icon={<FaSyncAlt size={11} />}
            onClick={() => onReload?.()}
          />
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
            Add Experience
          </Button>
        </div>
      </div>

      {addingNew && (
        <div className="mb-3">
          <InlineExperienceForm
            draft={draft}
            onChangeDraft={setDraft}
            uploading={uploading}
            saving={saving}
            submitLabel="Add Experience"
            onPickImage={handlePickImage}
            onSave={handleSaveNew}
            onCancel={() => {
              setAddingNew(false);
              setPendingFile(null);
            }}
          />
        </div>
      )}

      <div className="cnr-table-card">
        {experiences.length === 0 ? (
          <div className="py-5">
            <Empty description="No villa experiences yet." />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={experiences}
            pagination={false}
            expandable={{
              showExpandColumn: false,
              expandedRowKeys: editingId !== null ? [editingId] : [],
              expandedRowRender: () => (
                <InlineExperienceForm
                  draft={draft}
                  onChangeDraft={setDraft}
                  uploading={uploading}
                  saving={saving}
                  submitLabel="Save Changes"
                  onPickImage={handlePickImage}
                  onSave={handleSaveEdit}
                  onCancel={() => setEditingId(null)}
                />
              ),
            }}
          />
        )}
      </div>
    </Spin>
  );
}
