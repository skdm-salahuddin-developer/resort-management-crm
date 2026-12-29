import React, { useEffect, useState } from "react";
import { Tag } from "antd";
import moment from "moment";
import PageTitle from "../../components/PageTitle/PageTitle";
import TableComp from "../../components/Table/TableComp";
import { get } from "../../services/ApiRouting";
import { getToken } from "../../services/Authentication";
import ContactIcons from "../../components/Common/ContactIcons";

const columns = [
  {
    title: "Property",
    dataIndex: "account_name",
    key: "account_name",
    width: "18%",
  },
  {
    title: "Guest / Lead",
    dataIndex: "guest",
    key: "guest",
    width: "18%",
  },
  {
    title: "Enquiry Details",
    dataIndex: "message",
    key: "message",
    width: "28%",
  },
  {
    title: "Stay Dates",
    dataIndex: "stay_dates",
    key: "stay_dates",
    width: "13%",
  },
  {
    title: "Received",
    dataIndex: "received_at",
    key: "received_at",
    width: "14%",
  },
  {
    title: "Status",
    dataIndex: "status",
    key: "status",
    width: "9%",
  },
];

export default function Enquiries() {
  const [dataSource, setDataSource] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [searchText, setSearchText] = useState("");
  const { access_token } = getToken();

  const fetchAllEnquiries = async (search = "") => {
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      const url = `/enquiries-list/all${search ? "/" + encodeURIComponent(search) : ""}`;
      const resp = await get(url, header);
      if (resp?.data) {
        setTotal(resp.total || resp.data.length);
        setDataSource(
          resp.data.map((item, idx) => ({
            key: item.id || idx,
            account_name: item.account_name || "Platform Lead",
            guest: (
              <div className="d-flex align-items-center flex-wrap gap-1">
                <span style={{ fontWeight: 600, color: "#16284c" }}>{item.name || "-"}</span>
                <ContactIcons phone={item.number} email={item.email} />
              </div>
            ),
            message: (
              <div>
                {item.subject && <strong>{item.subject}: </strong>}
                <span>{item.message || "-"}</span>
              </div>
            ),
            stay_dates:
              item.check_in || item.check_out
                ? `${item.check_in ? moment(item.check_in).format("DD MMM") : "-"} → ${
                    item.check_out ? moment(item.check_out).format("DD MMM") : "-"
                  }`
                : "-",
            received_at: (
              <span style={{ fontSize: 11.5, color: "#64748b" }}>
                {item.created_at ? moment(item.created_at).format("DD MMM YY, h:mm A") : "—"}
              </span>
            ),
            status: <Tag color={item.status ? "green" : "default"}>{item.status ? "Active" : "Closed"}</Tag>,
          }))
        );
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEnquiries(searchText);
  }, []);

  return (
    <div>
      <PageTitle
        title="All Enquiries"
        icon=""
        buttonText=""
        handleAdd={null}
        isButtonShow={false}
        isShwoButton={false}
        refreshData={() => fetchAllEnquiries(searchText)}
        handleListSearch={(val) => {
          setSearchText(val);
          fetchAllEnquiries(val);
        }}
      />
      <div className="px-3">
        <TableComp
          columns={columns}
          dataSource={dataSource}
          isDragble={false}
          loading={loading}
          total={total}
          page={page}
          limit={limit}
          setPage={setPage}
        />
      </div>
    </div>
  );
}
