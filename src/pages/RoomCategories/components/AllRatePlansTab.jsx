import React, { useMemo, useState } from "react";
import {
  Button,
  Empty,
  Modal,
  Popconfirm,
  Select,
  Switch,
  Table,
  Tooltip,
  message,
} from "antd";
import {
  FaBed,
  FaEdit,
  FaPlus,
  FaSyncAlt,
  FaTag,
  FaTrash,
  FaUtensils,
} from "react-icons/fa";
import { FiCheckCircle, FiCoffee, FiXCircle } from "react-icons/fi";
import { del, post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import { matchAmenityIconUri } from "../../../utils/amenityIcons";
import {
  findMatchingAmenityIcon,
  getPlanFeatureIcon,
} from "../../../utils/planFeatureIcons";
import RatePlanModal from "../../../components/Forms/Rooms/modals/RatePlanModal";
import fallbackImg from "../../../assets/6321602.jpg";

const MEAL_META = {
  none: { label: "Room Only", icon: FaBed, color: "#475569" },
  breakfast: { label: "Breakfast", icon: FiCoffee, color: "#b45309" },
  half_board: { label: "Breakfast & Lunch/Dinner", icon: FaUtensils, color: "#13478a" },
  full_board: { label: "Full Board", icon: FaUtensils, color: "#15803d" },
};

const EMPTY_PLAN = {
  plan_name: "",
  meal_type: "none",
  price_mode: "offset",
  price_amount: 0,
  free_cancellation: true,
  features: ["High-Speed Wi-Fi", "Valet Parking", "Free cancellation"],
  coupon_code: "",
  is_active: true,
};

function FeatureIconLine({ label, allAmenities = [] }) {
  const dbIcon = findMatchingAmenityIcon(label, allAmenities);
  const reactIcon = getPlanFeatureIcon(label, 12.5, "#13478a");
  const fallbackUri = !dbIcon && !reactIcon ? matchAmenityIconUri(label) : null;

  return (
    <span
      className="d-inline-flex align-items-center gap-1"
      style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.3 }}
    >
      {dbIcon || fallbackUri ? (
        <img
          src={dbIcon || fallbackUri}
          alt=""
          style={{ width: 14, height: 14, objectFit: "contain", display: "block", flexShrink: 0 }}
        />
      ) : (
        reactIcon
      )}
      <span>{label}</span>
    </span>
  );
}

