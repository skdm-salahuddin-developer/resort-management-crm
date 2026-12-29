import React, { useEffect, useMemo, useState } from "react";
import { Button, Select, Spin, Tabs, Tag, message } from "antd";
import {
  FaArrowLeft,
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
import VillasListView from "./components/VillasListView";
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
  const rawVillaId = searchParams.get("villaId") || "";
  const selectedVillaId = rawVillaId ? Number(rawVillaId) : null;

  const [loading, setLoading] = useState(false);
  const [villas, setVillas] = useState([]);
  const [allPackages, setAllPackages] = useState([]);
  const [allExperiences, setAllExperiences] = useState([]);
  const [allSections, setAllSections] = useState([]);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const loadAll = async (force = true) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const headers = { Authorization: "Bearer " + access_token };
      const [metaRes, roomsRes, pkgRes, expRes, secRes] = await Promise.all([
        get(`/property-meta/${profile.account_id}`, headers, { force }),
        get(
          `/rooms-detail/${profile.account_id}/0/100?include_inactive=1`,
          headers,
          { force }
        ).catch(() => null),
        get(`/villa-packages/${profile.account_id}`, headers, { force }),
        get(`/villa-experiences/${profile.account_id}`, headers, { force }),
        get(`/villa-showcase/${profile.account_id}`, headers, { force }),
      ]);
      const metaProps = Array.isArray(metaRes?.data?.properties)
        ? metaRes.data.properties
        : [];
      const roomList = Array.isArray(roomsRes?.data) ? roomsRes.data : [];
      const roomById = new Map(roomList.map((r) => [Number(r.id), r]));

      const topVillas = metaProps
        .filter((p) => !p.parent_room_id)
        .map((p) => {
          const detail = roomById.get(Number(p.id));
          const primaryImg =
            detail?.images?.find((im) => Number(im.is_primary) === 1)?.image ||
            detail?.images?.[0]?.image ||
            "";
          return {
            ...p,
            room_villa_name:
              detail?.room_villa_name || p.room_villa_name || p.name || "Untitled Villa",
            city: detail?.city || p.city || "",
            state: detail?.state || p.state || "",
            slug: detail?.slug || p.slug || "",
            badge: detail?.badge || p.badge || "",
            bhk_type: detail?.bhk_type || p.bhk_type || "",
            adult_space: Number(detail?.adult_space ?? p.adult_space ?? 0),
            child_space: Number(detail?.child_space ?? p.child_space ?? 0),
            max_guests_per_room: Number(
              detail?.max_guests_per_room ?? p.max_guests_per_room ?? 0
            ),
            status:
              detail?.status !== undefined ? Number(detail.status) : Number(p.status ?? 1),
            image: primaryImg || p.image || "",
            starting_price: Number(detail?.price || p.starting_price || 0),
          };
        });

      setVillas(topVillas);
      setAllPackages(Array.isArray(pkgRes?.data) ? pkgRes.data : []);
      setAllExperiences(Array.isArray(expRes?.data) ? expRes.data : []);
      setAllSections(Array.isArray(secRes?.data) ? secRes.data : []);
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

  const isMultiVilla = villas.length >= 2;

  const activeVilla = useMemo(() => {
    if (villas.length === 0) return null;
    if (!isMultiVilla) return villas[0];
    if (!selectedVillaId) return null;
    return villas.find((v) => Number(v.id) === selectedVillaId) || null;
  }, [villas, isMultiVilla, selectedVillaId]);

  const showListView = isMultiVilla && !activeVilla;

  const scopedFilter = (row) => {
    if (!activeVilla) return false;
    const rowRoomId = row?.room_id !== null && row?.room_id !== undefined ? Number(row.room_id) : null;
    if (isMultiVilla) {
      return rowRoomId === Number(activeVilla.id);
    }
    return rowRoomId === Number(activeVilla.id) || rowRoomId === null;
  };

  const villaPackages = useMemo(
    () => allPackages.filter(scopedFilter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPackages, activeVilla?.id, isMultiVilla]
  );

  const villaExperiences = useMemo(
    () => allExperiences.filter(scopedFilter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allExperiences, activeVilla?.id, isMultiVilla]
  );

  const villaSections = useMemo(
    () => allSections.filter(scopedFilter),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allSections, activeVilla?.id, isMultiVilla]
  );

  const handleSelectVilla = (villaId, resetTab = false, targetTab = null) => {
    const next = new URLSearchParams(searchParams);
    if (villaId) {
      next.set("villaId", String(villaId));
    } else {
      next.delete("villaId");
      next.delete("tab");
    }
    if (targetTab && targetTab !== "packages") {
      next.set("tab", targetTab);
    } else if (resetTab || targetTab === "packages") {
      next.delete("tab");
    }
    setSearchParams(next, { replace: false });
  };

  const handleTabChange = (key) => {
    const next = new URLSearchParams(searchParams);
    if (key === "packages") {
      next.delete("tab");
    } else {
      next.set("tab", key);
    }
    setSearchParams(next, { replace: true });
  };

  const openListingPreview = async (target = activeVilla) => {
    if (!target) return;
    setPreviewOpen(true);
    setPreviewLoading(true);
    try {
      const resp = await get(
        `/public/properties/${encodeURIComponent(target.slug || target.id)}`,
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
      <Spin spinning={loading}>
        {showListView ? (
          <VillasListView
            villas={villas}
            packages={allPackages}
            experiences={allExperiences}
            sections={allSections}
            onManage={(v, tabKey = "packages") => handleSelectVilla(v.id, false, tabKey)}
            onPreview={(v) => openListingPreview(v)}
          />
        ) : (
          <>
            {/* Compact Villa Header (with Switcher dropdown when vendor has 2+ villas) */}
            <div
              className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2"
              style={{ borderBottom: "1px solid #ece6de" }}
            >
              <div className="d-flex flex-wrap align-items-center gap-2" style={{ minWidth: 0 }}>
                {isMultiVilla && (
                  <Button
                    size="small"
                    icon={<FaArrowLeft size={10} />}
                    onClick={() => handleSelectVilla(null)}
                    style={{ fontWeight: 600 }}
                  >
                    All Villas
                  </Button>
                )}
                <FaHome size={16} color="#13478a" />
                {isMultiVilla ? (
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <Select
                      size="middle"
                      value={activeVilla?.id}
                      onChange={(val) => handleSelectVilla(val)}
                      style={{ minWidth: 290, maxWidth: 420, fontWeight: 600 }}
                      options={villas.map((v) => ({
                        value: v.id,
                        label: `${v.room_villa_name}${v.city ? ` — ${v.city}` : ""}`,
                      }))}
                    />
                    <Tag
                      color={Number(activeVilla?.status ?? 1) === 1 ? "green" : "default"}
                      style={{ margin: 0, fontWeight: 600 }}
                    >
                      {Number(activeVilla?.status ?? 1) === 1 ? "Active" : "Hidden"}
                    </Tag>
                  </div>
                ) : (
                  <div style={{ minWidth: 0 }}>
                    <div className="d-flex align-items-center gap-2">
                      <span
                        className="text-truncate"
                        style={{
                          fontWeight: 700,
                          fontSize: 16,
                          color: "#16284c",
                          lineHeight: 1.2,
                        }}
                      >
                        {activeVilla?.room_villa_name || "My Villa"}
                      </span>
                      <Tag
                        color={Number(activeVilla?.status ?? 1) === 1 ? "green" : "default"}
                        style={{ margin: 0, fontWeight: 600 }}
                      >
                        {Number(activeVilla?.status ?? 1) === 1 ? "Active" : "Hidden"}
                      </Tag>
                    </div>
                    {activeVilla?.city && (
                      <div style={{ fontSize: 11.5, color: "#64748b" }}>
                        {activeVilla.city}
                        {activeVilla.state ? `, ${activeVilla.state}` : ""}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="d-flex align-items-center gap-2">
                <Button
                  size="small"
                  icon={<FaEdit size={10} />}
                  onClick={() =>
                    navigate(
                      activeVilla?.id
                        ? `/property-studio/details?room_id=${activeVilla.id}`
                        : "/property-studio/details"
                    )
                  }
                  style={{ fontWeight: 600 }}
                >
                  Edit Property Info
                </Button>
                <Button
                  size="small"
                  disabled={!activeVilla}
                  icon={<FaExternalLinkAlt size={10} />}
                  onClick={() => openListingPreview(activeVilla)}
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
                      roomId={activeVilla?.id || null}
                      villaName={activeVilla?.room_villa_name || ""}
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
                      roomId={activeVilla?.id || null}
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
                      roomId={activeVilla?.id || null}
                      sections={villaSections}
                      loading={loading}
                      onReload={() => loadAll(true)}
                    />
                  ),
                },
              ]}
            />
          </>
        )}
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
