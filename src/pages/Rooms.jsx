import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Empty,
  Pagination,
  Popconfirm,
  Popover,
  Spin,
  Switch,
  Table,
  Tag,
  Tooltip,
  message,
} from "antd";
import {
  FaBed,
  FaCheckCircle,
  FaEdit,
  FaExpand,
  FaList,
  FaMapMarkerAlt,
  FaPlus,
  FaSyncAlt,
  FaThLarge,
  FaTrash,
  FaUsers,
} from "react-icons/fa";
import { PiCurrencyInrBold } from "react-icons/pi";
import { MdMeetingRoom } from "react-icons/md";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDrawerContext } from "../context/DrawerControlContext";
import { del, get, put } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import MediaLightbox from "../components/Common/MediaLightbox";
import { matchAmenityIconUri } from "../utils/amenityIcons";
import fallbackResortImg from "../assets/6321602.jpg";

const PAGE_SIZE = 4;

export default function Rooms() {
  const { drawerData, setDrawerData } = useDrawerContext();
  const [roomsRaw, setRoomsRaw] = useState([]);
  const [loading, setLoading] = useState(false);

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);

  const { profile } = getProfile();
  const { access_token } = getToken();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewMode = searchParams.get("view") === "grid" ? "grid" : "table";
  const rawPage = Number(searchParams.get("page") || 1);
  const totalPages = Math.max(1, Math.ceil(roomsRaw.length / PAGE_SIZE));
  const currentPage =
    Number.isFinite(rawPage) && rawPage >= 1
      ? Math.min(rawPage, totalPages)
      : 1;

  const updateRoomsParams = (nextPage, nextView = viewMode) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    if (nextView === "grid") next.set("view", "grid");
    else next.delete("view");
    setSearchParams(next, { replace: true });
  };

  const paginatedRooms = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return roomsRaw.slice(start, start + PAGE_SIZE);
  }, [roomsRaw, currentPage]);

  const wasDrawerOpen = useRef(false);

  const fetchAllData = async (force = false) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const roomsResp = await get(
        `/rooms-detail/${profile.account_id}/0/100?include_inactive=1`,
        header,
        { force }
      );
      setRoomsRaw(Array.isArray(roomsResp?.data) ? roomsResp.data : []);
    } catch (error) {
      console.error(error);
      message.error("Could not load rooms inventory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line
  }, [profile?.account_id]);

  // Refetch automatically when Categories / Price Rules / Amenities drawer closes
  useEffect(() => {
    if (wasDrawerOpen.current && !drawerData.isOpen) {
      fetchAllData();
    }
    wasDrawerOpen.current = drawerData.isOpen;
    // eslint-disable-next-line
  }, [drawerData.isOpen]);

  const summaryStats = useMemo(() => {
    let totalUnits = 0;
    let cleanUnits = 0;
    let rateSum = 0;
    roomsRaw.forEach((r) => {
      rateSum += Number(r.price || 0);
      const uList = r.rooms || [];
      totalUnits += uList.length;
      cleanUnits += uList.filter((u) => u.room_clean_status === "clean").length;
    });
    const avgRate = roomsRaw.length ? Math.round(rateSum / roomsRaw.length) : 0;
    return {
      totalStays: roomsRaw.length,
      totalUnits,
      cleanUnits,
      avgRate,
    };
  }, [roomsRaw]);

  const handleOpenLightbox = (room) => {
    const imgs = (room.images || []).length
      ? room.images.map((im) => ({
          id: im.id,
          url: im.image || fallbackResortImg,
          category: im.category || room.typeName || "Suite",
          caption: `${room.room_villa_name}${im.images_desc ? " — " + im.images_desc : ""}`,
        }))
      : [
          {
            id: `fallback-${room.id}`,
            url: fallbackResortImg,
            category: room.typeName || "Suite",
            caption: room.room_villa_name,
          },
        ];
    setLightboxItems(imgs);
    setLightboxOpen(true);
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      await del(`/rooms-detail/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Room removed successfully");
      fetchAllData();
    } catch (error) {
      console.error(error);
      message.error("Could not delete room");
    } finally {
      setLoading(false);
    }
  };

  const handleCycleUnitStatus = async (unit) => {
    const order = ["clean", "cleaning", "unclean"];
    const nextStatus =
      order[(order.indexOf(unit.room_clean_status) + 1) % order.length];
    try {
      await put(
        "/room-clean-update",
        { id: unit.id, room_clean_status: nextStatus },
        { Authorization: "Bearer " + access_token }
      );
      message.success(`Room ${unit.room_no} marked ${nextStatus}`);
      fetchAllData();
    } catch {
      message.error("Failed to update room status");
    }
  };

  const handleToggleRoomActive = async (room) => {
    const nextStatus = Number(room.status) === 1 ? 0 : 1;
    try {
      await put(
        `/rooms-toggle-status/${room.id}`,
        { status: nextStatus },
        { Authorization: "Bearer " + access_token }
      );
      message.success(nextStatus ? "Room activated" : "Room deactivated");
      fetchAllData(true);
    } catch {
      message.error("Could not update room status");
    }
  };

  const formatINR = (v) => "₹" + Number(v || 0).toLocaleString("en-IN");

  const openAddRoomDrawer = () => {
    setDrawerData({
      title: "Add New Room",
      width: "76%",
      type: "AddRoom",
      isOpen: true,
      lockClose: true,
      value: null,
    });
  };

  const openEditRoomDrawer = (room) => {
    setDrawerData({
      title: `Edit Room — ${room.room_villa_name}`,
      width: "76%",
      type: "UpdateRoom",
      isOpen: true,
      lockClose: true,
      value: room,
    });
  };

  const tableColumns = [
    {
      title: "Room / Suite",
      key: "room",
      render: (_, r) => (
        <div className="d-flex align-items-center gap-3">
          <div
            onClick={() => handleOpenLightbox(r)}
            title="Preview gallery photos"
            style={{
              width: 60,
              height: 44,
              borderRadius: "8px",
              overflow: "hidden",
              cursor: "pointer",
              flexShrink: 0,
              background: "#e2e8f0",
              border: "1px solid #e2e8f0",
            }}
          >
            <img
              src={r.images?.[0]?.image || fallbackResortImg}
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
              }}
            />
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => openEditRoomDrawer(r)}
              className="border-0 bg-transparent p-0 text-start"
              style={{
                fontWeight: 700,
                color: "#16284c",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              {r.room_villa_name}
            </button>
            <div
              className="d-flex align-items-center flex-wrap gap-2"
              style={{ fontSize: "11px", color: "#64748b", marginTop: 1 }}
            >
              {r.city && (
                <span className="d-inline-flex align-items-center gap-1">
                  <FaMapMarkerAlt size={9} style={{ color: "#1d57a8" }} />
                  {r.city}
                </span>
              )}
              {r.bed_type && <span>&bull; {r.bed_type}</span>}
              {r.area_sqft ? (
                <span>
                  &bull; {Number(r.area_sqft).toLocaleString("en-IN")} sq. ft.
                </span>
              ) : null}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Category",
      dataIndex: "typeName",
      key: "category",
      render: (t) => (
        <Tag
          color="blue"
          style={{ margin: 0, borderRadius: "6px", fontWeight: 600 }}
        >
          {t || "Suite"}
        </Tag>
      ),
    },
    {
      title: "Nightly Rate & Rule",
      key: "rate",
      render: (_, r) => (
        <Popover
          trigger="hover"
          content={
            <div style={{ minWidth: 220, fontSize: "12px" }}>
              <div className="d-flex justify-content-between mb-1">
                <span>Price Rule</span>
                <strong>{r.priceName || "Standard"}</strong>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span>Standard Rate</span>
                <strong>{formatINR(r.price)}</strong>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span>Fri–Sun Rate</span>
                <strong>{formatINR(r.friday_price || r.price)}</strong>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span>Holiday Rate</span>
                <strong>{formatINR(r.holiday_price || r.price)}</strong>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span>Extra Adult / Child</span>
                <strong>
                  {formatINR(r.exctra_adult_price)} /{" "}
                  {formatINR(r.extra_child_price || 1500)}
                </strong>
              </div>
              <div className="d-flex justify-content-between">
                <span>Check-in / Out</span>
                <strong>
                  {r.check_in_time?.slice(0, 5)} /{" "}
                  {r.check_out_time?.slice(0, 5)}
                </strong>
              </div>
            </div>
          }
        >
          <div style={{ cursor: "pointer" }}>
            <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>
              {formatINR(r.price)}{" "}
              <span
                style={{ fontWeight: 400, color: "#64748b", fontSize: "11px" }}
              >
                / night
              </span>
            </div>
            {r.priceName && (
              <div style={{ fontSize: 11, color: "#64748b" }}>
                {r.priceName}
              </div>
            )}
          </div>
        </Popover>
      ),
    },
    {
      title: "Units",
      key: "units",
      render: (_, r) => (
        <div className="d-flex flex-wrap gap-1" style={{ maxWidth: 160 }}>
          {(r.rooms || []).map((u) => (
            <Tooltip
              title="Click to toggle Clean / Cleaning / Unclean"
              key={u.id}
            >
              <Tag
                onClick={() => handleCycleUnitStatus(u)}
                color={
                  u.room_clean_status === "clean"
                    ? "green"
                    : u.room_clean_status === "cleaning"
                    ? "orange"
                    : "red"
                }
                style={{
                  margin: 0,
                  fontSize: "11px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                {u.room_no} &bull; {u.room_clean_status}
              </Tag>
            </Tooltip>
          ))}
        </div>
      ),
    },
    {
      title: "Amenities",
      key: "amenities",
      width: 96,
      render: (_, r) => {
        const list = Array.isArray(r.aminities) ? r.aminities : [];
        if (list.length === 0) {
          return <span style={{ fontSize: 11.5, color: "#94a3b8" }}>—</span>;
        }
        return (
          <Popover
            trigger="click"
            placement="bottomLeft"
            title={
              <span
                style={{ fontSize: 12.5, fontWeight: 700, color: "#16284c" }}
              >
                Amenities ({list.length})
              </span>
            }
            content={
              <div
                style={{
                  minWidth: 210,
                  maxWidth: 290,
                  maxHeight: 260,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  paddingTop: 2,
                }}
              >
                {list.map((am) => (
                  <div
                    key={am.id || am.aminities_name}
                    className="d-flex align-items-center gap-2"
                  >
                    <img
                      src={
                        am.aminites_image ||
                        matchAmenityIconUri(am.aminities_name)
                      }
                      alt={am.aminities_name}
                      style={{
                        width: 28,
                        height: 28,
                        objectFit: "contain",
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: 500,
                        color: "#1e293b",
                      }}
                    >
                      {am.aminities_name}
                    </span>
                  </div>
                ))}
              </div>
            }
          >
            <button
              type="button"
              className="d-inline-flex align-items-center bg-transparent border-0 p-1"
              style={{
                gap: 4,
                cursor: "pointer",
                fontSize: 11,
                fontWeight: 700,
                color: "#64748b",
                lineHeight: 1,
              }}
              title={`Click to view all ${list.length} amenities`}
            >
              {list.slice(0, 3).map((am) => (
                <img
                  key={am.id || am.aminities_name}
                  src={
                    am.aminites_image || matchAmenityIconUri(am.aminities_name)
                  }
                  alt={am.aminities_name}
                  style={{
                    width: 10,
                    height: 10,
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              ))}
              {list.length > 3 && (
                <span style={{ letterSpacing: "0.5px" }}>...</span>
              )}
            </button>
          </Popover>
        );
      },
    },
    {
      title: "Status",
      key: "status",
      width: 112,
      render: (_, r) => (
        <div className="d-flex align-items-center gap-1">
          <Switch
            size="small"
            checked={Number(r.status) === 1}
            onChange={() => handleToggleRoomActive(r)}
          />
          <span
            style={{
              fontSize: 11.5,
              color: Number(r.status) === 1 ? "#15803d" : "#64748b",
              fontWeight: 600,
            }}
          >
            {Number(r.status) === 1 ? "Active" : "Inactive"}
          </span>
        </div>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: 145,
      render: (_, r) => (
        <div className="d-flex align-items-center gap-1">
          <Tooltip title="Edit Room">
            <Button
              size="small"
              type="primary"
              icon={<FaEdit size={11} />}
              onClick={() => openEditRoomDrawer(r)}
              style={{ background: "#16284c", borderColor: "#16284c" }}
            />
          </Tooltip>
          <Tooltip title="Open Property Studio">
            <Button
              size="small"
              icon={<FaExpand size={11} />}
              onClick={() => navigate(`/property-studio?room_id=${r.id}`)}
            />
          </Tooltip>
          <Popconfirm
            title="Delete this room?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(r.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page cnr-modern-form">
      {/* Compact Real-Time KPI Summary */}
      <div className="row g-2 mb-3">
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div className="d-flex align-items-center gap-2">
              <span
                className="cnr-kpi-icon-box"
                style={{ background: "#eef4ff", color: "#13478a" }}
              >
                <FaBed />
              </span>
              <div>
                <div
                  style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}
                >
                  Listed Stays
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#16284c",
                    lineHeight: 1.1,
                  }}
                >
                  {summaryStats.totalStays}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div className="d-flex align-items-center gap-2">
              <span
                className="cnr-kpi-icon-box"
                style={{ background: "#f0fdf4", color: "#15803d" }}
              >
                <MdMeetingRoom />
              </span>
              <div>
                <div
                  style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}
                >
                  Physical Units
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#16284c",
                    lineHeight: 1.1,
                  }}
                >
                  {summaryStats.totalUnits}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div className="d-flex align-items-center gap-2">
              <span
                className="cnr-kpi-icon-box"
                style={{ background: "#ecfeff", color: "#0369a1" }}
              >
                <FaCheckCircle />
              </span>
              <div>
                <div
                  style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}
                >
                  Ready / Clean
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#16284c",
                    lineHeight: 1.1,
                  }}
                >
                  {summaryStats.cleanUnits} / {summaryStats.totalUnits}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="cnr-kpi-card">
            <div className="d-flex align-items-center gap-2">
              <span
                className="cnr-kpi-icon-box"
                style={{ background: "#fef3c7", color: "#b45309" }}
              >
                <PiCurrencyInrBold />
              </span>
              <div>
                <div
                  style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}
                >
                  Avg Nightly Rate
                </div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: "#16284c",
                    lineHeight: 1.1,
                  }}
                >
                  {formatINR(summaryStats.avgRate)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Toolbar: View Switch, Price Rule Drawer */}
      <div className="cnr-toolbar mb-3">
        <div className="cnr-view-switch">
          <button
            type="button"
            className={viewMode === "table" ? "active" : ""}
            onClick={() => updateRoomsParams(1, "table")}
          >
            <FaList size={11} /> Table
          </button>
          <button
            type="button"
            className={viewMode === "grid" ? "active" : ""}
            onClick={() => updateRoomsParams(1, "grid")}
          >
            <FaThLarge size={11} /> Cards
          </button>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <Button
            icon={<PiCurrencyInrBold size={13} />}
            onClick={() =>
              setDrawerData({
                title: "Price Rules",
                width: 540,
                type: "PriceRules",
                isOpen: true,
              })
            }
          >
            Price Rules
          </Button>
          <Button
            icon={<FaSyncAlt size={12} />}
            onClick={() => fetchAllData(true)}
          />
          <Button
            type="primary"
            icon={<FaPlus size={11} />}
            onClick={openAddRoomDrawer}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 700,
            }}
          >
            Add Room
          </Button>
        </div>
      </div>

      {/* Table / Cards View */}
      <Spin spinning={loading}>
        {roomsRaw.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No rooms listed yet" />
          </div>
        ) : viewMode === "table" ? (
          <div className="cnr-table-card">
            <Table
              rowKey="id"
              columns={tableColumns}
              dataSource={roomsRaw}
              pagination={{
                current: currentPage,
                pageSize: PAGE_SIZE,
                total: roomsRaw.length,
                onChange: (page) => updateRoomsParams(page),
                showSizeChanger: false,
                hideOnSinglePage: true,
              }}
              scroll={{ x: "max-content" }}
            />
          </div>
        ) : (
          <>
            <div className="row g-3">
              {paginatedRooms.map((room) => {
                const primaryImg = room.images?.[0]?.image || fallbackResortImg;
                const amenities = room.aminities || [];
                return (
                  <div className="col-12 col-md-6 col-xl-4" key={room.id}>
                    <div className="cnr-entity-card h-100 d-flex flex-column justify-content-between">
                      <div>
                        <div
                          className="cnr-card-media"
                          style={{ height: 176 }}
                          onClick={() => handleOpenLightbox(room)}
                        >
                          <img
                            src={primaryImg}
                            alt=""
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = fallbackResortImg;
                            }}
                          />
                          <div className="cnr-card-media-overlay">
                            <span className="cnr-zoom-chip">
                              <FaExpand size={10} />{" "}
                              {(room.images || []).length || 1} Photo
                            </span>
                          </div>
                          <Tag
                            style={{
                              position: "absolute",
                              top: 10,
                              left: 10,
                              margin: 0,
                              border: "none",
                              background: "rgba(15, 23, 42, 0.85)",
                              color: "#ffffff",
                              fontSize: "10.5px",
                              fontWeight: 700,
                              borderRadius: "6px",
                            }}
                          >
                            {room.typeName || "Suite"}
                          </Tag>
                          <div
                            style={{
                              position: "absolute",
                              bottom: 10,
                              left: 10,
                              background: "#ffffff",
                              color: "#16284c",
                              borderRadius: "7px",
                              padding: "3px 9px",
                              fontSize: "12.5px",
                              fontWeight: 800,
                              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                            }}
                          >
                            {formatINR(room.price)}{" "}
                            <span
                              style={{
                                fontWeight: 500,
                                fontSize: "10.5px",
                                color: "#64748b",
                              }}
                            >
                              / night
                            </span>
                          </div>
                        </div>

                        <div className="p-3">
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <h6
                              className="m-0"
                              style={{
                                fontWeight: 700,
                                color: "#16284c",
                                fontSize: "14px",
                              }}
                            >
                              {room.room_villa_name}
                            </h6>
                            <span
                              className="d-inline-flex align-items-center gap-1 flex-shrink-0"
                              style={{
                                fontSize: "11px",
                                color: "#475569",
                                fontWeight: 600,
                              }}
                            >
                              <FaUsers size={11} /> {room.adult_space || 2}A
                              {room.child_space > 0
                                ? `+${room.child_space}C`
                                : ""}
                            </span>
                          </div>

                          <p
                            className="mb-2 mt-1"
                            style={{
                              fontSize: "12px",
                              color: "#64748b",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {room.room_villa_description ||
                              "Signature Check-N-Rest stay"}
                          </p>

                          {/* Units */}
                          <div className="d-flex flex-wrap gap-1 mb-2">
                            {(room.rooms || []).map((unit) => (
                              <Tag
                                key={unit.id}
                                onClick={() => handleCycleUnitStatus(unit)}
                                color={
                                  unit.room_clean_status === "clean"
                                    ? "green"
                                    : unit.room_clean_status === "cleaning"
                                    ? "orange"
                                    : "red"
                                }
                                style={{
                                  margin: 0,
                                  fontSize: "10.5px",
                                  borderRadius: "5px",
                                  cursor: "pointer",
                                }}
                              >
                                {unit.room_no} &bull; {unit.room_clean_status}
                              </Tag>
                            ))}
                          </div>

                          {/* Crisp SVG Amenities */}
                          {amenities.length > 0 && (
                            <div className="d-flex flex-wrap gap-1">
                              {amenities.slice(0, 4).map((am) => (
                                <span
                                  key={am.id}
                                  className="d-inline-flex align-items-center gap-1"
                                  style={{
                                    fontSize: "10.5px",
                                    background: "#f8fafc",
                                    border: "1px solid #e2e8f0",
                                    color: "#334155",
                                    padding: "2px 7px",
                                    borderRadius: "6px",
                                    fontWeight: 600,
                                  }}
                                >
                                  <img
                                    src={
                                      am.aminites_image ||
                                      matchAmenityIconUri(am.aminities_name)
                                    }
                                    alt=""
                                    style={{
                                      width: 14,
                                      height: 14,
                                      borderRadius: 3,
                                    }}
                                  />
                                  {am.aminities_name}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div
                        className="d-flex align-items-center justify-content-between px-3 py-2 border-top"
                        style={{
                          borderColor: "#f1f5f9",
                          background: "#fafbfd",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "11px",
                            color: "#64748b",
                            fontWeight: 600,
                          }}
                        >
                          {room.city || "India"} &bull;{" "}
                          {(room.rooms || []).length} Unit
                          {(room.rooms || []).length === 1 ? "" : "s"}
                        </span>

                        <div className="d-flex align-items-center gap-2">
                          <button
                            type="button"
                            className="cnr-icon-btn"
                            onClick={() => openEditRoomDrawer(room)}
                          >
                            <FaEdit size={11} /> Edit
                          </button>

                          <Popconfirm
                            title="Delete this room?"
                            okText="Delete"
                            okButtonProps={{ danger: true }}
                            onConfirm={() => handleDelete(room.id)}
                          >
                            <button
                              type="button"
                              className="cnr-icon-btn danger"
                            >
                              <FaTrash size={11} /> Delete
                            </button>
                          </Popconfirm>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {roomsRaw.length > PAGE_SIZE && (
              <div className="d-flex justify-content-end mt-3">
                <Pagination
                  current={currentPage}
                  pageSize={PAGE_SIZE}
                  total={roomsRaw.length}
                  onChange={(page) => updateRoomsParams(page)}
                  showSizeChanger={false}
                />
              </div>
            )}
          </>
        )}
      </Spin>

      <MediaLightbox
        open={lightboxOpen}
        items={lightboxItems}
        initialIndex={0}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
