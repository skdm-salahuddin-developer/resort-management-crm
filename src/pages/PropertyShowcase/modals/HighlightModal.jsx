import React, { useRef } from "react";
import { Button, Checkbox, Input, Modal, Segmented } from "antd";
import { FaUpload } from "react-icons/fa";
import {
  STANDARD_ICON_SIZE,
  getHighlightIconSrc,
  getPresetIconUri,
  guessHighlightIcon,
  isLegacyBoxedSvgUri,
  normalizeSvgMarkup,
} from "../../../utils/amenityIcons";
import IconGridPicker, { FittedIcon } from "../components/IconGridPicker";

export default function HighlightModal({
  open,
  editingOldLabel,
  modalMode,
  onChangeMode,
  availableHighlights,
  pickedLabels,
  onToggleLabel,
  highlightLabel,
  onChangeLabel,
  iconSource,
  onChangeIconSource,
  iconKey,
  onChangeIconKey,
  customUrl,
  onChangeCustomUrl,
  localFile,
  onSelectLocalFile,
  previewUrl,
  saving,
  onCancel,
  onSave,
}) {
  const uploadRef = useRef(null);

  return (
    <Modal
      centered
      open={open}
      title={editingOldLabel !== null ? "Edit Highlight" : "Add Highlight"}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText={
        editingOldLabel !== null
          ? "Save Changes"
          : modalMode === "existing"
          ? `Add Selected (${pickedLabels.length})`
          : "Save Highlight"
      }
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      width={480}
    >
      <div className="d-flex flex-column gap-3 py-2">
        {editingOldLabel === null && availableHighlights.length > 0 && (
          <Segmented
            block
            value={modalMode}
            onChange={onChangeMode}
            options={[
              {
                label: `Select Existing (${availableHighlights.length})`,
                value: "existing",
              },
              { label: "Create New", value: "new" },
            ]}
          />
        )}

        {editingOldLabel === null && modalMode === "existing" ? (
          <div style={{ maxHeight: 300, overflowY: "auto" }} className="d-flex flex-column gap-2">
            {availableHighlights.map((hl) => {
              const checked = pickedLabels.includes(hl.label);
              const src = getHighlightIconSrc(hl);
              const finalSrc =
                src && !isLegacyBoxedSvgUri(src)
                  ? src
                  : getPresetIconUri(hl.icon || guessHighlightIcon(hl.label));
              return (
                <label
                  key={hl.label}
                  className="d-flex align-items-center gap-3 px-2 py-2 rounded"
                  style={{
                    border: checked ? "1px solid #13478a" : "1px solid #e7ebf2",
                    background: checked ? "#f4f8ff" : "#fff",
                    cursor: "pointer",
                    margin: 0,
                  }}
                >
                  <Checkbox
                    checked={checked}
                    onChange={(e) => onToggleLabel(hl.label, e.target.checked)}
                  />
                  <FittedIcon src={finalSrc} />
                  <span style={{ fontWeight: 600, color: "#16284c", fontSize: 13 }}>
                    {hl.label}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <>
            <div>
              <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                Highlight Title *
              </label>
              <Input
                value={highlightLabel}
                onChange={(e) => onChangeLabel(e.target.value)}
                placeholder="e.g., 24-Hour Dedicated Concierge"
              />
            </div>

            <div>
              <label className="form-label mb-1 d-block" style={{ fontSize: 12, fontWeight: 600 }}>
                Icon
              </label>
              <div className="d-flex align-items-center gap-2 mb-2">
                <FittedIcon src={previewUrl} />
                <Segmented
                  size="small"
                  value={iconSource}
                  onChange={onChangeIconSource}
                  options={[
                    { label: "SVG Icons", value: "svg" },
                    { label: "Upload File", value: "local" },
                    { label: "Image URL", value: "link" },
                  ]}
                />
              </div>

              {iconSource === "svg" && (
                <IconGridPicker value={iconKey} onChange={onChangeIconKey} />
              )}

              {iconSource === "local" && (
                <div>
                  <input
                    ref={uploadRef}
                    type="file"
                    accept=".svg,image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      const reader = new FileReader();
                      if (
                        f.name.toLowerCase().endsWith(".svg") ||
                        f.type === "image/svg+xml"
                      ) {
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            onSelectLocalFile(
                              f,
                              normalizeSvgMarkup(reader.result, STANDARD_ICON_SIZE)
                            );
                          }
                        };
                        reader.readAsText(f);
                      } else {
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            onSelectLocalFile(f, reader.result);
                          }
                        };
                        reader.readAsDataURL(f);
                      }
                    }}
                  />
                  <Button
                    icon={<FaUpload size={11} />}
                    onClick={() => uploadRef.current?.click()}
                  >
                    {localFile ? localFile.name : "Choose SVG / Image File"}
                  </Button>
                </div>
              )}

              {iconSource === "link" && (
                <Input
                  value={customUrl}
                  onChange={(e) => onChangeCustomUrl(e.target.value)}
                  placeholder="https://example.com/icon.svg"
                />
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
