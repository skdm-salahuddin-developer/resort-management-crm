import React, { useEffect, useMemo, useState } from "react";
import { Layout, Menu } from "antd";
import { IoGridSharp, IoCalendar } from "react-icons/io5";
import { IoMdLogOut, IoIosListBox } from "react-icons/io";
import {
  FaBed,
  FaBriefcase,
  FaBuilding,
  FaCalendarAlt,
  FaClipboardList,
  FaHome,
  FaImages,
  FaMapMarkedAlt,
  FaMapMarkerAlt,
  FaQuestionCircle,
  FaRupeeSign,
  FaStar,
  FaTags,
  FaUserCircle,
  FaUsers,
} from "react-icons/fa";
import { FaMapLocationDot } from "react-icons/fa6";
import { MdEditDocument, MdFoodBank } from "react-icons/md";
import { BiFoodTag, BiSolidFoodMenu } from "react-icons/bi";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { getAccessProfile, getProfile, getToken, removeToken } from "../../services/Authentication";
import { get } from "../../services/ApiRouting";
import {
  getVendorMenuFlags,
  resolveVendorCategory,
} from "../../utils/vendorAccess";
import { setUserToken } from "../../features/authSlice";
import brandLogo from "../../assets/logo-removebg-preview.png";

const { Sider } = Layout;

