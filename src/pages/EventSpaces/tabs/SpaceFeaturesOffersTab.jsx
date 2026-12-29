import React, { useState } from "react";
import { Button, Input, Select } from "antd";
import { FaPlus, FaTrash } from "react-icons/fa";
import VillaIconPicker from "../../RoomCategories/components/VillaIconPicker";
import { SEASON_OPTIONS } from "../components/eventSpaceConstants";

export default function SpaceFeaturesOffersTab({ draft, onChange, coupons = [] }) {
  const [newBenefit, setNewBenefit] = useState("");
  const updateField = (key, value) => onChange({ ...draft, [key]: value });

  const updateFeature = (idx, patch) => {
    const next = [...(draft.features || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField("features", next);
  };

  const addFeature = () => {
    updateField("features", [
      ...(draft.features || []),
      { label: "", iconKey: "event" },
    ]);
  };

  const removeFeature = (idx) => {
    updateField(
      "features",
      (draft.features || []).filter((_, i) => i !== idx)
    );
  };

  const updateOffer = (idx, patch) => {
    const next = [...(draft.offers || [])];
    next[idx] = { ...next[idx], ...patch };
    updateField("offers", next);
  };

  const addOffer = (preset = null) => {
    updateField("offers", [
      ...(draft.offers || []),
      preset || { code: "", label: "", season: "winter" },
    ]);
  };

  const removeOffer = (idx) => {
    updateField(
      "offers",
      (draft.offers || []).filter((_, i) => i !== idx)
    );
  };

  const addBenefit = () => {
    const txt = newBenefit.trim();
    if (!txt) return;
    updateField("benefits", [...(draft.benefits || []), txt]);
    setNewBenefit("");
  };

  const removeBenefit = (idx) => {
    updateField(
      "benefits",
      (draft.benefits || []).filter((_, i) => i !== idx)
    );
  };

  return (
    <div className="d-flex flex-column gap-3 pb-4">
      {/* Features with live SVG icons */}
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex justify-content-between align-items-center mb-2">
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
            Space Features &amp; Amenities ({(draft.features || []).length})
          </span>
          <Button size="small" icon={<FaPlus size={10} />} onClick={addFeature}>
            Add Feature
          </Button>
        </div>

        <div className="d-flex flex-column gap-2">
          {(draft.features || []).map((feat, idx) => (
            <div key={idx} className="d-flex align-items-center gap-2">
              <VillaIconPicker
                value={feat.iconKey || "event"}
                onChange={(val) => updateFeature(idx, { iconKey: val })}
              />
              <Input
                placeholder="e.g. Projector & Screen"
                value={feat.label}
                onChange={(e) => updateFeature(idx, { label: e.target.value })}
                style={{ flex: 1 }}
              />
              <Button
                size="small"
                danger
                icon={<FaTrash size={10} />}
                onClick={() => removeFeature(idx)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Seasonal Offers / Linked Coupons */}
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
            Seasonal Offers &amp; Coupon Highlights ({(draft.offers || []).length})
          </span>
          <div className="d-flex align-items-center gap-2">
            {coupons.length > 0 && (
              <Select
                size="small"
                placeholder="Add from Coupons"
                value={null}
                style={{ width: 170 }}
                onChange={(code) => {
                  const found = coupons.find((c) => c.code === code);
                  if (found) addOffer({ code: found.code, label: found.label, season: "winter" });
                }}
                options={coupons.map((c) => ({
                  value: c.code,
                  label: `${c.code} — ${c.label}`,
                }))}
              />
            )}
            <Button size="small" icon={<FaPlus size={10} />} onClick={() => addOffer()}>
              Add Offer
            </Button>
          </div>
        </div>

        <div className="d-flex flex-column gap-2">
          {(draft.offers || []).map((offer, idx) => (
            <div key={idx} className="d-flex flex-wrap align-items-center gap-2">
              <Input
                placeholder="Code (e.g. WINTER20)"
                value={offer.code}
                onChange={(e) =>
                  updateOffer(idx, { code: e.target.value.toUpperCase() })
                }
                style={{ width: 140 }}
              />
              <Input
                placeholder="Benefit description"
                value={offer.label}
                onChange={(e) => updateOffer(idx, { label: e.target.value })}
                style={{ flex: 1, minWidth: 180 }}
              />
              <Select
                value={offer.season || "winter"}
                onChange={(val) => updateOffer(idx, { season: val })}
                options={SEASON_OPTIONS}
                style={{ width: 145 }}
              />
              <Button
                size="small"
                danger
                icon={<FaTrash size={10} />}
                onClick={() => removeOffer(idx)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Included Venue Benefits */}
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="mb-2" style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
          Included Space Benefits
        </div>
        <div className="d-flex gap-2 mb-2">
          <Input
            placeholder="e.g. Complimentary bridal & changing suite"
            value={newBenefit}
            onChange={(e) => setNewBenefit(e.target.value)}
            onPressEnter={addBenefit}
          />
          <Button icon={<FaPlus size={10} />} onClick={addBenefit}>
            Add
          </Button>
        </div>

        <div className="d-flex flex-column gap-1">
          {(draft.benefits || []).map((txt, idx) => (
            <div
              key={idx}
              className="d-flex align-items-center justify-content-between px-2 py-1 rounded border"
              style={{ borderColor: "#f1f5f9", fontSize: 12.5, color: "#334155" }}
            >
              <span>{txt}</span>
              <Button
                size="small"
                type="text"
                danger
                icon={<FaTrash size={10} />}
                onClick={() => removeBenefit(idx)}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
