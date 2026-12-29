import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Avatar, Spin, Tabs, Tag, message } from "antd";
import { UserOutlined } from "@ant-design/icons";
import {
  FaBuilding,
  FaCog,
  FaCreditCard,
  FaEnvelope,
  FaFacebook,
  FaFileContract,
  FaLinkedin,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaUserShield,
  FaWhatsappSquare,
  FaYoutube,
} from "react-icons/fa";
import {
  FaSquareInstagram,
  FaSquareThreads,
  FaSquareXTwitter,
} from "react-icons/fa6";
import { get } from "../services/ApiRouting";
import { getProfile, getToken } from "../services/Authentication";
import AccountDetail from "../components/Profile/AccountDetail";
import ProfileDetail from "../components/Profile/ProfileDetail";
import StyleDetail from "../components/Profile/StyleDetail";
import PaymentDetail from "../components/Profile/PaymentDetail";
import TermsPolicy from "../components/Profile/TermsPolicy";
import SocialMedia from "../components/Profile/SocialMedia";
import fallbackResortImg from "../assets/6321602.jpg";

const SOCIAL_ICONS = {
  facebook: <FaFacebook />,
  instagram: <FaSquareInstagram />,
  twitter: <FaSquareXTwitter />,
  youtube: <FaYoutube />,
  whatsapp: <FaWhatsappSquare />,
  linkedin: <FaLinkedin />,
  threads: <FaSquareThreads />,
};

