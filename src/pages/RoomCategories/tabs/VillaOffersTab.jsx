import React, { useState } from "react";
import {
  Button,
  Empty,
  Popconfirm,
  Spin,
  Switch,
  message,
} from "antd";
import {
  FaEdit,
  FaPlus,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import { del, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import VillaOfferDrawer from "../modals/VillaOfferDrawer";

function formatSavings(offer = {}) {
  const rate = Number(offer.amount_rate || 0);
  const type = String(offer.amount_rate_type || "").toLowerCase();
  if (rate > 0 && type === "percent") return `${rate}% OFF`;
  if (rate > 0) return `₹${rate.toLocaleString("en-IN")} OFF`;
  return "SPECIAL OFFER";
}

function formatValidity(offer = {}) {
  if (offer.validity && String(offer.validity).trim()) {
    return String(offer.validity).trim();
  }
  const minNights = Number(offer.min_nights || 1);
  const minSubtotal = Number(offer.min_subtotal || 0);
  if (minNights > 1) return `Valid on ${minNights}+ night stays`;
  if (minSubtotal > 0) return `Minimum subtotal ₹${minSubtotal.toLocaleString("en-IN")}`;
  return "Valid across all Check N Rest stays";
}

export default function VillaOffersTab({
  offers = [],
  loading = false,
  onReload,
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const openAdd = () => {
    setEditingOffer(null);
    setDrawerOpen(true);
  };

  const openEdit = (offer) => {
    setEditingOffer(offer);
    setDrawerOpen(true);
  };

  const handleToggle = async (offer) => {
    const isCurrentlyActive =
      String(offer.active_status || "").toLowerCase() === "active";
    try {
      setBusyId(offer.id);
      await put(
        "/discount-detail",
        {
          id: offer.id,
          name: offer.name,
          type: offer.type || "coupon",
          coupon_code: offer.coupon_code || "",
          amount_rate: String(offer.amount_rate || 0),
          amount_rate_type: offer.amount_rate_type || "flat",
          min_subtotal: Number(offer.min_subtotal || 0),
          min_nights: Math.max(1, Number(offer.min_nights || 1)),
          validity: offer.validity || null,
          description: offer.description || offer.name,
          active_status: isCurrentlyActive ? "inactive" : "active",
          account_id: String(offer.account_id || profile?.account_id || 1),
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success(isCurrentlyActive ? "Offer deactivated" : "Offer activated");
      onReload?.();
    } catch {
      message.error("Could not update offer status");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      setBusyId(id);
      await del(`/discount-detail/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Offer deleted");
      onReload?.();
    } catch {
      message.error("Could not delete offer");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#16284c" }}>
          {offers.length} Limited-Time {offers.length === 1 ? "Offer" : "Offers"}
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
            Add Offer
          </Button>
        </div>
      </div>

      {offers.length === 0 ? (
        <div className="cnr-table-card py-5">
          <Empty description="No limited-time villa offers yet — click Add Offer to create one." />
        </div>
      ) : (
        <div
          className="cnr-table-card px-4 py-1"
          style={{ background: "#ffffff" }}
        >
          <div className="row g-0">
            {offers.map((offer, idx) => {
              const isActive =
                String(offer.active_status || "").toLowerCase() === "active";
              return (
                <div
                  key={offer.id}
                  className="col-12 col-md-4"
                  style={{
                    padding: "16px 18px 16px 0",
                    paddingLeft: idx % 3 === 0 ? 0 : 18,
                    borderBottom: "1px solid #f1ede6",
                    opacity: isActive ? 1 : 0.55,
                  }}
                >
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div
                      style={{
                        fontFamily: "Georgia, serif",
                        fontSize: 21,
                        fontWeight: 600,
                        color: "#16284c",
                        lineHeight: 1.1,
                      }}
                    >
                      {formatSavings(offer)}
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <Switch
                        size="small"
                        checked={isActive}
                        loading={busyId === offer.id}
                        onChange={() => handleToggle(offer)}
                      />
                      <Button
                        size="small"
                        icon={<FaEdit size={11} />}
                        onClick={() => openEdit(offer)}
                      />
                      <Popconfirm
                        title="Delete this offer?"
                        okText="Delete"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => handleDelete(offer.id)}
                      >
                        <Button
                          size="small"
                          danger
                          loading={busyId === offer.id}
                          icon={<FaTrash size={11} />}
                        />
                      </Popconfirm>
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#1a1a1a",
                      marginTop: 8,
                    }}
                  >
                    {offer.name}
                  </div>
                  <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                    {formatValidity(offer)}
                  </div>

                  {offer.coupon_code && (
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: 10,
                        padding: "2px 9px",
                        border: "1px dashed rgba(19, 71, 138, 0.5)",
                        borderRadius: 4,
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: "#13478a",
                        letterSpacing: "0.06em",
                      }}
                    >
                      {String(offer.coupon_code).toUpperCase()}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <VillaOfferDrawer
        open={drawerOpen}
        offer={editingOffer}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => onReload?.()}
      />
    </Spin>
  );
}
