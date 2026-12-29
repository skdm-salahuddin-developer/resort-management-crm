import React, { useEffect, useState } from "react";
import { Button, Input, Select, Spin, message } from "antd";
import { FaCheck } from "react-icons/fa";
import { getProfile, getToken } from "../../../services/Authentication";
import { get, put } from "../../../services/ApiRouting";
import { BHK_TYPE_OPTIONS } from "../../../utils/amenityIcons";

const { TextArea } = Input;

export default function PropertyMetaAttractionsTab({ roomId }) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [meta, setMeta] = useState({
    account_name: "",
    badge: "",
    theme: "",
    headline: "",
    account_description: "",
    overview_secondary: "",
    tagsText: "",
    check_in_time: "14:00",
    check_out_time: "11:00",
    starting_price: 12500,
    rooms_count: 2,
    area_sqft: 1250,
    bhk_type: "1 BHK",
    address_one: "",
    city: "",
    state: "",
  });

  const fetchMeta = async () => {
    if (!profile?.account_id || !roomId) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get(
        `/property-meta/${profile.account_id}?room_id=${roomId}`,
        header
      );
      if (resp?.data) {
        const acc = resp.data.account || {};
        setMeta({
          account_name: acc.account_name || "",
          badge: acc.badge || "",
          theme: acc.theme || "",
          headline: acc.headline || "",
          account_description: acc.account_description || "",
          overview_secondary: acc.overview_secondary || "",
          tagsText: Array.isArray(acc.tags) ? acc.tags.join(", ") : "",
          check_in_time: acc.check_in_time || "14:00",
          check_out_time: acc.check_out_time || "11:00",
          starting_price: acc.starting_price || 12500,
          rooms_count: acc.rooms_count || 2,
          area_sqft: acc.area_sqft || "",
          bhk_type: acc.bhk_type || "1 BHK",
          address_one: acc.address_one || "",
          city: acc.city || "",
          state: acc.state || "",
        });
      }
    } catch (error) {
      console.error(error);
      message.error("Could not load property details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeta();
    // eslint-disable-next-line
  }, [profile?.account_id, roomId]);

  const handleSaveMeta = async () => {
    if (!roomId) return;
    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      await put(
        `/property-meta/${profile.account_id}`,
        {
          ...meta,
          room_id: roomId,
          tags: meta.tagsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        },
        header
      );
      message.success("Property details saved");
      fetchMeta();
    } catch (err) {
      console.error(err);
      message.error("Failed to save property details");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Spin spinning={loading}>
      <div className="cnr-dash-card">
        <div
          className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom"
          style={{ borderColor: "#f1f5f9" }}
        >
          <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c" }}>
            Property Details &amp; Specs
          </h6>
          <Button
            type="primary"
            loading={saving}
            icon={<FaCheck size={11} />}
            onClick={handleSaveMeta}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save Changes
          </Button>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Property Title
            </label>
            <Input
              value={meta.account_name}
              onChange={(e) => setMeta({ ...meta, account_name: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Badge
            </label>
            <Input
              value={meta.badge}
              onChange={(e) => setMeta({ ...meta, badge: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Theme
            </label>
            <Input
              value={meta.theme}
              onChange={(e) => setMeta({ ...meta, theme: e.target.value })}
            />
          </div>

          <div className="col-12">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Headline Subtitle
            </label>
            <Input
              value={meta.headline}
              onChange={(e) => setMeta({ ...meta, headline: e.target.value })}
            />
          </div>

          <div className="col-6 col-md-2">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Nightly ₹
            </label>
            <Input
              type="number"
              value={meta.starting_price}
              onChange={(e) => setMeta({ ...meta, starting_price: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Units / Rooms
            </label>
            <Input
              type="number"
              value={meta.rooms_count}
              onChange={(e) => setMeta({ ...meta, rooms_count: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Check-in
            </label>
            <Input
              value={meta.check_in_time}
              onChange={(e) => setMeta({ ...meta, check_in_time: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Check-out
            </label>
            <Input
              value={meta.check_out_time}
              onChange={(e) => setMeta({ ...meta, check_out_time: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              BHK Type
            </label>
            <Select
              value={meta.bhk_type || "1 BHK"}
              onChange={(val) => setMeta({ ...meta, bhk_type: val })}
              style={{ width: "100%" }}
              options={BHK_TYPE_OPTIONS}
            />
          </div>
          <div className="col-6 col-md-2">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Area (Sq. Ft.)
            </label>
            <Input
              type="number"
              min={100}
              step={50}
              value={meta.area_sqft}
              onChange={(e) => setMeta({ ...meta, area_sqft: e.target.value })}
              addonAfter="sq. ft."
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Address
            </label>
            <Input
              value={meta.address_one}
              onChange={(e) => setMeta({ ...meta, address_one: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              City
            </label>
            <Input
              value={meta.city}
              onChange={(e) => setMeta({ ...meta, city: e.target.value })}
            />
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              State
            </label>
            <Input
              value={meta.state}
              onChange={(e) => setMeta({ ...meta, state: e.target.value })}
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Overview Paragraph 1
            </label>
            <TextArea
              rows={3}
              value={meta.account_description}
              onChange={(e) => setMeta({ ...meta, account_description: e.target.value })}
            />
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Overview Paragraph 2
            </label>
            <TextArea
              rows={3}
              value={meta.overview_secondary}
              onChange={(e) => setMeta({ ...meta, overview_secondary: e.target.value })}
            />
          </div>

          <div className="col-12">
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}>
              Feature Tags (comma separated)
            </label>
            <Input
              value={meta.tagsText}
              onChange={(e) => setMeta({ ...meta, tagsText: e.target.value })}
            />
          </div>
        </div>
      </div>
    </Spin>
  );
}