export default function AllRatePlansTab({
  rooms = [],
  coupons = [],
  allAmenities = [],
  entityLabel = "Room",
  onReload,
}) {
  const { access_token } = getToken();
  const header = { Authorization: "Bearer " + access_token };

  const [selectedRoomFilter, setSelectedRoomFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [roomPickOpen, setRoomPickOpen] = useState(false);
  const [targetRoom, setTargetRoom] = useState(null);
  const [editingPlan, setEditingPlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_PLAN);

  const allPlans = useMemo(() => {
    const rows = [];
    rooms.forEach((rm) => {
      const plans = Array.isArray(rm.rate_plans) ? rm.rate_plans : [];
      plans.forEach((pl) => {
        const basePrice = Number(rm.price || 0);
        const finalPrice =
          pl.price_mode === "fixed"
            ? Number(pl.price_amount || basePrice)
            : basePrice + Number(pl.price_amount || 0);
        rows.push({
          ...pl,
          roomId: rm.id,
          roomName: rm.room_villa_name,
          roomThumb: rm.thumb || rm.images?.[0]?.image || fallbackImg,
          roomBasePrice: basePrice,
          roomAmenities: Array.isArray(rm.amenities) ? rm.amenities : [],
          roomRef: rm,
          finalPrice,
        });
      });
    });
    return rows;
  }, [rooms]);

  const visiblePlans = useMemo(() => {
    if (selectedRoomFilter === "all") return allPlans;
    return allPlans.filter((p) => String(p.roomId) === String(selectedRoomFilter));
  }, [allPlans, selectedRoomFilter]);

  const handleOpenAdd = () => {
    if (rooms.length === 0) {
      message.warning(`Please add a ${entityLabel.toLowerCase()} first`);
      return;
    }
    if (selectedRoomFilter !== "all") {
      const matched = rooms.find((r) => String(r.id) === String(selectedRoomFilter));
      if (matched) {
        setTargetRoom(matched);
        setEditingPlan(null);
        setForm(EMPTY_PLAN);
        setModalOpen(true);
        return;
      }
    }
    if (rooms.length === 1) {
      setTargetRoom(rooms[0]);
      setEditingPlan(null);
      setForm(EMPTY_PLAN);
      setModalOpen(true);
      return;
    }
    setTargetRoom(rooms[0]);
    setRoomPickOpen(true);
  };

  const confirmRoomPick = () => {
    if (!targetRoom) return;
    setRoomPickOpen(false);
    setEditingPlan(null);
    setForm(EMPTY_PLAN);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setTargetRoom(row.roomRef);
    setEditingPlan(row);
    setForm({
      plan_name: row.plan_name || "",
      meal_type: row.meal_type || "none",
      price_mode: row.price_mode || "offset",
      price_amount: Number(row.price_amount || 0),
      free_cancellation: Boolean(row.free_cancellation),
      features: Array.isArray(row.features) ? row.features : [],
      coupon_code: row.coupon_code || "",
      is_active: Boolean(row.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.plan_name.trim()) {
      message.warning("Please enter a plan name");
      return;
    }
    if (!targetRoom?.id && !editingPlan?.room_id) {
      message.warning(`Please select a ${entityLabel.toLowerCase()}`);
      return;
    }
    try {
      setSaving(true);
      if (editingPlan) {
        await put(`/room-rate-plans/${editingPlan.id}`, form, header);
        message.success("Package updated");
      } else {
        await post(
          "/room-rate-plans",
          { ...form, room_id: targetRoom.id },
          header
        );
        message.success("Package added");
      }
      setModalOpen(false);
      await onReload?.();
    } catch {
      message.error("Could not save package");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (plan) => {
    try {
      await put(
        `/room-rate-plans/${plan.id}`,
        { is_active: !plan.is_active },
        header
      );
      await onReload?.();
    } catch {
      message.error("Could not update package status");
    }
  };

  const handleDelete = async (id) => {
    try {
      await del(`/room-rate-plans/${id}`, header);
      message.success("Package deleted");
      await onReload?.();
    } catch {
      message.error("Could not delete package");
    }
  };

  const columns = [
    {
      title: `Package & ${entityLabel}`,
      key: "plan_name",
      width: "24%",
      render: (_, row) => (
        <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
          <img
            src={row.roomThumb}
            alt={row.roomName}
            style={{
              width: 42,
              height: 32,
              borderRadius: 5,
              objectFit: "cover",
              border: "1px solid #e2e8f0",
              flexShrink: 0,
            }}
          />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: 12.5,
                color: "#16284c",
                lineHeight: 1.25,
                wordBreak: "break-word",
              }}
            >
              {row.plan_name}
            </div>
            <div
              style={{
                fontSize: 11,
                color: "#64748b",
                lineHeight: 1.25,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {row.roomName}
            </div>
            <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
              {row.coupon_code && (
                <span
                  className="d-inline-flex align-items-center gap-1 rounded-1 px-1"
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: "#b45309",
                    background: "#fef3c7",
                    border: "1px solid #fde68a",
                    lineHeight: "15px",
                  }}
                >
                  <FaTag size={8} /> {row.coupon_code}
                </span>
              )}
              {row.roomAmenities.length > 0 && (
                <span className="d-inline-flex align-items-center gap-1">
                  {row.roomAmenities.slice(0, 4).map((am) => (
                    <Tooltip
                      key={am.id || am.aminities_name}
                      title={`Room amenity: ${am.aminities_name || am.name}`}
                    >
                      <img
                        src={
                          am.aminites_image ||
                          am.icon ||
                          matchAmenityIconUri(am.aminities_name || am.name)
                        }
                        alt={am.aminities_name || am.name}
                        style={{ width: 12, height: 12, objectFit: "contain", display: "block" }}
                      />
                    </Tooltip>
                  ))}
                </span>
              )}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Meal",
      dataIndex: "meal_type",
      key: "meal_type",
      width: "14%",
      render: (mt) => {
        const meta = MEAL_META[mt] || MEAL_META.none;
        const Icon = meta.icon;
        return (
          <span
            className="d-inline-flex align-items-center gap-1"
            style={{ fontSize: 11.5, color: "#1e293b", fontWeight: 600, lineHeight: 1.25 }}
          >
            <Icon size={12} color={meta.color} style={{ flexShrink: 0 }} />
            <span>{meta.label}</span>
          </span>
        );
      },
    },
    {
      title: "Included Features",
      key: "features",
      width: "26%",
      render: (_, row) => {
        const feats = Array.isArray(row.features) ? row.features : [];
        if (feats.length === 0) {
          return <span style={{ fontSize: 11.5, color: "#94a3b8" }}>No features selected</span>;
        }
        return (
          <div className="d-flex flex-wrap" style={{ gap: "4px 10px" }}>
            {feats.map((f) => (
              <FeatureIconLine key={f} label={f} allAmenities={allAmenities} />
            ))}
          </div>
        );
      },
    },
    {
      title: "Cancellation",
      key: "cancellation",
      width: "12%",
      render: (_, row) =>
        row.free_cancellation ? (
          <span
            className="d-inline-flex align-items-center gap-1"
            style={{ fontSize: 11.5, fontWeight: 600, color: "#15803d", whiteSpace: "nowrap" }}
          >
            <FiCheckCircle size={12} /> Free Cancel
          </span>
        ) : (
          <span
            className="d-inline-flex align-items-center gap-1"
            style={{ fontSize: 11.5, fontWeight: 600, color: "#b91c1c", whiteSpace: "nowrap" }}
          >
            <FiXCircle size={12} /> Non-ref.
          </span>
        ),
    },
    {
      title: "Final / Night",
      key: "price",
      width: "10%",
      align: "right",
      render: (_, row) => (
        <div style={{ whiteSpace: "nowrap" }}>
          <strong style={{ fontSize: 13, color: "#16284c" }}>
            ₹{row.finalPrice.toLocaleString("en-IN")}
          </strong>
          <div style={{ fontSize: 10, color: "#64748b" }}>
            {row.price_mode === "fixed"
              ? "Fixed"
              : Number(row.price_amount || 0) > 0
                ? `+₹${Number(row.price_amount).toLocaleString("en-IN")}`
                : "Base rate"}
          </div>
        </div>
      ),
    },
    {
      title: "Active",
      key: "is_active",
      width: "6%",
      align: "center",
      render: (_, row) => (
        <Switch
          size="small"
          checked={Boolean(row.is_active)}
          onChange={() => handleToggle(row)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: "8%",
      align: "center",
      render: (_, row) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => openEdit(row)}
          />
          <Popconfirm
            title="Delete this package?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(row.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        {rooms.length > 1 ? (
          <div className="d-flex flex-wrap align-items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedRoomFilter("all")}
              className="border rounded-2 px-3 py-1"
              style={{
                borderColor: selectedRoomFilter === "all" ? "#16284c" : "#e2e8f0",
                background: selectedRoomFilter === "all" ? "#16284c" : "#ffffff",
                color: selectedRoomFilter === "all" ? "#ffffff" : "#334155",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              All ({allPlans.length})
            </button>
            {rooms.map((rm) => {
              const active = String(selectedRoomFilter) === String(rm.id);
              const cnt = (Array.isArray(rm.rate_plans) ? rm.rate_plans : []).length;
              return (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => setSelectedRoomFilter(String(rm.id))}
                  className="border rounded-2 px-3 py-1"
                  style={{
                    borderColor: active ? "#16284c" : "#e2e8f0",
                    background: active ? "#16284c" : "#ffffff",
                    color: active ? "#ffffff" : "#334155",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {rm.room_villa_name} ({cnt})
                </button>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: 13.5, fontWeight: 700, color: "#16284c" }}>
            {visiblePlans.length} {visiblePlans.length === 1 ? "Rate Plan" : "Rate Plans"}
          </div>
        )}

        <div className="d-flex align-items-center gap-2">
          <Button
            size="small"
            icon={<FaSyncAlt size={11} />}
            onClick={() => onReload?.()}
          />
          <Button
            type="primary"
            icon={<FaPlus size={10} />}
            onClick={handleOpenAdd}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
            }}
          >
            Add Package
          </Button>
        </div>
      </div>

      <div className="cnr-table-card">
        {visiblePlans.length === 0 ? (
          <div className="py-5">
            <Empty description="No rate plans yet — click Add Package to create one." />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="small"
            tableLayout="fixed"
            columns={columns}
            dataSource={visiblePlans}
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              pageSizeOptions: ["10", "20", "50"],
            }}
          />
        )}
      </div>

      <Modal
        centered
        open={roomPickOpen}
        title={`Select ${entityLabel} for New Package`}
        onCancel={() => setRoomPickOpen(false)}
        onOk={confirmRoomPick}
        okText="Continue"
        okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
        width={420}
      >
        <div className="py-2">
          <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
            {entityLabel}
          </label>
          <Select
            className="w-100"
            value={targetRoom?.id}
            onChange={(val) =>
              setTargetRoom(rooms.find((r) => r.id === val) || rooms[0])
            }
            options={rooms.map((rm) => ({
              value: rm.id,
              label: `${rm.room_villa_name} (₹${Number(rm.price || 0).toLocaleString("en-IN")} / night)`,
            }))}
          />
        </div>
      </Modal>

      <RatePlanModal
        open={modalOpen}
        editing={editingPlan}
        roomName={targetRoom?.room_villa_name || ""}
        basePrice={Number(targetRoom?.price || 0)}
        form={form}
        onChangeForm={setForm}
        coupons={coupons}
        allAmenities={allAmenities}
        saving={saving}
        onCancel={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}
