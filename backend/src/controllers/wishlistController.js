import asyncHandler from "../utils/asyncHandler.js";
import { getProductById } from "../models/productModel.js";
import {
  addWishlistItem,
  findWishlistItem,
  getWishlistByUserId,
  removeWishlistItem,
} from "../models/wishlistModel.js";

const assertWishlistAccess = (req, requestedUserId) => {
  if (Number(req.user.id) !== Number(requestedUserId) && req.user.role !== "admin") {
    const error = new Error("Not authorized to access this wishlist");
    error.statusCode = 403;
    throw error;
  }
};

export const addToWishlist = asyncHandler(async (req, res) => {
  const { product_id } = req.body;
  const parsedProductId = Number(product_id);

  if (!Number.isInteger(parsedProductId)) {
    const error = new Error("product_id is required");
    error.statusCode = 400;
    throw error;
  }

  const product = await getProductById(parsedProductId);

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  const existing = await findWishlistItem(req.user.id, parsedProductId);

  if (existing) {
    res.status(200).json({ message: "Product already in wishlist", item: existing });
    return;
  }

  const item = await addWishlistItem(req.user.id, parsedProductId);
  res.status(201).json({ message: "Added to wishlist", item });
});

export const getWishlist = asyncHandler(async (req, res) => {
  const requestedUserId = Number(req.params.user_id);

  if (!Number.isInteger(requestedUserId)) {
    const error = new Error("user_id is required");
    error.statusCode = 400;
    throw error;
  }

  assertWishlistAccess(req, requestedUserId);

  const items = await getWishlistByUserId(requestedUserId);
  res.json(items);
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const requestedProductId = Number(req.params.product_id);

  if (!Number.isInteger(requestedProductId)) {
    const error = new Error("product_id is required");
    error.statusCode = 400;
    throw error;
  }

  await removeWishlistItem(req.user.id, requestedProductId);
  res.json({ message: "Removed from wishlist" });
});
