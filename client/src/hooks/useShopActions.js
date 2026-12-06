import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { addItem } from "../store/slices/cartSlice";
import {
  addWishlistItem,
  removeWishlistItem,
} from "../store/slices/wishlistSlice";

// Shared "add to cart" and "wishlist" actions with the login check built in
export const useShopActions = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);

  // Guests are sent to the login page and brought back afterwards
  const requireLogin = () => {
    if (isAuthenticated) return true;
    navigate("/login", {
      state: { from: location.pathname + location.search },
    });
    return false;
  };

  // Every action returns { ok, message?, loginRequired? } so the caller can show feedback
  const addToCart = async (productId, quantity = 1) => {
    if (!requireLogin()) return { ok: false, loginRequired: true };

    try {
      await dispatch(addItem({ productId, quantity })).unwrap();
      return { ok: true };
    } catch (message) {
      return { ok: false, message };
    }
  };

  const toggleWishlist = async (productId, currentlyInWishlist) => {
    if (!requireLogin()) return { ok: false, loginRequired: true };

    try {
      const action = currentlyInWishlist
        ? removeWishlistItem(productId)
        : addWishlistItem(productId);
      await dispatch(action).unwrap();
      return { ok: true };
    } catch (message) {
      return { ok: false, message };
    }
  };

  return { addToCart, toggleWishlist };
};
