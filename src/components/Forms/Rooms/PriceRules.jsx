import React, { useEffect, useState } from "react";
import {
  Button,
  Empty,
  Form,
  Input,
  Popconfirm,
  Select,
  Spin,
  Tag,
  TimePicker,
  message,
} from "antd";
import dayjs from "dayjs";
import {
  FaCheck,
  FaEdit,
  FaPlus,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import { MdWatchLater } from "react-icons/md";
import { del, get, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";

export default function PriceRules() {
  const { access_token } = getToken();
  const { profile } = getProfile();
  const [form] = Form.useForm();

  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingRule, setEditingRule] = useState(null);

  // Quick category assignment state
  const [assignRuleId, setAssignRuleId] = useState(null);
  const [assignCategoryId, setAssignCategoryId] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const fetchPriceAndCategories = async (search = searchText) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const [priceResp, catResp] = await Promise.all([
        get(
          `/room-other-detail/price/${profile.account_id}/0/50${
            search.trim() ? "/" + encodeURIComponent(search.trim()) : ""
          }`,
          header
        ),
        get(`/room-other-detail/categorie/${profile.account_id}/0/50`, header),
      ]);
      setData(Array.isArray(priceResp?.data) ? priceResp.data : []);
      setCategories(Array.isArray(catResp?.data) ? catResp.data : []);
    } catch (error) {
      console.error(error);
      message.error("Could not load price rules");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchPriceAndCategories(searchText), 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [profile?.account_id, searchText]);

  const formatTimeVal = (val, fallback) => {
    if (!val) return fallback;
    if (dayjs.isDayjs(val)) return val.format("HH:mm:ss");
    return String(val);
  };

  const openCreateForm = () => {
    setEditingRule(null);
    form.setFieldsValue({
      name: "",
      price: "15000",
      exctra_adult_price: "2500",
      extra_child_price: "1500",
      check_in_time: dayjs("14:00:00", "HH:mm:ss"),
      check_out_time: dayjs("11:00:00", "HH:mm:ss"),
      surcharge_price: "2000",
      surcharge_hour: "2",
      friday_price: "17250",
      saturday_price: "17250",
      sunday_price: "17250",
      holiday_price: "18750",
      description: "Standard nightly rate with dynamic weekend adjustment",
    });
    setShowForm(true);
  };

  const openEditForm = (rule) => {
    setEditingRule(rule);
    form.setFieldsValue({
      name: rule.name,
      price: rule.price || "0",
      exctra_adult_price: rule.exctra_adult_price || "2500",
      extra_child_price: rule.extra_child_price || "1500",
      check_in_time: rule.check_in_time
        ? dayjs(rule.check_in_time, "HH:mm:ss")
        : dayjs("14:00:00", "HH:mm:ss"),
      check_out_time: rule.check_out_time
        ? dayjs(rule.check_out_time, "HH:mm:ss")
        : dayjs("11:00:00", "HH:mm:ss"),
      surcharge_price: rule.surcharge_price || "2000",
      surcharge_hour: rule.surcharge_hour || "2",
      friday_price: rule.friday_price || rule.price || "0",
      saturday_price: rule.saturday_price || rule.price || "0",
      sunday_price: rule.sunday_price || rule.price || "0",
      holiday_price: rule.holiday_price || rule.price || "0",
      description: rule.description || "",
    });
    setShowForm(true);
  };

  const handleSubmit = async (values) => {
    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const baseNum = Number(values.price || 0);
      const payload = {
        name: values.name?.trim(),
        description: values.description?.trim() || "Dynamic nightly rate plan",
        price: String(baseNum),
        exctra_adult_price: String(values.exctra_adult_price ?? 2500),
        extra_child_price: String(values.extra_child_price ?? 1500),
        check_in_time: formatTimeVal(values.check_in_time, "14:00:00"),
        check_out_time: formatTimeVal(values.check_out_time, "11:00:00"),
        surcharge_hour: String(values.surcharge_hour ?? 2),
        surcharge_price: String(values.surcharge_price ?? 2000),
        friday_price: String(values.friday_price || Math.round(baseNum * 1.15)),
        saturday_price: String(values.saturday_price || Math.round(baseNum * 1.15)),
        sunday_price: String(values.sunday_price || Math.round(baseNum * 1.15)),
        holiday_price: String(values.holiday_price || Math.round(baseNum * 1.25)),
        type: "price",
        account_id: String(profile.account_id),
      };

      if (editingRule) {
        await put(`/room-other-detail/${editingRule.id}`, payload, header);
        message.success("Price rule updated across linked rooms");
      } else {
        await post("/room-other-detail", payload, header);
        message.success("Price rule created");
      }

      form.resetFields();
      setEditingRule(null);
      setShowForm(false);
      fetchPriceAndCategories(searchText);
    } catch (error) {
      console.error(error);
      message.error(error?.data?.message || "Could not save price rule");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (id) => {
    try {
      setLoading(true);
      await del(`/room-other-detail-remove/${JSON.stringify([id])}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Price rule removed");
      fetchPriceAndCategories(searchText);
    } catch {
      message.error("Could not remove price rule");
    } finally {
      setLoading(false);
    }
  };

  const handleAssignToCategory = async (priceRuleId) => {
    if (!assignCategoryId) {
      message.warning("Choose a category first");
      return;
    }
    try {
      setAssigning(true);
      const resp = await put(
        "/rooms-bulk-update",
        {
          account_id: profile.account_id,
          from_type_id: assignCategoryId,
          room_villa_price_id: priceRuleId,
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success(resp?.message || "Applied price rule to category");
      setAssignRuleId(null);
      setAssignCategoryId(null);
      fetchPriceAndCategories(searchText);
    } catch {
      message.error("Failed to assign price rule");
    } finally {
      setAssigning(false);
    }
  };

  const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;

  return (
    <div className="cnr-modern-form">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex gap-2 flex-grow-1">
          <Input
            placeholder="Search price rules..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
          <Button icon={<FaSyncAlt size={12} />} onClick={() => fetchPriceAndCategories(searchText)} />
        </div>
        <Button
          type="primary"
          icon={<FaPlus size={11} />}
          onClick={() => (showForm && !editingRule ? setShowForm(false) : openCreateForm())}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          {showForm && !editingRule ? "Hide Form" : "New Price Rule"}
        </Button>
      </div>

      {showForm && (
        <div
          className="p-3 rounded-3 border mb-3"
          style={{ background: "#f8fafc", borderColor: "#dbe2ee" }}
        >
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong style={{ fontSize: 13, color: "#16284c" }}>
              {editingRule ? `Edit Rule: ${editingRule.name}` : "Create Nightly & Weekend Rate Plan"}
            </strong>
            <Button
              size="small"
              type="text"
              onClick={() => {
                setShowForm(false);
                setEditingRule(null);
              }}
            >
              Cancel
            </Button>
          </div>

          <Form layout="vertical" form={form} onFinish={handleSubmit}>
            <div className="row g-2">
              <div className="col-12 col-sm-7">
                <Form.Item
                  label="Rule Title"
                  name="name"
                  rules={[{ required: true, message: "Enter rule name" }]}
                  className="mb-2"
                >
                  <Input placeholder="e.g., Villa • ₹16,500" />
                </Form.Item>
              </div>
              <div className="col-12 col-sm-5">
                <Form.Item
                  label="Standard Nightly ₹"
                  name="price"
                  rules={[{ required: true, message: "Required" }]}
                  className="mb-2"
                >
                  <Input
                    type="number"
                    min={0}
                    onChange={(e) => {
                      const v = Number(e.target.value || 0);
                      if (!editingRule && v > 0) {
                        form.setFieldsValue({
                          friday_price: String(Math.round(v * 1.15)),
                          saturday_price: String(Math.round(v * 1.15)),
                          sunday_price: String(Math.round(v * 1.15)),
                          holiday_price: String(Math.round(v * 1.25)),
                        });
                      }
                    }}
                  />
                </Form.Item>
              </div>

              <div className="col-6">
                <Form.Item label="Extra Adult ₹" name="exctra_adult_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>
              <div className="col-6">
                <Form.Item label="Extra Child ₹" name="extra_child_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>

              <div className="col-6">
                <Form.Item label="Check-in Time" name="check_in_time" className="mb-2">
                  <TimePicker use12Hours format="hh:mm a" className="w-100" />
                </Form.Item>
              </div>
              <div className="col-6">
                <Form.Item label="Check-out Time" name="check_out_time" className="mb-2">
                  <TimePicker use12Hours format="hh:mm a" className="w-100" />
                </Form.Item>
              </div>

              <div className="col-3">
                <Form.Item label="Fri ₹" name="friday_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>
              <div className="col-3">
                <Form.Item label="Sat ₹" name="saturday_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>
              <div className="col-3">
                <Form.Item label="Sun ₹" name="sunday_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>
              <div className="col-3">
                <Form.Item label="Holiday ₹" name="holiday_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>

              <div className="col-6">
                <Form.Item label="Overtime Charge ₹" name="surcharge_price" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>
              <div className="col-6">
                <Form.Item label="Grace Hours" name="surcharge_hour" className="mb-2">
                  <Input type="number" min={0} />
                </Form.Item>
              </div>
            </div>

            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
              block
              icon={<FaCheck size={11} />}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              {editingRule ? "Save Price Rule" : "Create Price Rule"}
            </Button>
          </Form>
        </div>
      )}

      <Spin spinning={loading}>
        {data.length === 0 ? (
          <Empty description="No price rules configured yet" />
        ) : (
          <div className="d-flex flex-column gap-2">
            {data.map((rule) => (
              <div
                key={rule.id}
                className="p-3 rounded-3 border bg-white"
                style={{ borderColor: "#e2e8f0" }}
              >
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div className="min-w-0">
                    <div className="d-flex align-items-center flex-wrap gap-2">
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
                        {rule.name}
                      </span>
                      <Tag color="green" style={{ margin: 0, fontWeight: 700, fontSize: 11 }}>
                        {formatINR(rule.price)} / night
                      </Tag>
                      <Tag color="blue" style={{ margin: 0, fontSize: 10.5 }}>
                        {rule.rooms_count || 0} Linked
                      </Tag>
                    </div>
                    <div className="d-flex flex-wrap gap-3 mt-1" style={{ fontSize: 11.5, color: "#64748b" }}>
                      <span>Fri–Sun: <strong style={{ color: "#1e293b" }}>{formatINR(rule.friday_price || rule.price)}</strong></span>
                      <span>Holiday: <strong style={{ color: "#1e293b" }}>{formatINR(rule.holiday_price || rule.price)}</strong></span>
                      <span>Extra Adult: <strong style={{ color: "#1e293b" }}>{formatINR(rule.exctra_adult_price)}</strong></span>
                      <span>
                        <MdWatchLater className="me-1" />
                        {rule.check_in_time?.slice(0, 5)} – {rule.check_out_time?.slice(0, 5)}
                      </span>
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <Button
                      size="small"
                      onClick={() => {
                        setAssignRuleId(assignRuleId === rule.id ? null : rule.id);
                        setAssignCategoryId(null);
                      }}
                    >
                      Apply to Cat
                    </Button>
                    <Button size="small" icon={<FaEdit size={11} />} onClick={() => openEditForm(rule)} />
                    <Popconfirm
                      title="Delete this price rule?"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteRule(rule.id)}
                    >
                      <Button size="small" danger icon={<FaTrash size={11} />} />
                    </Popconfirm>
                  </div>
                </div>

                {assignRuleId === rule.id && (
                  <div
                    className="mt-2 pt-2 border-top d-flex flex-wrap align-items-center gap-2"
                    style={{ borderColor: "#f1f5f9" }}
                  >
                    <Select
                      placeholder="Select Category to apply this rate plan"
                      value={assignCategoryId}
                      onChange={setAssignCategoryId}
                      style={{ flex: 1, minWidth: 190 }}
                      options={categories.map((c) => ({
                        value: c.id,
                        label: `${c.name} (${c.rooms_count || 0} stays)`,
                      }))}
                    />
                    <Button
                      type="primary"
                      size="small"
                      loading={assigning}
                      onClick={() => handleAssignToCategory(rule.id)}
                      style={{ background: "#1d57a8", borderColor: "#1d57a8" }}
                    >
                      Set Rate
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Spin>
    </div>
  );
}
