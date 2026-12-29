import React, { useState } from "react";
import { Button, InputNumber, Modal, Table, message } from "antd";
import { put } from "../../../../services/ApiRouting";
import { getToken } from "../../../../services/Authentication";

export default function VendorCommissionModal({
  open,
  vendors = [],
  onClose,
  onUpdated,
}) {
  const { access_token } = getToken();
  const [drafts, setDrafts] = useState({});
  const [busyId, setBusyId] = useState(null);

  const handleSave = async (vendor) => {
    const val =
      drafts[vendor.id] !== undefined
        ? Number(drafts[vendor.id])
        : Number(vendor.commission_percent ?? 15);
    if (Number.isNaN(val) || val < 0 || val > 50) {
      message.warning("Commission must be between 0% and 50%");
      return;
    }
    try {
      setBusyId(vendor.id);
      await put(
        `/admin/settlements/vendor-commission/${vendor.id}`,
        { commission_percent: val },
        { Authorization: "Bearer " + access_token }
      );
      message.success(`${vendor.account_name} set to ${val}%`);
      onUpdated?.();
    } catch {
      message.error("Could not update commission rate");
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      title: "Vendor",
      dataIndex: "account_name",
      key: "account_name",
      render: (val, row) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: 12.5, color: "#16284c" }}>{val}</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            {row.account_category} · {row.city}
          </div>
        </div>
      ),
    },
    {
      title: "Commission % (Pre-GST)",
      key: "pct",
      width: 170,
      render: (_, row) => (
        <InputNumber
          size="small"
          min={0}
          max={50}
          step={0.5}
          addonAfter="%"
          value={
            drafts[row.id] !== undefined
              ? drafts[row.id]
              : Number(row.commission_percent ?? 15)
          }
          onChange={(val) =>
            setDrafts((prev) => ({ ...prev, [row.id]: val ?? 0 }))
          }
          style={{ width: 130 }}
        />
      ),
    },
    {
      title: "Save",
      key: "save",
      width: 90,
      align: "right",
      render: (_, row) => (
        <Button
          size="small"
          type="primary"
          loading={busyId === row.id}
          onClick={() => handleSave(row)}
          style={{ background: "#16284c", borderColor: "#16284c" }}
        >
          Save
        </Button>
      ),
    },
  ];

  return (
    <Modal
      open={open}
      centered
      width={580}
      title="Vendor Commission Rates (% on Pre-GST Amount)"
      onCancel={onClose}
      footer={
        <Button onClick={onClose}>Close</Button>
      }
    >
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 12 }}>
        Default Indian OTA rate is 15%. Updating a vendor recalculates all pending/unsettled bookings.
      </div>
      <Table
        rowKey="id"
        size="small"
        columns={columns}
        dataSource={vendors}
        pagination={false}
        scroll={{ y: 360 }}
      />
    </Modal>
  );
}
