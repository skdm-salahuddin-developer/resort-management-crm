import React, { useEffect, useState } from "react";
import { Button, Checkbox, Form, Input, Select, message } from "antd";
import { FaKey } from "react-icons/fa";
import { post } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";

export default function PaymentDetail({ liveAccount, onSaved }) {
  const [form] = Form.useForm();
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [advancePayment, setAdvancePayment] = useState(false);
  const [paymentType, setPaymentType] = useState("own");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const acc = liveAccount?.payment_id ? liveAccount : profile?.account;
    if (acc) {
      form.setFieldsValue({
        advnc_pay: acc.advnc_pay || "30",
        tax_payment: acc.tax_payment || "12",
        pg_type: acc.pg_type || "INR",
        pg_category: acc.pg_category === "rayzorpay" ? "razorpay" : acc.pg_category || "razorpay",
        pg_key: acc.pg_key || "",
      });
      setPaymentType(acc.pg_type || "own");
      setAdvancePayment(Number(acc.is_advnc_pay_active) === 1);
    }
  }, [liveAccount, profile?.account, form]);

  const handleSubmit = async (value) => {
    const paymentId = liveAccount?.payment_id || profile?.account?.payment_id;
    if (!paymentId) {
      message.warning("Payment record ID not available");
      return;
    }

    try {
      setLoading(true);
      const fd = new FormData();
      fd.append("id", paymentId);
      fd.append("advnc_pay", value.advnc_pay || "30");
      fd.append("is_advnc_pay_active", advancePayment ? 1 : 0);
      fd.append("tax_payment", value.tax_payment || "12");
      fd.append("pg_type", value.pg_type || "INR");
      fd.append("pg_category", value.pg_category || "razorpay");
      fd.append("pg_key", value.pg_key || "");
      fd.append("_method", "put");

      const header = { Authorization: "Bearer " + access_token };
      await post("/update-payment", fd, header);
      message.success("Payment & tax settings updated");
      onSaved?.();
    } catch (error) {
      console.error(error);
      message.error("Could not update payment settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="p-3"
      style={{ border: "1px solid #e7ebf2", borderRadius: "10px", background: "#fafbfd" }}
    >
      <div className="mb-3 pb-2 border-bottom" style={{ borderColor: "#e7ebf2" }}>
        <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
          Payment Gateway, Advance Deposit & Taxes
        </h6>
      </div>

      <Form layout="vertical" form={form} onFinish={handleSubmit}>
        <div className="row g-2 align-items-end">
          <div className="col-12 col-sm-6 col-md-3">
            <Form.Item label="Advance Deposit (%)" name="advnc_pay" className="mb-2">
              <Select
                disabled={!advancePayment}
                options={[
                  { label: "10%", value: "10" },
                  { label: "30%", value: "30" },
                  { label: "50%", value: "50" },
                  { label: "70%", value: "70" },
                ]}
              />
            </Form.Item>
          </div>
          <div className="col-12 col-sm-6 col-md-2">
            <Form.Item label="GST / Tax (%)" name="tax_payment" className="mb-2">
              <Input suffix="%" placeholder="12" />
            </Form.Item>
          </div>
          <div className="col-12 col-sm-6 col-md-2">
            <Form.Item label="Gateway Mode" name="pg_type" className="mb-2">
              <Select
                onChange={setPaymentType}
                options={[
                  { label: "Platform (INR)", value: "INR" },
                  { label: "Own Gateway", value: "own" },
                ]}
              />
            </Form.Item>
          </div>
          <div className="col-12 col-sm-6 col-md-2">
            <Form.Item label="Provider" name="pg_category" className="mb-2">
              <Select
                options={[
                  { label: "Razorpay", value: "razorpay" },
                  { label: "Cashfree", value: "cashfree" },
                  { label: "CCAvenue", value: "cc-avenue" },
                  { label: "Paytm", value: "paytm" },
                ]}
              />
            </Form.Item>
          </div>
          <div className="col-12 col-md-3">
            <Form.Item label="Merchant Key" name="pg_key" className="mb-2">
              <Input
                prefix={<FaKey size={11} style={{ color: "#64748b" }} />}
                disabled={paymentType === "application"}
                placeholder="rzp_live_..."
              />
            </Form.Item>
          </div>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2">
          <Checkbox
            checked={advancePayment}
            onChange={(e) => setAdvancePayment(e.target.checked)}
          >
            Require Advance Booking Deposit
          </Checkbox>

          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            Save Payment Settings
          </Button>
        </div>
      </Form>
    </div>
  );
}
