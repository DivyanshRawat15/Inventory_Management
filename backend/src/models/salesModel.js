import pool from "../config/db.js";

export const createSale = async ({ product_id, quantity, date }) => {
  const [result] = await pool.query(
    "INSERT INTO sales (product_id, quantity, date) VALUES (?, ?, ?)",
    [product_id, quantity, date]
  );

  return { id: result.insertId, product_id, quantity, date };
};

export const getSales = async ({
  page,
  limit,
  offset,
  search = "",
  startDate = "",
  endDate = "",
}) => {
  const conditions = [];
  const values = [];

  if (search) {
    conditions.push("(p.name LIKE ? OR CAST(s.date AS CHAR) LIKE ?)");
    values.push(`%${search}%`, `%${search}%`);
  }

  if (startDate) {
    conditions.push("s.date >= ?");
    values.push(startDate);
  }

  if (endDate) {
    conditions.push("s.date <= ?");
    values.push(endDate);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT s.id, s.product_id, s.quantity, s.date, p.name AS product_name
     FROM sales s
     JOIN products p ON p.id = s.product_id
     ${whereClause}
     ORDER BY s.date DESC, s.id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sales s
     JOIN products p ON p.id = s.product_id
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};

export const getSalesByProduct = async (productId) => {
  const [rows] = await pool.query(
    "SELECT id, product_id, quantity, date FROM sales WHERE product_id = ? ORDER BY date DESC",
    [productId]
  );
  return rows;
};

export const getSalesForExport = async () => {
  const [rows] = await pool.query(
    `SELECT p.name AS product, s.quantity, s.date
     FROM sales s
     JOIN products p ON p.id = s.product_id
     ORDER BY s.date DESC, s.id DESC`
  );
  return rows;
};
