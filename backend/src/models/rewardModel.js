import pool from "../config/db.js";

const mapSettings = (row) =>
  row
    ? {
        ...row,
        is_enabled: Boolean(row.is_enabled),
      }
    : null;

export const getRewardSettings = async (connection = pool) => {
  const [rows] = await connection.query(
    `SELECT id, points_per_amount, amount_per_points, redeem_points, redeem_value,
            expiry_days, is_enabled, updated_at
     FROM reward_settings
     ORDER BY id ASC
     LIMIT 1`
  );

  return mapSettings(rows[0] || null);
};

export const createDefaultRewardSettings = async (connection = pool) => {
  const [result] = await connection.query(
    `INSERT INTO reward_settings (
      points_per_amount, amount_per_points, redeem_points, redeem_value, expiry_days, is_enabled
    ) VALUES (1, 10, 100, 50, 30, TRUE)`
  );

  const [rows] = await connection.query(
    `SELECT id, points_per_amount, amount_per_points, redeem_points, redeem_value,
            expiry_days, is_enabled, updated_at
     FROM reward_settings
     WHERE id = ?
     LIMIT 1`,
    [result.insertId]
  );

  return mapSettings(rows[0] || null);
};

export const updateRewardSettingsById = async (id, payload, connection = pool) => {
  await connection.query(
    `UPDATE reward_settings
     SET points_per_amount = ?, amount_per_points = ?, redeem_points = ?, redeem_value = ?,
         expiry_days = ?, is_enabled = ?
     WHERE id = ?`,
    [
      payload.points_per_amount,
      payload.amount_per_points,
      payload.redeem_points,
      payload.redeem_value,
      payload.expiry_days,
      Boolean(payload.is_enabled),
      id,
    ]
  );

  const [rows] = await connection.query(
    `SELECT id, points_per_amount, amount_per_points, redeem_points, redeem_value,
            expiry_days, is_enabled, updated_at
     FROM reward_settings
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return mapSettings(rows[0] || null);
};

export const getRewardBalanceByUserId = async (userId, connection = pool, { forUpdate = false } = {}) => {
  const suffix = forUpdate ? " FOR UPDATE" : "";
  const [rows] = await connection.query(
    `SELECT id, user_id, points, updated_at
     FROM reward_points
     WHERE user_id = ?
     LIMIT 1${suffix}`,
    [userId]
  );

  return rows[0] || null;
};

export const createRewardBalance = async (userId, connection = pool) => {
  await connection.query("INSERT INTO reward_points (user_id, points) VALUES (?, 0)", [userId]);
  return getRewardBalanceByUserId(userId, connection);
};

export const updateRewardBalancePoints = async (userId, points, connection = pool) => {
  await connection.query("UPDATE reward_points SET points = ? WHERE user_id = ?", [points, userId]);
  return getRewardBalanceByUserId(userId, connection);
};

export const createRewardTransaction = async (
  { user_id, type, points, remaining_points = 0, order_id = null, expiry_date = null },
  connection = pool
) => {
  await connection.query(
    `INSERT INTO reward_transactions (
      user_id, type, points, remaining_points, order_id, expiry_date
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [user_id, type, points, remaining_points, order_id, expiry_date]
  );
};

export const getRewardTransactionsByUserId = async (userId, connection = pool) => {
  const [rows] = await connection.query(
    `SELECT rt.id, rt.user_id, rt.type, rt.points, rt.remaining_points, rt.order_id, rt.expiry_date,
            rt.created_at, o.order_number
     FROM reward_transactions rt
     LEFT JOIN orders o ON o.id = rt.order_id
     WHERE rt.user_id = ?
     ORDER BY rt.created_at DESC, rt.id DESC`,
    [userId]
  );

  return rows;
};

export const getRedeemableEarnTransactions = async (userId, currentDate, connection = pool) => {
  const [rows] = await connection.query(
    `SELECT id, points, remaining_points, expiry_date, created_at
     FROM reward_transactions
     WHERE user_id = ?
       AND type = 'earn'
       AND remaining_points > 0
       AND (expiry_date IS NULL OR expiry_date >= ?)
     ORDER BY created_at ASC, id ASC
     FOR UPDATE`,
    [userId, currentDate]
  );

  return rows;
};

export const getExpiredEarnTransactions = async (userId, currentDate, connection = pool) => {
  const [rows] = await connection.query(
    `SELECT id, remaining_points
     FROM reward_transactions
     WHERE user_id = ?
       AND type = 'earn'
       AND remaining_points > 0
       AND expiry_date IS NOT NULL
       AND expiry_date < ?
     ORDER BY expiry_date ASC, id ASC
     FOR UPDATE`,
    [userId, currentDate]
  );

  return rows;
};

export const updateRewardTransactionRemainingPoints = async (id, remainingPoints, connection = pool) => {
  await connection.query("UPDATE reward_transactions SET remaining_points = ? WHERE id = ?", [
    remainingPoints,
    id,
  ]);
};
