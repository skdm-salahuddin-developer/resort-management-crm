import { Button, DatePicker, Form, Input, Select, message } from "antd";
import moment from "moment";
import React, { useEffect, useState } from "react";
import { BiSolidDiscount } from "react-icons/bi";
import { post } from "../../../services/ApiRouting";
import { PiCurrencyInrBold } from "react-icons/pi";
import { useDrawerContext } from "../../../context/DrawerControlContext";
import { getProfile, getToken } from "../../../services/Authentication";

const { RangePicker } = DatePicker;

export default function EditDiscount() {
  const [form] = Form.useForm();
  const [isSelected, setIsSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [isCouponCodeShow, setIsCouponCodeShow] = useState(false);

  const { drawerData, closedDrawer } = useDrawerContext();
  const { access_token } = getToken();
  const { profile } = getProfile();

  const generateCoupon = () => {
    const characters =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let couponCode = "";
    const length = 8; // Change the length as needed

    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * characters.length);
      couponCode += characters[randomIndex];
    }

    form.setFieldsValue({
      coupon_code: couponCode,
    });
  };

  useEffect(() => {
    if (!drawerData?.value) return;
    form.setFieldsValue({
      id: drawerData.value.id,
      name: drawerData.value.name,
      coupon_code: drawerData.value.coupon_code,
      type: drawerData.value.type,
      amount_rate_type:
        drawerData.value.amount_rate_type === "amount"
          ? "flat"
          : drawerData.value.amount_rate_type,
      amount_rate: drawerData.value.amount_rate,
      min_subtotal: drawerData.value.min_subtotal ?? 0,
      min_nights: drawerData.value.min_nights ?? 1,
      description: drawerData.value.description || "",
      time: [
        drawerData.value.start_at ? moment(drawerData.value.start_at) : moment(),
        drawerData.value.end_at ? moment(drawerData.value.end_at) : moment().add(1, "year"),
      ],
      active_status: drawerData.value.active_status,
    });
    setIsCouponCodeShow(drawerData.value.type === "coupon");
    setIsSelected(drawerData.value.type);
    // eslint-disable-next-line
  }, [drawerData]);

  const handleUpdateDiscount = async (values) => {
    try {
      setLoading(true);
      const formData = new FormData();

      for (const key in values) {
        if (Object.hasOwnProperty.call(values, key)) {
          const value = values[key];
          if (value === undefined || value === null) continue;
          if (key === "time") {
            formData.append(
              "start_at",
              moment(new Date(value[0])).format("YYYY-MM-DD HH:mm:ss")
            );
            formData.append(
              "end_at",
              moment(new Date(value[1])).format("YYYY-MM-DD HH:mm:ss")
            );
          } else {
            formData.append(
              key,
              key === "coupon_code" ? String(value).toUpperCase().trim() : value
            );
          }
        }
      }

      if (profile?.account_id) {
        formData.append("account_id", profile.account_id);
      }
      formData.append("_method", "put");

      const header = { Authorization: "Bearer " + access_token };
      const resp = await post("/discount-detail", formData, header);

      if (resp) {
        setLoading(false);
        message.success("Discount updated successfully");
        closedDrawer();
      }
    } catch (error) {
      setLoading(false);
      message.error("Could not update discount");
      console.error(error);
    }
  };

  return (
    <div>
      <Form
        layout="vertical"
        form={form}
        // ref={formRef}
        onFinish={handleUpdateDiscount}
      >
        <div className="row">
          <div className="col-12 d-none">
            <Form.Item label="Enter Name" name="id">
              <Input placeholder="id" className="formInput" />
            </Form.Item>
          </div>
          <div className="col-12">
            <Form.Item
              label="Enter Name"
              name="name"
              rules={[
                {
                  required: true,
                  message: "Discount name is required !",
                },
              ]}
            >
              <Input placeholder="name" className="formInput" />
            </Form.Item>
          </div>
          {isCouponCodeShow && (
            <div className="col-12">
              <div className="row">
                <div className="col-4">
                  <Form.Item label=" ">
                    <Button
                      disabled={isSelected !== "coupon"}
                      type="primary"
                      style={{
                        background: "rgb(0,0,0)",
                        color: "#fff",
                        height: "40px",
                      }}
                      icon={<BiSolidDiscount />}
                      onClick={generateCoupon}
                    >
                      Generate
                    </Button>
                  </Form.Item>
                </div>
                <div className="col-8">
                  <Form.Item label="Coupon Code" name="coupon_code">
                    <Input
                      className="formInput"
                      placeholder="e.g. WELCOME1500"
                      style={{ textTransform: "uppercase" }}
                    />
                  </Form.Item>
                </div>
              </div>
            </div>
          )}
          <div className="col-12">
            <div className="row">
              <div className="col-4">
                <Form.Item
                  label="Select"
                  name="amount_rate_type"
                  rules={[
                    {
                      required: true,
                      message: "Amount type is required !",
                    },
                  ]}
                >
                  <Select
                    placeholder="Discount type"
                    options={[
                      {
                        label: (
                          <>
                            <PiCurrencyInrBold /> Flat ₹
                          </>
                        ),
                        value: "flat",
                      },
                      {
                        label: "% Percent",
                        value: "percent",
                      },
                    ]}
                  />
                </Form.Item>
              </div>
              <div className="col-8">
                <Form.Item label="Enter Amount / Rate" name="amount_rate">
                  <Input
                    className="formInput"
                    placeholder="Amount / Rate"
                    rules={[
                      {
                        required: true,
                        message: "Amount / Rate is required !",
                      },
                    ]}
                  />
                </Form.Item>
              </div>
            </div>
          </div>
          <div className="col-12">
            <Form.Item
              label="Discount Time Period"
              name="time"
              rules={[
                {
                  required: true,
                  message: "Time period is required ?",
                },
              ]}
            >
              <RangePicker
                allowClear
                use12Hours
                style={{ width: "100%" }}
                showTime
                className="formInput"
              />
            </Form.Item>
          </div>
          <div className="col-12">
            <Form.Item
              label="Select Discount Status"
              name="active_status"
              rules={[{ required: true }]}
            >
              <Select
                style={{ width: "100%" }}
                placeholder="Select Status"
                options={[
                  { label: "Active", value: "active" },
                  { label: "Pending", value: "pending" },
                  { label: "Closed", value: "closed" },
                ]}
              />
            </Form.Item>
          </div>
          <div className="col-6">
            <Form.Item label="Min Subtotal (₹)" name="min_subtotal">
              <Input type="number" min={0} className="formInput" placeholder="0" />
            </Form.Item>
          </div>
          <div className="col-6">
            <Form.Item label="Min Nights" name="min_nights">
              <Input type="number" min={1} className="formInput" placeholder="1" />
            </Form.Item>
          </div>
          <div className="col-12">
            <Form.Item label="Offer Description" name="description">
              <Input className="formInput" placeholder="Shown on Check-N-Rest offers & checkout" />
            </Form.Item>
          </div>
          <div className="col-12">
            <Form.Item>
              <Button
                loading={loading}
                htmlType="submit"
                className="uploadButton"
              >
                Update Discount
              </Button>
            </Form.Item>
          </div>
        </div>
      </Form>
    </div>
  );
}
