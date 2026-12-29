import React, { useEffect, useRef, useState } from "react";
import { getToken } from "../../services/Authentication";
import PageTitle from "../../components/PageTitle/PageTitle";
import TableComp from "../../components/Table/TableComp";
import { Avatar, Button, Popconfirm, Space, message } from "antd";
import { IoLocation } from "react-icons/io5";
import { del, get } from "../../services/ApiRouting";
import { FaEdit, FaTrashAlt } from "react-icons/fa";
import { useDrawerContext } from "../../context/DrawerControlContext";
import moment from "moment";
import { IoIosAddCircle } from "react-icons/io";

export default function Locations() {
  const [dataSource, setDataSource] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchText, setSearchText] = useState("");
  const [total, setTotal] = useState(0);
  const { access_token } = getToken();
  const { drawerData, setDrawerData } = useDrawerContext();
  const wasDrawerOpen = useRef(false);

  const columns = [
    {
      title: "Image",
      dataIndex: "image",
      key: "image",
      render: (text, render) => (
        <Avatar shape="square" size={54} src={text} icon={<IoLocation />} />
      ),
    },
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
    },
    {
      title: "City",
      dataIndex: "city",
      key: "city",
    },
    {
      title: "State",
      dataIndex: "state",
      key: "state",
    },
    {
      title: "Country",
      dataIndex: "country",
      key: "country",
    },
    {
      title: "Created Date",
      dataIndex: "created_at",
      key: "created_at",
      render: (text, val) => moment(text).format("llll"),
    },
    {
      title: "Action",
      dataIndex: "action",
      key: "action",
      render: (_, val) => (
        <Space>
          <Button
            onClick={() => handleUpdate(val)}
            className="bg-warning text-white"
            icon={<FaEdit />}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete this location?"
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(val.id)}
          >
            <Button danger type="primary" icon={<FaTrashAlt />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const fetchFeatures = async (page, limit, search) => {
    try {
      setLoading(true);
      const header = {
        Authorization: "Bearer " + access_token,
      };
      const resp = await get(
        `/location/${page - 1}/${limit}${search !== "" ? "/" + search : ""}`,
        header
      );

      if (resp) {
        setLoading(false);
        setDataSource(resp.data || []);
        setTotal(resp.total ?? (resp.data?.length || 0));
      }
    } catch (error) {
      setLoading(false);
      console.error(error);
    }
  };

  useEffect(() => {
    const dbounce = setTimeout(() => {
      fetchFeatures(page, limit, searchText);
    }, 300);

    return () => clearTimeout(dbounce);
    // eslint-disable-next-line
  }, [page, limit, searchText]);

  useEffect(() => {
    if (wasDrawerOpen.current && !drawerData.isOpen) {
      fetchFeatures(page, limit, searchText);
    }
    wasDrawerOpen.current = drawerData.isOpen;
    // eslint-disable-next-line
  }, [drawerData.isOpen]);

  const handleDelete = async (id) => {
    try {
      setLoading(true);
      const header = { Authorization: "Bearer " + access_token };
      await del(`/location/${id}`, header);
      message.success("Location deleted successfully");
      fetchFeatures(page, limit, searchText);
    } catch (error) {
      setLoading(false);
      console.error(error);
      message.error("Could not delete location");
    }
  };

  const handleListSearch = (val) => {
    setSearchText(val);
  };

  const handleAdd = () => {
    setDrawerData({
      title: "Add Location",
      width: 450,
      type: "AddLocation",
      isOpen: true,
    });
  };

  const handleUpdate = (value) => {
    setDrawerData({
      title: "Update Location",
      width: 450,
      type: "UpdateLocation",
      isOpen: true,
      value:value
    });
  };

  return (
    <div>
      <PageTitle
        buttonText="Add Location"
        isButtonShow={true}
        handleListSearch={handleListSearch}
        handleAdd={handleAdd}
        icon={<IoIosAddCircle />}
        refreshData={() => fetchFeatures(page, limit, searchText)}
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
