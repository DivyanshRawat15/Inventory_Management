import asyncHandler from "../utils/asyncHandler.js";
import pool from "../config/db.js";
import {
  createCartItem,
  deleteCartByUserId,
  deleteCartItemById,
  getCartByUserId,
  getCartItemById,
  getCartItemByUserAndProduct,
  getProductStockDetails,
  updateCartItemQuantity,
} from "../models/cartModel.js";

const ensureCartAccess = (req, userId) => {
  if (req.user.role !== "admin" && Number(req.user.id) !== Number(userId)) {
    const error = new Error("Not authorized to access this cart");
    error.statusCode = 403;
    throw error;
  }
};

const parseQuantity = (value) => {
  const quantity = Number(value);

  if (!Number.isInteger(quantity) || quantity < 1) {
    const error = new Error("quantity must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  return quantity;
};

export const addToCart = asyncHandler(async (req, res) => {
  const userId = Number(req.user.id);
  const productId = Number(req.body.product_id);
  const quantity = parseQuantity(req.body.quantity ?? 1);

  if (!Number.isInteger(productId) || productId <= 0) {
    const error = new Error("product_id is required");
    error.statusCode = 400;
    throw error;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const product = await getProductStockDetails(productId, connection, { forUpdate: true });

    if (!product) {
      const error = new Error("Product not found");
      error.statusCode = 404;
      throw error;
    }

    const existing = await getCartItemByUserAndProduct(userId, productId, connection, {
      forUpdate: true,
    });
    const nextQuantity = Number(existing?.quantity || 0) + quantity;

    if (nextQuantity > Number(product.stock)) {
      const error = new Error("Requested quantity exceeds available stock");
      error.statusCode = 400;
      throw error;
    }

    const item = existing
      ? await updateCartItemQuantity(existing.id, nextQuantity, connection)
      : await createCartItem({ userId, productId, quantity }, connection);

    await connection.commit();
    res.status(existing ? 200 : 201).json(item);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export const getUserCart = asyncHandler(async (req, res) => {
  ensureCartAccess(req, req.params.user_id);
  const items = await getCartByUserId(req.params.user_id);
  res.json(items);
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const quantity = parseQuantity(req.body.quantity);
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const existing = await getCartItemById(req.params.id, connection);

    if (!existing) {
      const error = new Error("Cart item not found");
      error.statusCode = 404;
      throw error;
    }

    ensureCartAccess(req, existing.user_id);

    if (quantity > Number(existing.stock)) {
      const error = new Error("Requested quantity exceeds available stock");
      error.statusCode = 400;
      throw error;
    }

    const updated = await updateCartItemQuantity(existing.id, quantity, connection);

    await connection.commit();
    res.json(updated);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const existing = await getCartItemById(req.params.id);

  if (!existing) {
    const error = new Error("Cart item not found");
    error.statusCode = 404;
    throw error;
  }

  ensureCartAccess(req, existing.user_id);
  await deleteCartItemById(req.params.id);
  res.json({ message: "Cart item removed successfully" });
});

export const clearUserCart = asyncHandler(async (req, res) => {
  ensureCartAccess(req, req.params.user_id);
  await deleteCartByUserId(req.params.user_id);
  res.json({ message: "Cart cleared successfully" });
});
