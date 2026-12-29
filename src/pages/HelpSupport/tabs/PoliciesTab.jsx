import React, { useCallback, useEffect, useState } from "react";
import { Button, Spin, message } from "antd";
import { FaSave } from "react-icons/fa";
import { get, post, put } from "../../../services/ApiRouting";
import { getProfile, getToken } from "../../../services/Authentication";
import RichTextEditor from "../components/RichTextEditor";

const POLICY_TYPES = [
  { key: "cancellation", type: "Cancellation Policy", label: "Cancellation Policy" },
  { key: "terms", type: "Terms & Conditions", label: "Terms & Conditions" },
];

const isCancelRow = (row) =>
  String(row?.type || row?.title || "").toLowerCase().includes("cancel");

const buildHtmlFromRows = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  if (rows.length === 1) return String(rows[0].description || "");
  return `<ul>${rows
    .map((r) => {
      const desc = String(r.description || "").trim();
      const title = String(r.title || "").trim();
      return title ? `<li><strong>${title}:</strong> ${desc}</li>` : `<li>${desc}</li>`;
    })
    .join("")}</ul>`;
};

export default function PoliciesTab() {
  const { profile } = getProfile();
  const { access_token } = getToken();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeKey, setActiveKey] = useState("cancellation");

  const [cancelRecordId, setCancelRecordId] = useState(null);
  const [termsRecordId, setTermsRecordId] = useState(null);
  const [cancelHtml, setCancelHtml] = useState("");
  const [termsHtml, setTermsHtml] = useState("");

  const fetchPolicies = useCallback(async () => {
    if (!profile?.account_id) return;
    try {
      setLoading(true);
      const resp = await get(`/website-content/${profile.account_id}`, {
        Authorization: "Bearer " + access_token,
      });
      const rows = Array.isArray(resp?.data) ? resp.data : [];
      const cancelRows = rows.filter(isCancelRow);
      const termsRows = rows.filter((r) => !isCancelRow(r));

      setCancelRecordId(cancelRows[0]?.id || null);
      setTermsRecordId(termsRows[0]?.id || null);
      setCancelHtml(buildHtmlFromRows(cancelRows));
      setTermsHtml(buildHtmlFromRows(termsRows));
    } catch {
      message.error("Could not load policies");
    } finally {
      setLoading(false);
    }
  }, [profile?.account_id, access_token]);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  const currentType = activeKey === "cancellation" ? "Cancellation Policy" : "Terms & Conditions";
  const currentValue = activeKey === "cancellation" ? cancelHtml : termsHtml;
  const currentRecordId = activeKey === "cancellation" ? cancelRecordId : termsRecordId;

  const handleChange = (html) => {
    if (activeKey === "cancellation") {
      setCancelHtml(html);
    } else {
      setTermsHtml(html);
    }
  };

  const handleSave = async () => {
    const cleaned = String(currentValue || "").trim();
    const plainCheck = cleaned.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
    if (!plainCheck) {
      message.warning(`Please enter content for ${currentType}`);
      return;
    }
    try {
      setSaving(true);
      const header = { Authorization: "Bearer " + access_token };
      const payload = {
        type: currentType,
        title: currentType,
        description: cleaned,
      };
      if (currentRecordId) {
        await put(`/website-content/${currentRecordId}`, payload, header);
      } else {
        const resp = await post(
          "/website-content",
          { ...payload, account_id: profile.account_id },
          header
        );
        const createdId = resp?.data?.id || null;
        if (activeKey === "cancellation") setCancelRecordId(createdId);
        else setTermsRecordId(createdId);
      }
      message.success(`${currentType} saved`);
    } catch {
      message.error(`Could not save ${currentType}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-1">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex flex-wrap gap-2">
          {POLICY_TYPES.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`cnr-filter-pill ${activeKey === item.key ? "active" : ""}`}
              onClick={() => setActiveKey(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <Button
          type="primary"
          size="small"
          loading={saving}
          icon={<FaSave size={11} />}
          onClick={handleSave}
          style={{
            background: "#16284c",
            borderColor: "#16284c",
            fontWeight: 600,
            height: 32,
            paddingInline: 14,
          }}
        >
          Save {currentType}
        </Button>
      </div>

      <Spin spinning={loading}>
        <RichTextEditor
          key={activeKey}
          value={currentValue}
          onChange={handleChange}
          placeholder={`Write ${currentType.toLowerCase()} details shown to guests...`}
        />
      </Spin>
    </div>
  );
}
