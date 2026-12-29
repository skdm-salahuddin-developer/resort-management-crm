import React, { useRef } from "react";
import { Button, Input, Modal, Segmented, Select } from "antd";
import { FaUpload } from "react-icons/fa";
import {
  STANDARD_ICON_SIZE,
  getPresetIconUri,
  guessAttractionIconKey,
  normalizeSvgMarkup,
} from "../../../utils/amenityIcons";
import IconGridPicker, { FittedIcon } from "../components/IconGridPicker";
import { ATTRACTION_CATEGORIES } from "../components/rulesConstants";

export default function AttractionModal({
  open,
  editing,
  form,
  onChangeForm,
  iconSource = "svg",
  onChangeIconSource,
  iconKey = "",
  onChangeIconKey,
  customUrl = "",
  onChangeCustomUrl,
  localFile = null,
  onSelectLocalFile,
  previewUrl = "",
  saving = false,
  showIconPicker = true,
  onCancel,
  onSave,
}) {
  const uploadRef = useRef(null);
  const resolvedIconKey =
    iconKey || guessAttractionIconKey(form.category, form.name);
  const resolvedPreview =
    previewUrl ||
    (iconSource === "link" && customUrl.trim()
      ? customUrl.trim()
      : getPresetIconUri(resolvedIconKey));

  const supportsIconPicker =
    showIconPicker &&
    typeof onChangeIconSource === "function" &&
    typeof onChangeIconKey === "function";

  return (
    <Modal
      centered
      open={open}
      title={
        supportsIconPicker
          ? editing
            ? "Edit Nearby Attraction"
            : "Add Nearby Attraction"
          : editing
          ? "Edit Nearby Place"
          : "Add Nearby Place"
      }
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      okText={
        editing
          ? "Save Changes"
          : supportsIconPicker
          ? "Add Attraction"
          : "Add Place"
      }
      okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      width={supportsIconPicker ? 500 : 440}
      destroyOnClose
    >
      <div className="d-flex flex-column gap-3 py-2 cnr-modern-form">
        <div>
          <label
            className="form-label mb-1"
            style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}
          >
            Category *
          </label>
          <Select
            value={form.category}
            onChange={(val) => onChangeForm({ ...form, category: val })}
            style={{ width: "100%" }}
            options={ATTRACTION_CATEGORIES.map((c) => ({
              value: c,
              label: supportsIconPicker ? (
                <span className="d-inline-flex align-items-center gap-2">
                  <FittedIcon
                    src={getPresetIconUri(guessAttractionIconKey(c, ""))}
                    size={18}
                  />
                  <span>{c}</span>
                </span>
              ) : (
                c
              ),
            }))}
          />
        </div>

        <div className="row g-2">
          <div className="col-12 col-sm-8">
            <label
              className="form-label mb-1"
              style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}
            >
              Place Name *
            </label>
            <Input
              value={form.name}
              onChange={(e) => onChangeForm({ ...form, name: e.target.value })}
              placeholder="e.g., Mandwa Jetty Ferry Terminal"
            />
          </div>
          <div className="col-12 col-sm-4">
            <label
              className="form-label mb-1"
              style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}
            >
              Travel Time *
            </label>
            <Input
              value={form.distance}
              onChange={(e) =>
                onChangeForm({ ...form, distance: e.target.value })
              }
              placeholder="e.g., 7 mins"
            />
          </div>
        </div>

        {supportsIconPicker && (
          <div>
            <label
              className="form-label mb-1 d-block"
              style={{ fontSize: "12px", fontWeight: 600, color: "#16284c" }}
            >
              Icon
            </label>
            <div className="d-flex align-items-center gap-2 mb-2">
              <FittedIcon src={resolvedPreview} size={STANDARD_ICON_SIZE} />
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
              <IconGridPicker
                value={resolvedIconKey}
                onChange={onChangeIconKey}
              />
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
                    if (!f || typeof onSelectLocalFile !== "function") return;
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
                onChange={(e) =>
                  typeof onChangeCustomUrl === "function" &&
                  onChangeCustomUrl(e.target.value)
                }
                placeholder="https://example.com/icon.svg"
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
