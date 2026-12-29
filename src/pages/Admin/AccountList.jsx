import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button, Tag, Tooltip } from "antd";
import { IoIosAddCircle } from "react-icons/io";
import { FaEdit, FaMapMarkerAlt, FaShieldAlt } from "react-icons/fa";
import { RiLoginCircleFill } from "react-icons/ri";
import { useNavigate } from "react-router-dom";
import moment from "moment";
import PageTitle from "../../components/PageTitle/PageTitle";
import TableComp from "../../components/Table/TableComp";
import { useDrawerContext } from "../../context/DrawerControlContext";
import { getToken } from "../../services/Authentication";
import { clearApiCache, get } from "../../services/ApiRouting";
import AccountPermissionsModal from "./components/AccountPermissionsModal";
import fallbackImg from "../../assets/6321602.jpg";

const CATEGORY_COLORS = {
  villa: "blue",
  hotel: "geekblue",
  resort: "cyan",
  "business & event": "purple",
};

export default function AccountList() {
  const { setDrawerData } = useDrawerContext();
  const [dataSource, setDataSource] = useState([]);
  const [allFeatures, setAllFeatures] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [permAccount, setPermAccount] = useState(null);
  const { access_token } = getToken();
  const navigate = useNavigate();

  const fetchAccountsAndFeatures = useCallback(
    async (targetPage = page, targetLimit = limit) => {
      try {
        setLoading(true);
        const header = { Authorization: "Bearer " + access_token };
        const [accResp, featResp] = await Promise.all([
          get(`/account/${targetPage - 1}/${targetLimit}`, header, { force: true }),
          get("/feature/0/50", header, { force: true }).catch(() => null),
        ]);
        const rows = Array.isArray(accResp?.data) ? accResp.data : [];
        setDataSource(rows);
        setTotal(Number(accResp?.total || rows.length || 0));
        if (Array.isArray(featResp?.data)) {
          setAllFeatures(featResp.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    },
    [access_token, page, limit]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAccountsAndFeatures(page, limit);
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchAccountsAndFeatures, page, limit]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dataSource;
    return dataSource.filter((row) =>
      [
        row.account_name,
        row.account_email,
        row.account_phone,
        row.city,
        row.state,
        row.account_category,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [dataSource, searchQuery]);

  const handleAccessVendor = (record) => {
    if (!record?.user) return;
    const assignedIds = new Set(
      (Array.isArray(record.features) ? record.features : []).map((f) =>
        Number(f.feature_id ?? f.id)
      )
    );
    const accessMap = {};
    allFeatures.forEach((feat) => {
      accessMap[feat.feature_name] = assignedIds.has(Number(feat.id));
    });
    const accessProfile = {
      ...record.user,
      role: record.user.type,
      account_id: record.id,
      account_category: record.account_category,
      access: Object.keys(accessMap).length > 0 ? accessMap : record.access || {},
      account: record,
    };

    sessionStorage.setItem("access_profile", JSON.stringify(accessProfile));
    sessionStorage.setItem("access_account", "true");
    clearApiCache();

    const cat = String(record.account_category || "").toLowerCase();
    const targetRoute =
      cat === "villa" || cat === "villas"
        ? "/villas"
        : cat === "hotel" || cat === "hotels"
        ? "/rooms"
        : "/";
    navigate(targetRoute);
  };

  const handleUpdate = (value) => {
    setDrawerData({
      title: "Update Account",
      width: 450,
      type: "UpdateAccount",
      isOpen: true,
      value,
    });
  };

  const handleAdd = () => {
    setDrawerData({
      title: "Add Account",
      width: 450,
      type: "AddAccount",
      isOpen: true,
    });
  };

  const columns = [
    {
      title: "Vendor / Property",
      key: "vendor",
      width: "28%",
      render: (_, record) => {
        const imgSrc = record.profile_banner || record.logo || fallbackImg;
        return (
          <div className="d-flex align-items-center gap-2.5" style={{ minWidth: 0 }}>
            <img
              src={imgSrc}
              alt={record.account_name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = fallbackImg;
              }}
              style={{
                width: 60,
                height: 44,
                borderRadius: 6,
                objectFit: "cover",
                border: "1px solid #e2e8f0",
                flexShrink: 0,
                display: "block",
                background: "#f4f1ec",
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div
                className="text-truncate"
                style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c", lineHeight: 1.25 }}
              >
                {record.account_name}
              </div>
              {record.account_description && (
                <div
                  className="text-truncate"
                  title={record.account_description}
                  style={{ fontSize: 11.5, color: "#64748b", maxWidth: 260 }}
                >
                  {record.account_description}
                </div>
              )}
            </div>
          </div>
        );
      },
    },
    {
      title: "Contact",
      key: "contact",
      width: "16%",
      render: (_, record) => (
        <div style={{ lineHeight: 1.35 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#334155" }}>
            {record.account_phone || "—"}
          </div>
          <div
            className="text-truncate"
            style={{ fontSize: 11, color: "#64748b", maxWidth: 185 }}
          >
            {record.account_email || "—"}
          </div>
        </div>
      ),
    },
    {
      title: "Location",
      key: "location",
      width: "12%",
      render: (_, record) => (
        <div className="d-flex align-items-start gap-1" style={{ lineHeight: 1.3 }}>
          <FaMapMarkerAlt
            size={10}
            color="#13478a"
            style={{ marginTop: 3, flexShrink: 0 }}
          />
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#16284c" }}>
              {record.city || record.location_name || "—"}
            </div>
            {record.state && (
              <div style={{ fontSize: 10.5, color: "#64748b" }}>{record.state}</div>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Category",
      key: "account_category",
      width: "11%",
      render: (_, record) => {
        const cat = record.account_category || "Property";
        const count = Number(record.rooms_count || 0);
        const color = CATEGORY_COLORS[cat.toLowerCase()] || "default";
        return (
          <Tag color={color} style={{ margin: 0, fontWeight: 600, fontSize: 11 }}>
            {count > 1 ? `${cat} (${count})` : cat}
          </Tag>
        );
      },
    },
    {
      title: "Permissions",
      key: "permissions",
      width: "10%",
      align: "center",
      render: (_, record) => {
        const enabled = Array.isArray(record.features) ? record.features.length : 0;
        const maxFeat = allFeatures.length || Math.max(enabled, 6);
        return (
          <button
            type="button"
            onClick={() => setPermAccount(record)}
            style={{
              background: enabled > 0 ? "#f0f7ff" : "#f8fafc",
              border: `1px solid ${enabled > 0 ? "#bfdbfe" : "#e2e8f0"}`,
              color: enabled > 0 ? "#13478a" : "#64748b",
              borderRadius: 6,
              padding: "3px 8px",
              fontSize: 11,
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <FaShieldAlt size={10} />
            <span>
              {enabled} of {maxFeat} · Edit
            </span>
          </button>
        );
      },
    },
    {
      title: "Plan / Status",
      key: "status",
      width: "10%",
      align: "center",
      render: (_, record) => {
        const isActive = String(record.status || "").toLowerCase() === "active";
        return (
          <div style={{ lineHeight: 1.3 }}>
            <Tag
              color={isActive ? "green" : "default"}
              style={{ margin: 0, fontWeight: 600, fontSize: 10.5 }}
            >
              {record.status || "Inactive"}
            </Tag>
            <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
              {record.package_start
                ? `${moment(record.package_start).format("DD MMM")}–${moment(
                    record.package_end
                  ).format("DD MMM YY")}`
                : "No plan"}
            </div>
          </div>
        );
      },
    },
    {
      title: "Actions",
      key: "action",
      width: "13%",
      align: "right",
      render: (_, record) => (
        <div className="d-inline-flex align-items-center gap-1.5">
          <Button
            size="small"
            type="primary"
            icon={<RiLoginCircleFill size={12} />}
            disabled={!record.user}
            onClick={() => handleAccessVendor(record)}
            style={{
              background: "#16284c",
              borderColor: "#16284c",
              fontWeight: 600,
            }}
          >
            Access
          </Button>
          <Tooltip title="Edit vendor">
            <Button
              size="small"
              icon={<FaEdit size={11} />}
              onClick={() => handleUpdate(record)}
            />
          </Tooltip>
        </div>
      ),
    },
  ];

  return (
    <div className="cnr-page cnr-modern-form">
      <PageTitle
        buttonText="Add Account"
        isButtonShow={true}
        handleListSearch={(val) => setSearchQuery(String(val || ""))}
        handleAdd={handleAdd}
        icon={<IoIosAddCircle />}
        refreshData={() => fetchAccountsAndFeatures(page, limit)}
      />
      <div className="cnr-table-card mt-2">
        <TableComp
          isDragble={true}
          columns={columns}
          setDataSource={setDataSource}
          dataSource={filteredRows}
          loading={loading}
          total={total}
          page={page}
          limit={limit}
          setPage={setPage}
        />
      </div>

      <AccountPermissionsModal
        open={Boolean(permAccount)}
        account={permAccount}
        allFeatures={allFeatures}
        onClose={() => setPermAccount(null)}
        onSaved={() => fetchAccountsAndFeatures(page, limit)}
      />
    </div>
  );
}
