import React, { useState } from "react";
import {
  Button,
  Empty,
  Popconfirm,
  Spin,
  Switch,
  Table,
  Tag,
  Tooltip,
  message,
} from "antd";
import {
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
import VillaPackageDrawer from "../modals/VillaPackageDrawer";
import fallbackResortImg from "../../../assets/6321602.jpg";

export default function VillaPackagesTab({
  roomId = null,
  villaName = "",
  packages = [],
  loading = false,
  onReload,
}) {
  const { access_token } = getToken();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const openAdd = () => {
    setEditingPkg(null);
    setDrawerOpen(true);
  };

  const openEdit = (pkg) => {
    setEditingPkg(pkg);
    setDrawerOpen(true);
  };

  const handleToggle = async (pkg) => {
    try {
      setBusyId(pkg.id);
      await put(
        `/villa-packages/${pkg.id}/toggle`,
        {},
        { Authorization: "Bearer " + access_token }
      );
      message.success(pkg.is_active ? "Hidden from website" : "Shown on website");
      onReload?.();
    } catch {
      message.error("Could not update package visibility");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      setBusyId(id);
      await del(`/villa-packages/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Villa package deleted");
      onReload?.();
    } catch {
      message.error("Could not delete villa package");
    } finally {
      setBusyId(null);
    }
  };

  const nextSortOrder =
    packages.reduce((max, p) => Math.max(max, Number(p.sort_order || 0)), 0) + 1;

  const columns = [
    {
      title: "Package",
      key: "package",
      width: "33%",
      render: (_, pkg) => {
        const perks = Array.isArray(pkg.features) ? pkg.features : [];
        return (
          <div className="d-flex align-items-start gap-2" style={{ minWidth: 0 }}>
            <img
              src={pkg.image || fallbackResortImg}
              alt=""
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackResortImg;
              }}
              style={{
                width: 62,
                height: 46,
                borderRadius: 6,
                objectFit: "cover",
                border: "1px solid #e2e8f0",
                flexShrink: 0,
                display: "block",
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div className="d-flex flex-wrap align-items-center gap-1">
                <span style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
                  {pkg.name}
                </span>
                {(() => {
                  const catLabel = getPackageFilterLabel(pkg.category_key);
                  if (catLabel.toLowerCase() === String(pkg.name || "").trim().toLowerCase()) {
                    return null;
                  }
                  return (
                    <Tag
                      color="blue"
                      style={{ margin: 0, fontSize: 10, lineHeight: "16px", padding: "0 5px" }}
                    >
                      {catLabel}
                    </Tag>
                  );
                })()}
              </div>
              <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 1 }}>
                {[
                  pkg.area_sqft
                    ? `${Number(pkg.area_sqft).toLocaleString("en-IN")} sq. ft.`
                    : null,
                  pkg.max_guests ? `Up to ${pkg.max_guests} guests` : null,
                ]
                  .filter(Boolean)
                  .join(" • ") || "—"}
              </div>
              {perks.length > 0 && (
                <div className="d-flex align-items-center gap-2 mt-1">
                  {perks.slice(0, 4).map((f, idx) => (
                    <Tooltip key={`${f.icon}-${idx}`} title={f.label}>
                      <span className="d-inline-flex align-items-center">
                        <VillaShowcaseIcon
                          iconKey={f.icon}
                          size={12.5}
                          color="#13478a"
                        />
                      </span>
                    </Tooltip>
                  ))}
                  {perks.length > 4 && (
                    <span style={{ fontSize: 10.5, color: "#64748b", fontWeight: 600 }}>
                      +{perks.length - 4}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Rate / Night",
      key: "pricing",
      width: "19%",
      render: (_, pkg) => (
        <div style={{ fontSize: 11.5, lineHeight: 1.5, color: "#475569" }}>
          <div style={{ fontWeight: 700, fontSize: 12.5, color: "#16284c" }}>
            Base ₹{Number(pkg.base_price || 0).toLocaleString("en-IN")}
          </div>
          {pkg.weekend_price > 0 && (
            <div>Fri–Sun ₹{Number(pkg.weekend_price).toLocaleString("en-IN")}</div>
          )}
          {pkg.holiday_price > 0 && (
            <div>Holiday ₹{Number(pkg.holiday_price).toLocaleString("en-IN")}</div>
          )}
        </div>
      ),
    },
    {
      title: "Meal Plans",
      key: "meal_plans",
      width: "24%",
      render: (_, pkg) => {
        const activePlans = (Array.isArray(pkg.meal_plans) ? pkg.meal_plans : []).filter(
          (pl) => pl && pl.is_active !== false
        );
        if (activePlans.length === 0) {
          return <span style={{ fontSize: 12, color: "#94a3b8" }}>Base rate only</span>;
        }
        return (
          <div style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.55 }}>
            {activePlans.map((pl) => {
              const price =
                pl.price_mode === "per_guest"
                  ? `+₹${Number(pl.price_amount || 0).toLocaleString("en-IN")}/guest`
                  : `₹${(Number(pkg.base_price || 0) + Number(pl.price_amount || 0)).toLocaleString("en-IN")}`;
              return (
                <div key={pl.key || pl.plan_name}>
                  <strong>{pl.plan_name}</strong> · {price}
                </div>
              );
            })}
          </div>
        );
      },
    },
    {
      title: "Dates",
      key: "availability",
      width: "10%",
      align: "center",
      render: (_, pkg) => {
        const blockedCount = Array.isArray(pkg.blocked_dates)
          ? pkg.blocked_dates.length
          : 0;
        if (blockedCount === 0) {
          return (
            <Tag color="green" style={{ margin: 0, fontSize: 11 }}>
              Open
            </Tag>
          );
        }
        return (
          <Tag color="red" style={{ margin: 0, fontSize: 11 }}>
            {blockedCount} blocked
          </Tag>
        );
      },
    },
    {
      title: "Active",
      key: "active",
      width: "7%",
      align: "center",
      render: (_, pkg) => (
        <Switch
          size="small"
          checked={pkg.is_active}
          loading={busyId === pkg.id}
          onChange={() => handleToggle(pkg)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: "7%",
      align: "center",
      render: (_, pkg) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => openEdit(pkg)}
          />
          <Popconfirm
            title="Delete this villa package?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(pkg.id)}
          >
            <Button
              size="small"
              danger
              loading={busyId === pkg.id}
              icon={<FaTrash size={11} />}
            />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#16284c" }}>
            Villa Packages ({packages.length})
            {villaName && (
              <span style={{ fontWeight: 500, fontSize: 13, color: "#64748b", marginLeft: 6 }}>
                — {villaName}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: "#64748b" }}>
            Manage base, weekend, holiday rates, meal plans, perks, and sold-out dates.
          </div>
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
            Add Villa Package
          </Button>
        </div>
      </div>

      <div className="cnr-table-card">
        {packages.length === 0 ? (
          <div className="py-5">
            <Empty description="No villa packages yet — click Add Villa Package to create one." />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={packages}
            pagination={packages.length > 10 ? { pageSize: 10, showSizeChanger: true } : false}
          />
        )}
      </div>

      <VillaPackageDrawer
        open={drawerOpen}
        pkg={editingPkg}
        roomId={roomId}
        nextSortOrder={nextSortOrder}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => onReload?.()}
      />
    </Spin>
  );
}
