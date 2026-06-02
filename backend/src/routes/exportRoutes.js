import express from "express";
import { exportResource } from "../controllers/exportController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/:resource", protect, requireRole("admin"), exportResource);

export default router;
