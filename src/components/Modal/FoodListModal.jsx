import { Button, Input, Tooltip } from "antd";
import React from "react";
import { del } from "../../services/ApiRouting";
import "../../css/menu.css";
import { MdFoodBank } from "react-icons/md";
import {
  AppBar,
  Dialog,
  IconButton,
  Slide,
  Toolbar,
  Typography,
} from "@mui/material";
import { IoMdCloseCircleOutline } from "react-icons/io";
import { FiSearch } from "react-icons/fi";
import CardList from "../CardList/CardList";
import { useDrawerContext } from "../../context/DrawerControlContext";
import AddFoodModal from "./FoodModalaComponent/AddFoodModal";
import UpdateFoodModa from "./FoodModalaComponent/UpdateFoodModa";
import { getToken } from "../../services/Authentication";

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

export default function FoodListModal({ categoryName, id, foodList }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [foodData, setFoodData] = useState(foodList);
  const [loading, setLoading] = useState(false);
  const { setDrawerData } = useDrawerContext();
  const {access_token} = getToken();

  const showModal = () => {
    setIsModalOpen(true);
  };

  const handleCancel = () => {
    setIsModalOpen(false);
  };

  const handleUpdate = (updateData, index) => {
    setDrawerData({
      title: "Update Food",
      width: 400,
      type: "foodUpdate",
      isOpen: true,
      data: updateData,
      index: index,
    });
  };

  const handleRemove = async (index, id) => {
    try {
      
      setLoading(true);

      const header = {
        Authorization: "Bearer " + access_token,
      };

      const result = await del(`/food-and-categ-list/${id}`, header);
      if (result) {
        setLoading(false);
        const updatedFoodData = foodData.filter((_, i) => i !== index);
        setFoodData(updatedFoodData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };


  return (
    <div>
      <Tooltip title="Foods List" placement="bottom">
        <Button
          className="iconButtonAction success"
          style={{ fontSize: "1.3rem" }}
          onClick={showModal}
        >
          <MdFoodBank />
        </Button>
      </Tooltip>
      {/* <Modal
        centered
        title=""
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        footer={[]}
        width=""
      >
        <div className="row py-3" style={{ minHeight: "60vh" }}>
          <div className="col-md-3">
            <SearchFood
              setSearchData={setSearchData}
              loading={loading}
              foodList={foodList}
              handleDragStart={handleDragStart}
            />
          </div>
          <div className="col-md-6">
            <UpdateFoodDetail
              updateFood={updateFood}
              handleUpdate={handleUpdate}
              setUpdateFood={setUpdateFood}
              handleDropCombo={handleDropCombo}
              handleDragOver={handleDragOver}
            />
            <FoodDiscountFooder />
          </div>
          <div className="col-md-3">
            <FoodAddList
              handleDrop={handleDrop}
              handleDragOver={handleDragOver}
              selectedFoodList={selectedFoodList}
              updateFood={updateFood}
              setUpdateFood={setUpdateFood}
            />
          </div>
        </div>
      </Modal> */}

      <Dialog
        fullScreen
        open={isModalOpen}
        onClose={handleCancel}
        TransitionComponent={Transition}
      >
        <AppBar sx={{ position: "relative", background: "#000" }}>
          <Toolbar>
            <IconButton
              edge="start"
              color="inherit"
              onClick={handleCancel}
              aria-label="close"
            >
              <IoMdCloseCircleOutline />
            </IconButton>
            <Typography
              sx={{ ml: 2, flex: 1, textTransform: "capitalize" }}
              variant="h6"
              component="div"
            >
              {categoryName} Food List
              <Input
                type="search"
                style={{ maxWidth: 300, marginLeft: 20 }}
                placeholder="Search Food"
                prefix={<FiSearch />}
              />
            </Typography>

            <AddFoodModal
              id={id}
              foodData={foodData}
              setFoodData={setFoodData}
            />
          </Toolbar>
        </AppBar>
        <div className="m-4">
          <CardList
            handleRemove={handleRemove}
            loading={loading}
            mappingData={foodData && foodData.length > 0 ? foodData : null}
            type="foodList"
          />
        </div>
      </Dialog>
    </div>
  );
}
