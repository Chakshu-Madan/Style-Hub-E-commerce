import express from "express";
import { register, login, getMe } from "../controllers/authController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, getMe);

// TEMPORARY: used only to test adminOnly in Postman. We delete it in Phase 5.
router.get("/admin-test", protect, adminOnly, (req, res) => {
  res
    .status(200)
    .json({ success: true, message: `Welcome admin ${req.user.name}` });
});

export default router;
