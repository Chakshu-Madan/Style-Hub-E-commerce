import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";
import { getErrorMessage } from "../../utils/apiError";

// Each thunk calls the API and returns the cart the SERVER sends back.
// On failure, rejectWithValue passes a readable message to the caller.
export const fetchCart = createAsyncThunk(
  "cart/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/cart");
      return data.cart;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Could not load your cart"));
    }
  },
);

export const addItem = createAsyncThunk(
  "cart/addItem",
  async ({ productId, quantity = 1 }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/cart", { productId, quantity });
      return data.cart;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Could not add to cart"));
    }
  },
);

export const updateItem = createAsyncThunk(
  "cart/updateItem",
  async ({ productId, quantity }, { rejectWithValue }) => {
    try {
      const { data } = await api.put(`/cart/${productId}`, { quantity });
      return data.cart;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Could not update the cart"));
    }
  },
);

export const removeItem = createAsyncThunk(
  "cart/removeItem",
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/cart/${productId}`);
      return data.cart;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Could not remove the item"));
    }
  },
);

export const clearCart = createAsyncThunk(
  "cart/clear",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.delete("/cart");
      return data.cart;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Could not clear the cart"));
    }
  },
);

const initialState = { items: [], subtotal: 0, itemCount: 0, loading: false };

// Copy the server's cart into Redux
const applyCart = (state, action) => {
  state.items = action.payload.items;
  state.subtotal = action.payload.subtotal;
  state.itemCount = action.payload.itemCount;
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    // Used on logout: empty the screen state (the cart stays safe in the database)
    resetCart: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        applyCart(state, action);
        state.loading = false;
      })
      .addCase(fetchCart.rejected, (state) => {
        state.loading = false;
      })
      .addCase(addItem.fulfilled, applyCart)
      .addCase(updateItem.fulfilled, applyCart)
      .addCase(removeItem.fulfilled, applyCart)
      .addCase(clearCart.fulfilled, applyCart);
  },
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
