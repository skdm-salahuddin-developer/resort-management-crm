import { Button, Drawer } from "antd";
import React from "react";
import { useDrawerContext } from "../../context/DrawerControlContext";
import AddCategory from "../Forms/MenuCategoryForm/AddCategory";
import UpdateCategory from "../Forms/MenuCategoryForm/UpdateCategory";
import PriceRules from "../Forms/Rooms/PriceRules";
import RoomType from "../Forms/Rooms/RoomType";
import RoomTabbedDrawer from "../Forms/Rooms/RoomTabbedDrawer";
import Aminities from "../Forms/Rooms/Aminities";
import AddDiscount from "../Forms/DiscountForm/AddDiscount";
import EditDiscount from "../Forms/DiscountForm/EditDiscount";
import CreateBooking from "../Forms/BookingForm/CreateBooking";
import AddBranch from "../Forms/Branches/AddBranch";
import CheckoutForm from "../Forms/BookingForm/CheckoutForm";
import BookingDetail from "../Forms/BookingForm/BookingDetail";
import RoomDetail from "../Forms/Rooms/RoomDetail";
import EditBooking from "../Forms/BookingForm/EditBooking";
import CheckOut from "../Forms/BookingForm/CheckOut";
import CheckIn from "../Forms/BookingForm/CheckIn";
import CancelRoom from "../Forms/BookingForm/CancelRoom";
import AccountAddForm from "../Forms/Account/AccountAddForm";
import AddFeatures from "../Forms/Features/AddFeatures";
import UpdateFeatures from "../Forms/Features/UpdateFeatures";
import AccountUpdateForm from "../Forms/Account/AccountUpdateForm";
import AddLocation from "../Forms/Location/AddLocation";
import UpdateLocation from "../Forms/Location/UpdateLocation";

export default function StickyDrower() {
  const { drawerData, closedDrawer } = useDrawerContext();

  const isRoomStudioDrawer =
    drawerData.type === "AddRoom" || drawerData.type === "UpdateRoom";

  return (
    <Drawer
      className={`cnr-crm-drawer ${isRoomStudioDrawer ? "cnr-room-drawer cnr-modern-form" : ""}`}
      destroyOnClose
      zIndex={1000000}
      width={isRoomStudioDrawer ? drawerData.width || "76%" : drawerData.width}
      title={drawerData.title}
      placement="right"
      maskClosable={!isRoomStudioDrawer && !drawerData.lockClose}
      keyboard={!isRoomStudioDrawer && !drawerData.lockClose}
      onClose={closedDrawer}
      open={drawerData.isOpen}
      extra={
        isRoomStudioDrawer ? (
          <Button size="small" onClick={closedDrawer}>
            Cancel
          </Button>
        ) : null
      }
    >
      {drawerData.type === "categAdd" && <AddCategory />}
      {drawerData.type === "categUpdate" && <UpdateCategory />}
      {drawerData.type === "PriceRules" && <PriceRules />}
      {drawerData.type === "RoomType" && <RoomType />}
      {drawerData.type === "AddRoom" && (
        <RoomTabbedDrawer
          key={`room-add-${drawerData.value?.presetParentId || "new"}`}
          initialRoom={drawerData.value || null}
        />
      )}
      {drawerData.type === "UpdateRoom" && (
        <RoomTabbedDrawer
          key={`room-edit-${drawerData.value?.id || "0"}`}
          initialRoom={drawerData.value || null}
        />
      )}
      {drawerData.type === "aminities" && <Aminities />}
      {drawerData.type === "AddDiscount" && <AddDiscount />}
      {drawerData.type === "EditDiscount" && <EditDiscount />}
      {drawerData.type === "CreateBooking" && <CreateBooking />}
      {drawerData.type === "AddBranches" && <AddBranch />}
      {drawerData.type === "ChekoutRoom" && <CheckoutForm />}
      {drawerData.type === "BookingDetail" && <BookingDetail />}
      {drawerData.type === "RoomDetail" && <RoomDetail />}
      {drawerData.type === "CheckIn" && <CheckIn />}
      {drawerData.type === "CheckOut" && <CheckOut />}
      {drawerData.type === "EditBooking" && <EditBooking />}
      {drawerData.type === "CancelRoom" && <CancelRoom />}
      {drawerData.type === "AddAccount" && <AccountAddForm />}
      {drawerData.type === "UpdateAccount" && <AccountUpdateForm />}
      {drawerData.type === "AddFeature" && <AddFeatures />}
      {drawerData.type === "UpdateFeatures" && <UpdateFeatures />}
      {drawerData.type === "AddLocation" && <AddLocation />}
      {drawerData.type === "UpdateLocation" && <UpdateLocation />}
    </Drawer>
  );
}
