import { HOSPITALITY_SVG_ICONS } from "../../../utils/amenityIcons";

export const SETTING_OPTIONS = [
  { value: "Outdoor Lawn", label: "Outdoor Lawn" },
  { value: "Poolside Outdoor", label: "Poolside Outdoor" },
  { value: "Indoor AC Hall", label: "Indoor AC Hall" },
  { value: "Open Terrace", label: "Open Terrace" },
  { value: "Indoor Boardroom", label: "Indoor Boardroom" },
  { value: "Garden Courtyard", label: "Garden Courtyard" },
];

export const FILTER_KEY_OPTIONS = [
  { value: "wedding", label: "Wedding & Reception" },
  { value: "haldi", label: "Haldi & Mehendi" },
  { value: "engagement", label: "Engagement" },
  { value: "birthday", label: "Birthday" },
  { value: "corporate", label: "Corporate & Meetings" },
];

export const OCCASION_SUGGESTIONS = [
  "Wedding",
  "Reception",
  "Sangeet",
  "Haldi",
  "Mehendi",
  "Engagement",
  "Birthday",
  "Anniversary",
  "Corporate Meet",
  "Leadership Offsite",
  "Workshop",
  "Day Gathering",
];

export const SEASON_OPTIONS = [
  { value: "winter", label: "Winter / Blue" },
  { value: "summer", label: "Summer / Amber" },
];

export const EVENT_ICON_OPTIONS = HOSPITALITY_SVG_ICONS.map((ic) => ({
  value: ic.key,
  label: ic.label,
}));

export const DEFAULT_SLOT = () => ({
  key: `slot-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
  title: "",
  slotTag: "Evening Slot",
  guestText: "",
  timing: "4:00 PM – 11:30 PM",
  seatingNote: "",
  items: [],
  offer: null,
});

export const ENQUIRY_STATUS_META = {
  new: { label: "New", color: "blue" },
  contacted: { label: "Contacted", color: "gold" },
  confirmed: { label: "Confirmed", color: "green" },
  closed: { label: "Closed", color: "default" },
};

export const buildEmptySpaceDraft = (defaultRoomId = undefined) => ({
  room_id: defaultRoomId,
  name: "",
  setting: "Outdoor Lawn",
  area_sqft: 2500,
  max_guests: 150,
  custom_timing_label: "10:00 AM – 6:00 PM",
  description: "",
  events: ["Wedding", "Reception"],
  filter_keys: ["wedding"],
  seating: [
    { label: "Floating", count: 150 },
    { label: "Round Table", count: 90 },
    { label: "Theatre", count: 120 },
  ],
  features: [
    { label: "Power Backup", iconKey: "security" },
    { label: "Valet Parking", iconKey: "parking" },
  ],
  offers: [],
  benefits: [],
  slots: [
    {
      key: "slot-default-1",
      title: "Evening Celebration",
      slotTag: "Evening Slot",
      guestText: "Up to 150 guests",
      timing: "4:00 PM – 11:30 PM",
      seatingNote: "Round Table 90 • Theatre 120",
      items: [
        { label: "Power Backup", iconKey: "security" },
        { label: "Valet Parking", iconKey: "parking" },
      ],
      offer: null,
    },
  ],
  is_active: true,
});
