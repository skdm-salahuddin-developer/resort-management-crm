import React, { useEffect, useState } from "react";
import { Avatar, Button, Spin, message } from "antd";
import { FaCheck, FaCheckCircle } from "react-icons/fa";
import AdminitiesAddModal from "../Modal/AdminitiesAddModal";
import { get, put } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";

export default function PropertyAminities() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [allAmenities, setAllAmenities] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchPropertyAmenities = async () => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get(`/property-meta/${profile.account_id}`, header);
      if (resp?.data) {
        setAllAmenities(resp.data.all_amenities || []);
        setSelectedIds(resp.data.selected_amenity_ids || []);
      }
    } catch (error) {
      console.error(error);
      message.error("Could not load amenities");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPropertyAmenities();
    // eslint-disable-next-line
  }, [profile?.account_id]);

  const toggleAmenity = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      await put(
        `/property-meta/${profile.account_id}`,
        { amenity_ids: selectedIds },
        header
      );
      message.success("Room amenities updated");
      fetchPropertyAmenities();
    } catch (error) {
      console.error(error);
      message.error("Failed to save amenities");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Spin spinning={loading}>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: "14.5px" }}>
            Enabled Room Amenities
          </div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            {selectedIds.length} active amenities shown to guests on Check-N-Rest
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <AdminitiesAddModal fetchAminties={() => fetchPropertyAmenities()} />
          <Button
            type="primary"
            icon={<FaCheck size={11} />}
            loading={saving}
            onClick={handleSave}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save Amenities
          </Button>
        </div>
      </div>

      <div className="row g-2">
        {allAmenities.map((am) => {
          const active = selectedIds.includes(am.id);
          return (
            <div className="col-12 col-sm-6 col-lg-4 col-xl-3" key={am.id}>
              <button
                type="button"
                onClick={() => toggleAmenity(am.id)}
                className="w-100 text-start p-3 d-flex align-items-start gap-2"
                style={{
                  borderRadius: "10px",
                  border: active ? "1.5px solid #16284c" : "1px solid #e2e8f0",
                  background: active ? "#f0f5ff" : "#ffffff",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                }}
              >
                <Avatar
                  size={34}
                  src={am.aminites_image}
                  style={{ background: "#e2e8f0", color: "#16284c", flexShrink: 0 }}
                >
                  {am.aminities_name?.slice(0, 2)}
                </Avatar>
                <div className="min-w-0 flex-grow-1">
                  <div className="d-flex justify-content-between align-items-center gap-1">
                    <span className="text-truncate" style={{ fontWeight: 700, fontSize: "12.5px", color: "#16284c" }}>
                      {am.aminities_name}
                    </span>
                    {active && <FaCheckCircle size={13} style={{ color: "#1d57a8", flexShrink: 0 }} />}
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#64748b",
                      marginTop: 2,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {am.aminties_desc}
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </Spin>
  );
}
