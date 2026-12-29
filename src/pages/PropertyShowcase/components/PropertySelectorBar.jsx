import React from "react";
import { Button } from "antd";
import { FaBuilding, FaEye } from "react-icons/fa";

export default function PropertySelectorBar({
  activeProp,
  sectionTitle,
  onOpenPreview,
}) {
  return (
    <div className="cnr-toolbar cnr-studio-toolbar mb-3">
      <div
        className="d-flex align-items-center gap-2"
        style={{ minWidth: 0, flex: 1 }}
      >
        <FaBuilding size={13} style={{ color: "#13478a", flexShrink: 0 }} />
        <div className="d-flex flex-wrap align-items-baseline gap-2" style={{ minWidth: 0 }}>
          <span
            className="text-truncate"
            style={{
              fontWeight: 700,
              color: "#16284c",
              fontSize: "14px",
            }}
          >
            {sectionTitle || "My Property"}
          </span>
          {activeProp?.name && (
            <span
              className="text-truncate"
              style={{
                fontSize: "12.5px",
                color: "#64748b",
                fontWeight: 500,
              }}
            >
              &bull; {activeProp.name}
            </span>
          )}
        </div>
      </div>

      {activeProp && (
        <div className="d-flex align-items-center flex-shrink-0">
          <Button
            type="primary"
            size="middle"
            icon={<FaEye size={12} />}
            onClick={() => onOpenPreview(activeProp)}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
              fontSize: "12.5px",
              height: 32,
              padding: "0 14px",
              borderRadius: 7,
            }}
          >
            Preview Listing
          </Button>
        </div>
      )}
    </div>
  );
}
