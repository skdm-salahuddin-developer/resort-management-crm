import React, { useState } from "react";
import {
  Button,
  Empty,
  Popconfirm,
  Spin,
  Switch,
  Tag,
  message,
} from "antd";
import {
  FaArrowRight,
  FaEdit,
  FaPlus,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import { del, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import {
  VillaShowcaseIcon,
  getPackageFilterLabel,
} from "../components/villaShowcaseIcons";
import VillaHighlightDrawer from "../modals/VillaHighlightDrawer";

export default function VillaHighlightsTab({
  sections = [],
  loading = false,
  onReload,
}) {
  const { access_token } = getToken();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const openAdd = () => {
    setEditingSection(null);
    setDrawerOpen(true);
  };

  const openEdit = (section) => {
    setEditingSection(section);
    setDrawerOpen(true);
  };

  const handleToggle = async (section) => {
    try {
      setBusyId(section.id);
      await put(
        `/villa-showcase/${section.id}/toggle`,
        {},
        { Authorization: "Bearer " + access_token }
      );
      message.success(section.is_active ? "Hidden from website" : "Shown on website");
      onReload?.();
    } catch {
      message.error("Could not update visibility");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      setBusyId(id);
      await del(`/villa-showcase/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Highlight group deleted");
      onReload?.();
    } catch {
      message.error("Could not delete highlight group");
    } finally {
      setBusyId(null);
    }
  };

  const nextSortOrder =
    sections.reduce((max, s) => Math.max(max, Number(s.sort_order || 0)), 0) + 1;

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#16284c" }}>
          {sections.length} Highlight {sections.length === 1 ? "Group" : "Groups"}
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
            Add Highlight Group
          </Button>
        </div>
      </div>

      {sections.length === 0 ? (
        <div className="cnr-table-card py-5">
          <Empty description="No villa highlight groups yet — click Add Highlight Group to create one." />
        </div>
      ) : (
        <div
          className="cnr-table-card px-4 py-1"
          style={{ background: "#ffffff" }}
        >
          <div className="row g-0">
            {sections.map((section, idx) => (
              <div
                key={section.id}
                className="col-12 col-md-6"
                style={{
                  padding: "16px 20px 16px 0",
                  paddingLeft: idx % 2 === 1 ? 20 : 0,
                  borderBottom: "1px solid #f1ede6",
                  opacity: section.is_active ? 1 : 0.6,
                }}
              >
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontFamily: "Georgia, serif",
                        fontSize: 18,
                        fontWeight: 600,
                        color: "#16284c",
                        lineHeight: 1.3,
                      }}
                    >
                      {section.title}
                    </div>
                    <div className="d-flex align-items-center gap-2 mt-1">
                      <Tag
                        color="blue"
                        style={{ margin: 0, fontSize: 10.5, lineHeight: "17px" }}
                      >
                        Order #{section.sort_order}
                      </Tag>
                      <span
                        className="d-inline-flex align-items-center gap-1"
                        style={{ fontSize: 11, color: "#13478a", fontWeight: 600 }}
                      >
                        View More <FaArrowRight size={9} />{" "}
                        {getPackageFilterLabel(section.filter_key)}
                      </span>
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <Switch
                      size="small"
                      checked={section.is_active}
                      loading={busyId === section.id}
                      onChange={() => handleToggle(section)}
                    />
                    <Button
                      size="small"
                      icon={<FaEdit size={11} />}
                      onClick={() => openEdit(section)}
                    />
                    <Popconfirm
                      title="Delete this highlight group?"
                      okText="Delete"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(section.id)}
                    >
                      <Button
                        size="small"
                        danger
                        loading={busyId === section.id}
                        icon={<FaTrash size={11} />}
                      />
                    </Popconfirm>
                  </div>
                </div>

                <div className="d-flex flex-column gap-2 mt-3">
                  {(Array.isArray(section.items) ? section.items : []).map(
                    (it, itemIdx) => (
                      <div
                        key={`${it.icon}-${itemIdx}`}
                        className="d-flex align-items-center gap-2"
                        style={{ fontSize: 13, color: "#334155" }}
                      >
                        <VillaShowcaseIcon
                          iconKey={it.icon}
                          size={14}
                          color="#13478a"
                        />
                        <span>{it.label}</span>
                      </div>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <VillaHighlightDrawer
        open={drawerOpen}
        section={editingSection}
        nextSortOrder={nextSortOrder}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => onReload?.()}
      />
    </Spin>
  );
}
