import React, { useEffect, useState } from "react";
import { Button, Form, Input, Select, message } from "antd";
import { getProfile, getToken } from "../../services/Authentication";
import { post } from "../../services/ApiRouting";

const { TextArea } = Input;

const PARTNER_TYPES = [
  "Hospitality Group",
  "Villa Operator",
  "Resort Chain",
  "Boutique Hotelier",
  "Heritage Collection",
  "Room Management",
  "Resort",
];

const VENDOR_ALLOWED_FIELDS = [
  "account_name",
  "legal_name",
  "gstin",
  "pan",
  "account_category",
  "account_phone",
  "account_email",
  "account_description",
  "address_one",
  "address_two",
  "city",
  "state",
  "pincode",
];

export default function ProfileDetail({ liveAccount, onSaved }) {
  const [form] = Form.useForm();
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const acc = liveAccount?.account_name ? liveAccount : profile?.account;
    if (acc) {
      const initial = {};
      VENDOR_ALLOWED_FIELDS.forEach((f) => {
        if (acc[f] !== undefined) initial[f] = acc[f];
      });
      form.setFieldsValue(initial);
    }
  }, [liveAccount, profile?.account, form]);

  const handleSubmitForm = async (values) => {
    try {
      setLoading(true);
      const fd = new FormData();
      VENDOR_ALLOWED_FIELDS.forEach((k) => {
        if (values[k] !== undefined && values[k] !== null) {
          const val = k === "gstin" || k === "pan"
            ? String(values[k]).trim().toUpperCase()
            : String(values[k]);
          fd.append(k, val);
        }
      });
      fd.append("id", profile.account_id);
      fd.append("_method", "put");

      const header = { Authorization: "Bearer " + access_token };
      const resp = await post("/account", fd, header);
      if (resp) {
        message.success("Vendor business details updated");
        onSaved?.();
      }
    } catch (error) {
      console.error(error);
      message.error("Could not update vendor business details");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="p-3 h-100"
      style={{ border: "1px solid #e7ebf2", borderRadius: "10px", background: "#fafbfd" }}
    >
      <div className="mb-3 pb-2 border-bottom" style={{ borderColor: "#e7ebf2" }}>
        <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
          Vendor & Business Organization Details
        </h6>
      </div>

      <Form autoComplete="off" layout="vertical" onFinish={handleSubmitForm} form={form}>
        <div className="row g-2">
          <div className="col-12 col-md-7">
            <Form.Item
              label="Business / Organization Name"
              name="account_name"
              rules={[{ required: true, message: "Business name is required" }]}
            >
              <Input placeholder="e.g., Grand Resort Hospitality" />
            </Form.Item>
          </div>
          <div className="col-12 col-md-5">
            <Form.Item label="Partner Type" name="account_category">
              <Select
                options={PARTNER_TYPES.map((t) => ({ label: t, value: t }))}
              />
            </Form.Item>
          </div>

          <div className="col-12 col-md-5">
            <Form.Item label="Legal Business Name (For Tax Invoice)" name="legal_name">
              <Input placeholder="e.g., Seaside Hospitality Pvt. Ltd." />
            </Form.Item>
          </div>
          <div className="col-6 col-md-4">
            <Form.Item label="GSTIN" name="gstin">
              <Input
                placeholder="e.g., 27AABCU9603R1ZM"
                maxLength={20}
                style={{ textTransform: "uppercase" }}
              />
            </Form.Item>
          </div>
          <div className="col-6 col-md-3">
            <Form.Item label="PAN (Optional)" name="pan">
              <Input
                placeholder="e.g., AABCU9603R"
                maxLength={15}
                style={{ textTransform: "uppercase" }}
              />
            </Form.Item>
          </div>

          <div className="col-12 col-md-6">
            <Form.Item label="Primary Support Phone" name="account_phone">
              <Input placeholder="+91 98765 43210" />
            </Form.Item>
          </div>
          <div className="col-12 col-md-6">
            <Form.Item label="Business Contact Email" name="account_email">
              <Input placeholder="partner@company.in" />
            </Form.Item>
          </div>

          <div className="col-12">
            <Form.Item label="Organization Bio / Operations Note" name="account_description">
              <TextArea
                rows={3}
                placeholder="Brief details about your hospitality group or partner operations..."
                maxLength={600}
                showCount
              />
            </Form.Item>
          </div>

          <div className="col-12 col-md-6">
            <Form.Item label="Registered Office Address" name="address_one">
              <Input placeholder="Building, Street / Road" />
            </Form.Item>
          </div>
          <div className="col-12 col-md-6">
            <Form.Item label="Locality / Area" name="address_two">
              <Input placeholder="Area / Landmark" />
            </Form.Item>
          </div>

          <div className="col-4">
            <Form.Item label="HQ City" name="city">
              <Input placeholder="City" />
            </Form.Item>
          </div>
          <div className="col-4">
            <Form.Item label="State" name="state">
              <Input placeholder="State" />
            </Form.Item>
          </div>
          <div className="col-4">
            <Form.Item label="Pincode" name="pincode">
              <Input placeholder="Pincode" />
            </Form.Item>
          </div>
        </div>

        <div className="d-flex justify-content-end mt-1">
          <Button
            type="primary"
            loading={loading}
            htmlType="submit"
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save Business Details
          </Button>
        </div>
      </Form>
    </div>
  );
}
