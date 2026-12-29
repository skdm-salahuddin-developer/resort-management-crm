import React, { useEffect, useState } from "react";
import { Input, Popover, Spin } from "antd";
import { FaSearch } from "react-icons/fa";
import {
  VILLA_ICON_OPTIONS,
  VillaShowcaseIcon,
  getIconifySvgUrl,
} from "./villaShowcaseIcons";

function IconPickerPanel({
  value = "home",
  query,
  onQueryChange,
  results,
  searching,
  searchError,
  onPick,
  inline = false,
}) {
  const trimmed = query.trim();
  const showingRemote = trimmed.length >= 2;

  return (
    <div style={inline ? { width: "100%" } : { width: 268 }}>
      <Input
        size="small"
        allowClear
        autoFocus={!inline}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        prefix={<FaSearch size={10} color="#64748b" />}
        placeholder="Search SVG icon (chair, projector, spa...)"
        style={{ marginBottom: 6 }}
      />
      <div
        style={{
          fontSize: 10.5,
          color: "#64748b",
          marginBottom: 8,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span>
          {showingRemote
            ? "Live Iconify SVG search"
            : "Common icons · Type 2+ chars to search"}
        </span>
        {value && (
          <span
            style={{
              color: "#13478a",
              fontWeight: 600,
              maxWidth: inline ? 180 : 96,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={value}
          >
            {value}
          </span>
        )}
      </div>

      {showingRemote ? (
        <div style={{ minHeight: 88, maxHeight: inline ? 240 : 220, overflowY: "auto" }}>
          {searching ? (
            <div className="d-flex align-items-center justify-content-center py-4">
              <Spin size="small" />
            </div>
          ) : searchError ? (
            <div
              style={{
                fontSize: 11.5,
                color: "#b91c1c",
                padding: "12px 4px",
                textAlign: "center",
              }}
            >
              {searchError}
            </div>
          ) : results.length === 0 ? (
            <div
              style={{
                fontSize: 11.5,
                color: "#64748b",
                padding: "12px 4px",
                textAlign: "center",
              }}
            >
              No icons found for &ldquo;{trimmed}&rdquo;
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: inline
                  ? "repeat(auto-fill, minmax(38px, 1fr))"
                  : "repeat(6, 38px)",
                gap: 6,
                padding: 2,
              }}
            >
              {results.map((iconId) => {
                const active = value === iconId;
                return (
                  <button
                    key={iconId}
                    type="button"
                    title={iconId}
                    onClick={() => onPick(iconId)}
                    style={{
                      height: 36,
                      borderRadius: 6,
                      border: active ? "1.5px solid #13478a" : "1px solid #e2e8f0",
                      background: active ? "#eef4fc" : "#ffffff",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <img
                      src={getIconifySvgUrl(iconId, "#13478a", 32)}
                      alt=""
                      width={16}
                      height={16}
                      loading="lazy"
                      style={{
                        width: 16,
                        height: 16,
                        objectFit: "contain",
                        display: "block",
                      }}
                    />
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
            gridTemplateColumns: inline
              ? "repeat(auto-fill, minmax(38px, 1fr))"
              : "repeat(6, 38px)",
            gap: 6,
            padding: 2,
            maxHeight: inline ? 220 : undefined,
            overflowY: inline ? "auto" : undefined,
          }}
        >
          {VILLA_ICON_OPTIONS.map((opt) => {
            const active = value === opt.key;
            const Icon = opt.icon;
            return (
              <button
                key={opt.key}
                type="button"
                title={opt.label}
                onClick={() => onPick(opt.key)}
                style={{
                  height: 36,
                  borderRadius: 6,
                  border: active ? "1.5px solid #13478a" : "1px solid #e2e8f0",
                  background: active ? "#eef4fc" : "#ffffff",
                  color: "#13478a",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <Icon size={15} />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function VillaIconPicker({
  value = "home",
  onChange,
  inline = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    if (!inline && !open) return undefined;
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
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
          term
        )}&limit=36&prefixes=lucide,mdi,tabler,fa6-solid`;
        const resp = await fetch(url, { signal: controller.signal });
        if (!resp.ok) throw new Error("Icon search unavailable");
        const data = await resp.json();
        const icons = Array.isArray(data?.icons) ? data.icons : [];
        setResults(icons);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setResults([]);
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
  }, [inline, open, query]);

  const pickIcon = (iconId) => {
    onChange?.(iconId);
    if (!inline) {
      setOpen(false);
      setQuery("");
    }
  };

  if (inline) {
    return (
      <div
        className="rounded-3 border bg-white p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <IconPickerPanel
          value={value}
          query={query}
          onQueryChange={setQuery}
          results={results}
          searching={searching}
          searchError={searchError}
          onPick={pickIcon}
          inline
        />
      </div>
    );
  }

  return (
    <Popover
      content={
        <IconPickerPanel
          value={value}
          query={query}
          onQueryChange={setQuery}
          results={results}
          searching={searching}
          searchError={searchError}
          onPick={pickIcon}
        />
      }
      title="Choose or Search SVG Icon"
      trigger="click"
      open={open}
      zIndex={2000100}
      overlayStyle={{ zIndex: 2000100 }}
      getPopupContainer={() => document.body}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      placement="bottomLeft"
    >
      <button
        type="button"
        title="Click to search & change icon"
        style={{
          width: 36,
          height: 34,
          borderRadius: 6,
          border: "1px solid #d9d9d9",
          background: "#f8fafc",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <VillaShowcaseIcon iconKey={value} size={15} color="#13478a" />
      </button>
    </Popover>
  );
}
