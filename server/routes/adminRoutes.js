import express from "express";
import {
  getAllOrders,
  updateOrderStatus,
  getDashboardStats,
} from "../controllers/adminController.js";
import { getOrderById } from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Everything under /api/admin needs a logged-in ADMIN
router.use(protect, adminOnly);

router.get("/dashboard", getDashboardStats);
router.get("/orders", getAllOrders);
router.get("/orders/:id", getOrderById);
router.patch("/orders/:id/status", updateOrderStatus);

export default router;
