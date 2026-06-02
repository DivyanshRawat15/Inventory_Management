import asyncHandler from "../utils/asyncHandler.js";
import { createCoupon, getCouponById, getCoupons, getCouponUsages } from "../models/couponModel.js";
import { logAudit } from "../services/auditService.js";
import { validateCouponForUser } from "../services/couponService.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";

const normalizeCouponPayload = (payload) => {
  const code = String(payload.code || "").trim().toUpperCase();
  const discount_type = String(payload.discount_type || "").trim();
  const discount_value = Number(payload.discount_value);
  const min_order_amount = Number(payload.min_order_amount || 0);
  const max_discount_amount =
    payload.max_discount_amount === "" || payload.max_discount_amount === undefined
      ? null
      : Number(payload.max_discount_amount);
  const usage_limit =
    payload.usage_limit === "" || payload.usage_limit === undefined ? null : Number(payload.usage_limit);
  const per_user_limit =
    payload.per_user_limit === "" || payload.per_user_limit === undefined
      ? 1
      : Number(payload.per_user_limit);
  const start_date = payload.start_date || null;
  const expiry_date = payload.expiry_date || null;
  const allowedUserIds = Array.isArray(payload.allowed_users)
    ? [...new Set(payload.allowed_users.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0))]
    : [];
  const allowed_users = allowedUserIds.length ? JSON.stringify(allowedUserIds) : null;
  const is_active = payload.is_active !== false && payload.is_active !== "false";

  if (!code) {
    const error = new Error("Coupon code is required");
    error.statusCode = 400;
    throw error;
  }

  if (!["percentage", "fixed"].includes(discount_type)) {
    const error = new Error("discount_type must be percentage or fixed");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(discount_value) || discount_value <= 0) {
    const error = new Error("discount_value must be greater than 0");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(min_order_amount) || min_order_amount < 0) {
    const error = new Error("min_order_amount must be 0 or greater");
    error.statusCode = 400;
    throw error;
  }

  if (max_discount_amount !== null && (!Number.isFinite(max_discount_amount) || max_discount_amount < 0)) {
    const error = new Error("max_discount_amount must be 0 or greater");
    error.statusCode = 400;
    throw error;
  }

  if (usage_limit !== null && (!Number.isInteger(usage_limit) || usage_limit <= 0)) {
    const error = new Error("usage_limit must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(per_user_limit) || per_user_limit <= 0) {
    const error = new Error("per_user_limit must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (start_date && expiry_date && start_date > expiry_date) {
    const error = new Error("expiry_date must be on or after start_date");
    error.statusCode = 400;
    throw error;
  }

  return {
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
  };
};

export const createCouponEntry = asyncHandler(async (req, res) => {
  const payload = normalizeCouponPayload(req.body);
  const coupon = await createCoupon(payload);

  await logAudit({
    user_id: req.user.id,
    action: "CREATE_COUPON",
    entity: "coupon",
    entity_id: coupon.id,
    details: `Coupon ${coupon.code} created`,
  });

  res.status(201).json(coupon);
});

export const listCoupons = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const coupons = await getCoupons({ limit, offset, search });

  res.json(buildPaginatedResponse({ ...coupons, page, limit }));
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const subtotal = Number(req.body.subtotal);

  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    const error = new Error("subtotal must be greater than 0");
    error.statusCode = 400;
    throw error;
  }

  const { coupon, discountAmount } = await validateCouponForUser({
    code: req.body.code,
    user: req.user,
    subtotal,
  });

  res.json({
    coupon: {
      id: coupon.id,
      code: coupon.code,
      discount_type: coupon.discount_type,
      discount_value: Number(coupon.discount_value),
    },
    discountAmount,
    finalSubtotal: Math.max(0, Number(subtotal) - discountAmount),
  });
});

export const getCouponUsageDetails = asyncHandler(async (req, res) => {
  const coupon = await getCouponById(req.params.id);

  if (!coupon) {
    const error = new Error("Coupon not found");
    error.statusCode = 404;
    throw error;
  }

  const usages = await getCouponUsages(req.params.id);

  res.json({
    coupon,
    usages,
  });
});
