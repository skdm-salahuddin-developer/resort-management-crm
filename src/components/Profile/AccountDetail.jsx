import React, { useEffect, useState } from "react";
import { Avatar, Button, Form, Input, message } from "antd";
import { UserOutlined } from "@ant-design/icons";
import { FaCloudUploadAlt, FaLock } from "react-icons/fa";
import { post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";
import fallbackResortImg from "../../assets/6321602.jpg";

export default function AccountDetail({ liveUser, onSaved }) {
  const [form] = Form.useForm();
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(profile?.image || "");

  useEffect(() => {
    const u = liveUser?.name ? liveUser : profile;
    if (u) {
      form.setFieldsValue({
        name: u.name,
        email: u.email,
        phone: u.phone,
        username: u.username,
        address_one: u.address_one,
        city: u.city,
        state: u.state,
        pincode: u.pincode,
      });
      setAvatarPreview(u.image || "");
    }
  }, [liveUser, profile, form]);

  const handleSubmitForm = async (values) => {
    if (values.password && values.password !== values.confirm_password) {
      message.error("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("id", profile.id);
      fd.append("name", values.name || "");
      fd.append("email", values.email || "");
      fd.append("phone", values.phone || "");
      fd.append("username", values.username || "");
      fd.append("address_one", values.address_one || "");
      fd.append("city", values.city || "");
      fd.append("state", values.state || "");
      fd.append("pincode", values.pincode || "");
      if (values.password?.trim()) {
        fd.append("password", values.password.trim());
      }
      if (avatarFile) {
        fd.append("image", avatarFile);
      }
      fd.append("_method", "put");

      const header = { Authorization: "Bearer " + access_token };
      const resp = await post("/update-user", fd, header);
      if (resp?.status) {
        const updatedProfile = {
          ...profile,
          name: values.name,
          email: values.email,
          phone: values.phone,
          username: values.username,
          address_one: values.address_one,
          city: values.city,
          state: values.state,
          pincode: values.pincode,
          image: resp.data?.image || avatarPreview || profile.image,
        };
        const str = JSON.stringify(updatedProfile);
        if (sessionStorage.getItem("profile")) sessionStorage.setItem("profile", str);
        else localStorage.setItem("profile", str);

        form.setFieldsValue({ password: "", confirm_password: "" });
        setAvatarFile(null);
        message.success("User account updated successfully");
        onSaved?.();
      }
    } catch (error) {
      console.error(error);
      message.error("Could not update account profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Form layout="vertical" form={form} onFinish={handleSubmitForm}>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-4 pb-3 border-bottom" style={{ borderColor: "#f1f5f9" }}>
        <Avatar
          size={64}
          src={avatarPreview || fallbackResortImg}
          icon={<UserOutlined />}
          style={{ background: "#16284c", flexShrink: 0 }}
        />
        <div>
          <div style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
            Personal Account Photo
          </div>
          <div style={{ fontSize: "12px", color: "#64748b", marginBottom: 6 }}>
            JPG, PNG or WebP recommended
          </div>
          <label
            className="cnr-icon-btn mb-0"
            style={{ cursor: "pointer" }}
          >
            <FaCloudUploadAlt size={13} /> Change Avatar
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setAvatarFile(f);
                  setAvatarPreview(URL.createObjectURL(f));
                }
              }}
            />
          </label>
        </div>
      </div>

      <div className="row g-2">
        <div className="col-12 col-md-6">
          <Form.Item label="Full Name" name="name" rules={[{ required: true, message: "Name is required" }]}>
            <Input placeholder="Full Name" />
          </Form.Item>
        </div>
        <div className="col-12 col-md-6">
          <Form.Item label="Login Username" name="username">
            <Input placeholder="Username" />
          </Form.Item>
        </div>
        <div className="col-12 col-md-6">
          <Form.Item label="Email Address" name="email">
            <Input placeholder="Email Address" />
          </Form.Item>
        </div>
        <div className="col-12 col-md-6">
          <Form.Item label="Phone Number" name="phone">
            <Input placeholder="Phone Number" />
          </Form.Item>
        </div>
        <div className="col-12 col-md-6">
          <Form.Item label="Address" name="address_one">
            <Input placeholder="Street / Locality" />
          </Form.Item>
        </div>
        <div className="col-4 col-md-2">
          <Form.Item label="City" name="city">
            <Input placeholder="City" />
          </Form.Item>
        </div>
        <div className="col-4 col-md-2">
          <Form.Item label="State" name="state">
            <Input placeholder="State" />
          </Form.Item>
        </div>
        <div className="col-4 col-md-2">
          <Form.Item label="Pincode" name="pincode">
            <Input placeholder="Pincode" />
          </Form.Item>
        </div>
      </div>

      <div className="mt-2 pt-3 border-top" style={{ borderColor: "#f1f5f9" }}>
        <div className="d-flex align-items-center gap-2 mb-2" style={{ fontSize: "13px", fontWeight: 700, color: "#16284c" }}>
          <FaLock size={12} /> Change Password (optional)
        </div>
        <div className="row g-2">
          <div className="col-12 col-md-6">
            <Form.Item label="New Password" name="password">
              <Input.Password placeholder="Leave blank to keep current password" />
            </Form.Item>
          </div>
          <div className="col-12 col-md-6">
            <Form.Item label="Confirm New Password" name="confirm_password">
              <Input.Password placeholder="Re-enter new password" />
            </Form.Item>
          </div>
        </div>
      </div>

      <div className="d-flex justify-content-end mt-2">
        <Button
          type="primary"
          htmlType="submit"
          loading={loading}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          Save Account Changes
        </Button>
      </div>
    </Form>
  );
}
