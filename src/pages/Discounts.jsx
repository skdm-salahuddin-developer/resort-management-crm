import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Button,
  Empty,
  Input,
  Popconfirm,
  Spin,
  Table,
  Tabs,
  Tag,
  Tooltip,
  message,
} from "antd";
import {
  FaCopy,
  FaEdit,
  FaPlus,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import moment from "moment";
import { useDrawerContext } from "../context/DrawerControlContext";
import { del, get } from "../services/ApiRouting";
import { getToken } from "../services/Authentication";
import DiscountAssignModal from "../components/Modal/DiscountAssignModal/DiscountAssignModal";

export default function Discounts() {
  const { drawerData, setDrawerData } = useDrawerContext();
  const [loading, setLoading] = useState(false);
  const [rawList, setRawList] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [searchText, setSearchText] = useState("");
  const wasDrawerOpen = useRef(false);

  const { access_token } = getToken();

  const fetchData = async () => {
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get("/discount-detail", header);
      setRawList(Array.isArray(resp?.data) ? resp.data : []);
    } catch (error) {
      console.error(error);
      message.error("Could not load coupons & offers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (wasDrawerOpen.current && !drawerData.isOpen) {
      fetchData();
    }
    wasDrawerOpen.current = drawerData.isOpen;
    // eslint-disable-next-line
  }, [drawerData.isOpen]);

  const counts = useMemo(() => {
    const active = rawList.filter(
      (d) => String(d.active_status || "").toLowerCase() === "active"
    ).length;
    const inactive = rawList.length - active;
    const coupons = rawList.filter(
      (d) => String(d.type || "").toLowerCase() === "coupon"
    ).length;
    const discounts = rawList.length - coupons;
    return { all: rawList.length, active, inactive, coupons, discounts };
  }, [rawList]);

  const filteredList = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return rawList.filter((d) => {
      const status = String(d.active_status || "").toLowerCase();
      const type = String(d.type || "").toLowerCase();
      if (activeTab === "active" && status !== "active") return false;
      if (activeTab === "inactive" && status === "active") return false;
      if (activeTab === "coupon" && type !== "coupon") return false;
      if (activeTab === "discount" && type === "coupon") return false;
      if (q) {
        const hay = `${d.name || ""} ${d.coupon_code || ""} ${d.type || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rawList, activeTab, searchText]);

  const handleAdd = () => {
    setDrawerData({
      title: "Add Offer",
      width: 440,
      type: "AddDiscount",
      isOpen: true,
    });
  };

  const handleEdit = (value) => {
    setDrawerData({
      title: "Edit Offer",
      width: 440,
      type: "EditDiscount",
      isOpen: true,
      value,
    });
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      await del(`/discount-detail/${id}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Offer deleted");
      fetchData();
    } catch (error) {
      console.error(error);
      message.error("Could not delete offer");
      setLoading(false);
    }
  };

  const handleCopyCode = (code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).then(
      () => message.success(`Copied ${code}`),
      () => {}
    );
  };

  const columns = [
    {
      title: "Offer Name",
      key: "name",
      render: (_, d) => (
        <div>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: 13 }}>
            {d.name}
          </div>
          {(Number(d.min_subtotal) > 0 || Number(d.min_nights) > 1) && (
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
              {Number(d.min_subtotal) > 0
                ? `Min ₹${Number(d.min_subtotal).toLocaleString("en-IN")}`
                : ""}
              {Number(d.min_subtotal) > 0 && Number(d.min_nights) > 1 ? " • " : ""}
              {Number(d.min_nights) > 1 ? `${d.min_nights}+ nights` : ""}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Type",
      key: "type",
      width: 105,
      render: (_, d) => (
        <Tag style={{ margin: 0, textTransform: "capitalize" }}>
          {d.type || "offer"}
        </Tag>
      ),
    },
    {
      title: "Coupon Code",
      key: "coupon_code",
      width: 155,
      render: (_, d) =>
        d.coupon_code ? (
          <Tooltip title="Click to copy">
            <Tag
              color="blue"
              onClick={() => handleCopyCode(d.coupon_code)}
              style={{
                margin: 0,
                fontWeight: 700,
                letterSpacing: "0.04em",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              {d.coupon_code} <FaCopy size={9} />
            </Tag>
          </Tooltip>
        ) : (
          <span style={{ color: "#94a3b8" }}>—</span>
        ),
    },
    {
      title: "Value",
      key: "amount_rate",
      width: 115,
      render: (_, d) => {
        const isPercent =
          String(d.amount_rate_type || "").toLowerCase() === "percent";
        return (
          <strong style={{ color: "#16284c", fontSize: 13 }}>
            {isPercent
              ? `${d.amount_rate}%`
              : `₹${Number(d.amount_rate || 0).toLocaleString("en-IN")}`}
          </strong>
        );
      },
    },
    {
      title: "Validity",
      key: "validity",
      width: 210,
      render: (_, d) => (
        <span style={{ fontSize: 12, color: "#475569" }}>
          {d.start_at ? moment(d.start_at).format("DD MMM YYYY") : "—"} →{" "}
          {d.end_at ? moment(d.end_at).format("DD MMM YYYY") : "—"}
        </span>
      ),
    },
    {
      title: "Applied To",
      key: "assignTo",
      width: 150,
      render: (_, d) =>
        String(d.type || "").toLowerCase() === "coupon" ? (
          <Tag color="cyan" style={{ margin: 0 }}>
            Website Offer
          </Tag>
        ) : (
          <DiscountAssignModal valueData={d} />
        ),
    },
    {
      title: "Status",
      key: "active_status",
      width: 100,
      render: (_, d) => {
        const isActive =
          String(d.active_status || "").toLowerCase() === "active";
        return (
          <Tag color={isActive ? "green" : "default"} style={{ margin: 0 }}>
            {isActive ? "Active" : "Inactive"}
          </Tag>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      width: 105,
      render: (_, d) => (
        <div className="d-flex align-items-center gap-1">
          <Button
            size="small"
            icon={<FaEdit size={11} />}
            onClick={() => handleEdit(d)}
          />
          <Popconfirm
            title="Delete this offer?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(d.id)}
          >
            <Button size="small" danger icon={<FaTrash size={11} />} />
          </Popconfirm>
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page">
      <div className="cnr-dash-card">
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          tabBarExtraContent={{
            right: (
              <div className="d-flex flex-wrap align-items-center gap-2 pb-1">
                <Input
                  placeholder="Search offer name or code..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  allowClear
                  style={{ width: 250, height: 36 }}
                />
                <Button
                  icon={<FaSyncAlt size={12} />}
                  onClick={fetchData}
                  style={{ height: 36, width: 36 }}
                />
                <Button
                  type="primary"
                  icon={<FaPlus size={11} />}
                  onClick={handleAdd}
                  style={{
                    height: 36,
                    background: "#16284c",
                    borderColor: "#16284c",
                    fontWeight: 600,
                  }}
                >
                  Add Offer
                </Button>
              </div>
            ),
          }}
          items={[
            { key: "all", label: `All (${counts.all})` },
            { key: "active", label: `Active (${counts.active})` },
            { key: "inactive", label: `Inactive (${counts.inactive})` },
            { key: "coupon", label: `Coupons (${counts.coupons})` },
            { key: "discount", label: `Discounts (${counts.discounts})` },
          ]}
        />

        <Spin spinning={loading}>
          {filteredList.length === 0 ? (
            <div className="py-5">
              <Empty description="No coupons or offers found" />
            </div>
          ) : (
            <Table
              rowKey="id"
              columns={columns}
              dataSource={filteredList}
              pagination={{ pageSize: 8, showSizeChanger: false, hideOnSinglePage: true }}
              scroll={{ x: "max-content" }}
            />
          )}
        </Spin>
      </div>
    </div>
  );
}
