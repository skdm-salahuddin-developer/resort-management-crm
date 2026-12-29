import React, { useEffect, useState } from "react";
import { Avatar, Button, ColorPicker, Input, message } from "antd";
import { FaCloudUploadAlt, FaExternalLinkAlt, FaImage } from "react-icons/fa";
import { post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import fallbackResortImg from "../../assets/6321602.jpg";

export default function StyleDetail({ styleData, account, onSaved }) {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [logoFile, setLogoFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [data, setData] = useState({
    logo: "",
    primary_color: "#16284c",
    secondary_color: "#1d57a8",
    map: "",
  });

  useEffect(() => {
    setData({
      logo: styleData?.logo || account?.logo || "",
      primary_color: styleData?.primary_color || "#16284c",
      secondary_color: styleData?.secondary_color || "#1d57a8",
      map: styleData?.map || "",
    });
  }, [styleData, account]);

  const handleSubmitForm = async () => {
    const styleId = styleData?.id || account?.account_style_id || profile?.account?.account_style_id;
    if (!styleId) {
      message.warning("Brand record ID unavailable");
      return;
    }

    try {
      setLoading(true);
      const fd = new FormData();
      if (logoFile) fd.append("logo", logoFile);
      if (data.map) fd.append("map", data.map);
      if (data.primary_color) fd.append("primary_color", data.primary_color);
      if (data.secondary_color) fd.append("secondary_color", data.secondary_color);
      fd.append("id", styleId);
      fd.append("_method", "put");

      const header = { Authorization: "Bearer " + access_token };
      const resp = await post("/update-style", fd, header);
      if (resp) {
        setLogoFile(null);
        message.success("Vendor branding updated");
        onSaved?.();
      }
    } catch (error) {
      console.error(error);
      message.error("Could not update branding");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="p-3 h-100 d-flex flex-column justify-content-between"
      style={{ border: "1px solid #e7ebf2", borderRadius: "10px", background: "#fafbfd" }}
    >
      <div>
        <div className="mb-3 pb-2 border-bottom" style={{ borderColor: "#e7ebf2" }}>
          <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
            Partner Logo & Office Location
          </h6>
        </div>

        {/* Organization Logo Upload */}
        <div className="d-flex align-items-center gap-3 mb-3 pb-3 border-bottom" style={{ borderColor: "#e7ebf2" }}>
          <Avatar
            shape="square"
            size={64}
            src={data.logo || fallbackResortImg}
            icon={<FaImage />}
            style={{ borderRadius: "10px", border: "1px solid #dbe2ee", flexShrink: 0 }}
          />
          <div>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Organization Logo
            </div>
            <label className="cnr-icon-btn mb-0" style={{ cursor: "pointer" }}>
              <FaCloudUploadAlt size={12} /> Change Logo
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setLogoFile(f);
                    setData((p) => ({ ...p, logo: URL.createObjectURL(f) }));
                  }
                }}
              />
            </label>
          </div>
        </div>

        {/* Brand Theme Colors */}
        <div className="row g-2 mb-3">
          <div className="col-6">
            <div style={{ fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Primary Accent
            </div>
            <ColorPicker
              value={data.primary_color}
              className="w-100 d-flex justify-content-start"
              onChange={(color) => setData((p) => ({ ...p, primary_color: color.toHexString() }))}
              showText={(c) => <span>{c.toHexString()}</span>}
            />
          </div>
          <div className="col-6">
            <div style={{ fontSize: "12px", fontWeight: 600, color: "#334155", marginBottom: 4 }}>
              Secondary Accent
            </div>
            <ColorPicker
              value={data.secondary_color}
              className="w-100 d-flex justify-content-start"
              onChange={(color) => setData((p) => ({ ...p, secondary_color: color.toHexString() }))}
              showText={(c) => <span>{c.toHexString()}</span>}
            />
          </div>
        </div>

        {/* Head Office Maps URL */}
        <div>
          <div className="d-flex justify-content-between align-items-center mb-1">
            <span style={{ fontSize: "12px", fontWeight: 600, color: "#334155" }}>
              Office Google Maps Link
            </span>
            {data.map && (
              <a
                href={data.map}
                target="_blank"
                rel="noreferrer"
                style={{ fontSize: "11px", fontWeight: 600, color: "#13478a" }}
              >
                Open Map <FaExternalLinkAlt size={9} />
              </a>
            )}
          </div>
          <Input
            value={data.map}
            onChange={(e) => setData((p) => ({ ...p, map: e.target.value }))}
            placeholder="https://maps.google.com/?q=..."
          />
        </div>
      </div>

      <div className="d-flex justify-content-end mt-3">
        <Button
          type="primary"
          loading={loading}
          onClick={handleSubmitForm}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          Save Branding
        </Button>
      </div>
    </div>
  );
}
