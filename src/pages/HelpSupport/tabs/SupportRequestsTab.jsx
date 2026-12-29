import React from "react";
import { Button, Empty, Spin, Table, Tag } from "antd";
import { FaPlus, FaSyncAlt } from "react-icons/fa";
import moment from "moment";

export default function SupportRequestsTab({
  tickets,
  loading,
  statusTagColor,
  onRefresh,
  onOpenCreate,
  onSelectTicket,
}) {
  const columns = [
    {
      title: "Ticket ID",
      dataIndex: "ticket_code",
      key: "ticket_code",
      width: 150,
      render: (val) => <strong style={{ color: "#16284c" }}>{val}</strong>,
    },
    {
      title: "Subject",
      key: "subject",
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 600, color: "#16284c" }}>{row.subject}</div>
          <div style={{ fontSize: 11.5, color: "#64748b" }}>{row.category}</div>
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 140,
      render: (st) => (
        <Tag color={statusTagColor(st)} style={{ margin: 0 }}>
          {st}
        </Tag>
      ),
    },
    {
      title: "Last Updated",
      key: "updated_at",
      width: 175,
      render: (_, row) =>
        row.updated_at ? moment(row.updated_at).format("DD MMM YYYY, hh:mm A") : "—",
    },
    {
      title: "Action",
      key: "action",
      width: 110,
      render: (_, row) => (
        <Button size="small" onClick={() => onSelectTicket(row)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="pt-1">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <span style={{ fontSize: 13.5, fontWeight: 600, color: "#16284c" }}>
          Your Tickets ({tickets.length})
        </span>
        <div className="d-flex align-items-center gap-2">
          <Button icon={<FaSyncAlt size={12} />} onClick={onRefresh} />
          <Button
            type="primary"
            icon={<FaPlus size={11} />}
            onClick={onOpenCreate}
            style={{ background: "#16284c", borderColor: "#16284c", fontWeight: 600 }}
          >
            New Ticket
          </Button>
        </div>
      </div>

      <Spin spinning={loading}>
        {tickets.length === 0 ? (
          <div className="py-5">
            <Empty description="No support tickets yet" />
          </div>
        ) : (
          <Table
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={tickets}
            pagination={{ pageSize: 1, showSizeChanger: false, hideOnSinglePage: true }}
            scroll={{ x: "max-content" }}
          />
        )}
      </Spin>
    </div>
  );
}
