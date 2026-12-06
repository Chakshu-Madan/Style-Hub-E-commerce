import { createSlice } from "@reduxjs/toolkit";

// Read saved login from localStorage. Only trust it if BOTH token and user exist.
const getStoredAuth = () => {
  try {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user"));
    if (token && user) return { token, user };
  } catch {
    // corrupted storage: fall through and clear it below
  }
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  return { token: null, user: null };
};

const stored = getStoredAuth();

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: stored.user,
    token: stored.token,
    isAuthenticated: !!stored.token,
    checking: !!stored.token,
  },
  reducers: {
    login: (state, action) => {
      const { user, token } = action.payload;
      state.user = user;
      state.token = token;
      state.isAuthenticated = true;
      state.checking = false;
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));
    },
    setUser: (state, action) => {
      state.user = action.payload;
      state.checking = false;
      localStorage.setItem("user", JSON.stringify(action.payload));
    },
    finishChecking: (state) => {
      state.checking = false;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.checking = false;
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    },
  },
});

export const { login, setUser, finishChecking, logout } = authSlice.actions;
export default authSlice.reducer;
