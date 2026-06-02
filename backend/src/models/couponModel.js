import pool from "../config/db.js";

const mapCoupon = (row) =>
  row
    ? {
        ...row,
        is_active: Boolean(row.is_active),
      }
    : null;

export const createCoupon = async ({
  code,
  discount_type,
  discount_value,
  min_order_amount,
  max_discount_amount,
  start_date,
  expiry_date,
  usage_limit,
  per_user_limit,
  is_active,
  allowed_users,
}) => {
  const [result] = await pool.query(
    `INSERT INTO coupons (
      code, discount_type, discount_value, min_order_amount, max_discount_amount,
      start_date, expiry_date, usage_limit, per_user_limit, is_active, allowed_users
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      start_date,
      expiry_date,
      usage_limit,
      per_user_limit,
      Boolean(is_active),
      allowed_users,
    ]
  );

  return getCouponById(result.insertId);
};

export const getCouponById = async (id) => {
  const [rows] = await pool.query(
    `SELECT id, code, discount_type, discount_value, min_order_amount, max_discount_amount,
            start_date, expiry_date, usage_limit, used_count, per_user_limit, is_active,
            allowed_users, created_at
     FROM coupons
     WHERE id = ?
     LIMIT 1`,
    [id]
  );

  return mapCoupon(rows[0] || null);
};

export const getCouponByCode = async (code, connection = pool, { forUpdate = false } = {}) => {
  const suffix = forUpdate ? " FOR UPDATE" : "";
  const [rows] = await connection.query(
    `SELECT id, code, discount_type, discount_value, min_order_amount, max_discount_amount,
            start_date, expiry_date, usage_limit, used_count, per_user_limit, is_active,
            allowed_users, created_at
     FROM coupons
     WHERE code = ?
     LIMIT 1${suffix}`,
    [code]
  );

  return mapCoupon(rows[0] || null);
};

export const getCoupons = async ({ limit, offset, search = "" }) => {
  const conditions = [];
  const values = [];

  if (search) {
    conditions.push("(code LIKE ? OR COALESCE(allowed_users, '') LIKE ?)");
    values.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.query(
    `SELECT id, code, discount_type, discount_value, min_order_amount, max_discount_amount,
            start_date, expiry_date, usage_limit, used_count, per_user_limit, is_active,
            allowed_users, created_at
     FROM coupons
     ${whereClause}
     ORDER BY created_at DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM coupons
     ${whereClause}`,
    values
  );

  return {
    items: rows.map(mapCoupon),
    total: countRows[0].total,
  };
};

export const getCouponUsageCountByUser = async (couponId, userId, connection = pool) => {
  const [rows] = await connection.query(
    "SELECT COUNT(*) AS total FROM coupon_usages WHERE coupon_id = ? AND user_id = ?",
    [couponId, userId]
  );

  return Number(rows[0]?.total || 0);
};

export const incrementCouponUsage = async (couponId, connection = pool) => {
  await connection.query("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?", [couponId]);
};

export const createCouponUsage = async ({ coupon_id, user_id, order_id }, connection = pool) => {
  await connection.query(
    `INSERT INTO coupon_usages (coupon_id, user_id, order_id)
     VALUES (?, ?, ?)`,
    [coupon_id, user_id, order_id]
  );
};

export const getCouponUsages = async (couponId) => {
  const [rows] = await pool.query(
    `SELECT cu.id, cu.used_at, cu.order_id, cu.user_id,
            u.name AS user_name, u.email AS user_email,
            o.order_number, o.status
     FROM coupon_usages cu
     JOIN users u ON u.id = cu.user_id
     JOIN orders o ON o.id = cu.order_id
     WHERE cu.coupon_id = ?
     ORDER BY cu.used_at DESC, cu.id DESC`,
    [couponId]
  );

  return rows;
};
