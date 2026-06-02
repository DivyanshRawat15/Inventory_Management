import asyncHandler from "../utils/asyncHandler.js";
import pool from "../config/db.js";

export const getNotifications = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT i.id, i.product_id, p.name AS product_name, i.quantity, i.updated_at
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     WHERE i.quantity <= 10
     ORDER BY i.quantity ASC, i.updated_at DESC`
  );

  const notifications = rows.map((item) => ({
    id: `notif-${item.id}`,
    product_id: item.product_id,
    product_name: item.product_name,
    quantity: Number(item.quantity),
    type: Number(item.quantity) === 0 ? "out" : "low",
    message:
      Number(item.quantity) === 0
        ? `${item.product_name} is out of stock`
        : `${item.product_name} is running low (${item.quantity} left)`,
    created_at: item.updated_at,
  }));

  res.json(notifications);
});
