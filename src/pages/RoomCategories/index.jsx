import React, { useEffect, useMemo, useState } from "react";
import {
  Button,
  Empty,
  Popconfirm,
  Spin,
  Table,
  Tabs,
  Tag,
  Tooltip,
  message,
} from "antd";
import {
  FaBed,
  FaEdit,
  FaImages,
  FaInfoCircle,
  FaListUl,
  FaPlus,
  FaSuitcase,
  FaSyncAlt,
  FaTags,
  FaTrash,
} from "react-icons/fa";
import { useSearchParams } from "react-router-dom";
import { del, get } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import { matchAmenityIconUri } from "../../utils/amenityIcons";
import MediaLightbox from "../../components/Common/MediaLightbox";
import RoomTypeDrawer from "./components/RoomTypeDrawer";
import AllRatePlansTab from "./components/AllRatePlansTab";
import VillaPackagesTab from "./tabs/VillaPackagesTab";
import VillaKnowMoreTab from "./tabs/VillaKnowMoreTab";
import VillaFacilitiesTab from "./tabs/VillaFacilitiesTab";
import fallbackResortImg from "../../assets/6321602.jpg";

function isVillaOrResortUnit(room) {
  const typeId = Number(room.room_villa_type_id || 0);
  const typeName = String(room.parentCategoryName || room.typeName || "").toLowerCase();
  const unitName = String(room.room_villa_name || "").toLowerCase();
  if (typeId === 8 || typeName === "villa") return true;
  if (typeId === 1 && /\b(villa|resort stay|private pool villa)\b/i.test(unitName)) return true;
  return false;
}

