import express from "express";
import { getNotifications } from "../controllers/notificationController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/", protect, requireRole("admin"), getNotifications);

export default router;
