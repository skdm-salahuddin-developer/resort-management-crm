import React, { useEffect, useState } from "react";
import { Button, Drawer, Tabs, message } from "antd";
import { post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";
import { buildEmptySpaceDraft } from "./eventSpaceConstants";
import SpaceDetailsSlotsTab from "../tabs/SpaceDetailsSlotsTab";
import SpaceImagesTab from "../tabs/SpaceImagesTab";
import SpaceFeaturesOffersTab from "../tabs/SpaceFeaturesOffersTab";

export default function EventSpaceDrawer({
  open,
  space = null,
  defaultRoomId = undefined,
  defaultFilterKeys = undefined,
  defaultSetting = undefined,
  properties = [],
  coupons = [],
  onClose,
  onSaved,
}) {
  const { access_token } = getToken();
  const [activeTab, setActiveTab] = useState("details");
  const [draft, setDraft] = useState(() => buildEmptySpaceDraft(defaultRoomId));
  const [currentSpace, setCurrentSpace] = useState(space);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setActiveTab("details");
    setCurrentSpace(space);
    if (space) {
      setDraft({
        room_id: space.room_id,
        name: space.name || "",
        setting: space.setting || "Outdoor Lawn",
        area_sqft: Number(space.areaSqft || 0),
        max_guests: Number(space.maxGuests || 50),
        custom_timing_label: space.customTimingLabel || "10:00 AM – 6:00 PM",
        description: space.description || "",
        events: Array.isArray(space.events) ? space.events : [],
        filter_keys: Array.isArray(space.filterKeys) ? space.filterKeys : [],
        seating: Array.isArray(space.seating) ? space.seating : [],
        features: Array.isArray(space.features) ? space.features : [],
        offers: Array.isArray(space.offers) ? space.offers : [],
        benefits: Array.isArray(space.benefits) ? space.benefits : [],
        slots: Array.isArray(space.slots) ? space.slots : [],
        is_active: space.is_active !== false,
      });
    } else {
      const baseDraft = buildEmptySpaceDraft(defaultRoomId);
      if (Array.isArray(defaultFilterKeys) && defaultFilterKeys.length > 0) {
        baseDraft.filter_keys = defaultFilterKeys;
        if (defaultFilterKeys.includes("corporate")) {
          baseDraft.events = ["Corporate Meet", "Leadership Offsite", "Workshop"];
        }
      }
      if (defaultSetting) baseDraft.setting = defaultSetting;
      setDraft(baseDraft);
    }
  }, [open, space, defaultRoomId, defaultFilterKeys, defaultSetting]);

  const handleSave = async () => {
    if (!draft.room_id) {
      message.warning("Please select a linked property");
      setActiveTab("details");
      return;
    }
    if (!draft.name?.trim()) {
      message.warning("Please enter a space name");
      setActiveTab("details");
      return;
    }

    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const payload = {
        ...draft,
        name: draft.name.trim(),
        seating: (draft.seating || []).filter((r) => r.label?.trim()),
        features: (draft.features || []).filter((f) => f.label?.trim()),
        offers: (draft.offers || []).filter((o) => o.code?.trim() || o.label?.trim()),
        slots: (draft.slots || []).filter((s) => s.title?.trim()),
      };

      const res = currentSpace?.id
        ? await put(`/event-spaces/${currentSpace.id}`, payload, header)
        : await post("/event-spaces", payload, header);

      if (res?.data) {
        setCurrentSpace(res.data);
        message.success(currentSpace?.id ? "Event space updated" : "Event space added");
        onSaved?.(res.data, !currentSpace?.id);
      }
    } catch (err) {
      message.error(err?.response?.data?.message || "Could not save event space");
    } finally {
      setSaving(false);
    }
  };

  const photoCount = Array.isArray(currentSpace?.gallery)
    ? currentSpace.gallery.length
    : 0;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="74%"
      destroyOnClose={false}
      title={
        currentSpace?.id
          ? `Edit Event Space — ${currentSpace.name}`
          : "Add Event Space"
      }
      extra={
        activeTab !== "images" && (
          <div className="d-flex align-items-center gap-2">
            <Button onClick={onClose}>Close</Button>
            <Button
              type="primary"
              loading={saving}
              onClick={handleSave}
              style={{
                background: "#16284c",
                borderColor: "#16284c",
                fontWeight: 600,
              }}
            >
              {currentSpace?.id ? "Save Changes" : "Create Space"}
            </Button>
          </div>
        )
      }
      styles={{ body: { background: "#f7f8fb", paddingTop: 10 } }}
    >
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "details",
            label: "Space Details & Slots",
            children: (
              <SpaceDetailsSlotsTab
                draft={draft}
                onChange={setDraft}
                properties={properties}
              />
            ),
          },
          {
            key: "images",
            label: `Images (${photoCount})`,
            children: (
              <SpaceImagesTab
                space={currentSpace}
                onUpdated={(updated) => {
                  setCurrentSpace(updated);
                  onSaved?.(updated, false);
                }}
              />
            ),
          },
          {
            key: "features",
            label: "Features & Offers",
            children: (
              <SpaceFeaturesOffersTab
                draft={draft}
                onChange={setDraft}
                coupons={coupons}
              />
            ),
          },
        ]}
      />
    </Drawer>
  );
}
