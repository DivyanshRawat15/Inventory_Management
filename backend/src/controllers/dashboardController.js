import asyncHandler from "../utils/asyncHandler.js";
import pool from "../config/db.js";

const getDateColumn = (filter) => {
  switch (filter) {
    case "today":
      return "DATE(created_at) = CURDATE()";
    case "custom":
      return "DATE(created_at) BETWEEN ? AND ?";
    default:
      return "1=1";
  }
};

const applyInventoryDateFilter = (filter) => {
  switch (filter) {
    case "today":
      return "DATE(i.updated_at) = CURDATE()";
    case "custom":
      return "DATE(i.updated_at) BETWEEN ? AND ?";
    default:
      return "1=1";
  }
};

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const filter = (req.query.filter || "all").trim();
  const startDate = (req.query.startDate || "").trim();
  const endDate = (req.query.endDate || "").trim();

  const dateClause = getDateColumn(filter);
  const inventoryClause = applyInventoryDateFilter(filter);
  const dateValues = filter === "custom" ? [startDate, endDate] : [];
  const inventoryValues = filter === "custom" ? [startDate, endDate] : [];

  if (filter === "custom" && (!startDate || !endDate)) {
    const error = new Error("startDate and endDate are required for custom filter");
    error.statusCode = 400;
    throw error;
  }

  const [[users], [products], [sales], [inventoryValue], [lowStockCount]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total FROM users WHERE ${dateClause}`, dateValues),
    pool.query(`SELECT COUNT(*) AS total FROM products WHERE ${dateClause}`, dateValues),
    pool.query(`SELECT COUNT(*) AS total FROM sales WHERE ${dateClause}`, dateValues),
    pool.query(
      `SELECT COALESCE(ROUND(SUM(i.quantity * p.price), 2), 0) AS total
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       WHERE ${inventoryClause}`,
      inventoryValues
    ),
    pool.query(
      `SELECT COUNT(*) AS total
       FROM inventory i
       JOIN products p ON p.id = i.product_id
       WHERE (${inventoryClause})
       AND i.quantity > 0
       AND i.quantity <= 10`,
      inventoryValues
    ),
  ]);

  res.json({
    filter,
    stats: {
      users: Number(users[0].total || 0),
      products: Number(products[0].total || 0),
      sales: Number(sales[0].total || 0),
      inventoryValue: Number(inventoryValue[0].total || 0),
      lowStockCount: Number(lowStockCount[0].total || 0),
    },
  });
});

export const getSalesGraph = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT s.date AS date, ROUND(SUM(s.quantity * p.price), 2) AS total
     FROM sales s
     JOIN products p ON p.id = s.product_id
     GROUP BY s.date
     ORDER BY s.date ASC`
  );

  res.json(rows);
});

export const getCategoryDistribution = asyncHandler(async (_req, res) => {
  const [rows] = await pool.query(
    `SELECT category, COUNT(*) AS count
     FROM products
     GROUP BY category
     ORDER BY category ASC`
  );

  res.json(rows);
});
