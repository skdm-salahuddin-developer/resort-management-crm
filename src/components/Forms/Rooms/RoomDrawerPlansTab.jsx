import React, { useCallback, useEffect, useState } from "react";
import { Button, Empty, Popconfirm, Spin, Switch, Table, Tag, message } from "antd";
import { FaEdit, FaPlus, FaTags, FaTrash } from "react-icons/fa";
import { del, get, post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import RatePlanModal from "./modals/RatePlanModal";

const MEAL_LABELS = {
  none: "Room Only",
  breakfast: "Breakfast",
  half_board: "Half Board",
  full_board: "Full Board",
};

const formatINR = (v) => "₹" + Number(v || 0).toLocaleString("en-IN");

export default function RoomDrawerPlansTab({ roomId, roomName = "" }) {
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState([]);
  const [coupons, setCoupons] = useState([]);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planForm, setPlanForm] = useState({
    plan_name: "",
    meal_type: "none",
    price_mode: "offset",
    price_amount: 0,
    free_cancellation: true,
    features: ["Free parking", "Free cancellation"],
    coupon_code: "",
    is_active: true,
  });

  const loadData = useCallback(async () => {
    if (!roomId) return;
    try {
      setLoading(true);
      const resp = await get(`/room-rate-plans/${roomId}`, {
        Authorization: "Bearer " + access_token,
      });
      const d = resp?.data || {};
      setPlans(Array.isArray(d.rate_plans) ? d.rate_plans : []);
      setCoupons(Array.isArray(d.coupons) ? d.coupons : []);
    } catch {
      message.error("Could not load rate plans");
    } finally {
      setLoading(false);
    }
  }, [roomId, access_token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (!roomId) {
    return (
      <div className="cnr-dash-card py-4">
        <Empty description="Save Overview & Pricing tab first to manage rate plans" />
      </div>
    );
  }

  const openAddPlan = () => {
    setEditingPlan(null);
    setPlanForm({
      plan_name: "",
      meal_type: "none",
      price_mode: "offset",
      price_amount: 0,
      free_cancellation: true,
      features: ["Free parking", "Free cancellation"],
      coupon_code: "",
      is_active: true,
    });
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      plan_name: plan.plan_name || "",
      meal_type: plan.meal_type || "none",
      price_mode: plan.price_mode || "offset",
      price_amount: Number(plan.price_amount || 0),
      free_cancellation: Boolean(plan.free_cancellation),
      features: Array.isArray(plan.features) ? plan.features : [],
      coupon_code: plan.coupon_code || "",
      is_active: Boolean(plan.is_active),
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = async () => {
    if (!planForm.plan_name.trim()) {
      message.warning("Please enter a plan name");
      return;
    }
    try {
      setSavingPlan(true);
      const header = { Authorization: "Bearer " + access_token };
      if (editingPlan) {
        await put(`/room-rate-plans/${editingPlan.id}`, planForm, header);
        message.success("Rate plan updated");
      } else {
        await post("/room-rate-plans", { ...planForm, room_id: roomId }, header);
        message.success("Rate plan added");
      }
      setPlanModalOpen(false);
      await loadData();
    } catch {
      message.error("Could not save rate plan");
    } finally {
      setSavingPlan(false);
    }
  };

  const handleTogglePlan = async (plan, checked) => {
    try {
      await put(
        `/room-rate-plans/${plan.id}`,
        { is_active: checked },
        { Authorization: "Bearer " + access_token }
      );
      await loadData();
    } catch {
      message.error("Could not update rate plan status");
    }
  };

  const handleDeletePlan = async (id) => {
    try {
      await del(`/room-rate-plans/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Rate plan deleted");
      await loadData();
    } catch {
      message.error("Could not delete rate plan");
    }
  };

  const columns = [
    {
      title: "Plan Name",
      dataIndex: "plan_name",
      key: "plan_name",
      render: (txt, p) => (
        <div>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>{txt}</div>
          {Array.isArray(p.features) && p.features.length > 0 && (
            <div style={{ fontSize: 11, color: "#64748b" }}>
              {p.features.slice(0, 4).join(" • ")}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Meal",
      dataIndex: "meal_type",
      key: "meal_type",
      width: 115,
      render: (m) => (
        <Tag color={m && m !== "none" ? "green" : "default"} style={{ margin: 0 }}>
          {MEAL_LABELS[m] || "Room Only"}
        </Tag>
      ),
    },
    {
      title: "Price",
      key: "price",
      width: 135,
      render: (_, p) => (
        <span style={{ fontWeight: 700, color: "#16284c", fontSize: 12.5 }}>
          {p.price_mode === "fixed"
            ? `${formatINR(p.price_amount)} / nt`
            : Number(p.price_amount) > 0
            ? `+${formatINR(p.price_amount)} / nt`
            : "Base Rate"}
        </span>
      ),
    },
    {
      title: "Cancellation",
      key: "cancel",
      width: 130,
      render: (_, p) => (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: p.free_cancellation ? "#15803d" : "#64748b",
          }}
        >
          {p.free_cancellation ? "Free Cancel" : "Non-Refundable"}
        </span>
      ),
    },
    {
      title: "Coupon",
      dataIndex: "coupon_code",
      key: "coupon",
      width: 125,
      render: (code) =>
        code ? (
          <Tag color="gold" style={{ margin: 0, fontWeight: 600 }}>
            {code}
          </Tag>
        ) : (
          <span style={{ color: "#94a3b8", fontSize: 12 }}>—</span>
        ),
    },
    {
      title: "Active",
      key: "active",
      width: 72,
      render: (_, p) => (
        <Switch
          size="small"
          checked={Boolean(p.is_active)}
          onChange={(checked) => handleTogglePlan(p, checked)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 88,
      render: (_, p) => (
        <div className="d-flex align-items-center gap-1">
          <Button size="small" icon={<FaEdit size={11} />} onClick={() => openEditPlan(p)} />
          <Popconfirm
            title="Delete this rate plan?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeletePlan(p.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <Spin spinning={loading}>
      <div className="cnr-table-card">
        <div
          className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-2 border-bottom"
          style={{ borderColor: "#f1f5f9" }}
        >
          <span
            className="d-inline-flex align-items-center gap-2"
            style={{ fontWeight: 700, color: "#16284c", fontSize: 13.5 }}
          >
            <FaTags size={12} style={{ color: "#13478a" }} />
            Rate Plans ({plans.length})
          </span>
          <Button
            type="primary"
            size="small"
            icon={<FaPlus size={10} />}
            onClick={openAddPlan}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Add Rate Plan
          </Button>
        </div>
        {plans.length === 0 ? (
          <div className="py-4">
            <Empty description="No rate plans yet" />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={plans}
            pagination={false}
          />
        )}
      </div>

      <RatePlanModal
        open={planModalOpen}
        editing={Boolean(editingPlan)}
        roomName={roomName}
        form={planForm}
        onChangeForm={setPlanForm}
        coupons={coupons}
        saving={savingPlan}
        onCancel={() => setPlanModalOpen(false)}
        onSave={handleSavePlan}
      />
    </Spin>
  );
}
