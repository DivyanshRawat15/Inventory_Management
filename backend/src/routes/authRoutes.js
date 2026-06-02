import express from "express";
import {
  forgotPassword,
  login,
  register,
  signup,
  resetPassword,
} from "../controllers/authController.js";
import upload from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.post("/auth/signup", upload.single("image"), signup);
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;
