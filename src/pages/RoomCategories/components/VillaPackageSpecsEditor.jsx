import React from "react";
import { Button, Input, InputNumber, Select } from "antd";
import { FaArrowDown, FaArrowUp, FaPlus, FaTrash } from "react-icons/fa";
import VillaIconPicker from "./VillaIconPicker";

const SEATING_PRESETS = [
  { value: "Boardroom", label: "Boardroom" },
  { value: "Classroom", label: "Classroom" },
  { value: "Theatre", label: "Theatre" },
  { value: "U-Shape", label: "U-Shape" },
  { value: "Round Table", label: "Round Table" },
  { value: "Floating", label: "Floating" },
];

export default function VillaPackageSpecsEditor({
  section = "all",
  features = [],
  specGroups = [],
  seatingLayouts = [],
  showSeating = false,
  onChangeFeatures,
  onChangeSpecGroups,
  onChangeSeatingLayouts,
}) {
  const showPerks = section === "all" || section === "perks";
  const showDetails = section === "all" || section === "details";
  const updateFeature = (idx, patch) => {
    onChangeFeatures(
      features.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const removeFeature = (idx) => {
    onChangeFeatures(features.filter((_, i) => i !== idx));
  };

  const moveFeature = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= features.length) return;
    const copy = [...features];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    onChangeFeatures(copy);
  };

  const addGroup = () => {
    onChangeSpecGroups([
      ...specGroups,
      { title: "", items: [""] },
    ]);
  };

  const updateGroupTitle = (gIdx, title) => {
    onChangeSpecGroups(
      specGroups.map((g, i) => (i === gIdx ? { ...g, title } : g))
    );
  };

  const removeGroup = (gIdx) => {
    onChangeSpecGroups(specGroups.filter((_, i) => i !== gIdx));
  };

  const addGroupItem = (gIdx) => {
    onChangeSpecGroups(
      specGroups.map((g, i) =>
        i === gIdx ? { ...g, items: [...(g.items || []), ""] } : g
      )
    );
  };

  const updateGroupItem = (gIdx, iIdx, val) => {
    onChangeSpecGroups(
      specGroups.map((g, i) =>
        i === gIdx
          ? {
              ...g,
              items: (g.items || []).map((it, j) => (j === iIdx ? val : it)),
            }
          : g
      )
    );
  };

  const removeGroupItem = (gIdx, iIdx) => {
    onChangeSpecGroups(
      specGroups.map((g, i) =>
        i === gIdx
          ? { ...g, items: (g.items || []).filter((_, j) => j !== iIdx) }
          : g
      )
    );
  };

  const updateSeating = (idx, patch) => {
    onChangeSeatingLayouts?.(
      seatingLayouts.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const removeSeating = (idx) => {
    onChangeSeatingLayouts?.(seatingLayouts.filter((_, i) => i !== idx));
  };

  return (
    <div className="d-flex flex-column gap-3 pb-4">
      {/* Package-Specific Perks */}
      {showPerks && (
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
              Included in This Package ({features.length})
            </span>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                color: "#13478a",
                background: "#eef4fc",
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              Shows on Card &amp; Know More
            </span>
          </div>
          <Button
            size="small"
            icon={<FaPlus size={10} />}
            onClick={() =>
              onChangeFeatures([...features, { icon: "home", label: "" }])
            }
          >
            Add Perk
          </Button>
        </div>

        <div className="d-flex flex-column gap-2">
          {features.map((row, idx) => (
            <div key={idx} className="d-flex align-items-center gap-2">
              <VillaIconPicker
                value={row.icon}
                onChange={(nextIcon) => updateFeature(idx, { icon: nextIcon })}
              />
              <Input
                value={row.label}
                onChange={(e) => updateFeature(idx, { label: e.target.value })}
                placeholder="e.g. Private plunge pool suite"
                style={{ flex: 1 }}
              />
              <Button
                size="small"
                disabled={idx === 0}
                icon={<FaArrowUp size={10} />}
                onClick={() => moveFeature(idx, -1)}
              />
              <Button
                size="small"
                disabled={idx === features.length - 1}
                icon={<FaArrowDown size={10} />}
                onClick={() => moveFeature(idx, 1)}
              />
              <Button
                size="small"
                danger
                disabled={features.length <= 1}
                icon={<FaTrash size={10} />}
                onClick={() => removeFeature(idx)}
              />
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Optional Meeting / Seating Layouts (shown only when populated or on Corporate packages) */}
      {showPerks &&
        typeof onChangeSeatingLayouts === "function" &&
        (showSeating || seatingLayouts.length > 0) && (
        <div
          className="bg-white rounded-3 border p-3"
          style={{ borderColor: "#e8e1d7" }}
        >
          <div className="d-flex align-items-center justify-content-between mb-2">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
                Seating Layouts ({seatingLayouts.length})
              </span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  color: "#13478a",
                  background: "#eef4fc",
                  padding: "2px 8px",
                  borderRadius: 4,
                }}
              >
                Optional · Shows on Package Card
              </span>
            </div>
            <Button
              size="small"
              icon={<FaPlus size={10} />}
              onClick={() =>
                onChangeSeatingLayouts([
                  ...seatingLayouts,
                  { label: "Boardroom", count: 16 },
                ])
              }
            >
              Add Layout
            </Button>
          </div>

          {seatingLayouts.length === 0 ? (
            <div style={{ fontSize: 12, color: "#94a3b8", padding: "4px 0" }}>
              Optional — add seating layouts (Boardroom, Classroom, Theatre, U-Shape) for corporate or group retreat packages.
            </div>
          ) : (
            <div className="d-flex flex-column gap-2">
              {seatingLayouts.map((row, idx) => (
                <div key={idx} className="d-flex align-items-center gap-2">
                  <Select
                    value={row.label || "Boardroom"}
                    onChange={(val) => updateSeating(idx, { label: val })}
                    options={SEATING_PRESETS}
                    style={{ width: 170 }}
                  />
                  <InputNumber
                    min={1}
                    max={5000}
                    value={Number(row.count || 0) || null}
                    placeholder="Capacity"
                    onChange={(val) =>
                      updateSeating(idx, { count: Math.max(1, Number(val || 1)) })
                    }
                    style={{ width: 130 }}
                    addonAfter="guests"
                  />
                  <Button
                    size="small"
                    danger
                    icon={<FaTrash size={10} />}
                    onClick={() => removeSeating(idx)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Know More Dynamic Spec Groups */}
      {showDetails && (
      <div
        className="bg-white rounded-3 border p-3"
        style={{ borderColor: "#e8e1d7" }}
      >
        <div className="d-flex align-items-center justify-content-between mb-2">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
              Detail Groups ({specGroups.length})
            </span>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 600,
                color: "#13478a",
                background: "#eef4fc",
                padding: "2px 8px",
                borderRadius: 4,
              }}
            >
              Shows in Know More Popup
            </span>
          </div>
          <Button size="small" icon={<FaPlus size={10} />} onClick={addGroup}>
            Add Group
          </Button>
        </div>

        {specGroups.length === 0 ? (
          <div style={{ fontSize: 12, color: "#94a3b8", padding: "8px 0" }}>
            No custom detail groups yet — add a group like <strong>Room &amp; Bath</strong> or leave empty to show property defaults.
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {specGroups.map((grp, gIdx) => (
              <div
                key={gIdx}
                className="rounded-2 border p-3"
                style={{ borderColor: "#e2e8f0", background: "#fafbfd" }}
              >
                <div className="d-flex align-items-center gap-2 mb-2">
                  <Input
                    value={grp.title}
                    onChange={(e) => updateGroupTitle(gIdx, e.target.value)}
                    placeholder="Group title (e.g. Room & Bath, Food & Drink, Kids)"
                    style={{ fontWeight: 600, flex: 1 }}
                  />
                  <Button
                    size="small"
                    icon={<FaPlus size={10} />}
                    onClick={() => addGroupItem(gIdx)}
                  >
                    Item
                  </Button>
                  <Button
                    size="small"
                    danger
                    icon={<FaTrash size={10} />}
                    onClick={() => removeGroup(gIdx)}
                  />
                </div>

                <div className="row g-2">
                  {(Array.isArray(grp.items) ? grp.items : []).map((it, iIdx) => (
                    <div key={iIdx} className="col-12 col-md-6">
                      <div className="d-flex align-items-center gap-1">
                        <Input
                          size="small"
                          value={it}
                          onChange={(e) =>
                            updateGroupItem(gIdx, iIdx, e.target.value)
                          }
                          placeholder="e.g. Private bathroom"
                        />
                        <Button
                          size="small"
                          type="text"
                          danger
                          icon={<FaTrash size={10} />}
                          onClick={() => removeGroupItem(gIdx, iIdx)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
