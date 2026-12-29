import React from "react";
import { Button, Empty, Popconfirm, Tag } from "antd";
import { FaEdit, FaMapMarkerAlt, FaPlus, FaTrash } from "react-icons/fa";
import { matchAmenityIconUri } from "../../../utils/amenityIcons";
import fallbackResortImg from "../../../assets/6321602.jpg";

const formatINR = (v) => "₹" + Number(v || 0).toLocaleString("en-IN");

function computePlanRate(plan, basePrice) {
  if (String(plan.price_mode || "offset") === "fixed") {
    return Number(plan.price_amount || 0);
  }
  return Number(basePrice || 0) + Number(plan.price_amount || 0);
}

export default function StayRoomListSection({
  stay,
  onAddRoom,
  onEditRoom,
  onDeleteRoom,
  onPreviewPhotos,
}) {
  const childRooms = Array.isArray(stay.child_rooms) ? stay.child_rooms : [];

  return (
    <section
      className="bg-white rounded-3 px-4 py-3 border"
      style={{ borderColor: "#e8e1d7" }}
    >
      {/* Clean Parent Business / Stay Header */}
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-2 border-bottom"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex align-items-center flex-wrap gap-2">
          <span
            style={{
              fontWeight: 700,
              color: "#16284c",
              fontSize: 14.5,
            }}
          >
            {stay.room_villa_name}
          </span>
          <Tag color="blue" style={{ margin: 0, fontWeight: 600, fontSize: 11 }}>
            {stay.typeName || "Category"}
          </Tag>
          {stay.city && (
            <span
              className="d-inline-flex align-items-center gap-1"
              style={{ fontSize: 12, color: "#64748b" }}
            >
              <FaMapMarkerAlt size={10} style={{ color: "#13478a" }} />
              {stay.city}
            </span>
          )}
          <span style={{ fontSize: 12, color: "#64748b" }}>
            &bull; {childRooms.length}{" "}
            {childRooms.length === 1 ? "room" : "rooms"}
          </span>
        </div>

        <Button
          size="small"
          type="primary"
          icon={<FaPlus size={9} />}
          onClick={() => onAddRoom(stay)}
          style={{
            background: "#16284c",
            borderColor: "#16284c",
            fontWeight: 600,
          }}
        >
          Add Room
        </Button>
      </div>

      {/* Clean Child Rooms List (NO redirects, single Edit button opens everything on same page) */}
      {childRooms.length === 0 ? (
        <div className="py-3">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No rooms added under this stay yet"
          />
        </div>
      ) : (
        <div className="d-flex flex-column">
          {childRooms.map((rm, idx) => {
            const basePrice = Number(rm.price || 0);
            const photoCount = Array.isArray(rm.images) ? rm.images.length : 0;
            const amenities = Array.isArray(rm.aminities) ? rm.aminities : [];
            const plans = Array.isArray(rm.rate_plans)
              ? rm.rate_plans.filter((p) => p.is_active)
              : [];
            const specs = [
              rm.bhk_type,
              rm.bed_type,
              rm.area_sqft
                ? `${Number(rm.area_sqft).toLocaleString("en-IN")} sq. ft.`
                : null,
            ]
              .filter(Boolean)
              .join(" • ");

            return (
              <div
                key={rm.id}
                className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 py-3"
                style={{
                  borderBottom:
                    idx < childRooms.length - 1 ? "1px solid #f1ede6" : "none",
                }}
              >
                {/* Photo + Core Details */}
                <div className="d-flex align-items-start gap-3" style={{ minWidth: 0, flex: 1 }}>
                  <div
                    onClick={() => photoCount > 0 && onPreviewPhotos(rm)}
                    title={photoCount > 0 ? "Preview photos" : "No photos yet"}
                    style={{
                      position: "relative",
                      width: 118,
                      height: 80,
                      borderRadius: 6,
                      overflow: "hidden",
                      flexShrink: 0,
                      background: "#f4f1ec",
                      cursor: photoCount > 0 ? "pointer" : "default",
                    }}
                  >
                    <img
                      src={rm.images?.[0]?.image || fallbackResortImg}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = fallbackResortImg;
                      }}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                        opacity: photoCount > 0 ? 1 : 0.45,
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        bottom: 4,
                        left: 4,
                        padding: "1px 5px",
                        borderRadius: 4,
                        background: "rgba(15, 23, 42, 0.72)",
                        color: "#fff",
                        fontSize: 9.5,
                        fontWeight: 600,
                      }}
                    >
                      {photoCount} {photoCount === 1 ? "photo" : "photos"}
                    </span>
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="d-flex align-items-center flex-wrap gap-2">
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: "#16284c",
                        }}
                      >
                        {rm.room_villa_name}
                      </span>
                      {Number(rm.status) !== 1 && (
                        <Tag style={{ margin: 0, fontSize: 10 }}>Inactive</Tag>
                      )}
                    </div>

                    {specs && (
                      <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                        {specs}
                      </div>
                    )}

                    {amenities.length > 0 && (
                      <div className="d-flex flex-wrap gap-2 mt-1">
                        {amenities.map((am) => (
                          <span
                            key={am.id || am.aminities_name}
                            className="d-inline-flex align-items-center gap-1"
                            style={{ fontSize: 11, color: "#475569" }}
                          >
                            <img
                              src={
                                am.aminites_image ||
                                matchAmenityIconUri(am.aminities_name)
                              }
                              alt=""
                              style={{
                                width: 13,
                                height: 13,
                                objectFit: "contain",
                                flexShrink: 0,
                              }}
                            />
                            <span>{am.aminities_name}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {plans.length > 0 && (
                      <div className="d-flex flex-wrap gap-2 mt-2">
                        {plans.map((pl) => (
                          <span
                            key={pl.id}
                            style={{
                              fontSize: 11,
                              color: "#16284c",
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: 5,
                              padding: "2px 8px",
                              fontWeight: 600,
                            }}
                          >
                            {pl.plan_name} &middot;{" "}
                            <span style={{ color: "#13478a" }}>
                              {formatINR(computePlanRate(pl, basePrice))}
                            </span>
                            {pl.coupon_code && (
                              <span style={{ color: "#b45309", marginLeft: 5 }}>
                                {pl.coupon_code}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Single Clean Edit + Delete Action (Same-Page Drawer) */}
                <div className="d-flex align-items-center gap-2 flex-shrink-0">
                  <div className="text-md-end me-2">
                    <div
                      style={{
                        fontWeight: 800,
                        color: "#16284c",
                        fontSize: 14,
                        lineHeight: 1.1,
                      }}
                    >
                      {formatINR(basePrice)}
                    </div>
                    <div style={{ fontSize: 10.5, color: "#64748b" }}>
                      per night
                    </div>
                  </div>
                  <Button
                    size="small"
                    type="primary"
                    icon={<FaEdit size={11} />}
                    onClick={() => onEditRoom(rm)}
                    style={{
                      background: "#16284c",
                      borderColor: "#16284c",
                      fontWeight: 600,
                      paddingInline: 12,
                    }}
                  >
                    Edit
                  </Button>
                  <Popconfirm
                    title="Delete this room?"
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => onDeleteRoom(rm.id)}
                  >
                    <Button size="small" danger icon={<FaTrash size={11} />} />
                  </Popconfirm>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
