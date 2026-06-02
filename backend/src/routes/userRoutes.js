import express from "express";
import { createUser, deleteUser, exportUsers, getUsers, updateUser } from "../controllers/userController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";
import upload from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.get("/export", protect, requireRole("admin"), exportUsers);
router
  .route("/")
  .get(protect, requireRole("admin"), getUsers)
  .post(protect, requireRole("admin"), upload.single("image"), createUser);
router
  .route("/:id")
  .put(protect, requireRole("admin"), updateUser)
  .delete(protect, requireRole("admin"), deleteUser);

export default router;
