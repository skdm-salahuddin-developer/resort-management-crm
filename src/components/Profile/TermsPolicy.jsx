import React, { useEffect, useState } from "react";
import { Button, Empty, Input, Modal, Popconfirm, Select, Spin, Tag, message } from "antd";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { del, get, post, put } from "../../services/ApiRouting";
import { getProfile, getToken } from "../../services/Authentication";

const { TextArea } = Input;

const POLICY_TYPES = [
  "Check-In Policy",
  "Cancellation Policy",
  "House Rules",
  "Pet & Family Policy",
  "Dining & Event Terms",
];

export default function TermsPolicy() {
  const { profile } = getProfile();
  const { access_token } = getToken();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formState, setFormState] = useState({
    type: "Check-In Policy",
    title: "",
    description: "",
  });

  const fetchPolicies = async () => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const resp = await get(`/website-content/${profile.account_id}`, header);
      setPolicies(resp?.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicies();
    // eslint-disable-next-line
  }, [profile?.account_id]);

  const handleSave = async () => {
    if (!formState.title.trim() || !formState.description.trim()) {
      message.warning("Title and policy details are required");
      return;
    }
    try {
      const header = { Authorization: "Bearer " + access_token };
      if (editing) {
        await put(`/website-content/${editing.id}`, formState, header);
        message.success("Policy updated");
      } else {
        await post(
          "/website-content",
          { ...formState, account_id: profile.account_id },
          header
        );
        message.success("Policy added");
      }
      setModalOpen(false);
      fetchPolicies();
    } catch (error) {
      message.error("Could not save policy");
    }
  };

  const handleDelete = async (id) => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      await del(`/website-content/${id}`, header);
      message.success("Policy removed");
      fetchPolicies();
    } catch (error) {
      message.error("Could not remove policy");
    }
  };

  return (
    <div
      className="p-3 h-100"
      style={{ border: "1px solid #e7ebf2", borderRadius: "10px", background: "#fafbfd" }}
    >
      <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom" style={{ borderColor: "#e7ebf2" }}>
        <h6 className="m-0" style={{ fontWeight: 700, color: "#16284c", fontSize: "14px" }}>
          Terms, Cancellation & House Policies
        </h6>
        <Button
          size="small"
          type="primary"
          icon={<FaPlus size={10} />}
          onClick={() => {
            setEditing(null);
            setFormState({ type: "Check-In Policy", title: "", description: "" });
            setModalOpen(true);
          }}
          style={{ background: "#16284c", borderColor: "#16284c" }}
        >
          Add Policy
        </Button>
      </div>

      <Spin spinning={loading}>
        {policies.length === 0 ? (
          <Empty description="No policies configured yet" />
        ) : (
          <div className="d-flex flex-column gap-2">
            {policies.map((p) => (
              <div key={p.id} className="cnr-recent-row" style={{ cursor: "default" }}>
                <div className="min-w-0">
                  <Tag color="blue" style={{ margin: "0 0 4px", fontSize: "10px", fontWeight: 600 }}>
                    {p.type}
                  </Tag>
                  <div style={{ fontWeight: 700, fontSize: "13px", color: "#16284c" }}>{p.title}</div>
                  <div style={{ fontSize: "12px", color: "#475569", marginTop: 2 }}>{p.description}</div>
                </div>
                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                  <Button
                    size="small"
                    icon={<FaEdit size={11} />}
                    onClick={() => {
                      setEditing(p);
                      setFormState({ type: p.type, title: p.title, description: p.description });
                      setModalOpen(true);
                    }}
                  />
                  <Popconfirm
                    title="Delete policy?"
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDelete(p.id)}
                  >
                    <Button size="small" danger icon={<FaTrash size={11} />} />
                  </Popconfirm>
                </div>
              </div>
            ))}
          </div>
        )}
      </Spin>

      <Modal
        open={modalOpen}
        title={editing ? "Edit Policy" : "Add Room Policy"}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        okText="Save Policy"
        okButtonProps={{ style: { background: "#16284c", borderColor: "#16284c" } }}
      >
        <div className="d-flex flex-column gap-3 py-2">
          <div>
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Policy Category</label>
            <Select
              value={formState.type}
              onChange={(val) => setFormState({ ...formState, type: val })}
              style={{ width: "100%" }}
              options={POLICY_TYPES.map((t) => ({ label: t, value: t }))}
            />
          </div>
          <div>
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Policy Heading *</label>
            <Input
              value={formState.title}
              onChange={(e) => setFormState({ ...formState, title: e.target.value })}
              placeholder="e.g., Standard Check-In & Identification"
            />
          </div>
          <div>
            <label className="form-label mb-1" style={{ fontSize: "12px", fontWeight: 600 }}>Details *</label>
            <TextArea
              rows={3}
              value={formState.description}
              onChange={(e) => setFormState({ ...formState, description: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
