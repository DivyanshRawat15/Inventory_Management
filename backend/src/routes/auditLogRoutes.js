import express from "express";
import { listAuditLogs } from "../controllers/auditLogController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.get("/", protect, requireRole("admin"), listAuditLogs);

export default router;
