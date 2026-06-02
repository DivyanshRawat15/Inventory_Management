import express from "express";
import {
  deleteProfile,
  getProfile,
  updateProfile,
} from "../controllers/profileController.js";
import { protect } from "../middlewares/authMiddleware.js";
import upload from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router
  .route("/")
  .get(protect, getProfile)
  .put(protect, upload.single("image"), updateProfile)
  .delete(protect, deleteProfile);

export default router;
