import React, { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Button,
  Empty,
  Input,
  Popconfirm,
  Spin,
  Table,
  Tag,
  Tooltip,
  message,
} from "antd";
import {
  FaEdit,
  FaExpand,
  FaList,
  FaPlus,
  FaThLarge,
  FaTrash,
  FaUtensils,
} from "react-icons/fa";
import { FiRefreshCcw, FiSearch } from "react-icons/fi";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import { useDrawerContext } from "../../context/DrawerControlContext";
import { del, get } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import MediaLightbox from "../../components/Common/MediaLightbox";
import fallbackResortImg from "../../assets/6321602.jpg";
import "../../components/Bookings/Calender/BookingCalendar.css";

export default function CategorieList({ embedded = false, onCategoriesChanged }) {
  const { drawerData, setDrawerData } = useDrawerContext();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [viewMode, setViewMode] = useState("table");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxItems, setLightboxItems] = useState([]);

  const { access_token } = getToken();
  const { profile } = getProfile();
  const navigate = useNavigate();
  const wasDrawerOpen = useRef(false);

  const fetchCategories = async (search = searchText) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get(
        `/food-and-categ-list/main/${profile.account_id}/0/50${
          search.trim() !== "" ? "/" + encodeURIComponent(search.trim()) : ""
        }`,
        header,
        { force: true, cacheTtl: 0 }
      );
      setCategories(resp?.data || []);
      onCategoriesChanged?.();
    } catch (error) {
      console.error(error);
      message.error("Could not load menu categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!searchText) {
      fetchCategories("");
      return undefined;
    }
    const t = setTimeout(() => fetchCategories(searchText), 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [profile?.account_id, searchText]);

  useEffect(() => {
    if (wasDrawerOpen.current && !drawerData.isOpen) {
      fetchCategories(searchText);
    }
    wasDrawerOpen.current = drawerData.isOpen;
    // eslint-disable-next-line
  }, [drawerData.isOpen]);

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      await del(`/food-and-categ-list/${id}`, header);
      message.success("Category removed");
      fetchCategories(searchText);
    } catch (error) {
      console.error(error);
      message.error("Could not delete category");
    } finally {
      setLoading(false);
    }
  };

  const openLightbox = (cat) => {
    setLightboxItems([
      {
        id: cat.id,
        url: cat.image || fallbackResortImg,
        category: "Menu Category",
        caption: `${cat.name}${cat.description ? " — " + cat.description : ""}`,
      },
    ]);
    setLightboxOpen(true);
  };

  const columns = [
    {
      title: "Category",
      key: "name",
      width: "52%",
      render: (_, c) => (
        <div className="d-flex align-items-center gap-2.5" style={{ minWidth: 0 }}>
          <div
            onClick={() => openLightbox(c)}
            style={{
              width: 48,
              height: 36,
              borderRadius: "6px",
              overflow: "hidden",
              cursor: "pointer",
              background: "#f1f5f9",
              flexShrink: 0,
            }}
          >
            <img
              src={c.image || fallbackResortImg}
              alt=""
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackResortImg;
              }}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="text-truncate" style={{ fontWeight: 700, color: "#16284c", fontSize: "12.5px" }}>
              {c.name}
            </div>
            <div className="text-truncate" style={{ fontSize: "11px", color: "#64748b" }}>
              {c.description && c.description !== "undefined" ? c.description : "—"}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Items",
      key: "foods",
      width: "18%",
      render: (_, c) => (
        <div className="d-flex align-items-center gap-2">
          <Avatar.Group maxCount={4} size="small">
            {(c.foods || []).map((f) => (
              <Tooltip title={f.name} key={f.id}>
                <Avatar src={f.image || fallbackResortImg} />
              </Tooltip>
            ))}
          </Avatar.Group>
          <Tag style={{ margin: 0, fontSize: 10.5 }}>{(c.foods || []).length} items</Tag>
        </div>
      ),
    },
    {
      title: "Created",
      key: "created_at",
      width: "16%",
      render: (_, c) => (
        <span style={{ fontSize: 11.5, color: "#475569" }}>
          {moment(c.created_at).format("DD MMM YYYY")}
        </span>
      ),
    },
    {
      title: "Actions",
      key: "actions",
      width: "14%",
      align: "right",
      render: (_, c) => (
        <div className="d-inline-flex align-items-center gap-1">
          <Button
            size="small"
            className="cnr-bk-table-btn"
            icon={<FaEdit size={10.5} />}
            onClick={() =>
              setDrawerData({
                title: "Update Category",
                width: 420,
                type: "categUpdate",
                isOpen: true,
                data: c,
              })
            }
          />
          <Popconfirm
            title="Delete category?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(c.id)}
          >
            <Button size="small" danger className="cnr-bk-table-btn" icon={<FaTrash size={10.5} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className={embedded ? "" : "cnr-page cnr-booking-page"}>
      <div className="cnr-bk-toolbar mb-2">
        <div className="cnr-bk-toolbar-group">
          <Input
            placeholder="Search categories..."
            prefix={<FiSearch size={12} color="#94a3b8" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            className="cnr-bk-search"
            style={{ width: 205 }}
          />
        </div>

        <div className="cnr-bk-toolbar-group">
          <div className="d-inline-flex align-items-center gap-1">
            <Button
              size="small"
              className={viewMode === "table" ? "cnr-bk-primary-btn" : "cnr-bk-chip-btn"}
              icon={<FaList size={10} />}
              onClick={() => setViewMode("table")}
            >
              Table
            </Button>
            <Button
              size="small"
              className={viewMode === "grid" ? "cnr-bk-primary-btn" : "cnr-bk-chip-btn"}
              icon={<FaThLarge size={10} />}
              onClick={() => setViewMode("grid")}
            >
              Cards
            </Button>
          </div>
          {!embedded && (
            <Button
              size="small"
              className="cnr-bk-chip-btn"
              icon={<FaUtensils size={10.5} />}
              onClick={() => navigate("/foods")}
            >
              Menu &amp; Add-ons
            </Button>
          )}
          <Button
            size="small"
            className="cnr-bk-icon-btn"
            icon={<FiRefreshCcw size={12} />}
            title="Refresh"
            onClick={() => fetchCategories(searchText)}
          />
          <Button
            size="small"
            type="primary"
            className="cnr-bk-primary-btn"
            icon={<FaPlus size={10} />}
            onClick={() =>
              setDrawerData({
                title: "Create Menu Category",
                width: 460,
                type: "categAdd",
                isOpen: true,
              })
            }
          >
            Add Category
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {categories.length === 0 ? (
          <div className="cnr-dash-card py-5">
            <Empty description="No menu categories yet" />
          </div>
        ) : viewMode === "table" ? (
          <div className="cnr-table-card">
            <Table
              rowKey="id"
              size="small"
              tableLayout="fixed"
              columns={columns}
              dataSource={categories}
              pagination={{ pageSize: 10, hideOnSinglePage: true }}
              scroll={{ x: 560 }}
            />
          </div>
        ) : (
          <div className="row g-3">
            {categories.map((cat) => (
              <div className="col-12 col-md-6 col-xl-4" key={cat.id}>
                <div className="cnr-entity-card h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div
                      className="cnr-card-media"
                      style={{ height: 150 }}
                      onClick={() => openLightbox(cat)}
                    >
                      <img
                        src={cat.image || fallbackResortImg}
                        alt=""
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = fallbackResortImg;
                        }}
                      />
                      <div className="cnr-card-media-overlay">
                        <span className="cnr-zoom-chip">
                          <FaExpand size={10} /> Preview
                        </span>
                      </div>
                      <Tag
                        color="blue"
                        style={{
                          position: "absolute",
                          top: 10,
                          right: 10,
                          margin: 0,
                          fontWeight: 700,
                          borderRadius: "6px",
                        }}
                      >
                        {(cat.foods || []).length} Items
                      </Tag>
                    </div>

                    <div className="p-3">
                      <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14.5px" }}>
                        {cat.name}
                      </h6>
                      <p className="mb-2 mt-1" style={{ fontSize: "12px", color: "#64748b" }}>
                        {cat.description && cat.description !== "undefined"
                          ? cat.description
                          : "Curated resort dining selection"}
                      </p>

                      {(cat.foods || []).length > 0 && (
                        <Avatar.Group maxCount={5} size="small">
                          {cat.foods.map((fd) => (
                            <Tooltip title={fd.name} key={fd.id}>
                              <Avatar src={fd.image || fallbackResortImg} />
                            </Tooltip>
                          ))}
                        </Avatar.Group>
                      )}
                    </div>
                  </div>

                  <div
                    className="d-flex align-items-center justify-content-between px-3 py-2 border-top"
                    style={{ borderColor: "#f1f5f9", background: "#fafbfd" }}
                  >
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {moment(cat.created_at).format("DD MMM YYYY")}
                    </span>
                    <div className="d-flex align-items-center gap-2">
                      <button
                        type="button"
                        className="cnr-icon-btn"
                        onClick={() =>
                          setDrawerData({
                            title: "Update Category",
                            width: 420,
                            type: "categUpdate",
                            isOpen: true,
                            data: cat,
                          })
                        }
                      >
                        <FaEdit size={11} /> Edit
                      </button>
                      <Popconfirm
                        title="Delete category?"
                        okText="Delete"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => handleDelete(cat.id)}
                      >
                        <button type="button" className="cnr-icon-btn danger">
                          <FaTrash size={11} /> Delete
                        </button>
                      </Popconfirm>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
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
