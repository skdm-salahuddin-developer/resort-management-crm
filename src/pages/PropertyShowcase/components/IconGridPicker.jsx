import React, { useEffect, useState } from "react";
import { Input, Spin } from "antd";
import { FaSearch } from "react-icons/fa";
import {
  HOSPITALITY_SVG_ICONS,
  STANDARD_ICON_SIZE,
  getPresetIconUri,
} from "../../../utils/amenityIcons";

export function FittedIcon({ src, size = STANDARD_ICON_SIZE }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <img
        src={src}
        alt=""
        style={{
          width: size,
          height: size,
          objectFit: "contain",
          display: "block",
        }}
      />
    </span>
  );
}

export function FlatPresetIcon({ iconKey, size = STANDARD_ICON_SIZE }) {
  return <FittedIcon src={getPresetIconUri(iconKey || "concierge")} size={size} />;
}

export default function IconGridPicker({ value, onChange, maxHeight = 220 }) {
  const [query, setQuery] = useState("");
  const [remoteIcons, setRemoteIcons] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const trimmed = query.trim();
  const showingRemote = trimmed.length >= 2;

  useEffect(() => {
    if (trimmed.length < 2) {
      setRemoteIcons([]);
      setSearching(false);
      setSearchError("");
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        setSearchError("");
        const url = `https://api.iconify.design/search?query=${encodeURIComponent(
          trimmed
        )}&limit=35&prefixes=lucide,mdi,tabler,fa6-solid`;
        const resp = await fetch(url, { signal: controller.signal });
        if (!resp.ok) throw new Error("Icon search unavailable");
        const data = await resp.json();
        setRemoteIcons(Array.isArray(data?.icons) ? data.icons : []);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setRemoteIcons([]);
          setSearchError("Could not search icons online");
        }
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed]);

  return (
    <div>
      <Input
        size="small"
        allowClear
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        prefix={<FaSearch size={10} color="#64748b" />}
        placeholder="Search 200,000+ SVG icons (chair, projector, spa...)"
        style={{ marginBottom: 6 }}
      />

      {showingRemote ? (
        <div style={{ minHeight: 96, maxHeight, overflowY: "auto", padding: 4 }}>
          {searching ? (
            <div className="d-flex align-items-center justify-content-center py-4">
              <Spin size="small" />
            </div>
          ) : searchError ? (
            <div style={{ fontSize: 11.5, color: "#b91c1c", padding: "10px 4px", textAlign: "center" }}>
              {searchError}
            </div>
          ) : remoteIcons.length === 0 ? (
            <div style={{ fontSize: 11.5, color: "#64748b", padding: "10px 4px", textAlign: "center" }}>
              No icons found for &ldquo;{trimmed}&rdquo;
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
                gap: 6,
              }}
            >
              {remoteIcons.map((iconId) => {
                const selected = value === iconId;
                const shortName = String(iconId.split(":")[1] || iconId).replace(/-/g, " ");
                return (
                  <button
                    key={iconId}
                    type="button"
                    title={iconId}
                    onClick={() => onChange(iconId)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 3,
                      padding: "7px 4px",
                      borderRadius: 7,
                      border: selected ? "1.5px solid #13478a" : "1px solid #e7ebf2",
                      background: selected ? "#eef4fc" : "#ffffff",
                      cursor: "pointer",
                    }}
                  >
                    <img
                      src={getPresetIconUri(iconId)}
                      alt=""
                      loading="lazy"
                      style={{
                        width: 22,
                        height: 22,
                        objectFit: "contain",
                        display: "block",
                      }}
                    />
                    <span
                      style={{
                        fontSize: 9,
                        lineHeight: 1.15,
                        fontWeight: selected ? 700 : 500,
                        color: selected ? "#16284c" : "#64748b",
                        maxWidth: "100%",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
            gap: 6,
            maxHeight,
            overflowY: "auto",
            padding: 4,
          }}
        >
          {HOSPITALITY_SVG_ICONS.map((ic) => {
            const selected = value === ic.key;
            return (
              <button
                key={ic.key}
                type="button"
                title={ic.label}
                onClick={() => onChange(ic.key)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  padding: "7px 4px",
                  borderRadius: 7,
                  border: selected ? "1.5px solid #13478a" : "1px solid #e7ebf2",
                  background: selected ? "#eef4fc" : "#ffffff",
                  cursor: "pointer",
                  transition: "border-color 0.15s ease, background 0.15s ease",
                }}
              >
                <img
                  src={getPresetIconUri(ic.key)}
                  alt=""
                  style={{
                    width: STANDARD_ICON_SIZE,
                    height: STANDARD_ICON_SIZE,
                    objectFit: "contain",
                    display: "block",
                  }}
                />
                <span
                  style={{
                    fontSize: 9.5,
                    lineHeight: 1.15,
                    fontWeight: selected ? 700 : 500,
                    color: selected ? "#16284c" : "#64748b",
                    maxWidth: "100%",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {ic.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
