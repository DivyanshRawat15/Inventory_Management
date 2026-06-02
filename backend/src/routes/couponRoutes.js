import express from "express";
import {
  applyCoupon,
  createCouponEntry,
  getCouponUsageDetails,
  listCoupons,
} from "../controllers/couponController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post("/apply", protect, applyCoupon);
router.get("/", protect, requireRole("admin"), listCoupons);
router.post("/", protect, requireRole("admin"), createCouponEntry);
router.get("/:id/usages", protect, requireRole("admin"), getCouponUsageDetails);

export default router;
