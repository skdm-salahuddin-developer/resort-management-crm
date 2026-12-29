import React from "react";
// import { RiPencilFill } from "react-icons/ri";
import { Avatar } from "antd";
import { IoMdImages } from "react-icons/io";
import "../../css/cardDesign.css";
import UpdateFoodModa from "../Modal/FoodModalaComponent/UpdateFoodModa";
import ViewFoodModal from "../Modal/FoodModalaComponent/ViewFoodModal";

export default function FoodCard({ value, i }) {
  return (
    <div key={i} className="col-lg-3 col-md-4 col-sm-6 col-12 mb-4">
      <div className="cardDesignLive h-100">
        <div className="cardData">
          <Avatar
            src={value.image}
            icon={<IoMdImages style={{ fontSize: "1.8rem" }} />}
            alt={value.name}
            style={{
              minWidth: "50px",
              minHeight: "50px",
              borderRadius: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          />
          <div className="cardBody mx-2">
            <h6>{value.name}</h6>
            <p>{value.description}</p>
          </div>
        </div>
        <div className="buttonData">
          <UpdateFoodModa value={value} />
          {/* <ViewFoodModal value={value} /> */}
        </div>
      </div>
    </div>
  );
}
