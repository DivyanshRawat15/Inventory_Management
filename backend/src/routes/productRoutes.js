import express from "express";
import {
  createProduct,
  deleteProduct,
  exportProducts,
  getProduct,
  getProducts,
  importProducts,
  updateProduct,
} from "../controllers/productController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";
import { uploadCsv, uploadImage } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.get("/export", protect, requireRole("admin"), exportProducts);
router.post("/import", protect, requireRole("admin"), uploadCsv.single("file"), importProducts);
router
  .route("/")
  .get(protect, getProducts)
  .post(protect, requireRole("admin"), uploadImage.single("image"), createProduct);
router
  .route("/:id")
  .get(protect, getProduct)
  .put(protect, requireRole("admin"), uploadImage.single("image"), updateProduct)
  .delete(protect, requireRole("admin"), deleteProduct);

export default router;
