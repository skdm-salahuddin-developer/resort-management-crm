import React from "react";
import { Pagination, Skeleton } from "antd";
import "../../css/cardDesign.css";
import FoodCard from "./FoodCard";
import CategorieCard from "./CategorieCard";
import DataNotFound from "../NotFound/DataNotFound";

export default function CardList({
  mappingData,
  handleUpdate,
  handleRemove,
  type,
  loading,
}) {
  return (
    <div className="d-flex flex-column justify-content-between h-100">
      <div className="foodList h-100">
        {!loading ? (
          mappingData && mappingData.length !== 0 ? (
            <>
              <div className="row">
                {mappingData.map((value, i) => (
                  <>
                    {type === "foodList" && (
                      <FoodCard
                        value={value}
                        i={i}
                        handleRemove={handleRemove}
                      />
                    )}
                    {type === "categList" && (
                      <CategorieCard
                        value={value}
                        i={i}
                        handleRemove={handleRemove}
                        handleUpdate={handleUpdate}
                      />
                    )}
                  </>
                ))}
              </div>
              <div className="paginationButton">
                <Pagination
                  total={mappingData ? mappingData.length : 0}
                  showTotal={(total, range) =>
                    `${range[0]}-${range[1]} of ${total} items`
                  }
                  defaultPageSize={20}
                  defaultCurrent={1}
                />
              </div>
            </>
          ) : (
            <DataNotFound />
          )
        ) : (
          <div className="row">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="col-lg-3 col-md-4 col-sm-6 col-12 mb-4">
                <div className="cardDesign d-flex justify-content-center">
                  <Skeleton.Image active={loading} />
                  <div className="cardBody mx-2">
                    <Skeleton.Input active={loading} />
                    <Skeleton.Button active={loading} className="my-2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
