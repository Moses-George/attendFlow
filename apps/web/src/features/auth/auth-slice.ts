import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { AuthUser } from "./auth-types";

type AuthState = {
  user: AuthUser | null;
};

const initialState: AuthState = {
  user: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    sessionReceived(state, action: PayloadAction<AuthUser>) {
      state.user = action.payload;
    },
    sessionCleared(state) {
      state.user = null;
    },
  },
});

export const { sessionCleared, sessionReceived } = authSlice.actions;
export default authSlice.reducer;
