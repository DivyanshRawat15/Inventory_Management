import pool from "../config/db.js";

export const getCartItemById = async (id, connection = pool) => {
  const [rows] = await connection.query(
    `SELECT c.id, c.user_id, c.product_id, c.quantity, c.created_at, c.updated_at,
            p.name, p.price, p.image,
            COALESCE(i.quantity, p.inventory_quantity, 0) AS stock
     FROM cart c
     JOIN products p ON p.id = c.product_id
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE c.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

export const getCartItemByUserAndProduct = async (userId, productId, connection = pool, { forUpdate = false } = {}) => {
  const suffix = forUpdate ? " FOR UPDATE" : "";
  const [rows] = await connection.query(
    `SELECT id, user_id, product_id, quantity, created_at, updated_at
     FROM cart
     WHERE user_id = ? AND product_id = ?
     LIMIT 1${suffix}`,
    [userId, productId]
  );

  return rows[0] || null;
};

export const getProductStockDetails = async (productId, connection = pool, { forUpdate = false } = {}) => {
  const suffix = forUpdate ? " FOR UPDATE" : "";
  const [rows] = await connection.query(
    `SELECT p.id, p.name, p.price, p.image,
            COALESCE(i.quantity, p.inventory_quantity, 0) AS stock
     FROM products p
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE p.id = ?
     LIMIT 1${suffix}`,
    [productId]
  );

  return rows[0] || null;
};

export const getCartByUserId = async (userId) => {
  const [rows] = await pool.query(
    `SELECT c.id, c.user_id, c.product_id, c.quantity, c.created_at, c.updated_at,
            p.name, p.price, p.image,
            COALESCE(i.quantity, p.inventory_quantity, 0) AS stock
     FROM cart c
     JOIN products p ON p.id = c.product_id
     LEFT JOIN inventory i ON i.product_id = p.id
     WHERE c.user_id = ?
     ORDER BY c.updated_at DESC, c.id DESC`,
    [userId]
  );

  return rows;
};

export const createCartItem = async ({ userId, productId, quantity }, connection = pool) => {
  const [result] = await connection.query(
    "INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)",
    [userId, productId, quantity]
  );

  return getCartItemById(result.insertId, connection);
};

export const updateCartItemQuantity = async (id, quantity, connection = pool) => {
  await connection.query("UPDATE cart SET quantity = ? WHERE id = ?", [quantity, id]);
  return getCartItemById(id, connection);
};

export const deleteCartItemById = async (id, connection = pool) => {
  await connection.query("DELETE FROM cart WHERE id = ?", [id]);
};

export const deleteCartByUserId = async (userId, connection = pool) => {
  await connection.query("DELETE FROM cart WHERE user_id = ?", [userId]);
};
