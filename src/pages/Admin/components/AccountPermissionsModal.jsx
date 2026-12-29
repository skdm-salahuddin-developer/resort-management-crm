import React, { useEffect, useState } from "react";
import { Button, Checkbox, Input, Modal, Popconfirm, Tag, message } from "antd";
import { FaEdit, FaPlus, FaShieldAlt, FaTrash } from "react-icons/fa";
import { del, post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";

export default function AccountPermissionsModal({
  open,
  account,
  allFeatures = [],
  onClose,
  onSaved,
}) {
  const { access_token } = getToken();
  const [selectedIds, setSelectedIds] = useState([]);
  const [saving, setSaving] = useState(false);

  // Full CRUD for permission definitions (Add / Edit / Delete)
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({ feature_title: "", feature_name: "" });
  const [crudBusy, setCrudBusy] = useState(false);

  useEffect(() => {
    if (!open || !account) return;
    const assigned = Array.isArray(account.features)
      ? account.features
          .map((f) => Number(f.feature_id ?? f.id))
          .filter((id) => Number.isFinite(id) && id > 0)
      : [];
    setSelectedIds(assigned);
    setAdding(false);
    setEditingId(null);
    setDraft({ feature_title: "", feature_name: "" });
  }, [open, account]);

  const authHeader = { Authorization: "Bearer " + access_token };

  const handleSave = async () => {
    if (!account?.id) return;
    if (selectedIds.length === 0) {
      message.warning("Select at least one permission for this vendor");
      return;
    }
    try {
      setSaving(true);
      await put(
        "/access-feature",
        {
          account_id: account.id,
          access: selectedIds,
        },
        authHeader
      );
      message.success(`Permissions updated for ${account.account_name}`);
      onSaved?.();
      onClose?.();
    } catch (err) {
      console.error(err);
      message.error("Could not update permissions");
    } finally {
      setSaving(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setAdding(true);
    setDraft({ feature_title: "", feature_name: "" });
  };

  const openEdit = (feat) => {
    setAdding(false);
    setEditingId(feat.id);
    setDraft({
      feature_title: feat.feature_title || "",
      feature_name: feat.feature_name || "",
    });
  };

  const handleSaveFeature = async () => {
    const cleanTitle = String(draft.feature_title || "").trim();
    const cleanKey = String(draft.feature_name || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "");
    if (!cleanTitle || !cleanKey) {
      message.warning("Enter both permission title and key");
      return;
    }
    try {
      setCrudBusy(true);
      if (editingId) {
        await put(
          "/feature",
          {
            id: String(editingId),
            feature_title: cleanTitle,
            feature_name: cleanKey,
          },
          authHeader
        );
        message.success("Permission updated");
      } else {
        await post(
          "/feature",
          {
            feature_title: cleanTitle,
            feature_name: cleanKey,
          },
          authHeader
        );
        message.success("Permission created");
      }
      setAdding(false);
      setEditingId(null);
      setDraft({ feature_title: "", feature_name: "" });
      onSaved?.();
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not save permission");
    } finally {
      setCrudBusy(false);
    }
  };

  const handleDeleteFeature = async (featId) => {
    try {
      setCrudBusy(true);
      await del(`/feature/${featId}`, authHeader);
      setSelectedIds((prev) => prev.filter((id) => Number(id) !== Number(featId)));
      message.success("Permission removed");
      onSaved?.();
    } catch {
      message.error("Could not remove permission");
    } finally {
      setCrudBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      centered
      width={560}
      title={
        <div className="d-flex align-items-center gap-2">
          <FaShieldAlt size={14} color="#13478a" />
          <span style={{ color: "#16284c", fontWeight: 700 }}>
            Permissions — {account?.account_name || "Vendor"}
          </span>
        </div>
      }
      onCancel={onClose}
      onOk={handleSave}
      confirmLoading={saving}
      okText="Save Assigned Permissions"
      okButtonProps={{
        style: {
          background: "#16284c",
          borderColor: "#16284c",
          fontWeight: 600,
        },
      }}
    >
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2"
        style={{ borderBottom: "1px solid #f1ede6", fontSize: 12, color: "#64748b" }}
      >
        <span>Assign which CRM modules this vendor can access, or manage permission definitions.</span>
        <div className="d-flex align-items-center gap-2">
          <Tag
            color={selectedIds.length === allFeatures.length ? "green" : "blue"}
            style={{ margin: 0, fontWeight: 600 }}
          >
            {selectedIds.length} of {allFeatures.length} enabled
          </Tag>
          <Button size="small" icon={<FaPlus size={9} />} onClick={openAdd}>
            Add Permission
          </Button>
        </div>
      </div>

      {adding && (
        <div
          className="p-2.5 rounded-2 mb-3"
          style={{ background: "#f8fafc", border: "1px solid #e2e8f0" }}
        >
          <div style={{ fontSize: 11.5, fontWeight: 600, color: "#16284c", marginBottom: 6 }}>
            New Permission
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Input
              size="small"
              placeholder="Title (e.g. Revenue Reports)"
              value={draft.feature_title}
              onChange={(e) => setDraft((p) => ({ ...p, feature_title: e.target.value }))}
              style={{ flex: 1, minWidth: 160 }}
            />
            <Input
              size="small"
              placeholder="Key (e.g. revenue_reports)"
              value={draft.feature_name}
              onChange={(e) => setDraft((p) => ({ ...p, feature_name: e.target.value }))}
              style={{ flex: 1, minWidth: 150 }}
            />
          </div>
          <div className="d-flex justify-content-end gap-1.5 mt-2">
            <Button size="small" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button
              size="small"
              type="primary"
              loading={crudBusy}
              onClick={handleSaveFeature}
              style={{ background: "#16284c", borderColor: "#16284c" }}
            >
              Create
            </Button>
          </div>
        </div>
      )}

      <div className="d-flex flex-column gap-2 w-100">
        {allFeatures.map((feat) => {
          const isEditing = editingId === feat.id;
          const isChecked = selectedIds.includes(feat.id);

          return (
            <div
              key={feat.id}
              className="px-3 py-2 rounded-2"
              style={{
                border: "1px solid #e8e1d7",
                background: isChecked ? "#f5f9ff" : "#fff",
              }}
            >
              <div className="d-flex align-items-center justify-content-between gap-2">
                <Checkbox
                  checked={isChecked}
                  onChange={(e) =>
                    setSelectedIds((prev) =>
                      e.target.checked
                        ? [...prev, feat.id]
                        : prev.filter((id) => id !== feat.id)
                    )
                  }
                >
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#16284c",
                        lineHeight: 1.25,
                      }}
                    >
                      {feat.feature_title || feat.feature_name}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      {feat.feature_name}
                    </div>
                  </div>
                </Checkbox>

                <div className="d-inline-flex align-items-center gap-1 shrink-0">
                  <Button
                    size="small"
                    icon={<FaEdit size={10} />}
                    onClick={() => (isEditing ? setEditingId(null) : openEdit(feat))}
                  />
                  <Popconfirm
                    title="Delete this permission?"
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDeleteFeature(feat.id)}
                  >
                    <Button
                      size="small"
                      danger
                      disabled={crudBusy}
                      icon={<FaTrash size={10} />}
                    />
                  </Popconfirm>
                </div>
              </div>

              {isEditing && (
                <div
                  className="pt-2 mt-2"
                  style={{ borderTop: "1px solid #e2e8f0" }}
                >
                  <div className="d-flex flex-wrap gap-2">
                    <Input
                      size="small"
                      placeholder="Permission Title"
                      value={draft.feature_title}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, feature_title: e.target.value }))
                      }
                      style={{ flex: 1, minWidth: 160 }}
                    />
                    <Input
                      size="small"
                      placeholder="Permission Key"
                      value={draft.feature_name}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, feature_name: e.target.value }))
                      }
                      style={{ flex: 1, minWidth: 140 }}
                    />
                  </div>
                  <div className="d-flex justify-content-end gap-1.5 mt-2">
                    <Button size="small" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                    <Button
                      size="small"
                      type="primary"
                      loading={crudBusy}
                      onClick={handleSaveFeature}
                      style={{ background: "#16284c", borderColor: "#16284c" }}
                    >
                      Update
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
