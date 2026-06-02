import pool from "../config/db.js";
import { getCouponByCode, getCouponUsageCountByUser } from "../models/couponModel.js";

const roundCurrency = (value) => Math.round(Number(value || 0) * 100) / 100;
const APP_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Kolkata";

const formatDateParts = (value) => String(value).padStart(2, "0");

const normalizeDateValue = (value) => {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return `${value.getUTCFullYear()}-${formatDateParts(value.getUTCMonth() + 1)}-${formatDateParts(
      value.getUTCDate()
    )}`;
  }

  const normalized = String(value).trim();

  if (!normalized) {
    return null;
  }

  return normalized.includes("T") ? normalized.slice(0, 10) : normalized;
};

const getTodayDateString = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
  }).format(new Date());

export const parseAllowedUsers = (value) => {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    return value
      .map((entry) => Number(entry))
      .filter((entry) => Number.isInteger(entry) && entry > 0);
  }

  const normalized = String(value).trim();

  if (!normalized) {
    return [];
  }

  try {
    const parsed = JSON.parse(normalized);

    if (Array.isArray(parsed)) {
      return parsed
        .map((entry) => Number(entry))
        .filter((entry) => Number.isInteger(entry) && entry > 0);
    }
  } catch (_error) {
    // Backward compatibility with older comma-separated values.
  }

  return normalized
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const asNumber = Number(entry);
      return Number.isInteger(asNumber) && asNumber > 0 ? asNumber : null;
    })
    .filter(Boolean);
};

const ensureCouponIsValid = ({ coupon, user, subtotal, currentDate, usageCount }) => {
  if (!coupon) {
    const error = new Error("Coupon not found");
    error.statusCode = 404;
    throw error;
  }

  if (!coupon.is_active) {
    const error = new Error("Coupon is inactive");
    error.statusCode = 400;
    throw error;
  }

  const startDate = normalizeDateValue(coupon.start_date);
  const expiryDate = normalizeDateValue(coupon.expiry_date);

  if (startDate && currentDate < startDate) {
    const error = new Error("Coupon is not active yet");
    error.statusCode = 400;
    throw error;
  }

  if (expiryDate && currentDate > expiryDate) {
    const error = new Error("Coupon has expired");
    error.statusCode = 400;
    throw error;
  }

  if (Number(coupon.usage_limit || 0) > 0 && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    const error = new Error("Coupon usage limit reached");
    error.statusCode = 400;
    throw error;
  }

  if (Number(coupon.per_user_limit || 0) > 0 && usageCount >= Number(coupon.per_user_limit)) {
    const error = new Error("You have already used this coupon the maximum number of times");
    error.statusCode = 400;
    throw error;
  }

  if (Number(subtotal) < Number(coupon.min_order_amount || 0)) {
    const error = new Error(`Minimum order amount is ${Number(coupon.min_order_amount).toFixed(2)}`);
    error.statusCode = 400;
    throw error;
  }

  const allowedUsers = parseAllowedUsers(coupon.allowed_users);

  if (allowedUsers.length) {
    if (!allowedUsers.includes(Number(user.id))) {
      const error = new Error("This coupon is not available for your account");
      error.statusCode = 403;
      throw error;
    }
  }
};

const calculateDiscountAmount = (coupon, subtotal) => {
  let discountAmount =
    coupon.discount_type === "percentage"
      ? (Number(subtotal) * Number(coupon.discount_value || 0)) / 100
      : Number(coupon.discount_value || 0);

  if (coupon.discount_type === "percentage" && coupon.max_discount_amount !== null) {
    discountAmount = Math.min(discountAmount, Number(coupon.max_discount_amount));
  }

  discountAmount = Math.min(Number(subtotal), discountAmount);
  return roundCurrency(discountAmount);
};

export const validateCouponForUser = async ({
  code,
  user,
  subtotal,
  connection = pool,
  forUpdate = false,
}) => {
  const normalizedCode = String(code || "").trim().toUpperCase();

  if (!normalizedCode) {
    const error = new Error("Coupon code is required");
    error.statusCode = 400;
    throw error;
  }

  const coupon = await getCouponByCode(normalizedCode, connection, { forUpdate });
  const usageCount = coupon ? await getCouponUsageCountByUser(coupon.id, user.id, connection) : 0;
  const currentDate = getTodayDateString();

  ensureCouponIsValid({ coupon, user, subtotal, currentDate, usageCount });

  return {
    coupon,
    discountAmount: calculateDiscountAmount(coupon, subtotal),
    normalizedCode,
  };
};
