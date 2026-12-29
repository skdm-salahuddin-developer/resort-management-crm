import React from "react";
import { SlOptionsVertical } from "react-icons/sl";
import { RiPencilFill } from "react-icons/ri";
import { FaTrashAlt } from "react-icons/fa";
import { Button, Dropdown } from "antd";
import "../../css/cardDesign.css";

export default function CategorieCard({ value, i, handleRemove, handleUpdate }) {
  return (
    <div key={i} className="col-lg-3 col-md-4 col-sm-6 col-12 mb-4">
      <div className="cardDesignLive">
        <div className="cardData">
          {/* <img src={value.foodImage} /> */}
          <div className="cardBody mx-2">
            <h5>{value.name}</h5>
            <p>{value.description}</p>
          </div>
        </div>
        <div className="buttonData">
          <Dropdown 
          style={{zIndex:"100000"}}
            menu={{
              items: [
                {
                  key: 1,
                  icon: <RiPencilFill style={{ color: "orange" }} />,
                  label: "Update",
                  onClick: () => handleUpdate(value, i),
                },
                {
                  key: 2,
                  icon: <FaTrashAlt style={{ color: "red" }} />,
                  label: "Removed",
                  onClick: () => handleRemove(i, value.id),
                },
              ],
            }}
            trigger={["click"]}
          >
            <Button className="iconButton" style={{color:"green"}}>
              <SlOptionsVertical />
            </Button>
          </Dropdown>
        </div>
      </div>
    </div>
  );
}
