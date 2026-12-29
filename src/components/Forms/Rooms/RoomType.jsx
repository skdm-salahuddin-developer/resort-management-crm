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
  message,
} from "antd";
import TextArea from "antd/es/input/TextArea";
import { FaCheck, FaEdit, FaPlus, FaSyncAlt, FaTrash } from "react-icons/fa";
import { del, get, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";

export default function RoomType() {
  const { access_token } = getToken();
  const { profile } = getProfile();
  const [form] = Form.useForm();

  const [data, setData] = useState([]);
  const [priceRules, setPriceRules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [showForm, setShowForm] = useState(false);

  // Category-wise bulk price assignment state
  const [bulkCatId, setBulkCatId] = useState(null);
  const [bulkPriceId, setBulkPriceId] = useState(null);
  const [applyingBulk, setApplyingBulk] = useState(false);

  const fetchCategoriesAndPrices = async (search = searchText) => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const [catResp, priceResp] = await Promise.all([
        get(
          `/room-other-detail/categorie/${profile.account_id}/0/50${
            search.trim() ? "/" + encodeURIComponent(search.trim()) : ""
          }`,
          header
        ),
        get(`/room-other-detail/price/${profile.account_id}/0/50`, header),
      ]);
      setData(Array.isArray(catResp?.data) ? catResp.data : []);
      setPriceRules(Array.isArray(priceResp?.data) ? priceResp.data : []);
    } catch (err) {
      console.error(err);
      message.error("Could not load room categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => fetchCategoriesAndPrices(searchText), 220);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [profile?.account_id, searchText]);

  const handleSubmit = async (values) => {
    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const payload = {
        name: values.name?.trim(),
        description: values.description?.trim() || "",
        type: "categorie",
        account_id: String(profile.account_id),
      };

      if (editingItem) {
        await put(`/room-other-detail/${editingItem.id}`, payload, header);
        message.success("Category updated");
      } else {
        await post("/room-other-detail", payload, header);
        message.success("Category created");
      }
      form.resetFields();
      setEditingItem(null);
      setShowForm(false);
      fetchCategoriesAndPrices(searchText);
    } catch (error) {
      console.error(error);
      message.error(error?.data?.message || "Category name already exists");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      await del(`/room-other-detail-remove/${JSON.stringify([id])}`, {
        Authorization: "Bearer " + access_token,
      });
      message.success("Category removed");
      fetchCategoriesAndPrices(searchText);
    } catch (err) {
      console.error(err);
      message.error("Unable to delete category");
    } finally {
      setLoading(false);
    }
  };

  const handleApplyPriceToCategory = async (catId) => {
    if (!bulkPriceId) {
      message.warning("Select a Price Rule first");
      return;
    }
    try {
      setApplyingBulk(true);
      const resp = await put(
        "/rooms-bulk-update",
        {
          account_id: profile.account_id,
          from_type_id: catId,
          room_villa_price_id: bulkPriceId,
        },
        { Authorization: "Bearer " + access_token }
      );
      message.success(resp?.message || "Category price rule updated");
      setBulkCatId(null);
      setBulkPriceId(null);
      fetchCategoriesAndPrices(searchText);
    } catch (err) {
      console.error(err);
      message.error("Failed to apply category price rule");
    } finally {
      setApplyingBulk(false);
    }
  };

  return (
    <div className="cnr-modern-form">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex gap-2 flex-grow-1">
          <Input
            placeholder="Search categories..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
          />
          <Button icon={<FaSyncAlt size={12} />} onClick={() => fetchCategoriesAndPrices(searchText)} />
        </div>
        <Button
          type="primary"
          icon={<FaPlus size={11} />}
          onClick={() => {
            setEditingItem(null);
            form.resetFields();
            setShowForm(!showForm);
          }}
          style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
        >
          {showForm && !editingItem ? "Hide Form" : "New Category"}
        </Button>
      </div>

      {showForm && (
        <div
          className="p-3 rounded-3 border mb-3"
          style={{ background: "#f8fafc", borderColor: "#dbe2ee" }}
        >
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong style={{ fontSize: 13, color: "#16284c" }}>
              {editingItem ? `Edit Category: ${editingItem.name}` : "Add Room Category"}
            </strong>
            <Button
              size="small"
              type="text"
              onClick={() => {
                setShowForm(false);
                setEditingItem(null);
                form.resetFields();
              }}
            >
              Cancel
            </Button>
          </div>
          <Form layout="vertical" form={form} onFinish={handleSubmit}>
            <Form.Item
              label="Category Name"
              name="name"
              rules={[{ required: true, message: "Enter category title (e.g., Villa, Resort)" }]}
              className="mb-2"
            >
              <Input placeholder="e.g., Villa, Boutique Resort, Heritage Haveli" />
            </Form.Item>
            <Form.Item label="Description" name="description" className="mb-2">
              <TextArea rows={2} placeholder="Short summary shown to staff & website" />
            </Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              loading={saving}
              icon={<FaCheck size={11} />}
              style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
            >
              {editingItem ? "Update Category" : "Create Category"}
            </Button>
          </Form>
        </div>
      )}

      <Spin spinning={loading}>
        {data.length === 0 ? (
          <Empty description="No room categories yet" />
        ) : (
          <div className="d-flex flex-column gap-2">
            {data.map((cat) => (
              <div
                key={cat.id}
                className="p-3 rounded-3 border bg-white"
                style={{ borderColor: "#e2e8f0" }}
              >
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div className="min-w-0">
                    <div className="d-flex align-items-center gap-2">
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: "#16284c" }}>
                        {cat.name}
                      </span>
                      <Tag color="blue" style={{ margin: 0, fontSize: 10.5, fontWeight: 600 }}>
                        {cat.rooms_count || 0} Stays
                      </Tag>
                    </div>
                    {cat.description && (
                      <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                        {cat.description}
                      </div>
                    )}
                  </div>

                  <div className="d-flex align-items-center gap-1 flex-shrink-0">
                    <Button
                      size="small"
                      onClick={() => {
                        setBulkCatId(bulkCatId === cat.id ? null : cat.id);
                        setBulkPriceId(null);
                      }}
                    >
                      Set Rate
                    </Button>
                    <Button
                      size="small"
                      icon={<FaEdit size={11} />}
                      onClick={() => {
                        setEditingItem(cat);
                        form.setFieldsValue({
                          name: cat.name,
                          description: cat.description || "",
                        });
                        setShowForm(true);
                      }}
                    />
                    <Popconfirm
                      title="Remove this category?"
                      description="Rooms under this category may need reassignment."
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(cat.id)}
                    >
                      <Button size="small" danger icon={<FaTrash size={11} />} />
                    </Popconfirm>
                  </div>
                </div>

                {bulkCatId === cat.id && (
                  <div
                    className="mt-2 pt-2 border-top d-flex flex-wrap align-items-center gap-2"
                    style={{ borderColor: "#f1f5f9" }}
                  >
                    <Select
                      placeholder="Select Price Rule for all rooms in category"
                      value={bulkPriceId}
                      onChange={setBulkPriceId}
                      style={{ flex: 1, minWidth: 190 }}
                      options={priceRules.map((pr) => ({
                        value: pr.id,
                        label: `${pr.name} — ₹${Number(pr.price || 0).toLocaleString("en-IN")} / night`,
                      }))}
                    />
                    <Button
                      type="primary"
                      size="small"
                      loading={applyingBulk}
                      onClick={() => handleApplyPriceToCategory(cat.id)}
                      style={{ background: "#1d57a8", borderColor: "#1d57a8" }}
                    >
                      Apply to {cat.name}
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
