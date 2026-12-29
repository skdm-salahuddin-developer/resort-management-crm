import React, { useRef } from "react";
import { Button, Checkbox, Input, Modal, Segmented } from "antd";
import { FaUpload } from "react-icons/fa";
import {
  STANDARD_ICON_SIZE,
  isLegacyBoxedSvgUri,
  matchAmenityIconUri,
  normalizeSvgMarkup,
} from "../../../utils/amenityIcons";
import IconGridPicker, { FittedIcon } from "../components/IconGridPicker";

export default function AmenityModal({
  open,
  editingAmenity,
  modalMode,
  onChangeMode,
  availableAmenities,
  pickedExistingIds,
  onToggleExistingId,
  amenityName,
  onChangeName,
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
      title={editingAmenity ? "Edit Amenity" : "Add Amenity"}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText={
        editingAmenity
          ? "Save Changes"
          : modalMode === "existing"
          ? `Add Selected (${pickedExistingIds.length})`
          : "Save Amenity"
      }
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      width={480}
    >
      <div className="d-flex flex-column gap-3 py-2">
        {!editingAmenity && availableAmenities.length > 0 && (
          <Segmented
            block
            value={modalMode}
            onChange={onChangeMode}
            options={[
              {
                label: `Select Existing (${availableAmenities.length})`,
                value: "existing",
              },
              { label: "Create New", value: "new" },
            ]}
          />
        )}

        {!editingAmenity && modalMode === "existing" ? (
          <div style={{ maxHeight: 300, overflowY: "auto" }} className="d-flex flex-column gap-2">
            {availableAmenities.map((am) => {
              const aid = Number(am.id);
              const checked = pickedExistingIds.includes(aid);
              const raw = am.aminites_image || "";
              const src =
                raw && !isLegacyBoxedSvgUri(raw)
                  ? raw
                  : matchAmenityIconUri(am.aminities_name);
              return (
                <label
                  key={aid}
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
                    onChange={(e) => onToggleExistingId(aid, e.target.checked)}
                  />
                  <FittedIcon src={src} />
                  <span style={{ fontWeight: 600, color: "#16284c", fontSize: 13 }}>
                    {am.aminities_name}
                  </span>
                </label>
              );
            })}
          </div>
        ) : (
          <>
            <div>
              <label className="form-label mb-1" style={{ fontSize: 12, fontWeight: 600 }}>
                Amenity Name *
              </label>
              <Input
                value={amenityName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="e.g., Heated Infinity Pool"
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
