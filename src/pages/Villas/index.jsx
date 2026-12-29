import React, { useEffect, useState } from "react";
import { Button, Spin, Tabs, message } from "antd";
import {
  FaEdit,
  FaExternalLinkAlt,
  FaHome,
  FaInfoCircle,
  FaListUl,
  FaStar,
  FaSuitcase,
} from "react-icons/fa";
import { useNavigate, useSearchParams } from "react-router-dom";
import { get } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import ListingPreviewDrawer from "../PropertyShowcase/components/ListingPreviewDrawer";
import VillaPackagesTab from "../RoomCategories/tabs/VillaPackagesTab";
import VillaKnowMoreTab from "../RoomCategories/tabs/VillaKnowMoreTab";
import VillaFacilitiesTab from "../RoomCategories/tabs/VillaFacilitiesTab";
import VillaExperiencesTab from "../RoomCategories/tabs/VillaExperiencesTab";

const VALID_TABS = new Set(["packages", "know-more", "experiences", "facilities"]);

export default function Villas() {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get("tab") || "packages";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "packages";

  const [loading, setLoading] = useState(false);
  const [villaProperty, setVillaProperty] = useState(null);
  const [villaPackages, setVillaPackages] = useState([]);
  const [villaExperiences, setVillaExperiences] = useState([]);
  const [villaSections, setVillaSections] = useState([]);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const loadAll = async (force = true) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const headers = { Authorization: "Bearer " + access_token };
      const [metaRes, pkgRes, expRes, secRes] = await Promise.all([
        get(`/property-meta/${profile.account_id}`, headers, { force }),
        get(`/villa-packages/${profile.account_id}`, headers, { force }),
        get(`/villa-experiences/${profile.account_id}`, headers, { force }),
        get(`/villa-showcase/${profile.account_id}`, headers, { force }),
      ]);
      const list = Array.isArray(metaRes?.data?.properties)
        ? metaRes.data.properties
        : [];
      const mainVilla = list.find((p) => !p.parent_room_id) || list[0] || null;
      setVillaProperty(mainVilla);
      setVillaPackages(Array.isArray(pkgRes?.data) ? pkgRes.data : []);
      setVillaExperiences(Array.isArray(expRes?.data) ? expRes.data : []);
      setVillaSections(Array.isArray(secRes?.data) ? secRes.data : []);
    } catch (err) {
      console.error(err);
      message.error("Could not load villa data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.account_id]);

  const handleTabChange = (key) => {
    const next = new URLSearchParams(searchParams);
    if (key === "packages") {
      next.delete("tab");
    } else {
      next.set("tab", key);
    }
    setSearchParams(next, { replace: true });
  };

  const openListingPreview = async () => {
    if (!villaProperty) return;
    setPreviewOpen(true);
    setPreviewLoading(true);
    try {
      const resp = await get(
        `/public/properties/${encodeURIComponent(
          villaProperty.slug || villaProperty.id
        )}`,
        {},
        { force: true, cacheTtl: 0 }
      );
      setPreviewData(resp?.data || null);
    } catch {
      message.error("Could not load villa preview");
      setPreviewData(null);
    } finally {
      setPreviewLoading(false);
    }
  };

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
    <div className="cnr-page cnr-modern-form">
      {/* Compact Single-Villa Header */}
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2"
        style={{ borderBottom: "1px solid #ece6de" }}
      >
        <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
          <FaHome size={16} color="#13478a" />
          <div style={{ minWidth: 0 }}>
            <div
              className="text-truncate"
              style={{
                fontWeight: 700,
                fontSize: 16,
                color: "#16284c",
                lineHeight: 1.2,
              }}
            >
              {villaProperty?.room_villa_name || "My Villa"}
            </div>
            {villaProperty?.city && (
              <div style={{ fontSize: 11.5, color: "#64748b" }}>
                {villaProperty.city}
                {villaProperty.state ? `, ${villaProperty.state}` : ""}
              </div>
            )}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2">
          <Button
            size="small"
            icon={<FaEdit size={10} />}
            onClick={() => navigate("/property-studio/details")}
            style={{ fontWeight: 600 }}
          >
            Edit Property Info
          </Button>
          <Button
            size="small"
            disabled={!villaProperty}
            icon={<FaExternalLinkAlt size={10} />}
            onClick={openListingPreview}
            style={{
              borderColor: "#16284c",
              color: "#16284c",
              fontWeight: 600,
            }}
          >
            Preview Villa Page
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          className="cnr-compact-tabs"
          items={[
            {
              key: "packages",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaSuitcase size={12} /> Villa Packages ({villaPackages.length})
                </span>
              ),
              children: (
                <VillaPackagesTab
                  packages={villaPackages}
                  loading={loading}
                  onReload={() => loadAll(true)}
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
                  onReload={() => loadAll(true)}
                />
              ),
            },
            {
              key: "experiences",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaStar size={12} /> Experiences ({villaExperiences.length})
                </span>
              ),
              children: (
                <VillaExperiencesTab
                  experiences={villaExperiences}
                  loading={loading}
                  onReload={() => loadAll(true)}
                />
              ),
            },
            {
              key: "facilities",
              label: (
                <span className="d-inline-flex align-items-center gap-2">
                  <FaListUl size={12} /> Facilities ({facilitiesCount})
                </span>
              ),
              children: (
                <VillaFacilitiesTab
                  sections={villaSections}
                  loading={loading}
                  onReload={() => loadAll(true)}
                />
              ),
            },
          ]}
        />
      </Spin>

      <ListingPreviewDrawer
        open={previewOpen}
        loading={previewLoading}
        data={previewData}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}
