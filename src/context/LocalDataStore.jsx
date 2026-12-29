import React, { createContext, useContext, useState } from "react";

const LocalDataStore = createContext();

export const useLocalDataStore = () => useContext(LocalDataStore);

const LocalDataProvider = ({ children }) => {
  const [foodData, setFoodData] = useState([]);
  const [categData, setCategData] = useState([]);

  const contextValue = {
    foodData,
    setFoodData,
    categData,
    setCategData,
  };

  return (
    <LocalDataStore.Provider value={contextValue}>
      {children}
    </LocalDataStore.Provider>
  );
};

export default LocalDataProvider;
