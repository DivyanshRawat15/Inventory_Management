import pool from "../config/db.js";
import { createCouponUsage, incrementCouponUsage } from "./couponModel.js";
import { deleteCartByUserId } from "./cartModel.js";
import { validateCouponForUser } from "../services/couponService.js";
import { awardRewardPointsForOrder, redeemRewardPointsForOrder } from "../services/rewardService.js";

const buildUserOrderFilters = ({ userId, search = "" }) => {
  const conditions = ["o.user_id = ?"];
  const values = [userId];

  if (search) {
    conditions.push("COALESCE(o.product_name, p.name) LIKE ?");
    values.push(`%${search}%`);
  }

  return {
    whereClause: `WHERE ${conditions.join(" AND ")}`,
    values,
  };
};

const buildAdminOrderFilters = ({ search = "", status = "" }) => {
  const conditions = [];
  const values = [];

  if (search) {
    conditions.push("(COALESCE(o.product_name, p.name) LIKE ? OR u.name LIKE ? OR u.email LIKE ?)");
    values.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (status) {
    conditions.push("o.status = ?");
    values.push(status);
  }

  return {
    whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    values,
  };
};

export const createOrder = async ({ user_id, product_id, quantity }) => {
  const [result] = await pool.query(
    "INSERT INTO orders (user_id, product_id, quantity, status) VALUES (?, ?, ?, 'pending')",
    [user_id, product_id, quantity]
  );

  return findOrderById(result.insertId);
};

export const createOrdersFromCart = async ({
  user,
  items,
  address,
  phone,
  payment_method,
  order_number,
  coupon_code = "",
  reward_points_used = 0,
}) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const createdOrderIds = [];
    const pricedItems = [];

    for (const item of items) {
      const [productRows] = await connection.query(
        `SELECT p.id, p.name, p.price, p.inventory_quantity,
                COALESCE(i.quantity, p.inventory_quantity, 0) AS stock
         FROM products p
         LEFT JOIN inventory i ON i.product_id = p.id
         WHERE p.id = ?
         LIMIT 1`,
        [item.product_id]
      );

      const product = productRows[0];

      if (!product) {
        const error = new Error(`Product ${item.product_id} not found`);
        error.statusCode = 404;
        throw error;
      }

      if (Number(product.stock) < Number(item.quantity)) {
        const error = new Error(`Insufficient stock for ${product.name}`);
        error.statusCode = 400;
        throw error;
      }

      pricedItems.push({
        product_id: item.product_id,
        quantity: Number(item.quantity),
        name: product.name,
        price: Number(product.price),
      });
    }

    const subtotal = pricedItems.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );

    let coupon = null;
    let totalDiscount = 0;
    let rewardDiscount = 0;
    let pointsRedeemed = 0;

    if (coupon_code?.trim()) {
      const couponValidation = await validateCouponForUser({
        code: coupon_code,
        user,
        subtotal,
        connection,
        forUpdate: true,
      });

      coupon = couponValidation.coupon;
      totalDiscount = Number(couponValidation.discountAmount);
    }

    const netSubtotalAfterCoupon = Math.max(0, subtotal - totalDiscount);

    if (Number(reward_points_used) > 0) {
      const rewardRedemption = await redeemRewardPointsForOrder({
        userId: user.id,
        orderId: null,
        points: reward_points_used,
        subtotal: netSubtotalAfterCoupon,
        connection,
      });

      rewardDiscount = Number(rewardRedemption.discountAmount || 0);
      pointsRedeemed = Number(rewardRedemption.pointsUsed || 0);
    }

    let appliedCouponDiscount = 0;
    let appliedRewardDiscount = 0;
    let appliedRewardPoints = 0;

    for (let index = 0; index < pricedItems.length; index += 1) {
      const item = pricedItems[index];
      const itemSubtotal = Number(item.price) * Number(item.quantity);
      const itemCouponDiscount =
        index === pricedItems.length - 1
          ? Number((totalDiscount - appliedCouponDiscount).toFixed(2))
          : Number((subtotal > 0 ? (itemSubtotal / subtotal) * totalDiscount : 0).toFixed(2));

      appliedCouponDiscount += itemCouponDiscount;

      const itemRewardDiscount =
        index === pricedItems.length - 1
          ? Number((rewardDiscount - appliedRewardDiscount).toFixed(2))
          : Number(
              (netSubtotalAfterCoupon > 0
                ? ((itemSubtotal - itemCouponDiscount) / netSubtotalAfterCoupon) * rewardDiscount
                : 0
              ).toFixed(2)
            );

      appliedRewardDiscount += itemRewardDiscount;

      const itemRewardPoints =
        index === pricedItems.length - 1
          ? Math.max(0, pointsRedeemed - appliedRewardPoints)
          : Math.round(
              netSubtotalAfterCoupon > 0
                ? ((itemSubtotal - itemCouponDiscount) / netSubtotalAfterCoupon) * pointsRedeemed
                : 0
            );

      appliedRewardPoints += itemRewardPoints;

      const [result] = await connection.query(
        `INSERT INTO orders (
          user_id, product_id, quantity, status, address, phone,
          payment_method, product_name, price, order_number, coupon_id, discount_amount,
          reward_points_used, reward_discount_amount
        ) VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          item.product_id,
          item.quantity,
          address,
          phone,
          payment_method,
          item.name,
          item.price,
          order_number,
          coupon?.id || null,
          itemCouponDiscount,
          itemRewardPoints,
          itemRewardDiscount,
        ]
      );

      createdOrderIds.push(result.insertId);
    }

    if (coupon && createdOrderIds.length) {
      await incrementCouponUsage(coupon.id, connection);
      await createCouponUsage(
        {
          coupon_id: coupon.id,
          user_id: user.id,
          order_id: createdOrderIds[0],
        },
        connection
      );
    }

    if (pointsRedeemed > 0 && createdOrderIds.length) {
      await connection.query(
        `UPDATE reward_transactions
         SET order_id = ?
         WHERE user_id = ?
           AND type = 'redeem'
           AND order_id IS NULL
         ORDER BY id DESC
         LIMIT 1`,
        [createdOrderIds[0], user.id]
      );
    }

    const totalNetOrderAmount = Math.max(0, subtotal - totalDiscount - rewardDiscount);
    const rewardEarnResult = await awardRewardPointsForOrder({
      userId: user.id,
      orderId: createdOrderIds[0] || null,
      orderAmount: totalNetOrderAmount,
      connection,
    });

    await deleteCartByUserId(user.id, connection);

    await connection.commit();

    const orders = await Promise.all(createdOrderIds.map((id) => findOrderById(id)));
    return orders.map((order, index) => ({
      ...order,
      reward_points_earned: index === 0 ? rewardEarnResult.pointsEarned : 0,
    }));
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const findOrderById = async (id) => {
  const [rows] = await pool.query(
    `SELECT o.id, o.user_id, o.product_id, o.quantity, o.status, o.created_at,
            o.address, o.phone, o.payment_method, o.order_number, o.coupon_id, o.discount_amount,
            o.reward_points_used, o.reward_discount_amount,
            COALESCE(o.product_name, p.name) AS product_name,
            COALESCE(o.price, p.price) AS price,
            c.code AS coupon_code,
            p.image, u.name AS user_name, u.email AS user_email
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     LEFT JOIN coupons c ON c.id = o.coupon_id
     JOIN users u ON u.id = o.user_id
     WHERE o.id = ?
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
};

export const getOrdersByUserId = async ({ userId, search = "", sort = "desc", limit, offset }) => {
  const direction = sort === "asc" ? "ASC" : "DESC";
  const { whereClause, values } = buildUserOrderFilters({ userId, search });

  const [rows] = await pool.query(
    `SELECT o.id, o.user_id, o.product_id, o.quantity, o.status, o.created_at,
            o.address, o.phone, o.payment_method, o.order_number, o.coupon_id, o.discount_amount,
            o.reward_points_used, o.reward_discount_amount,
            COALESCE(o.product_name, p.name) AS product_name,
            COALESCE(o.price, p.price) AS price,
            c.code AS coupon_code,
            p.image
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     LEFT JOIN coupons c ON c.id = o.coupon_id
     ${whereClause}
     ORDER BY o.created_at ${direction}, o.id ${direction}
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};

export const getOrderSummaryByUserId = async (userId) => {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*) AS totalOrders,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing,
       SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
     FROM orders
     WHERE user_id = ?`,
    [userId]
  );

  return rows[0];
};

export const getAllOrders = async ({ search = "", status = "", limit, offset }) => {
  const { whereClause, values } = buildAdminOrderFilters({ search, status });

  const [rows] = await pool.query(
    `SELECT o.id, o.user_id, o.product_id, o.quantity, o.status, o.created_at,
            o.address, o.phone, o.payment_method, o.order_number, o.coupon_id, o.discount_amount,
            o.reward_points_used, o.reward_discount_amount,
            COALESCE(o.product_name, p.name) AS product_name,
            COALESCE(o.price, p.price) AS price,
            c.code AS coupon_code,
            p.image, u.name AS user_name, u.email AS user_email
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     LEFT JOIN coupons c ON c.id = o.coupon_id
     JOIN users u ON u.id = o.user_id
     ${whereClause}
     ORDER BY o.created_at DESC, o.id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM orders o
     LEFT JOIN products p ON p.id = o.product_id
     JOIN users u ON u.id = o.user_id
     ${whereClause}`,
    values
  );

  return {
    items: rows,
    total: countRows[0].total,
  };
};

export const updateOrderStatus = async (id, status) => {
  await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
  return findOrderById(id);
};

export const markOrderAsDelivered = async ({ orderId, productId, quantity }) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [inventoryRows] = await connection.query(
      "SELECT quantity FROM inventory WHERE product_id = ? LIMIT 1 FOR UPDATE",
      [productId]
    );

    const inventory = inventoryRows[0];

    if (!inventory) {
      const error = new Error("Inventory record not found for product");
      error.statusCode = 404;
      throw error;
    }

    if (Number(inventory.quantity) < Number(quantity)) {
      const error = new Error("Insufficient inventory to mark this order as delivered");
      error.statusCode = 400;
      throw error;
    }

    const nextQuantity = Number(inventory.quantity) - Number(quantity);

    await connection.query("UPDATE inventory SET quantity = ? WHERE product_id = ?", [
      nextQuantity,
      productId,
    ]);
    await connection.query("UPDATE products SET inventory_quantity = ? WHERE id = ?", [
      nextQuantity,
      productId,
    ]);
    await connection.query("INSERT INTO sales (product_id, quantity, date) VALUES (?, ?, ?)", [
      productId,
      quantity,
      new Date().toISOString().slice(0, 10),
    ]);
    await connection.query("UPDATE orders SET status = 'delivered' WHERE id = ?", [orderId]);

    await connection.commit();

    return findOrderById(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