export default function RoomCategories({
  embedded = false,
  singleProperty = false,
  unitFilter = "all",
}) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [stays, setStays] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [allAmenities, setAllAmenities] = useState([]);
  const [villaPackages, setVillaPackages] = useState([]);
  const [villaSections, setVillaSections] = useState([]);

  const activeCategory = searchParams.get("category") || "all";
  const rawTab = searchParams.get("tab") || "units";
  const activeTab = rawTab === "packages" ? "packages" : "units";
  const activeVillaTab =
    rawTab === "facilities" || rawTab === "know-more" ? rawTab : "villa-packages";

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);

  const isVillaPage = unitFilter === "villas";
  const isRoomsPage = unitFilter === "rooms";
  const entityLabel = isVillaPage ? "Villa" : "Room";
  const pluralLabel = isVillaPage ? "Villas" : "Rooms";
  const defaultUnitTypeId = isVillaPage ? 8 : 3;

  const fetchVillaShowcase = async (force = true) => {
    if (!profile?.account_id || !isVillaPage) return;
    try {
      const header = { Authorization: "Bearer " + access_token };
      const [pkgRes, secRes] = await Promise.all([
        get(`/villa-packages/${profile.account_id}`, header, { force }),
        get(`/villa-showcase/${profile.account_id}`, header, { force }),
      ]);
      setVillaPackages(Array.isArray(pkgRes?.data) ? pkgRes.data : []);
      setVillaSections(Array.isArray(secRes?.data) ? secRes.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAll = async (force = false) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const [catResp, roomsResp] = await Promise.all([
        get(
          `/room-other-detail/categorie/${profile.account_id}/0/50`,
          header,
          { force }
        ),
        get(
          `/rooms-detail/${profile.account_id}/0/100?include_inactive=1`,
          header,
          { force }
        ),
      ]);
      const loadedStays = Array.isArray(roomsResp?.data) ? roomsResp.data : [];
      setCategories(Array.isArray(catResp?.data) ? catResp.data : []);
      setStays(loadedStays);
      if (isVillaPage) {
        await fetchVillaShowcase(force);
      }
      if (loadedStays[0]?.id) {
        try {
          const metaRes = await get(
            `/room-rate-plans/${loadedStays[0].id}`,
            header,
            { force }
          );
          setCoupons(
            Array.isArray(metaRes?.data?.coupons) ? metaRes.data.coupons : []
          );
          setAllAmenities(
            Array.isArray(metaRes?.data?.all_amenities)
              ? metaRes.data.all_amenities
              : []
          );
        } catch {
          // Non-blocking coupon meta fetch
        }
      }
    } catch (err) {
      console.error(err);
      message.error(`Could not load ${pluralLabel.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll(true);
    // eslint-disable-next-line
  }, [profile?.account_id]);

  const updateParams = (updates = {}) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === undefined || v === "" || (k === "category" && v === "all")) {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    setSearchParams(next, { replace: true });
  };

  // Only show added units (never the parent property record itself)
  const roomRows = useMemo(() => {
    const rows = [];
    stays.forEach((stay) => {
      const children = Array.isArray(stay.child_rooms) ? stay.child_rooms : [];
      children.forEach((room) => {
        rows.push({
          ...room,
          parentId: stay.id,
          parentName: stay.room_villa_name,
          parentCity: stay.city,
          parentCategoryId: stay.room_villa_type_id,
          parentCategoryName: room.typeName || stay.typeName || "Room",
          thumb: room.images?.[0]?.image || fallbackResortImg,
          photoCount: Array.isArray(room.images) ? room.images.length : 0,
        });
      });
    });
    return rows;
  }, [stays]);

  const isSingleProperty = singleProperty || stays.length <= 1;

  const filteredRows = useMemo(() => {
    let list = roomRows;
    if (isVillaPage) {
      list = list.filter((r) => isVillaOrResortUnit(r));
    } else if (isRoomsPage) {
      list = list.filter((r) => !isVillaOrResortUnit(r));
    }
    if (!isSingleProperty && activeCategory !== "all") {
      list = list.filter(
        (r) => String(r.parentCategoryId) === String(activeCategory)
      );
    }
    return list;
  }, [roomRows, activeCategory, isSingleProperty, isVillaPage, isRoomsPage]);

  const openAddRoom = () => {
    setEditingRoom(null);
    setDrawerOpen(true);
  };

  const openEditRoom = (room) => {
    setEditingRoom(room);
    setDrawerOpen(true);
  };

  const handleDeleteRoom = async (childId) => {
    try {
      await del(`/room-sub-types/${childId}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success(`${entityLabel} deleted`);
      fetchAll(true);
    } catch {
      message.error(`Could not delete ${entityLabel.toLowerCase()}`);
    }
  };

  const handlePreviewPhotos = (room) => {
    const imgs = (room.images || []).length
      ? room.images.map((im) => ({
          id: im.id,
          url: im.image || fallbackResortImg,
          category: im.category || entityLabel,
          caption: `${room.room_villa_name}${im.images_desc ? " — " + im.images_desc : ""}`,
        }))
      : [
          {
            id: `fallback-${room.id}`,
            url: fallbackResortImg,
            category: entityLabel,
            caption: room.room_villa_name,
          },
        ];
    setLightboxItems(imgs);
    setLightboxOpen(true);
  };

  const columns = [
    {
      title: isVillaPage ? "Villa" : "Room",
      key: "name",
      render: (_, row) => {
        const amList = Array.isArray(row.amenities) ? row.amenities : [];
        return (
          <div className="d-flex align-items-center gap-2">
            <img
              src={row.thumb}
              alt={row.room_villa_name}
              onClick={() => handlePreviewPhotos(row)}
              style={{
                width: 60,
                height: 44,
                borderRadius: 6,
                objectFit: "cover",
                border: "1px solid #e2e8f0",
                cursor: "pointer",
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
                {row.room_villa_name}
              </div>
              <div style={{ fontSize: 11.5, color: "#64748b" }}>
                {[
                  row.bhk_type,
                  row.bed_type,
                  row.area_sqft
                    ? `${Number(row.area_sqft).toLocaleString("en-IN")} sq. ft.`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" • ") || "—"}
              </div>
              {amList.length > 0 && (
                <div className="d-flex align-items-center gap-1 mt-1">
                  {amList.slice(0, 5).map((am) => (
                    <Tooltip key={am.id || am.aminities_name} title={am.aminities_name || am.name}>
                      <img
                        src={am.aminites_image || am.icon || matchAmenityIconUri(am.aminities_name || am.name)}
                        alt={am.aminities_name || am.name}
                        style={{
                          width: 15,
                          height: 15,
                          objectFit: "contain",
                          display: "block",
                        }}
                      />
                    </Tooltip>
                  ))}
                  {amList.length > 5 && (
                    <span style={{ fontSize: 10.5, color: "#64748b", fontWeight: 600 }}>
                      +{amList.length - 5}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    ...(!isSingleProperty
      ? [
          {
            title: "Property",
            key: "property",
            render: (_, row) => (
              <div>
                <div style={{ fontWeight: 600, fontSize: 12.5, color: "#334155" }}>
                  {row.parentName}
                </div>
                <div className="d-flex align-items-center gap-1 mt-0.5">
                  <Tag color="blue" style={{ margin: 0, fontSize: 10.5, lineHeight: "17px" }}>
                    {row.parentCategoryName}
                  </Tag>
                  {row.parentCity && (
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      {row.parentCity}
                    </span>
                  )}
                </div>
              </div>
            ),
          },
        ]
      : []),
    {
      title: "Rate Plans",
      key: "plans",
      width: 285,
      render: (_, row) => {
        const plans = (Array.isArray(row.rate_plans) ? row.rate_plans : []).filter(
          (pl) => pl && pl.is_active !== false
        );
        if (plans.length === 0) {
          return <span style={{ fontSize: 12, color: "#94a3b8" }}>Base rate only</span>;
        }
        return (
          <div style={{ fontSize: 11.5, color: "#334155", lineHeight: 1.55 }}>
            {plans.map((pl) => {
              const base = Number(row.price || 0);
              const price =
                pl.price_mode === "fixed"
                  ? Number(pl.price_amount || base)
                  : base + Number(pl.price_amount || 0);
              return (
                <div key={pl.id || pl.plan_name}>
                  <strong>{pl.plan_name}</strong> · ₹{price.toLocaleString("en-IN")}
                </div>
              );
            })}
          </div>
        );
      },
    },
    {
      title: "Price / Night",
      key: "price",
      width: 125,
      align: "right",
      render: (_, row) => (
        <span style={{ fontWeight: 700, fontSize: 13, color: "#16284c" }}>
          ₹{Number(row.price || 0).toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      title: "Photos",
      key: "photos",
      width: 82,
      align: "center",
      render: (_, row) => (
        <button
          type="button"
          onClick={() => handlePreviewPhotos(row)}
          className="border-0 bg-transparent p-0 d-inline-flex align-items-center gap-1"
          style={{
            fontSize: 12,
            color: "#13478a",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <FaImages size={12} /> {row.photoCount}
        </button>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 96,
      render: (_, row) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => openEditRoom(row)}
          />
          <Popconfirm
            title={`Delete this ${entityLabel.toLowerCase()}?`}
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteRoom(row.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  const totalPlansCount = useMemo(
    () =>
      filteredRows.reduce(
        (sum, rm) => sum + (Array.isArray(rm.rate_plans) ? rm.rate_plans.length : 0),
        0
      ),
    [filteredRows]
  );

  if (isVillaPage) {
    const facilitiesCount =
      (
        villaSections.find((s) =>
          String(s?.title || "").toLowerCase().includes("facilit")
        ) || villaSections[0]
      )?.items?.length || 0;
    const knowMoreGroupsCount = villaPackages.reduce(
      (sum, p) => sum + (Array.isArray(p.spec_groups) ? p.spec_groups.length : 0),
      0
    );

    return (
      <div className={embedded ? "cnr-modern-form" : "cnr-page cnr-modern-form"}>
        <Tabs
          activeKey={activeVillaTab}
          onChange={(key) =>
            updateParams({ tab: key === "villa-packages" ? null : key })
          }
          className="cnr-compact-tabs"
          items={[
            {
              key: "villa-packages",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaSuitcase size={12} /> Villa Packages ({villaPackages.length})
                </span>
              ),
              children: (
                <VillaPackagesTab
                  packages={villaPackages}
                  loading={loading}
                  onReload={() => fetchVillaShowcase(true)}
                />
              ),
            },
            {
              key: "know-more",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaInfoCircle size={12} /> Know More ({knowMoreGroupsCount})
                </span>
              ),
              children: (
                <VillaKnowMoreTab
                  packages={villaPackages}
                  loading={loading}
                  onReload={() => fetchVillaShowcase(true)}
                />
              ),
            },
            {
              key: "facilities",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaListUl size={12} /> Villa Facilities ({facilitiesCount})
                </span>
              ),
              children: (
                <VillaFacilitiesTab
                  sections={villaSections}
                  loading={loading}
                  onReload={() => fetchVillaShowcase(true)}
                />
              ),
            },
          ]}
        />
      </div>
    );
  }

  return (
    <div className={embedded ? "cnr-modern-form" : "cnr-page cnr-modern-form"}>
      <Spin spinning={loading}>
        <Tabs
          activeKey={activeTab}
          onChange={(key) => updateParams({ tab: key === "units" ? null : key })}
          className="cnr-compact-tabs"
          items={[
            {
              key: "units",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaBed size={13} /> {pluralLabel} ({filteredRows.length})
                </span>
              ),
              children: (
                <>
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    {isSingleProperty ? (
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#16284c" }}>
                        {filteredRows.length}{" "}
                        {filteredRows.length === 1 ? entityLabel : pluralLabel}
                      </div>
                    ) : (
                      <div className="d-flex flex-wrap align-items-center gap-1">
                        <button
                          type="button"
                          onClick={() => updateParams({ category: "all" })}
                          className="border rounded-2 px-3 py-1"
                          style={{
                            borderColor: activeCategory === "all" ? "#16284c" : "#e2e8f0",
                            background: activeCategory === "all" ? "#16284c" : "#ffffff",
                            color: activeCategory === "all" ? "#ffffff" : "#334155",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          All ({roomRows.length})
                        </button>
                        {categories.map((cat) => {
                          const active = String(activeCategory) === String(cat.id);
                          const cnt = roomRows.filter(
                            (r) => String(r.parentCategoryId) === String(cat.id)
                          ).length;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => updateParams({ category: String(cat.id) })}
                              className="border rounded-2 px-3 py-1"
                              style={{
                                borderColor: active ? "#16284c" : "#e2e8f0",
                                background: active ? "#16284c" : "#ffffff",
                                color: active ? "#ffffff" : "#334155",
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              {cat.name} ({cnt})
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="d-flex align-items-center gap-2">
                      <Button
                        size="small"
                        icon={<FaSyncAlt size={11} />}
                        onClick={() => fetchAll(true)}
                      />
                      <Button
                        type="primary"
                        icon={<FaPlus size={10} />}
                        onClick={openAddRoom}
                        style={{
                          background: "#16284c",
                          borderColor: "#16284c",
                          fontWeight: 600,
                        }}
                      >
                        Add {entityLabel}
                      </Button>
                    </div>
                  </div>

                  <div className="cnr-table-card">
                    {filteredRows.length === 0 ? (
                      <div className="py-5">
                        <Empty
                          description={
                            isVillaPage
                              ? "No villas added yet — click Add Villa to create one."
                              : "No rooms added yet — click Add Room to create one."
                          }
                        />
                      </div>
                    ) : (
                      <Table
                        rowKey="id"
                        size="middle"
                        columns={columns}
                        dataSource={filteredRows}
                        scroll={{ x: 900 }}
                        pagination={{
                          pageSize: 10,
                          showSizeChanger: true,
                          pageSizeOptions: ["10", "20", "50"],
                        }}
                      />
                    )}
                  </div>
                </>
              ),
            },
            {
              key: "packages",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaTags size={12} /> Rate Plans &amp; Packages ({totalPlansCount})
                </span>
              ),
              children: (
                <AllRatePlansTab
                  rooms={filteredRows}
                  coupons={coupons}
                  allAmenities={allAmenities}
                  entityLabel={entityLabel}
                  onReload={() => fetchAll(true)}
                />
              ),
            },
          ]}
        />
      </Spin>

      <RoomTypeDrawer
        open={drawerOpen}
        room={editingRoom}
        properties={stays}
        defaultUnitTypeId={defaultUnitTypeId}
        entityLabel={entityLabel}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => fetchAll(true)}
      />

      <MediaLightbox
        open={lightboxOpen}
        items={lightboxItems}
        initialIndex={0}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
