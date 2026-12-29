import React from "react";
import { Button, Select, Tag } from "antd";
import { FaArrowLeft, FaBuilding, FaEye, FaSuitcase } from "react-icons/fa";

export default function PropertySelectorBar({
  properties = [],
  activeProp,
  sectionTitle,
  isVillaVendor = false,
  onSelectProperty,
  onBackToVillas,
  onManagePackages,
  onOpenPreview,
}) {
  const topProps = properties.filter((p) => !p.parent_room_id);
  const switchList = topProps.length > 0 ? topProps : properties;
  const hasMultiple = switchList.length >= 2;

  return (
    <div className="cnr-toolbar cnr-studio-toolbar mb-3">
      <div
        className="d-flex flex-wrap align-items-center gap-2"
        style={{ minWidth: 0, flex: 1 }}
      >
        {isVillaVendor && hasMultiple && onBackToVillas && (
          <Button
            size="small"
            icon={<FaArrowLeft size={10} />}
            onClick={onBackToVillas}
            style={{ fontWeight: 600 }}
          >
            All Villas
          </Button>
        )}

        <FaBuilding size={13} style={{ color: "#13478a", flexShrink: 0 }} />
        <span
          style={{
            fontWeight: 700,
            color: "#16284c",
            fontSize: "14px",
            whiteSpace: "nowrap",
          }}
        >
          {sectionTitle || "My Property"}
        </span>

        {hasMultiple && onSelectProperty ? (
          <Select
            size="small"
            value={activeProp?.id}
            onChange={onSelectProperty}
            style={{ minWidth: 250, maxWidth: 380, fontWeight: 600 }}
            options={switchList.map((p) => ({
              value: p.id,
              label: `${p.room_villa_name || p.name}${p.city ? ` — ${p.city}` : ""}`,
            }))}
          />
        ) : (
          activeProp?.name && (
            <span
              className="text-truncate"
              style={{
                fontSize: "12.5px",
                color: "#64748b",
                fontWeight: 500,
              }}
            >
              &bull; {activeProp.room_villa_name || activeProp.name}
            </span>
          )
        )}

        {activeProp && (
          <Tag
            color={Number(activeProp.status ?? 1) === 1 ? "green" : "default"}
            style={{ margin: 0, fontWeight: 600, fontSize: 10.5 }}
          >
            {Number(activeProp.status ?? 1) === 1 ? "Active" : "Hidden"}
          </Tag>
        )}
      </div>

      {activeProp && (
        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          {isVillaVendor && onManagePackages && (
            <Button
              size="small"
              icon={<FaSuitcase size={10} />}
              onClick={() => onManagePackages(activeProp)}
              style={{ fontWeight: 600, height: 32 }}
            >
              Packages
            </Button>
          )}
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
