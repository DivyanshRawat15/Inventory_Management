import pool from "../config/db.js";

export const findWishlistItem = async (userId, productId) => {
  const [rows] = await pool.query(
    "SELECT id, user_id, product_id, created_at FROM wishlist WHERE user_id = ? AND product_id = ? LIMIT 1",
    [userId, productId]
  );

  return rows[0] || null;
};

export const addWishlistItem = async (userId, productId) => {
  await pool.query(
    "INSERT IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)",
    [userId, productId]
  );

  return findWishlistItem(userId, productId);
};

export const getWishlistByUserId = async (userId) => {
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.price, p.category, p.description, p.image, p.inventory_quantity
     FROM wishlist w
     JOIN products p ON w.product_id = p.id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC`,
    [userId]
  );

  return rows;
};

export const removeWishlistItem = async (userId, productId) => {
  await pool.query("DELETE FROM wishlist WHERE user_id = ? AND product_id = ?", [
    userId,
    productId,
  ]);
};
