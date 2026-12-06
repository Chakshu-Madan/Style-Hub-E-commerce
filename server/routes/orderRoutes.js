import express from "express";
import {
  getCheckoutSummary,
  createOrder,
  getMyOrders,
  getOrderById,
  cancelMyOrder,
} from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every order route requires a logged-in user
router.use(protect);

router.post("/", createOrder);

// Fixed paths must be declared BEFORE "/:id", or "my-orders" would be read as an id
router.get("/summary", getCheckoutSummary);
router.get("/my-orders", getMyOrders);

router.get("/:id", getOrderById);
router.patch("/:id/cancel", cancelMyOrder);

export default router;
