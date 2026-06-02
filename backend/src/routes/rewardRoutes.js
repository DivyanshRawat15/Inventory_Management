import express from "express";
import {
  applyRewards,
  getBalance,
  getHistory,
  getSettings,
  putSettings,
} from "../controllers/rewardController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/settings", protect, requireRole("admin"), getSettings);
router.put("/settings", protect, requireRole("admin"), putSettings);
router.get("/balance", protect, getBalance);
router.get("/history", protect, getHistory);
router.post("/apply", protect, applyRewards);

export default router;
