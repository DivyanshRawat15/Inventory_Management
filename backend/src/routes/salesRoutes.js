import express from "express";
import { addSale, exportSales, getSalesList } from "../controllers/salesController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/export", protect, requireRole("admin"), exportSales);
router.route("/").get(protect, requireRole("admin"), getSalesList).post(protect, requireRole("admin"), addSale);

export default router;
