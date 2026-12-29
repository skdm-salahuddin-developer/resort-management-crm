import { createSlice } from "@reduxjs/toolkit";
import { getToken } from "../services/Authentication";

const { access_token } = getToken();

const initialState = {
  token: access_token || null,
};

export const authSlice = createSlice({
  name: "auth_token",
  initialState,
  reducers: {
    setUserToken: (state, action) => {
      state.token = action.payload.token;
    },
    unSetUserToken: (state, action) => {
      state.token = action.payload.token;
    },
  },
});

// Action creators are generated for each case reducer function
export const { setUserToken, unSetUserToken } = authSlice.actions;

export default authSlice.reducer;
