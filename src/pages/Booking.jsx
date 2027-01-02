import { Button, Tabs } from "antd";
import React from "react";
import { useSearchParams } from "react-router-dom";
import { IoCalendarSharp } from "react-icons/io5";
import { FaBuildingCircleCheck, FaListUl } from "react-icons/fa6";
import { MdOutlineAddCircle } from "react-icons/md";
import Calender from "../components/Bookings/Calender/Calender";
import AllBookingsTab from "../components/Bookings/AllBookingsTab";
import { useDrawerContext } from "../context/DrawerControlContext";
import CheckInDetail from "../components/Bookings/CheckInDetail/CheckInDetail";
import { getProfile } from "../services/Authentication";
import "../components/Bookings/Calender/BookingCalendar.css";

export default function Booking() {
  const { setDrawerData } = useDrawerContext();
  const { profile } = getProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "1";
  const activeTab = rawTab === "3" ? "4" : rawTab;

  const handleCreateBooking = () => {
    setDrawerData({
      title: "Create Booking",
      width: 450,
      type: "CreateBooking",
      isOpen: true,
      room: [],
      date: [],
    });
  };

  return (
    <div className="container-fluid px-3 my-2 cnr-booking-page">
      <Tabs
        className="cnr-compact-tabs cnr-booking-tabs"
        activeKey={activeTab}
        onChange={(key) => {
          const next = new URLSearchParams(searchParams);
          if (key === "1") next.delete("tab");
          else next.set("tab", key);
          setSearchParams(next, { replace: true });
        }}
        tabBarExtraContent={{
          right: profile?.access?.make_booking ? (
            <Button
              size="small"
              type="primary"
              className="cnr-bk-primary-btn"
              onClick={handleCreateBooking}
              icon={<MdOutlineAddCircle size={13} />}
            >
              Make Booking
            </Button>
          ) : null,
        }}
        items={[
          {
            label: "Calendar",
            icon: <IoCalendarSharp size={13} />,
            key: "1",
            children: <Calender />,
          },
          {
            label: "All Bookings",
            icon: <FaListUl size={12} />,
            key: "4",
            children: <AllBookingsTab />,
          },
          profile?.access?.check_in && {
            label: "Check In",
            icon: <FaBuildingCircleCheck size={12} />,
            key: "2",
            children: <CheckInDetail />,
          },
        ].filter(Boolean)}
      />
    </div>
  );
}
