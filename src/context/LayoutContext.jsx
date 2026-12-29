import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Layout, theme } from "antd";
import Sidebar from "../components/layout/sidebar";
import Header from "../components/layout/header";
import { Outlet, useLocation } from "react-router-dom";
import { getAccessProfile } from "../services/Authentication";

const ROUTE_TITLES = {
  "/": "Dashboard",
  "/dashboard": "Dashboard",
  "/bookings": "Bookings",
  "/rooms": "Rooms & Packages",
  "/room-categories": "Rooms & Packages",
  "/villas": "Villas",
  "/event-spaces": "Events & Weddings",
  "/business-spaces": "Business & Conference",
  "/event-enquiries": "Enquiries",
  "/rooms/new": "Create Room / Stay",
  "/property-studio": "My Property",
  "/property-studio/gallery": "Gallery & Lightbox",
  "/property-studio/details": "Property Details",
  "/property-studio/location": "Location & Nearby",
  "/property-studio/amenities": "Amenities & Highlights",
  "/property-studio/rules": "House Rules & Facilities",
  "/discount-list": "Discounts",
  "/categories": "Categories",
  "/foods": "Foods",
  "/reviews": "Guest Reviews",
  "/payments": "Earnings & Payments",
  "/notifications": "Notifications",
  "/support": "Help & Support",
  "/enquiry": "Enquiries",
  "/users": "Registered Users",
  "/profile": "Vendor Profile",
  "/accounts": "Accounts",
  "/branches": "Branches",
  "/accounts-list": "Accounts List",
  "/settlements": "Settlements & Invoices",
  "/locations": "Locations",
  "/enquiries": "Enquiries",
  "/accounts-features": "Accounts Features",
};

const LayoutContext = createContext();

export const useLayoutContext = () => useContext(LayoutContext);

const LayoutProvider = ({ children, title }) => {
  const {
    token: { colorBgContainer },
  } = theme.useToken();
  const { Content } = Layout;

  const [isOpen, setIsOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const divRef = useRef();
  const { access_account } = getAccessProfile();
  const [isAdminAccess, setIsAdminAccess] = useState(() =>
    Boolean(access_account)
  );

  const location = useLocation();
  const resolvedTitle = useMemo(() => {
    if (title) return title;
    const p = location.pathname;
    if (ROUTE_TITLES[p]) return ROUTE_TITLES[p];
    if (p.startsWith("/rooms/edit")) return "Edit Room / Stay";
    return "Check N Rest";
  }, [title, location.pathname]);
  const scrollRestoredKeyRef = useRef("");

  useEffect(() => {
    const el = divRef.current;
    if (!el) return undefined;
    const scrollKey = `cnr_crm_scroll:${location.pathname}${location.search}`;

    if (scrollRestoredKeyRef.current !== scrollKey) {
      scrollRestoredKeyRef.current = scrollKey;
      try {
        const navEntry = performance.getEntriesByType?.("navigation")?.[0];
        if (navEntry?.type === "reload") {
          const savedTop = Number(sessionStorage.getItem(scrollKey) || 0);
          if (savedTop > 0) {
            requestAnimationFrame(() => {
              el.scrollTo({ top: savedTop, behavior: "instant" });
            });
          }
        }
      } catch {
        // Ignore storage error
      }
    }

    const saveScroll = () => {
      try {
        sessionStorage.setItem(scrollKey, String(el.scrollTop || 0));
      } catch {
        // Ignore storage error
      }
    };

    let timer = null;
    const onScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(saveScroll, 120);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("beforeunload", saveScroll);
    return () => {
      if (timer) clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("beforeunload", saveScroll);
    };
  }, [location.pathname, location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);

    if (params) {
      const access = params.get("account_access");
      const encodedProfile = params.get("access_profile");

      try {
        const access_profile = encodedProfile
          ? JSON.parse(atob(encodedProfile))
          : null;

        if (access_profile) {
          sessionStorage.setItem(
            "access_profile",
            JSON.stringify(access_profile)
          );
          sessionStorage.setItem("access_account", access);
        }

        if (access) {
          setIsAdminAccess(true);
        } else {
          setIsAdminAccess(Boolean(sessionStorage.getItem("access_account")));
        }
      } catch (error) {
        console.error("Failed to decode access_profile:", error);
      }
    }
  }, [location]);

  const contextValue = {
    isOpen,
    setIsOpen,
    open,
    setOpen,
  };

  return (
    <LayoutContext.Provider value={contextValue}>
      <Layout style={{ padding: "8px", background: "#f4f6fa", minHeight: "100vh" }}>
        <Sidebar isAdminAccess={isAdminAccess || access_account} isOpen={isOpen} />
        <Layout style={{ background: "transparent", minWidth: 0 }}>
          <Header
            isAdminAccess={Boolean(isAdminAccess || access_account)}
            isOpen={isOpen}
            setIsOpen={setIsOpen}
            colorBgContainer={colorBgContainer}
            title={resolvedTitle}
          />
          <div className="contentDiv d-flex flex-1" style={{ marginTop: "6px" }}>
            <Content
              ref={divRef}
              className="cnr-crm-content-enter"
              style={{
                margin: "0 6px 6px 10px",
                height: "calc(100vh - 68px)",
                overflowY: "auto",
                borderRadius: "14px",
                background: "#f7f8fb",
                border: "1px solid #e7ebf2",
              }}
            >
              {children || <Outlet />}
            </Content>
          </div>
        </Layout>
      </Layout>
    </LayoutContext.Provider>
  );
};

export default LayoutProvider;
