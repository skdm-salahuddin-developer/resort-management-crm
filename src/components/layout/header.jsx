import { Avatar, Badge, Button, Dropdown, Layout, Popover } from "antd";
import React, { useEffect, useState } from "react";
import { MdArrowForwardIos, MdArrowBackIosNew, MdKeyboardArrowDown } from "react-icons/md";
import { FaBell } from "react-icons/fa";
import { UserOutlined } from "@ant-design/icons";
import { getProfile, getToken, removeAccess, removeToken } from "../../services/Authentication";
import { get } from "../../services/ApiRouting";
import { put } from "../../services/ApiRouting";
import { useDispatch } from "react-redux";
import { setUserToken } from "../../features/authSlice";
import { useLocation, useNavigate } from "react-router-dom";

const { Header } = Layout;
export default function HeaderComp({
  isAdminAccess,
  isOpen,
  setIsOpen,
  colorBgContainer,
  title,
}) {
  const { access_token } = getToken();
  const { profile } = getProfile();
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";

  useEffect(() => {
    if (access_token) {
      dispatch(setUserToken({ token: access_token }));
    }
  }, [access_token]);

  useEffect(() => {
    const loadAlerts = async () => {
      if (!access_token || !profile?.account_id) return;
      try {
        const resp = await get(`/notifications?limit=15&account_id=${profile.account_id}`, {
          Authorization: "Bearer " + access_token,
        });
        if (Array.isArray(resp?.data)) {
          setRecentNotifications(resp.data.slice(0, 6));
          const totalUnread = Number(resp.unread_count || 0);
          setUnreadCount(totalUnread);
          const unreadEnquiries = resp.data.filter(
            (n) => !n.is_read && String(n.type || "").toLowerCase().includes("enquir")
          ).length;
          window.dispatchEvent(
            new CustomEvent("cnr:notif-update", {
              detail: { unreadCount: totalUnread, unreadEnquiries },
            })
          );
        }
      } catch {
        // Ignore silent header poll error
      }
    };
    loadAlerts();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadAlerts();
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [access_token, profile?.account_id]);

  const notificationContent = (
    <div style={{ width: 270 }}>
      <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
        <strong style={{ fontSize: 13 }}>Notifications</strong>
        <button
          type="button"
          onClick={() => navigate("/notifications")}
          style={{ border: "none", background: "transparent", color: "#13478a", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
        >
          View all
        </button>
      </div>
      {recentNotifications.length === 0 ? (
        <div style={{ fontSize: 12, color: "#64748b" }}>No notifications yet.</div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {recentNotifications.map((item) => (
            <div
              key={item.id}
              onClick={async () => {
                if (!item.is_read) {
                  try {
                    await put(`/notifications/${item.id}/read`, {}, { Authorization: "Bearer " + access_token });
                    setRecentNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: 1 } : n)));
                    setUnreadCount((c) => Math.max(0, c - 1));
                  } catch {
                    // Ignore silent error
                  }
                }
                navigate(item.link || "/notifications");
              }}
              style={{
                cursor: "pointer",
                padding: "6px 8px",
                borderRadius: 6,
                background: item.is_read ? "#f8fafc" : "#eef4ff",
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: item.is_read ? 500 : 700, color: "#1e293b" }}>{item.title}</div>
              <div style={{ fontSize: 11.5, color: "#64748b" }} className="text-truncate">
                {item.message}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const userMenuItems = [
    {
      key: "profile",
      label: "Vendor Profile",
      onClick: () => navigate("/profile"),
    },
    ...(isAdminAccess
      ? [
          {
            key: "exit_access",
            label: "Back to SuperAdmin",
            onClick: () => {
              removeAccess();
              window.location = "/accounts-list";
            },
          },
        ]
      : []),
    {
      key: "logout",
      label: "Sign Out",
      danger: true,
      onClick: () => {
        removeToken();
        dispatch(setUserToken({ token: null }));
        navigate("/login");
      },
    },
  ];

  return (
    <Header
      style={{
        padding: "0 14px",
        height: 46,
        lineHeight: "normal",
        background: colorBgContainer,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        margin: "0 6px 0 10px",
        borderRadius: "10px",
        border: "1px solid #e7ebf2",
        boxShadow: "0 1px 2px rgba(16, 32, 62, 0.03)",
      }}
    >
      <div className="d-flex align-items-center gap-2 min-w-0">
        <Button
          type="text"
          aria-label="Toggle sidebar"
          icon={isOpen ? <MdArrowForwardIos /> : <MdArrowBackIosNew />}
          onClick={() => setIsOpen(!isOpen)}
          style={{
            fontSize: "12px",
            width: 30,
            height: 30,
            border: "1px solid #dbe2ee",
            borderRadius: "8px",
            color: "#16284c",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexShrink: 0,
            transition: "all 0.2s ease",
          }}
        />
        <div className="d-flex flex-column min-w-0">
          <span
            className="text-truncate"
            style={{ color: "#16284c", fontWeight: 700, fontSize: "15px", lineHeight: 1.2 }}
          >
            {isDashboard ? "Dashboard" : title || "Check N Rest"}
          </span>
        </div>
      </div>

      <div className="d-flex align-items-center gap-3 flex-shrink-0">
        <Popover content={notificationContent} trigger="click" placement="bottomRight">
          <Badge count={unreadCount} size="small" offset={[-2, 2]}>
            <Button
              type="text"
              icon={<FaBell style={{ color: "#475569", fontSize: 13.5 }} />}
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                border: "1px solid #e7ebf2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            />
          </Badge>
        </Popover>

        <Dropdown menu={{ items: userMenuItems }} trigger={["click"]} placement="bottomRight">
          <button
            type="button"
            className="d-flex align-items-center gap-2 bg-transparent border-0 p-0"
            style={{ cursor: "pointer" }}
          >
            <Avatar
              size={30}
              src={profile?.image}
              icon={<UserOutlined />}
              style={{ backgroundColor: "#13478a" }}
            />
            <span style={{ fontSize: "12.5px", fontWeight: 600, color: "#1e293b" }}>
              {profile?.name}
            </span>
            <MdKeyboardArrowDown style={{ color: "#64748b", fontSize: 15 }} />
          </button>
        </Dropdown>
      </div>
    </Header>
  );
}
