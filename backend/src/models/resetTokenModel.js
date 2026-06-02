import pool from "../config/db.js";

export const createResetToken = async ({ user_id, token, expires_at }) => {
  await pool.query("DELETE FROM reset_tokens WHERE user_id = ?", [user_id]);
  const [result] = await pool.query(
    "INSERT INTO reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)",
    [user_id, token, expires_at]
  );

  return { id: result.insertId, user_id, token, expires_at };
};

export const findResetToken = async (token) => {
  const [rows] = await pool.query(
    "SELECT * FROM reset_tokens WHERE token = ? LIMIT 1",
    [token]
  );
  return rows[0] || null;
};

export const deleteResetToken = async (token) => {
  await pool.query("DELETE FROM reset_tokens WHERE token = ?", [token]);
};
