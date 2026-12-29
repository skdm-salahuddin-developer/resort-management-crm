import React, { useEffect, useState } from "react";
import { Button, Empty, Form, Input, Popconfirm, Select, message } from "antd";
import {
  FaFacebook,
  FaLinkedin,
  FaPlus,
  FaTrash,
  FaWhatsappSquare,
  FaYoutube,
} from "react-icons/fa";
import {
  FaSquareInstagram,
  FaSquareThreads,
  FaSquareXTwitter,
} from "react-icons/fa6";
import { del, post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";

const SOCIAL_OPTIONS = [
  { label: "Instagram", value: "instagram", icon: <FaSquareInstagram /> },
  { label: "WhatsApp", value: "whatsapp", icon: <FaWhatsappSquare /> },
  { label: "Facebook", value: "facebook", icon: <FaFacebook /> },
  { label: "Twitter / X", value: "twitter", icon: <FaSquareXTwitter /> },
  { label: "YouTube", value: "youtube", icon: <FaYoutube /> },
  { label: "LinkedIn", value: "linkedin", icon: <FaLinkedin /> },
  { label: "Threads", value: "threads", icon: <FaSquareThreads /> },
];

export default function SocialMedia({ initialSocials = [], onSaved }) {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [socialData, setSocialData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    setSocialData(initialSocials || profile?.account?.social || []);
  }, [initialSocials, profile?.account?.social]);

  const handleSubmit = async (values) => {
    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("name", values.social);
      fd.append("url", values.url);
      fd.append("account_id", profile.account_id);

      const header = { Authorization: "Bearer " + access_token };
      const resp = await post("/add-social-media", fd, header);
      if (resp?.id) {
        const nextItem = {
          id: resp.id,
          name: values.social,
          url: values.url,
          account_id: profile.account_id,
        };
        setSocialData((prev) => [...prev, nextItem]);
        form.resetFields();
        message.success("Social channel added");
        onSaved?.();
      }
    } catch (error) {
      message.error("Could not add social channel");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (id) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await del(`/delete-social-media/${id}`, header);
      setSocialData((prev) => prev.filter((item) => item.id !== id));
      message.success("Removed social link");
      onSaved?.();
    } catch (error) {
      message.error("Could not remove social link");
    }
  };

  return (
    <div
      className="p-3 h-100"
      style={{ border: "1px solid #e7ebf2", borderRadius: "10px", background: "#fafbfd" }}
    >
      <div className="mb-3 pb-2 border-bottom" style={{ borderColor: "#e7ebf2" }}>
        <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
          Social Channels & Concierge Links
        </h6>
      </div>

      <Form layout="vertical" form={form} onFinish={handleSubmit} className="mb-3">
        <div className="row g-2 align-items-end">
          <div className="col-5">
            <Form.Item
              label="Channel"
              name="social"
              rules={[{ required: true, message: "Select channel" }]}
              className="mb-0"
            >
              <Select
                placeholder="Platform"
                options={SOCIAL_OPTIONS.map((o) => ({ label: o.label, value: o.value }))}
              />
            </Form.Item>
          </div>
          <div className="col-5">
            <Form.Item
              label="Link URL"
              name="url"
              rules={[{ required: true, message: "Enter URL" }]}
              className="mb-0"
            >
              <Input placeholder="https://..." />
            </Form.Item>
          </div>
          <div className="col-2">
            <Button
              type="primary"
              htmlType="submit"
              loading={loading}
              icon={<FaPlus size={11} />}
              className="w-100"
              style={{ background: "#16284c", borderColor: "#16284c" }}
            />
          </div>
        </div>
      </Form>

      {socialData.length === 0 ? (
        <Empty description="No social channels linked" />
      ) : (
        <div className="d-flex flex-column gap-2">
          {socialData.map((item) => {
            const found = SOCIAL_OPTIONS.find((s) => s.value === item.name);
            return (
              <div key={item.id} className="cnr-recent-row" style={{ cursor: "default" }}>
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <span style={{ fontSize: 16, color: "#16284c" }}>{found?.icon}</span>
                  <div className="min-w-0">
                    <div style={{ fontWeight: 700, fontSize: "12.5px", color: "#16284c" }}>
                      {found?.label || item.name}
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-truncate d-block"
                      style={{ fontSize: "11px", color: "#13478a", maxWidth: 230 }}
                    >
                      {item.url}
                    </a>
                  </div>
                </div>
                <Popconfirm
                  title="Remove link?"
                  okText="Remove"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handleRemove(item.id)}
                >
                  <Button size="small" danger icon={<FaTrash size={11} />} />
                </Popconfirm>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
