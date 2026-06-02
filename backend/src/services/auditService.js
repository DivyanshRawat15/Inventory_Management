import { createAuditLog } from "../models/auditLogModel.js";

export const logAudit = async (payload) => {
  try {
    await createAuditLog(payload);
  } catch (_error) {
    // Audit failures should not block the primary action.
  }
};
