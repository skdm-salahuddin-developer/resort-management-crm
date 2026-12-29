import React from "react";
import { Empty, Tag } from "antd";
import { FaCheckCircle } from "react-icons/fa";
import { matchAmenityIconUri } from "../../../utils/amenityIcons";

export default function RoomTypeAmenitiesSection({
  allAmenities = [],
  selectedIds = [],
  saving = false,
  onToggle,
}) {
  const selectedSet = new Set((selectedIds || []).map((id) => Number(id)));

  return (
    <div
      className="bg-white rounded-3 border p-3"
      style={{ borderColor: "#e8e1d7" }}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <div className="d-flex align-items-center gap-2">
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
            Amenities &amp; Features
          </span>
          <Tag
            color={selectedSet.size > 0 ? "blue" : "default"}
            style={{ margin: 0, fontWeight: 600, fontSize: 11 }}
          >
            {selectedSet.size} Selected
          </Tag>
        </div>
        {saving && (
          <span style={{ fontSize: 11.5, color: "#13478a", fontWeight: 600 }}>
            Saving...
          </span>
        )}
      </div>

      {allAmenities.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No amenities configured yet"
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))",
            gap: 10,
          }}
        >
          {allAmenities.map((item) => {
            const idNum = Number(item.id);
            const isSelected = selectedSet.has(idNum);
            const iconSrc = item.icon || matchAmenityIconUri(item.name);

            return (
              <button
                key={idNum}
                type="button"
                disabled={saving}
                onClick={() => onToggle?.(idNum)}
                className="d-flex align-items-center gap-2 text-start rounded-2 p-2"
                style={{
                  border: isSelected ? "1.5px solid #13478a" : "1px solid #e2e8f0",
                  background: isSelected ? "#eef4fc" : "#ffffff",
                  cursor: saving ? "wait" : "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <span
                  className="d-inline-flex align-items-center justify-content-center rounded-2"
                  style={{
                    width: 34,
                    height: 34,
                    background: isSelected ? "#ffffff" : "#f8fafc",
                    border: "1px solid #e8edf5",
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={iconSrc}
                    alt=""
                    style={{
                      width: 22,
                      height: 22,
                      objectFit: "contain",
                      display: "block",
                    }}
                  />
                </span>

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 600,
                      color: isSelected ? "#16284c" : "#334155",
                      lineHeight: 1.25,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {item.name}
                  </div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: isSelected ? "#13478a" : "#94a3b8",
                      fontWeight: 600,
                      marginTop: 1,
                    }}
                  >
                    {isSelected ? "Selected" : "Click to select"}
                  </div>
                </div>

                {isSelected && (
                  <FaCheckCircle
                    size={14}
                    color="#13478a"
                    style={{ flexShrink: 0 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
