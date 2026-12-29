import React from "react";
import { Drawer, Empty, Spin, Tag } from "antd";
import { FaExternalLinkAlt } from "react-icons/fa";
import {
  STANDARD_ICON_SIZE,
  getHighlightIconSrc,
  isLegacyBoxedSvgUri,
  matchAmenityIconUri,
} from "../../../utils/amenityIcons";

export default function ListingPreviewDrawer({
  open,
  loading,
  data,
  onClose,
}) {
  return (
    <Drawer
      open={open}
      width="72%"
      title={data?.title ? `Listing Preview — ${data.title}` : "Listing Preview"}
      onClose={onClose}
      extra={
        data?.slug && (
          <a
            href={`http://localhost:5173/detail/${encodeURIComponent(data.slug)}`}
            target="_blank"
            rel="noreferrer"
            className="d-inline-flex align-items-center gap-1"
            style={{ fontSize: 12.5, fontWeight: 600, color: "#13478a" }}
          >
            Open Live Page <FaExternalLinkAlt size={10} />
          </a>
        )
      }
    >
      <Spin spinning={loading}>
        {!loading && !data ? (
          <Empty description="Could not load saved listing details" />
        ) : data ? (
          <div className="d-flex flex-column gap-4" style={{ color: "#1e293b" }}>
            {/* Hero Photo & Core Header */}
            <div>
              {data.primaryImage && (
                <img
                  src={data.primaryImage}
                  alt={data.title}
                  style={{
                    width: "100%",
                    height: 280,
                    objectFit: "cover",
                    borderRadius: 10,
                    display: "block",
                  }}
                />
              )}
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mt-3">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <Tag color="blue" style={{ margin: 0 }}>
                      {data.category || "Stay"}
                    </Tag>
                    {data.bhkType && <Tag style={{ margin: 0 }}>{data.bhkType}</Tag>}
                    {data.areaSqft && (
                      <Tag style={{ margin: 0 }}>
                        {Number(data.areaSqft).toLocaleString("en-IN")} sq. ft.
                      </Tag>
                    )}
                    {data.bedType && <Tag style={{ margin: 0 }}>{data.bedType}</Tag>}
                  </div>
                  <h4 className="m-0" style={{ fontWeight: 700, color: "#16284c" }}>
                    {data.title}
                  </h4>
                  <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>
                    {[data.address, data.city, data.state].filter(Boolean).join(", ")}
                  </div>
                </div>
                <div className="text-end">
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#16284c" }}>
                    ₹{Number(data.price || 0).toLocaleString("en-IN")}
                  </div>
                  <div style={{ fontSize: 11.5, color: "#64748b" }}>
                    per night • Check-in {data.checkIn} / Check-out {data.checkOut}
                  </div>
                </div>
              </div>
            </div>

            {/* Overview */}
            {Array.isArray(data.overview) && data.overview.length > 0 && (
              <div>
                <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 6 }}>
                  Overview
                </h6>
                {data.overview.map((p, i) => (
                  <p
                    key={i}
                    style={{
                      fontSize: 13.5,
                      color: "#334155",
                      marginBottom: 6,
                      lineHeight: 1.6,
                    }}
                  >
                    {p}
                  </p>
                ))}
              </div>
            )}

            {/* Saved Gallery Photos */}
            {Array.isArray(data.gallery) && data.gallery.length > 0 && (
              <div>
                <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                  Photos ({data.gallery.length})
                </h6>
                <div className="row g-2">
                  {data.gallery.slice(0, 8).map((im) => (
                    <div className="col-6 col-md-3" key={im.id}>
                      <div
                        style={{
                          borderRadius: 8,
                          overflow: "hidden",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <img
                          src={im.url}
                          alt=""
                          style={{
                            width: "100%",
                            height: 105,
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                        <div
                          className="px-2 py-1"
                          style={{
                            fontSize: 11,
                            color: "#475569",
                            background: "#f8fafc",
                          }}
                        >
                          {im.category}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Highlights & Amenities */}
            <div className="row g-3">
              {Array.isArray(data.highlights) && data.highlights.length > 0 && (
                <div className="col-12 col-md-6">
                  <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                    Highlights
                  </h6>
                  <div className="d-flex flex-column gap-2">
                    {data.highlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className="d-flex align-items-center gap-2"
                        style={{ fontSize: 13 }}
                      >
                        <img
                          src={getHighlightIconSrc(hl)}
                          alt=""
                          style={{
                            width: STANDARD_ICON_SIZE,
                            height: STANDARD_ICON_SIZE,
                            objectFit: "contain",
                            flexShrink: 0,
                          }}
                        />
                        <span>{hl.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {Array.isArray(data.amenityItems) && data.amenityItems.length > 0 && (
                <div className="col-12 col-md-6">
                  <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                    Amenities
                  </h6>
                  <div className="d-flex flex-column gap-2">
                    {data.amenityItems.map((am) => (
                      <div
                        key={am.id}
                        className="d-flex align-items-center gap-2"
                        style={{ fontSize: 13 }}
                      >
                        <img
                          src={
                            am.icon && !isLegacyBoxedSvgUri(am.icon)
                              ? am.icon
                              : matchAmenityIconUri(am.name)
                          }
                          alt=""
                          style={{
                            width: STANDARD_ICON_SIZE,
                            height: STANDARD_ICON_SIZE,
                            objectFit: "contain",
                            flexShrink: 0,
                          }}
                        />
                        <span>{am.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Active Services & Add-ons */}
            {Array.isArray(data.addons) && data.addons.length > 0 && (
              <div>
                <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                  Available Services &amp; Add-ons ({data.addons.length})
                </h6>
                <div className="d-flex flex-wrap gap-2">
                  {data.addons.map((ad) => (
                    <Tag key={ad.id} style={{ margin: 0, padding: "4px 8px", fontSize: 12 }}>
                      {ad.label} — ₹{Number(ad.rate || 0).toLocaleString("en-IN")} (
                      {ad.pricingType || ad.unitLabel})
                    </Tag>
                  ))}
                </div>
              </div>
            )}

            {/* Villa Packages Preview (only shown for villa listings) */}
            {Array.isArray(data.villaPackages) && data.villaPackages.length > 0 && (
              <div>
                <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                  Villa Packages ({data.villaPackages.length})
                </h6>
                <div className="d-flex flex-column gap-2">
                  {data.villaPackages.map((pkg) => {
                    const missing = [];
                    if (!Array.isArray(pkg.holidayDates) || pkg.holidayDates.length === 0) {
                      missing.push("Holiday dates");
                    }
                    if (!Array.isArray(pkg.blockedDates) || pkg.blockedDates.length === 0) {
                      missing.push("Sold-out dates");
                    }
                    return (
                      <div
                        key={pkg.id}
                        className="p-2.5 rounded-2"
                        style={{ border: "1px solid #e8e1d7", background: "#fff" }}
                      >
                        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
                              {pkg.name}
                            </div>
                            <div style={{ fontSize: 11.5, color: "#64748b" }}>
                              {[
                                pkg.areaSqft ? `${pkg.areaSqft} sq. ft.` : null,
                                pkg.maxGuests ? `Up to ${pkg.maxGuests} guests` : null,
                                pkg.bhkType || null,
                                pkg.parkingLabel || null,
                                Number(pkg.extraMattressPrice || 0) > 0
                                  ? `Mattress ₹${Number(pkg.extraMattressPrice).toLocaleString("en-IN")} / night`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </div>
                          </div>
                          <strong style={{ fontSize: 14, color: "#16284c" }}>
                            ₹{Number(pkg.basePrice || 0).toLocaleString("en-IN")} / night
                          </strong>
                        </div>
                        {Array.isArray(pkg.specGroups) && pkg.specGroups.length > 0 && (
                          <div className="mt-1" style={{ fontSize: 11.5, color: "#475569" }}>
                            <strong>Know More:</strong>{" "}
                            {pkg.specGroups.map((g) => g.title).filter(Boolean).join(", ")}
                          </div>
                        )}
                        {missing.length > 0 && (
                          <div className="mt-1" style={{ fontSize: 10.5, color: "#b45309" }}>
                            Optional empty: {missing.join(", ")}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Villa Experiences Preview */}
            {Array.isArray(data.villaExperiences) && data.villaExperiences.length > 0 && (
              <div>
                <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                  Experiences ({data.villaExperiences.length})
                </h6>
                <div className="row g-2">
                  {data.villaExperiences.map((ex) => (
                    <div className="col-12 col-md-6" key={ex.id}>
                      <div
                        className="d-flex align-items-center gap-2 p-2 rounded-2"
                        style={{ border: "1px solid #e8e1d7", background: "#fff" }}
                      >
                        {ex.image && (
                          <img
                            src={ex.image}
                            alt={ex.title}
                            style={{ width: 56, height: 44, objectFit: "cover", borderRadius: 4, flexShrink: 0 }}
                          />
                        )}
                        <div style={{ minWidth: 0, fontSize: 12 }}>
                          <div style={{ fontWeight: 700, color: "#16284c" }}>{ex.title}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>
                            ₹{Number(ex.priceAmount || 0).toLocaleString("en-IN")} / {ex.durationLabel}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Villa Facilities Preview */}
            {Array.isArray(data.villaShowcaseSections) &&
              data.villaShowcaseSections.length > 0 &&
              Array.isArray(data.villaShowcaseSections[0]?.items) &&
              data.villaShowcaseSections[0].items.length > 0 && (
                <div>
                  <h6 style={{ fontWeight: 700, color: "#16284c", marginBottom: 8 }}>
                    Facilities ({data.villaShowcaseSections[0].items.length})
                  </h6>
                  <div className="d-flex flex-wrap gap-2">
                    {data.villaShowcaseSections[0].items.map((it, i) => (
                      <Tag key={i} style={{ margin: 0, fontSize: 11.5, padding: "2px 8px" }}>
                        {it.label}
                      </Tag>
                    ))}
                  </div>
                </div>
              )}
          </div>
        ) : null}
      </Spin>
    </Drawer>
  );
}
