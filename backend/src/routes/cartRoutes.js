import express from "express";
import {
  addToCart,
  clearUserCart,
  getUserCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cartController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/", protect, addToCart);
router.get("/:user_id", protect, getUserCart);
router.put("/:id", protect, updateCartItem);
router.delete("/user/:user_id", protect, clearUserCart);
router.delete("/:id", protect, removeCartItem);

export default router;
