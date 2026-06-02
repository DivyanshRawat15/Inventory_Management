import pool from "../config/db.js";

export const getInventory = async ({
  page,
  limit,
  offset,
  search = "",
  lowStock = "",
  threshold = 10,
}) => {
  const conditions = [];
  const values = [];

  if (search) {
    conditions.push("p.name LIKE ?");
    values.push(`%${search}%`);
  }

  if (lowStock === "true") {
    conditions.push("i.quantity < ?");
    values.push(threshold);
  }

  if (lowStock === "false") {
    conditions.push("i.quantity >= ?");
    values.push(threshold);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT i.id, i.product_id, i.quantity, p.name, p.category, p.price, p.inventory_quantity
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     ${whereClause}
     ORDER BY p.name ASC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};

export const getInventoryByProductId = async (productId) => {
  const [rows] = await pool.query(
    "SELECT id, product_id, quantity FROM inventory WHERE product_id = ? LIMIT 1",
    [productId]
  );
  return rows[0] || null;
};

export const updateInventoryQuantity = async (productId, quantity) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO inventory (product_id, quantity)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
      [productId, quantity]
    );
    await connection.query("UPDATE products SET inventory_quantity = ? WHERE id = ?", [
      quantity,
      productId,
    ]);

    await connection.commit();

    return getInventoryByProductId(productId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getInventoryForExport = async () => {
  const [rows] = await pool.query(
    `SELECT p.name AS product, i.quantity
     FROM inventory i
     JOIN products p ON p.id = i.product_id
     ORDER BY p.name ASC`
  );
  return rows;
};
