import asyncHandler from "../utils/asyncHandler.js";
import { getAuditLogs } from "../models/auditLogModel.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";

export const listAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const logs = await getAuditLogs({ limit, offset, search });

  res.json(buildPaginatedResponse({ ...logs, page, limit }));
});