export default function Profile() {
  const { profile: cachedProfile } = getProfile();
  const { access_token } = getToken();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || "business";

  const [loading, setLoading] = useState(false);
  const [liveAccount, setLiveAccount] = useState(cachedProfile?.account || {});
  const [liveUser, setLiveUser] = useState(cachedProfile || {});
  const [styleData, setStyleData] = useState(null);

  const syncStoredProfile = (updatedProfile) => {
    const str = JSON.stringify(updatedProfile);
    if (sessionStorage.getItem("access_profile")) {
      sessionStorage.setItem("access_profile", str);
    } else if (sessionStorage.getItem("profile")) {
      sessionStorage.setItem("profile", str);
    } else {
      localStorage.setItem("profile", str);
    }
  };

  const fetchLiveProfileData = async () => {
    const accId = cachedProfile?.account_id;
    if (!accId) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const accResp = await get(`/account/0/1/${accId}`, header);
      const acc = accResp?.data?.[0];
      if (acc) {
        setLiveAccount(acc);
        setStyleData({
          id: acc.account_style_id,
          logo: acc.logo,
          profile_banner: acc.profile_banner,
          primary_color: acc.primary_color || "#16284c",
          secondary_color: acc.secondary_color || "#1d57a8",
          description: acc.style_description || acc.account_description,
          map: acc.map,
        });

        const nextUser = {
          ...cachedProfile,
          name:
            cachedProfile?.role === "SuperAdmin"
              ? cachedProfile.name
              : acc.user?.name || cachedProfile?.name,
          email:
            cachedProfile?.role === "SuperAdmin"
              ? cachedProfile.email
              : acc.user?.email || cachedProfile?.email,
          phone:
            cachedProfile?.role === "SuperAdmin"
              ? cachedProfile.phone
              : acc.user?.phone || cachedProfile?.phone,
          image:
            cachedProfile?.role === "SuperAdmin"
              ? cachedProfile.image
              : acc.user?.image || cachedProfile?.image,
          account: acc,
        };
        setLiveUser(nextUser);
        syncStoredProfile(nextUser);
      }
    } catch (error) {
      console.error(error);
      message.error("Could not refresh vendor profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveProfileData();
    // eslint-disable-next-line
  }, [cachedProfile?.account_id]);

  const roleDisplay =
    liveUser?.role === "SuperAdmin"
      ? "SuperAdmin"
      : liveUser?.role === "admin"
        ? "Partner Manager"
        : liveUser?.role || "Partner";

  const avatarSrc =
    liveUser?.image || liveAccount?.logo || fallbackResortImg;

  return (
    <div className="cnr-page cnr-modern-form">
      <Spin spinning={loading && !liveAccount?.account_name}>
        {/* Clean Vendor Identity & Business Summary Card */}
        <div className="cnr-dash-card p-0 mb-3" style={{ overflow: "hidden" }}>
          <div
            style={{
              height: 5,
              background: "linear-gradient(90deg, #16284c 0%, #1d57a8 70%, #e59819 100%)",
            }}
          />

          <div className="px-4 py-3 d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex align-items-center gap-3 min-w-0">
              <Avatar
                size={68}
                src={avatarSrc}
                icon={<UserOutlined />}
                style={{
                  borderRadius: "14px",
                  border: "2px solid #e2e8f0",
                  background: "#f8fafc",
                  flexShrink: 0,
                }}
              />
              <div className="min-w-0">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <h5 className="m-0" style={{ fontWeight: 800, color: "#16284c", fontSize: "17px" }}>
                    {liveUser?.name || "Vendor Partner"}
                  </h5>
                  <Tag color="blue" style={{ margin: 0, borderRadius: "999px", fontWeight: 600 }}>
                    {roleDisplay}
                  </Tag>
                  <Tag color="green" style={{ margin: 0, borderRadius: "999px", fontWeight: 600 }}>
                    {liveAccount?.status || "Active"}
                  </Tag>
                </div>

                <div style={{ fontSize: "12.5px", color: "#334155", fontWeight: 600, marginTop: 2 }}>
                  {liveAccount?.account_name || "Check-N-Rest Partner"}
                  {liveAccount?.account_category ? ` • ${liveAccount.account_category}` : ""}
                </div>

                <div
                  className="d-flex flex-wrap align-items-center gap-3 mt-1"
                  style={{ fontSize: "12px", color: "#64748b" }}
                >
                  {(liveUser?.phone || liveAccount?.account_phone) && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <FaPhoneAlt size={10} style={{ color: "#1d57a8" }} />
                      {liveUser?.phone || liveAccount?.account_phone}
                    </span>
                  )}
                  {(liveUser?.email || liveAccount?.account_email) && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <FaEnvelope size={10} style={{ color: "#1d57a8" }} />
                      {liveUser?.email || liveAccount?.account_email}
                    </span>
                  )}
                  {(liveAccount?.city || liveAccount?.state) && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <FaMapMarkerAlt size={10} style={{ color: "#1d57a8" }} />
                      {[liveAccount.city, liveAccount.state].filter(Boolean).join(", ")}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <div
                className="px-3 py-2 rounded-3 border text-end"
                style={{ background: "#f8fafc", borderColor: "#e2e8f0" }}
              >
                <div style={{ fontSize: "10.5px", color: "#64748b", fontWeight: 600 }}>
                  PARTNER ID
                </div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: "#16284c" }}>
                  CNR-VND-{String(liveAccount?.id || 1).padStart(3, "0")}
                </div>
              </div>

              {(liveAccount?.social || []).length > 0 && (
                <div className="d-flex align-items-center gap-1">
                  {liveAccount.social.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      title={item.name}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: "9px",
                        border: "1px solid #e2e8f0",
                        background: "#ffffff",
                        color: "#16284c",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 15,
                      }}
                    >
                      {SOCIAL_ICONS[item.name] || <FaCog size={13} />}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Vendor-Only Settings Tabs */}
        <div className="cnr-dash-card">
          <Tabs
            activeKey={activeTab}
            onChange={(key) => {
              const next = new URLSearchParams(searchParams);
              if (key === "business") {
                next.delete("tab");
              } else {
                next.set("tab", key);
              }
              setSearchParams(next, { replace: true });
            }}
            items={[
              {
                key: "business",
                label: (
                  <span className="d-inline-flex align-items-center gap-2">
                    <FaBuilding size={13} /> Vendor & Business Info
                  </span>
                ),
                children: (
                  <div className="row g-3 pt-2">
                    <div className="col-12 col-xl-8">
                      <ProfileDetail
                        liveAccount={liveAccount}
                        onSaved={fetchLiveProfileData}
                      />
                    </div>
                    <div className="col-12 col-xl-4">
                      <StyleDetail
                        styleData={styleData}
                        account={liveAccount}
                        onSaved={fetchLiveProfileData}
                      />
                    </div>
                  </div>
                ),
              },
              {
                key: "account",
                label: (
                  <span className="d-inline-flex align-items-center gap-2">
                    <FaUserShield size={13} /> Manager Account & Security
                  </span>
                ),
                children: (
                  <div className="pt-2">
                    <AccountDetail
                      liveUser={liveUser}
                      onSaved={fetchLiveProfileData}
                    />
                  </div>
                ),
              },
              {
                key: "payments",
                label: (
                  <span className="d-inline-flex align-items-center gap-2">
                    <FaCreditCard size={13} /> Payouts, Tax & Settlement
                  </span>
                ),
                children: (
                  <div className="pt-2">
                    <PaymentDetail
                      liveAccount={liveAccount}
                      onSaved={fetchLiveProfileData}
                    />
                  </div>
                ),
              },
              {
                key: "policies",
                label: (
                  <span className="d-inline-flex align-items-center gap-2">
                    <FaFileContract size={13} /> Policies & Social
                  </span>
                ),
                children: (
                  <div className="row g-3 pt-2">
                    <div className="col-12 col-xl-7">
                      <TermsPolicy />
                    </div>
                    <div className="col-12 col-xl-5">
                      <SocialMedia
                        initialSocials={liveAccount?.social || []}
                        onSaved={fetchLiveProfileData}
                      />
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </Spin>
    </div>
  );
}
