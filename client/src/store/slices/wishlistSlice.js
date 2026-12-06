import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../services/api";
import { getErrorMessage } from "../../utils/apiError";

export const fetchWishlist = createAsyncThunk(
  "wishlist/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/wishlist");
      return data.products;
    } catch (err) {
      return rejectWithValue(
        getErrorMessage(err, "Could not load your wishlist"),
      );
    }
  },
);

export const addWishlistItem = createAsyncThunk(
  "wishlist/add",
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/wishlist", { productId });
      return data.products;
    } catch (err) {
      return rejectWithValue(
        getErrorMessage(err, "Could not update your wishlist"),
      );
    }
  },
);

export const removeWishlistItem = createAsyncThunk(
  "wishlist/remove",
  async (productId, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/wishlist/${productId}`);
      return data.products;
    } catch (err) {
      return rejectWithValue(
        getErrorMessage(err, "Could not update your wishlist"),
      );
    }
  },
);

const initialState = { products: [], loading: false };

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    resetWishlist: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.products = action.payload;
        state.loading = false;
      })
      .addCase(fetchWishlist.rejected, (state) => {
        state.loading = false;
      })
      .addCase(addWishlistItem.fulfilled, (state, action) => {
        state.products = action.payload;
      })
      .addCase(removeWishlistItem.fulfilled, (state, action) => {
        state.products = action.payload;
      });
  },
});

export const { resetWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
