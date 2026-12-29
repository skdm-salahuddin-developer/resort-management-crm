import React, { useEffect, useMemo, useState } from "react";
import { Empty, Spin, message } from "antd";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { getProfile, getToken } from "../../services/Authentication";
import { get } from "../../services/ApiRouting";
import { getVendorMenuFlags, resolveVendorCategory } from "../../utils/vendorAccess";
import Images from "../../components/Profile/Images";
import PropertySelectorBar from "./components/PropertySelectorBar";
import ListingPreviewDrawer from "./components/ListingPreviewDrawer";
import PropertyMetaAttractionsTab from "./tabs/PropertyMetaAttractionsTab";
import LocationNearbyTab from "./tabs/LocationNearbyTab";
import AmenitiesHighlightsTab from "./tabs/AmenitiesHighlightsTab";
import HouseRulesFacilitiesTab from "./tabs/HouseRulesFacilitiesTab";

const SECTION_META = {
  gallery: { title: "Gallery & Lightbox" },
  details: { title: "Property Details" },
  location: { title: "Location & Nearby" },
  amenities: { title: "Amenities & Highlights" },
  rules: { title: "House Rules & Facilities" },
};

function resolveSectionKey(routeSection, queryTab) {
  const raw = String(routeSection || queryTab || "gallery").toLowerCase();
  if (raw === "meta" || raw === "details") return "details";
  if (raw === "location") return "location";
  if (raw === "amenities") return "amenities";
  if (raw === "rules") return "rules";
  return "gallery";
}

export default function PropertyShowcase() {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const { section: routeSection } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const vendorFlags = getVendorMenuFlags(resolveVendorCategory(profile));

  const activeSection = useMemo(
    () => resolveSectionKey(routeSection, searchParams.get("tab")),
    [routeSection, searchParams]
  );

  const requestedRoomId = searchParams.get("room_id")
    ? Number(searchParams.get("room_id"))
    : null;

  const [properties, setProperties] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState(requestedRoomId);
  const [loadingList, setLoadingList] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  const openListingPreview = async (prop) => {
    const target = prop || properties.find((p) => p.id === selectedRoomId);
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
      message.error("Could not load listing preview");
      setPreviewData(null);
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    const loadList = async () => {
      if (!profile?.account_id) return;
      try {
        setLoadingList(true);
        const resp = await get(`/property-meta/${profile.account_id}`, {
          Authorization: "Bearer " + access_token,
        });
        const list = resp?.data?.properties || [];
        setProperties(list);
        if (list.length > 0) {
          const matchRequested =
            requestedRoomId && list.find((p) => p.id === requestedRoomId);
          const fallbackMain = list.find((p) => !p.parent_room_id) || list[0];
          setSelectedRoomId(matchRequested ? matchRequested.id : fallbackMain.id);
        } else {
          setSelectedRoomId(null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingList(false);
      }
    };
    loadList();
    // eslint-disable-next-line
  }, [profile?.account_id, requestedRoomId]);

  const activeProp = properties.find((p) => p.id === selectedRoomId) || null;
  const sectionTitle = SECTION_META[activeSection]?.title || "Property Studio";

  const renderSection = () => {
    switch (activeSection) {
      case "details":
        return <PropertyMetaAttractionsTab roomId={selectedRoomId} />;
      case "location":
        return <LocationNearbyTab roomId={selectedRoomId} />;
      case "amenities":
        return <AmenitiesHighlightsTab roomId={selectedRoomId} />;
      case "rules":
        return <HouseRulesFacilitiesTab roomId={selectedRoomId} />;
      case "gallery":
      default:
        return <Images roomId={selectedRoomId} />;
    }
  };

  const handleSelectProperty = (nextId) => {
    setSelectedRoomId(Number(nextId));
    const next = new URLSearchParams(searchParams);
    next.set("room_id", String(nextId));
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="cnr-page">
      <PropertySelectorBar
        properties={properties}
        activeProp={activeProp}
        sectionTitle={sectionTitle}
        isVillaVendor={vendorFlags.isVillaOnly || vendorFlags.showVillas}
        onSelectProperty={handleSelectProperty}
        onBackToVillas={() => navigate("/villas")}
        onManagePackages={(prop) => navigate(`/villas?villaId=${prop.id}`)}
        onOpenPreview={openListingPreview}
      />

      <Spin spinning={loadingList}>
        {selectedRoomId ? (
          renderSection()
        ) : (
          <div className="cnr-dash-card py-5">
            <Empty description="No properties available in this vendor account yet" />
          </div>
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