export default function Sidebar({ isOpen, isAdminAccess }) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const [liveCategory, setLiveCategory] = useState(null);
  const [villaCount, setVillaCount] = useState(1);
  const [unreadEnquiries, setUnreadEnquiries] = useState(0);

  useEffect(() => {
    const onNotif = (e) => {
      setUnreadEnquiries(Number(e?.detail?.unreadEnquiries || 0));
    };
    window.addEventListener("cnr:notif-update", onNotif);
    return () => window.removeEventListener("cnr:notif-update", onNotif);
  }, []);

  const logOut = () => {
    removeToken();
    navigate("/login");
    dispatch(setUserToken({ token: null }));
  };

  const { access_profile } = getAccessProfile();
  const isSuperAdminSelf =
    !isAdminAccess && !access_profile && profile?.role === "SuperAdmin";

  useEffect(() => {
    if (isSuperAdminSelf || !access_token || !profile?.account_id) return;
    let active = true;
    get(
      `/property-meta/${profile.account_id}`,
      { Authorization: "Bearer " + access_token }
    )
      .then((resp) => {
        if (!active) return;
        const cat =
          resp?.data?.account_category ??
          resp?.data?.account?.account_category ??
          null;
        if (cat !== null && cat !== undefined) {
          setLiveCategory(String(cat));
        }
        const propsList = Array.isArray(resp?.data?.properties)
          ? resp.data.properties
          : [];
        const topCount = propsList.filter((p) => !p.parent_room_id).length;
        setVillaCount(topCount);
      })
      .catch(() => {
        // Fallback to category cached in login profile
      });
    return () => {
      active = false;
    };
  }, [isSuperAdminSelf, access_token, profile?.account_id]);

  const menuFlags = useMemo(
    () => getVendorMenuFlags(resolveVendorCategory(profile, liveCategory)),
    [profile, liveCategory]
  );

  const studioRoomQuery = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const rid = params.get("room_id") || params.get("villaId");
    return rid ? `?room_id=${encodeURIComponent(rid)}` : "";
  }, [location.search]);

  const mainMenuItems = useMemo(() => {
    if (isSuperAdminSelf) {
      return [
        {
          type: "group",
          label: !isOpen ? "PLATFORM CONTROL" : null,
          children: [
            {
              key: "/accounts-list",
              label: "Vendor Accounts",
              icon: <FaUsers size={14} />,
              onClick: () => navigate("/accounts-list"),
            },
            {
              key: "/settlements",
              label: "Settlements & Invoices",
              icon: <FaRupeeSign size={13} />,
              onClick: () => navigate("/settlements"),
            },
            {
              key: "/enquiries",
              label: "All Enquiries",
              icon: <MdEditDocument size={14} />,
              onClick: () => navigate("/enquiries"),
            },
            {
              key: "/locations",
              label: "Destinations",
              icon: <FaMapLocationDot size={14} />,
              onClick: () => navigate("/locations"),
            },
          ],
        },
      ];
    }

    return [
      {
        type: "group",
        label: !isOpen ? "OPERATIONS" : null,
        children: [
          {
            key: "/dashboard",
            label: "Dashboard",
            icon: <IoGridSharp size={14} />,
            onClick: () => navigate("/"),
          },
          {
            key: "/bookings",
            label: "Booking Desk",
            icon: <IoCalendar size={14} />,
            onClick: () => navigate("/bookings"),
          },
          {
            key: "property-studio-group",
            label: "My Property",
            icon: <FaBuilding size={13} />,
            children: [
              {
                key: "/property-studio/gallery",
                label: "Gallery & Lightbox",
                icon: <FaImages size={12} />,
                onClick: () => navigate(`/property-studio/gallery${studioRoomQuery}`),
              },
              {
                key: "/property-studio/details",
                label: "Property Details",
                icon: <FaMapMarkerAlt size={12} />,
                onClick: () => navigate(`/property-studio/details${studioRoomQuery}`),
              },
              {
                key: "/property-studio/location",
                label: "Location & Nearby",
                icon: <FaMapMarkedAlt size={12} />,
                onClick: () => navigate(`/property-studio/location${studioRoomQuery}`),
              },
              {
                key: "/property-studio/amenities",
                label: "Amenities & Highlights",
                icon: <FaStar size={12} />,
                onClick: () => navigate(`/property-studio/amenities${studioRoomQuery}`),
              },
              {
                key: "/property-studio/rules",
                label: "House Rules & Facilities",
                icon: <FaClipboardList size={12} />,
                onClick: () => navigate(`/property-studio/rules${studioRoomQuery}`),
              },
            ],
          },
          menuFlags.isVillaOnly
            ? {
                key: "/villas",
                label: villaCount >= 2 ? "My Villas" : "My Villa",
                icon: <FaHome size={14} />,
                onClick: () => navigate("/villas"),
              }
            : menuFlags.useFlatMenu && menuFlags.showRooms
            ? {
                key: "/rooms",
                label: "Rooms & Packages",
                icon: <FaBed size={14} />,
                onClick: () => navigate("/rooms"),
              }
            : menuFlags.useFlatMenu && menuFlags.showEvents
            ? {
                key: "/event-spaces",
                label: "Events & Weddings",
                icon: <FaCalendarAlt size={13} />,
                onClick: () => navigate("/event-spaces"),
              }
            : {
                key: "rooms-events-group",
                label: "Rooms & Events",
                icon: <FaBed size={14} />,
                children: [
                  ...(menuFlags.showRooms
                    ? [
                        {
                          key: "/rooms",
                          label: "Rooms & Packages",
                          icon: <FaBed size={12} />,
                          onClick: () => navigate("/rooms"),
                        },
                      ]
                    : []),
                  ...(menuFlags.showVillas
                    ? [
                        {
                          key: "/villas",
                          label: "Villas",
                          icon: <FaHome size={12} />,
                          onClick: () => navigate("/villas"),
                        },
                      ]
                    : []),
                  ...(menuFlags.showEvents
                    ? [
                        {
                          key: "/event-spaces",
                          label: "Events & Weddings",
                          icon: <FaCalendarAlt size={11} />,
                          onClick: () => navigate("/event-spaces"),
                        },
                      ]
                    : []),
                  ...(menuFlags.showBusiness
                    ? [
                        {
                          key: "/business-spaces",
                          label: "Business & Conference",
                          icon: <FaBriefcase size={11} />,
                          onClick: () => navigate("/business-spaces"),
                        },
                      ]
                    : []),
                ],
              },
          ...(menuFlags.useFlatMenu && menuFlags.showBusiness
            ? [
                {
                  key: "/business-spaces",
                  label: "Business & Conference",
                  icon: <FaBriefcase size={13} />,
                  onClick: () => navigate("/business-spaces"),
                },
              ]
            : []),
        ],
      },
      {
        type: "group",
        label: !isOpen ? "OFFERS & DINING" : null,
        children: [
          {
            key: "menu-group",
            label: "Dining & Add-ons",
            icon: <BiSolidFoodMenu size={14} />,
            children: [
              {
                key: "/categories",
                label: "Categories",
                icon: <BiFoodTag size={13} />,
                onClick: () => navigate("/categories"),
              },
              {
                key: "/foods",
                label: "Menu & Add-ons",
                icon: <MdFoodBank size={14} />,
                onClick: () => navigate("/foods"),
              },
            ],
          },
          {
            key: "/discount-list",
            label: "Coupons & Offers",
            icon: <FaTags size={13} />,
            onClick: () => navigate("/discount-list"),
          },
        ],
      },
      {
        type: "group",
        label: !isOpen ? "GUESTS & TEAM" : null,
        children: [
          {
            key: "/reviews",
            label: "Guest Reviews",
            icon: <FaStar size={14} />,
            onClick: () => navigate("/reviews"),
          },
          {
            key: "/enquiry",
            label: (
              <span className="d-inline-flex align-items-center justify-content-between w-100 gap-2">
                <span>Enquiries</span>
                {unreadEnquiries > 0 && (
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#dc2626",
                      display: "inline-block",
                      flexShrink: 0,
                    }}
                  />
                )}
              </span>
            ),
            icon: <IoIosListBox size={14} />,
            onClick: () => navigate("/enquiry"),
          },
          {
            key: "/users",
            label: "Registered Users",
            icon: <FaUsers size={14} />,
            onClick: () => navigate("/users"),
          },
          {
            key: "/payments",
            label: "Earnings & Payments",
            icon: <FaRupeeSign size={13} />,
            onClick: () => navigate("/payments"),
          },
          {
            key: "/support",
            label: "Help & Support",
            icon: <FaQuestionCircle size={13} />,
            onClick: () => navigate("/support"),
          },
        ],
      },
    ];
  }, [isSuperAdminSelf, isOpen, navigate, studioRoomQuery, menuFlags, villaCount, unreadEnquiries]);

  const footerMenuItems = useMemo(() => {
    const items = [];
    if (!isSuperAdminSelf) {
      items.push({
        key: "/profile",
        label: "Vendor Profile",
        icon: <FaUserCircle size={14} />,
        onClick: () => navigate("/profile"),
      });
    }
    items.push({
      key: "logout",
      label: "Sign Out",
      icon: <IoMdLogOut size={15} />,
      onClick: logOut,
    });
    return items;
  }, [isSuperAdminSelf, navigate]);

  const selectedKeys = useMemo(() => {
    const p = location.pathname;
    if (p === "/" || p === "/dashboard") return ["/dashboard"];
    if (p.startsWith("/villas")) return ["/villas"];
    if (p.startsWith("/event-spaces")) return ["/event-spaces"];
    if (p.startsWith("/business-spaces")) return ["/business-spaces"];
    if (p.startsWith("/rooms") || p.startsWith("/room-categories")) return ["/rooms"];
    if (p.startsWith("/enquiry") || p.startsWith("/event-enquiries")) return ["/enquiry"];
    if (p.startsWith("/property-studio")) {
      const seg = p.split("/")[2];
      if (seg === "details" || seg === "meta") return ["/property-studio/details"];
      if (seg === "location") return ["/property-studio/location"];
      if (seg === "amenities") return ["/property-studio/amenities"];
      if (seg === "rules") return ["/property-studio/rules"];
      if (seg === "gallery") return ["/property-studio/gallery"];
      const tab = new URLSearchParams(location.search).get("tab");
      if (tab === "meta" || tab === "details") return ["/property-studio/details"];
      if (tab === "location") return ["/property-studio/location"];
      if (tab === "amenities") return ["/property-studio/amenities"];
      if (tab === "rules") return ["/property-studio/rules"];
      return ["/property-studio/gallery"];
    }
    if (p.startsWith("/discount-list")) return ["/discount-list"];
    if (p.startsWith("/notifications")) return ["/support"];
    return [p];
  }, [location.pathname, location.search]);

  const defaultOpenKeys = useMemo(() => {
    const p = location.pathname;
    if (p === "/categories" || p === "/foods") return ["menu-group"];
    if (
      p.startsWith("/rooms") ||
      p.startsWith("/villas") ||
      p.startsWith("/event-spaces") ||
      p.startsWith("/business-spaces")
    ) {
      return ["rooms-events-group"];
    }
    return [];
  }, [location.pathname]);

  return (
    <Sider
      className="cnr-crm-sider"
      width={220}
      collapsedWidth={68}
      collapsed={isOpen}
      theme="light"
      style={{
        padding: "0 8px",
        height: "calc(100vh - 16px)",
        overflow: "hidden",
        borderRadius: "14px",
        background: "linear-gradient(180deg, #ffffff 0%, #faf8f5 100%)",
        border: "1px solid #ece6de",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        boxShadow: "0 8px 24px rgba(15, 29, 56, 0.06)",
      }}
    >
      <div className="d-flex flex-column justify-content-between" style={{ height: "calc(100vh - 18px)", overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
          <div
            className="d-flex align-items-center justify-content-center py-2 mb-1"
            style={{ borderBottom: "1px solid #ece6de" }}
          >
            <img
              src={brandLogo}
              alt="Check-N-Rest"
              style={{
                height: isOpen ? 24 : 34,
                width: "auto",
                maxWidth: isOpen ? 48 : 158,
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>

          <Menu
            theme="light"
            mode="inline"
            selectedKeys={selectedKeys}
            defaultOpenKeys={defaultOpenKeys}
            items={mainMenuItems}
          />
        </div>

        <div className="pt-1 pb-1" style={{ borderTop: "1px solid #ece6de" }}>
          <Menu
            mode="inline"
            theme="light"
            selectedKeys={selectedKeys}
            items={footerMenuItems}
          />
        </div>
      </div>
    </Sider>
  );
}
