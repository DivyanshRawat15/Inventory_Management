import express from "express";
import { exportInventory, getInventory, updateInventory } from "../controllers/inventoryController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/export", protect, requireRole("admin"), exportInventory);
router.route("/").get(protect, getInventory).put(protect, requireRole("admin"), updateInventory);

export default router;

// or we can write 
// this :-
// import express from "express";
// import { exportInventory, getInventory, updateInventory } from "../controllers/inventoryController.js";
// import { protect } from "../middlewares/authMiddleware.js";
// import { requireRole } from "../middlewares/roleMiddleware.js";
// import { write } from "pdfkit/js/data";

// const router = express.Router();

// router.get("/export", protect, requireRole("admin"), exportInventory);
// router.get("/",protect, getInventory);
// router.put("/",protect, requireRole("admin"), updateInventory);

// export default router;
