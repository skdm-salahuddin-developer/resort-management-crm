import React, { useEffect, useState } from "react";
import SubHeader from "./SubHeader";
import BookingList from "./BookingList";
import dayjs from "dayjs";
import moment from "moment";
import { message } from "antd";
import { useDrawerContext } from "../../../context/DrawerControlContext";
import { getProfile, getToken } from "../../../services/Authentication";
import { get } from "../../../services/ApiRouting";

export default function Calender() {
  const [searchText, setSearchText] = useState("");
  const [data, setData] = useState([]);
  const [availabilityRows, setAvailabilityRows] = useState([]);
  const { access_token } = getToken();
  const [dateRange, setDateRange] = useState([
    dayjs(),
    dayjs().add(20, "days"),
  ]);
  const { profile } = getProfile();
  const { setDrawerData } = useDrawerContext();

  const handleCreateBooking = (date, room = null) => {
    const selectedDate = new Date(date);
    const nextDate = new Date(selectedDate);
    nextDate.setDate(selectedDate.getDate() + 1);

    setDrawerData({
      title: room ? `Create Booking — ${room.room_villa_name}` : "Create Booking",
      width: 450,
      type: "CreateBooking",
      isOpen: true,
      room: room ? [room] : [],
      date: date ? [dayjs(selectedDate), dayjs(nextDate)] : [],
    });
  };

  const fetchData = async () => {
    try {
      const header = { Authorization: "Bearer " + access_token };
      const res = await get(
        `/booked-rooms/${moment(new Date(dateRange[0])).format("YYYY-MM-DD")}/${moment(
          new Date(dateRange[1])
        ).format("YYYY-MM-DD")}/${profile.account_id}`,
        header
      );
      if (res) {
        setData(res.data || []);
        setAvailabilityRows(res.availability || []);
      }
    } catch (error) {
      console.error(error);
      message.error("No data found");
    }
  };

  useEffect(() => {
    const renderTime = setTimeout(() => {
      fetchData();
    }, 350);
    return () => clearTimeout(renderTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateRange]);

  return (
    <div>
      <BookingList
        dateRange={dateRange}
        setDateRange={setDateRange}
        searchText={searchText}
        setSearchText={setSearchText}
        data={data}
        availabilityRows={availabilityRows}
        fetchData={fetchData}
        handleCreateBooking={handleCreateBooking}
        legendBar={<SubHeader bookings={data} />}
      />
    </div>
  );
}
