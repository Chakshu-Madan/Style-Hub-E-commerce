import express from "express";
import {
  getAddresses,
  createAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../controllers/addressController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Every address route requires a logged-in user
router.use(protect);

router.route("/").get(getAddresses).post(createAddress);
router.patch("/:id/default", setDefaultAddress);
router.route("/:id").put(updateAddress).delete(deleteAddress);

export default router;
