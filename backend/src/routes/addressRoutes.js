import express from "express";
import {
  createUserAddress,
  deleteUserAddress,
  listUserAddresses,
  updateUserAddress,
} from "../controllers/addressController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createUserAddress);
router.get("/:user_id", protect, listUserAddresses);
router.put("/:id", protect, updateUserAddress);
router.delete("/:id", protect, deleteUserAddress);

export default router;
