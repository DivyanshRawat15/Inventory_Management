import pool from "../config/db.js";

export const createAuditLog = async ({
  user_id = null,
  action,
  entity,
  entity_id = null,
  details = "",
}) => {
  await pool.query(
    `INSERT INTO audit_logs (user_id, action, entity, entity_id, details)
     VALUES (?, ?, ?, ?, ?)`,
    [user_id, action, entity, entity_id, details || null]
  );
};

export const getAuditLogs = async ({ limit, offset, search = "" }) => {
  const conditions = [];
  const values = [];

  if (search) {
    conditions.push(
      "(u.name LIKE ? OR u.email LIKE ? OR a.action LIKE ? OR a.entity LIKE ? OR COALESCE(a.details, '') LIKE ?)"
    );
    values.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT a.id, a.user_id, a.action, a.entity, a.entity_id, a.details, a.created_at,
            u.name AS user_name, u.email AS user_email
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     ${whereClause}
     ORDER BY a.created_at DESC, a.id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.user_id
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};
