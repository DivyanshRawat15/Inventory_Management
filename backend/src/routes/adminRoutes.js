import express from "express";
import { getAdminOrders, updateAdminOrder } from "../controllers/orderController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/orders", protect, requireRole("admin"), getAdminOrders);
router.put("/orders/:id", protect, requireRole("admin"), updateAdminOrder);

export default router;
