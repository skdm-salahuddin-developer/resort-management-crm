import React, { createContext, useContext, useEffect, useState } from "react";
import StickyDrower from "../components/Drawer/StickyDrower";

const DrawerContext = createContext();

export const useDrawerContext = () => useContext(DrawerContext);

const DrawerProvider = ({ children }) => {
  const [drawerData, setDrawerData] = useState({
    title: "",
    type: "",
    width: 0,
    isOpen: false,
  });

  const closedDrawer = () => setDrawerData((prev) => ({ ...prev, isOpen: false }));

  useEffect(() => {
    if (drawerData.isOpen) {
      document.body.classList.add("cnr-lock-bg-scroll");
      document.documentElement.classList.add("cnr-lock-bg-scroll");
    } else {
      document.body.classList.remove("cnr-lock-bg-scroll");
      document.documentElement.classList.remove("cnr-lock-bg-scroll");
    }
    return () => {
      document.body.classList.remove("cnr-lock-bg-scroll");
      document.documentElement.classList.remove("cnr-lock-bg-scroll");
    };
  }, [drawerData.isOpen]);

  const contextValue = {
    drawerData,
    closedDrawer,
    setDrawerData,
  };

  return (
    <DrawerContext.Provider value={contextValue}>
      {children}
      <StickyDrower />
    </DrawerContext.Provider>
  );
};

export default DrawerProvider;
