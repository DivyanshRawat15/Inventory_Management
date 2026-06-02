import express from "express";
import {
  getCategoryDistribution,
  getDashboardOverview,
  getSalesGraph,
} from "../controllers/dashboardController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/", protect, requireRole("admin"), getDashboardOverview);
router.get("/sales-graph", protect, requireRole("admin"), getSalesGraph);
router.get(
  "/category-distribution",
  protect,
  requireRole("admin"),
  getCategoryDistribution
);

export default router;
