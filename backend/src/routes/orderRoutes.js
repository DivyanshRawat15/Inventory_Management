import express from "express";
import {
  cancelUserOrder,
  createOrder,
  getUserOrders,
} from "../controllers/orderController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.route("/").get(protect, getUserOrders).post(protect, createOrder);
router.put("/:id", protect, cancelUserOrder);

export default router;
