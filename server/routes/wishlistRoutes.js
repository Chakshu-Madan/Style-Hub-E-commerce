import express from "express";
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from "../controllers/wishlistController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every wishlist route requires a logged-in user
router.use(protect);

router.route("/").get(getWishlist).post(addToWishlist);
router.route("/:productId").delete(removeFromWishlist);

export default router;
