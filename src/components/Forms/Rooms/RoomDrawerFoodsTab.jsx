import React, { useEffect, useState } from "react";
import { Button, Checkbox, Empty, Spin, Tag, message } from "antd";
import { FaCheck } from "react-icons/fa";
import { get, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import fallbackResortImg from "../../../assets/6321602.jpg";

export default function RoomDrawerFoodsTab({
  roomId,
  initialFoodIds = [],
  onSavedFoods,
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [foods, setFoods] = useState([]);
  const [selectedIds, setSelectedIds] = useState(initialFoodIds);

  useEffect(() => {
    setSelectedIds(Array.isArray(initialFoodIds) ? initialFoodIds : []);
  }, [initialFoodIds, roomId]);

  useEffect(() => {
    if (!profile?.account_id) return;
    const loadMenuItems = async () => {
      try {
        setLoading(true);
        const header = { Authorization: "Bearer " + access_token };
        const foodsResp = await get(`/main-food-details/${profile.account_id}/0/100`, header);
        setFoods(Array.isArray(foodsResp?.data) ? foodsResp.data : []);
      } catch (err) {
        console.error(err);
        message.error("Could not load menu items");
      } finally {
        setLoading(false);
      }
    };
    loadMenuItems();
    // eslint-disable-next-line
  }, [profile?.account_id]);

  const toggleFoodId = (foodId) => {
    const numId = Number(foodId);
    setSelectedIds((prev) =>
      prev.includes(numId) ? prev.filter((id) => id !== numId) : [...prev, numId]
    );
  };

  const handleSaveSelected = async () => {
    if (!roomId) {
      message.warning("Please save Overview & Pricing tab first before assigning add-ons.");
      return;
    }
    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      await put(
        `/room-foods-sync/${roomId}`,
        {
          food_ids: selectedIds,
          account_id: profile.account_id,
        },
        header
      );
      message.success("Selected add-ons & services saved for this room");
      if (onSavedFoods) onSavedFoods(selectedIds);
    } catch (err) {
      console.error(err);
      message.error(err?.data?.message || "Could not save add-on selections");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="cnr-dash-card">
      <div
        className="d-flex justify-content-end align-items-center mb-3 pb-2 border-bottom"
        style={{ borderColor: "#f1f5f9" }}
      >
        <Button
          type="primary"
          loading={saving}
          icon={<FaCheck size={11} />}
          onClick={handleSaveSelected}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          Save Selected Add-ons
        </Button>
      </div>

      <Spin spinning={loading}>
        {foods.length === 0 ? (
          <Empty description="No menu items available" />
        ) : (
          <div className="row g-2" style={{ maxHeight: 450, overflowY: "auto" }}>
            {foods.map((item) => {
              const itemId = Number(item.id);
              const isSelected = selectedIds.includes(itemId);
              const firstQty = Array.isArray(item.detail) && item.detail[0];
              const rateVal = firstQty?.price ?? item.price ?? 0;
              const unitVal = firstQty?.quantity ?? item.quantity ?? "Flat / Stay";

              return (
                <div className="col-12 col-md-6" key={itemId}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleFoodId(itemId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleFoodId(itemId);
                      }
                    }}
                    className="d-flex align-items-start justify-content-between gap-2 p-2 rounded-3 h-100"
                    style={{
                      border: isSelected ? "1.5px solid #16284c" : "1px solid #e2e8f0",
                      background: isSelected ? "#f0f5ff" : "#ffffff",
                      cursor: "pointer",
                      transition: "border-color 0.12s ease, background-color 0.12s ease",
                    }}
                  >
                    <div className="d-flex align-items-start gap-2 min-w-0">
                      <Checkbox
                        checked={isSelected}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => toggleFoodId(itemId)}
                        style={{ marginTop: 2 }}
                      />
                      <img
                        src={item.image || fallbackResortImg}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = fallbackResortImg;
                        }}
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: 8,
                          objectFit: "cover",
                          flexShrink: 0,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: 13,
                              color: "#16284c",
                            }}
                          >
                            {item.name}
                          </span>
                          <Tag color="green" style={{ margin: 0, fontSize: 10.5, fontWeight: 700 }}>
                            ₹{Number(rateVal).toLocaleString("en-IN")}
                          </Tag>
                        </div>
                        <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                          {item.categoryName || "Menu"} &bull; {unitVal} &bull; {item.type || "Veg"}
                        </div>
                        {item.description && (
                          <div
                            className="text-truncate"
                            style={{ fontSize: 11, color: "#64748b", maxWidth: 320, marginTop: 2 }}
                          >
                            {item.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Spin>
    </div>
  );
}
