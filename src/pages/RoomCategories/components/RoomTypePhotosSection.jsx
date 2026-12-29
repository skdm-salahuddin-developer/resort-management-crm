import React, { useState } from "react";
import { Button, Empty, Input, Popconfirm, Tag, Upload, message } from "antd";
import { FaStar, FaTrash, FaUpload } from "react-icons/fa";
import { del, post, put } from "../../../services/ApiRouting";
import { getToken } from "../../../services/Authentication";

export default function RoomTypePhotosSection({
  roomId,
  roomName = "",
  images = [],
  onImagesChange,
}) {
  const { access_token } = getToken();
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [captionInput, setCaptionInput] = useState("");

  const header = { Authorization: "Bearer " + access_token };

  const handleUploadFile = async (file) => {
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append("image", file);
      if (captionInput.trim()) fd.append("caption", captionInput.trim());
      const res = await post(`/room-sub-types/${roomId}/images`, fd, header);
      if (Array.isArray(res?.data)) onImagesChange?.(res.data);
      setCaptionInput("");
      message.success("Photo uploaded");
    } catch (err) {
      message.error(err?.response?.data?.message || "Photo upload failed");
    } finally {
      setUploading(false);
    }
    return false;
  };

  const handleAddUrl = async () => {
    if (!urlInput.trim()) {
      message.warning("Enter an image URL");
      return;
    }
    try {
      setUploading(true);
      const res = await post(
        `/room-sub-types/${roomId}/images`,
        { image_url: urlInput.trim(), caption: captionInput.trim() },
        header
      );
      if (Array.isArray(res?.data)) onImagesChange?.(res.data);
      setUrlInput("");
      setCaptionInput("");
      message.success("Photo added");
    } catch {
      message.error("Could not add image URL");
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (imageId) => {
    try {
      const res = await put(`/room-images/${imageId}/primary`, {}, header);
      if (Array.isArray(res?.data)) onImagesChange?.(res.data);
      message.success("Cover photo updated");
    } catch {
      message.error("Could not update cover photo");
    }
  };

  const handleDelete = async (imageId) => {
    try {
      await del(`/room-image-remove/${imageId}`, header);
      const next = (images || []).filter((img) => Number(img.id) !== Number(imageId));
      onImagesChange?.(next);
      message.success("Photo removed");
    } catch {
      message.error("Could not delete photo");
    }
  };

  return (
    <div
      className="bg-white rounded-3 border p-3"
      style={{ borderColor: "#e8e1d7" }}
    >
      <div className="mb-2" style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
        Photos ({images.length})
      </div>

      {!roomId ? (
        <div className="py-3 text-center" style={{ fontSize: 12.5, color: "#64748b" }}>
          Click <strong>Create Room Type</strong> above first to upload photos for this room.
        </div>
      ) : (
        <>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
            <Upload
              showUploadList={false}
              accept="image/*"
              beforeUpload={handleUploadFile}
              disabled={uploading}
            >
              <Button
                type="primary"
                size="small"
                icon={<FaUpload size={10} />}
                loading={uploading}
                style={{ background: "#16284c", borderColor: "#16284c" }}
              >
                Upload Photo
              </Button>
            </Upload>

            <Input
              size="small"
              placeholder="Caption (optional)"
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              style={{ width: 150 }}
            />
            <Input
              size="small"
              placeholder="Or paste image URL..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              style={{ flex: 1, minWidth: 180 }}
            />
            <Button size="small" onClick={handleAddUrl} loading={uploading}>
              Add URL
            </Button>
          </div>

          {images.length === 0 ? (
            <div className="py-3">
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No photos added yet"
              />
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(145px, 1fr))",
                gap: 10,
              }}
            >
              {images.map((img) => {
                const src = img.url || img.image;
                return (
                  <div
                    key={img.id}
                    className="rounded-2 border overflow-hidden d-flex flex-column"
                    style={{
                      borderColor: img.is_primary ? "#13478a" : "#e2e8f0",
                      background: "#ffffff",
                    }}
                  >
                    <div
                      style={{
                        position: "relative",
                        aspectRatio: "4 / 3",
                        background: "#f4f1ec",
                      }}
                    >
                      <img
                        src={src}
                        alt={img.caption || roomName}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                      {img.is_primary && (
                        <Tag
                          color="blue"
                          style={{
                            position: "absolute",
                            top: 5,
                            left: 5,
                            margin: 0,
                            fontSize: 10,
                            fontWeight: 700,
                            lineHeight: "16px",
                          }}
                        >
                          Cover
                        </Tag>
                      )}
                    </div>
                    <div className="p-1.5 px-2 d-flex align-items-center justify-content-between gap-1">
                      <Button
                        size="small"
                        disabled={Boolean(img.is_primary)}
                        onClick={() => handleSetPrimary(img.id)}
                        icon={
                          <FaStar
                            size={10}
                            color={img.is_primary ? "#d97706" : "#64748b"}
                          />
                        }
                        style={{ fontSize: 11, height: 24, padding: "0 6px" }}
                      >
                        {img.is_primary ? "Cover" : "Set Cover"}
                      </Button>
                      <Popconfirm
                        title="Remove this photo?"
                        okText="Delete"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => handleDelete(img.id)}
                      >
                        <Button
                          size="small"
                          danger
                          icon={<FaTrash size={10} />}
                          style={{ height: 24, width: 26 }}
                        />
                      </Popconfirm>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
