import React, { useState } from "react";
import { Button, Empty, Popconfirm, Switch, Table, Tag, message } from "antd";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { del, post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import RatePlanModal from "../../../components/Forms/Rooms/modals/RatePlanModal";

const MEAL_LABELS = {
  none: "Room Only",
  breakfast: "Breakfast",
  half_board: "Breakfast & Lunch/Dinner",
  full_board: "Full Board",
};

const EMPTY_PLAN = {
  plan_name: "",
  meal_type: "none",
  price_mode: "offset",
  price_amount: 0,
  free_cancellation: true,
  features: ["Free parking", "Free cancellation"],
  coupon_code: "",
  is_active: true,
};

export default function RoomTypeRatePlansSection({
  roomId,
  roomName = "",
  basePrice = 0,
  plans = [],
  coupons = [],
  onReload,
}) {
  const { access_token } = getToken();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_PLAN);

  const header = { Authorization: "Bearer " + access_token };

  const openAdd = () => {
    setEditingPlan(null);
    setForm(EMPTY_PLAN);
    setModalOpen(true);
  };

  const openEdit = (plan) => {
    setEditingPlan(plan);
    setForm({
      plan_name: plan.plan_name || "",
      meal_type: plan.meal_type || "none",
      price_mode: plan.price_mode || "offset",
      price_amount: Number(plan.price_amount || 0),
      free_cancellation: Boolean(plan.free_cancellation),
      features: Array.isArray(plan.features) ? plan.features : [],
      coupon_code: plan.coupon_code || "",
      is_active: Boolean(plan.is_active),
    });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.plan_name.trim()) {
      message.warning("Please enter a plan name");
      return;
    }
    try {
      setSaving(true);
      if (editingPlan) {
        await put(`/room-rate-plans/${editingPlan.id}`, form, header);
        message.success("Rate plan updated");
      } else {
        await post("/room-rate-plans", { ...form, room_id: roomId }, header);
        message.success("Rate plan added");
      }
      setModalOpen(false);
      await onReload?.();
    } catch {
      message.error("Could not save rate plan");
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
      message.error("Could not update plan status");
    }
  };

  const handleDelete = async (id) => {
    try {
      await del(`/room-rate-plans/${id}`, header);
      message.success("Rate plan deleted");
      await onReload?.();
    } catch {
      message.error("Could not delete rate plan");
    }
  };

  const columns = [
    {
      title: "Plan Name",
      dataIndex: "plan_name",
      key: "plan_name",
      render: (name, row) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 12.5, color: "#16284c" }}>
            {name}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
            {row.coupon_code && (
              <Tag color="gold" style={{ margin: 0, fontSize: 10, lineHeight: "16px" }}>
                {row.coupon_code}
              </Tag>
            )}
            <Tag
              color={row.free_cancellation ? "green" : "red"}
              style={{ margin: 0, fontSize: 10, lineHeight: "16px" }}
            >
              {row.free_cancellation ? "Free Cancel" : "Non-refundable"}
            </Tag>
          </div>
          {Array.isArray(row.features) && row.features.length > 0 && (
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 3 }}>
              {row.features.join(" • ")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Meal",
      dataIndex: "meal_type",
      key: "meal_type",
      width: 140,
      render: (mt) => (
        <span style={{ fontSize: 12, color: "#475569" }}>
          {MEAL_LABELS[mt] || "Room Only"}
        </span>
      ),
    },
    {
      title: "Final / Night",
      key: "price",
      width: 120,
      align: "right",
      render: (_, row) => {
        const finalPrice =
          row.price_mode === "fixed"
            ? Number(row.price_amount || 0)
            : Number(basePrice || 0) + Number(row.price_amount || 0);
        return (
          <strong style={{ fontSize: 12.5, color: "#16284c" }}>
            ₹{finalPrice.toLocaleString("en-IN")}
          </strong>
        );
      },
    },
    {
      title: "Active",
      key: "is_active",
      width: 72,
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
      width: 84,
      render: (_, row) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={10} />}
            onClick={() => openEdit(row)}
          />
          <Popconfirm
            title="Delete this rate plan?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(row.id)}
          >
            <Button size="small" danger icon={<FaTrash size={10} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div
      className="bg-white rounded-3 border p-3"
      style={{ borderColor: "#e8e1d7" }}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
          Rate Plans ({plans.length})
        </span>
        {roomId && (
          <Button
            size="small"
            icon={<FaPlus size={10} />}
            onClick={openAdd}
            style={{ fontWeight: 600 }}
          >
            Add Rate Plan
          </Button>
        )}
      </div>

      {!roomId ? (
        <div className="py-3 text-center" style={{ fontSize: 12.5, color: "#64748b" }}>
          A default <strong>Room Only</strong> plan is created automatically when you save — click{" "}
          <strong>Create Room Type</strong> to add more plans (like Breakfast).
        </div>
      ) : plans.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No rate plans yet"
        />
      ) : (
        <Table
          rowKey="id"
          size="small"
          columns={columns}
          dataSource={plans}
          pagination={false}
        />
      )}

      <RatePlanModal
        open={modalOpen}
        editing={editingPlan}
        roomName={roomName}
        form={form}
        onChangeForm={setForm}
        coupons={coupons}
        saving={saving}
        onCancel={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}
