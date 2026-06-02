import pool from "../config/db.js";
import {
  createDefaultRewardSettings,
  createRewardBalance,
  createRewardTransaction,
  getExpiredEarnTransactions,
  getRedeemableEarnTransactions,
  getRewardBalanceByUserId,
  getRewardSettings,
  getRewardTransactionsByUserId,
  updateRewardBalancePoints,
  updateRewardSettingsById,
  updateRewardTransactionRemainingPoints,
} from "../models/rewardModel.js";

const APP_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Kolkata";
const pad = (value) => String(value).padStart(2, "0");

const getDateStringForTimezone = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
};

const addDaysToDateString = (dateString, days) => {
  const base = new Date(`${dateString}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + Number(days || 0));
  return `${base.getUTCFullYear()}-${pad(base.getUTCMonth() + 1)}-${pad(base.getUTCDate())}`;
};

export const ensureRewardSettings = async (connection = pool) => {
  const settings = await getRewardSettings(connection);
  return settings || createDefaultRewardSettings(connection);
};

export const ensureRewardBalance = async (userId, connection = pool, { forUpdate = false } = {}) => {
  let balance = await getRewardBalanceByUserId(userId, connection, { forUpdate });

  if (!balance) {
    await createRewardBalance(userId, connection);
    balance = await getRewardBalanceByUserId(userId, connection, { forUpdate });
  }

  return balance;
};

export const syncExpiredRewardPoints = async (userId, connection = pool) => {
  const currentDate = getDateStringForTimezone();
  const expiredTransactions = await getExpiredEarnTransactions(userId, currentDate, connection);

  if (!expiredTransactions.length) {
    return 0;
  }

  const expiredPoints = expiredTransactions.reduce(
    (sum, transaction) => sum + Number(transaction.remaining_points || 0),
    0
  );

  for (const transaction of expiredTransactions) {
    await updateRewardTransactionRemainingPoints(transaction.id, 0, connection);
  }

  const balance = await ensureRewardBalance(userId, connection, { forUpdate: true });
  await updateRewardBalancePoints(userId, Math.max(0, Number(balance.points || 0) - expiredPoints), connection);

  return expiredPoints;
};

export const normalizeRewardSettingsPayload = (payload) => {
  const normalized = {
    points_per_amount: Number(payload.points_per_amount),
    amount_per_points: Number(payload.amount_per_points),
    redeem_points: Number(payload.redeem_points),
    redeem_value: Number(payload.redeem_value),
    expiry_days: Number(payload.expiry_days),
    is_enabled: payload.is_enabled !== false && payload.is_enabled !== "false",
  };

  if (!Number.isInteger(normalized.points_per_amount) || normalized.points_per_amount <= 0) {
    const error = new Error("points_per_amount must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(normalized.amount_per_points) || normalized.amount_per_points <= 0) {
    const error = new Error("amount_per_points must be greater than 0");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(normalized.redeem_points) || normalized.redeem_points <= 0) {
    const error = new Error("redeem_points must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(normalized.redeem_value) || normalized.redeem_value <= 0) {
    const error = new Error("redeem_value must be greater than 0");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(normalized.expiry_days) || normalized.expiry_days < 0) {
    const error = new Error("expiry_days must be 0 or greater");
    error.statusCode = 400;
    throw error;
  }

  return normalized;
};

export const updateRewardSettings = async (payload, connection = pool) => {
  const settings = await ensureRewardSettings(connection);
  const normalized = normalizeRewardSettingsPayload(payload);
  return updateRewardSettingsById(settings.id, normalized, connection);
};

export const calculateRewardEquivalent = (points, settings) => {
  if (!settings || Number(settings.redeem_points || 0) <= 0) {
    return 0;
  }

  return Number(((Number(points || 0) / Number(settings.redeem_points)) * Number(settings.redeem_value)).toFixed(2));
};

export const validateRewardRedemption = async ({
  userId,
  points,
  subtotal,
  connection = pool,
  forUpdate = false,
}) => {
  await syncExpiredRewardPoints(userId, connection);

  const settings = await ensureRewardSettings(connection);

  if (!settings.is_enabled) {
    const error = new Error("Reward points are currently disabled");
    error.statusCode = 400;
    throw error;
  }

  const requestedPoints = Number(points);

  if (!Number.isInteger(requestedPoints) || requestedPoints <= 0) {
    const error = new Error("points must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(Number(subtotal)) || Number(subtotal) <= 0) {
    const error = new Error("subtotal must be greater than 0");
    error.statusCode = 400;
    throw error;
  }

  if (requestedPoints < Number(settings.redeem_points)) {
    const error = new Error(`Minimum redeem points is ${settings.redeem_points}`);
    error.statusCode = 400;
    throw error;
  }

  if (requestedPoints % Number(settings.redeem_points) !== 0) {
    const error = new Error(`Points must be redeemed in multiples of ${settings.redeem_points}`);
    error.statusCode = 400;
    throw error;
  }

  const balance = await ensureRewardBalance(userId, connection, { forUpdate });

  if (requestedPoints > Number(balance.points || 0)) {
    const error = new Error("You do not have enough reward points");
    error.statusCode = 400;
    throw error;
  }

  const discountAmount = calculateRewardEquivalent(requestedPoints, settings);

  if (discountAmount > Number(subtotal)) {
    const error = new Error("Reward points exceed the payable amount");
    error.statusCode = 400;
    throw error;
  }

  return {
    settings,
    balance,
    pointsUsed: requestedPoints,
    discountAmount,
  };
};

export const redeemRewardPointsForOrder = async ({
  userId,
  orderId,
  points,
  subtotal,
  connection = pool,
}) => {
  const redemption = await validateRewardRedemption({
    userId,
    points,
    subtotal,
    connection,
    forUpdate: true,
  });

  let remainingToConsume = redemption.pointsUsed;
  const earnTransactions = await getRedeemableEarnTransactions(
    userId,
    getDateStringForTimezone(),
    connection
  );

  for (const transaction of earnTransactions) {
    if (remainingToConsume <= 0) {
      break;
    }

    const available = Number(transaction.remaining_points || 0);
    const nextRemaining = Math.max(0, available - remainingToConsume);
    const consumed = available - nextRemaining;

    if (consumed > 0) {
      await updateRewardTransactionRemainingPoints(transaction.id, nextRemaining, connection);
      remainingToConsume -= consumed;
    }
  }

  if (remainingToConsume > 0) {
    const error = new Error("Unable to redeem reward points at the moment");
    error.statusCode = 400;
    throw error;
  }

  await createRewardTransaction(
    {
      user_id: userId,
      type: "redeem",
      points: redemption.pointsUsed,
      remaining_points: 0,
      order_id: orderId,
      expiry_date: null,
    },
    connection
  );

  await updateRewardBalancePoints(
    userId,
    Math.max(0, Number(redemption.balance.points || 0) - redemption.pointsUsed),
    connection
  );

  return redemption;
};

export const awardRewardPointsForOrder = async ({
  userId,
  orderId,
  orderAmount,
  connection = pool,
}) => {
  const settings = await ensureRewardSettings(connection);

  if (!settings.is_enabled) {
    return { pointsEarned: 0, settings };
  }

  const numericOrderAmount = Number(orderAmount || 0);

  if (!Number.isFinite(numericOrderAmount) || numericOrderAmount <= 0) {
    return { pointsEarned: 0, settings };
  }

  const pointsEarned =
    Math.floor(numericOrderAmount / Number(settings.amount_per_points)) *
    Number(settings.points_per_amount);

  if (pointsEarned <= 0) {
    return { pointsEarned: 0, settings };
  }

  const balance = await ensureRewardBalance(userId, connection, { forUpdate: true });
  const expiryDate =
    Number(settings.expiry_days) > 0 ? addDaysToDateString(getDateStringForTimezone(), settings.expiry_days) : null;

  await createRewardTransaction(
    {
      user_id: userId,
      type: "earn",
      points: pointsEarned,
      remaining_points: pointsEarned,
      order_id: orderId,
      expiry_date: expiryDate,
    },
    connection
  );

  await updateRewardBalancePoints(userId, Number(balance.points || 0) + pointsEarned, connection);

  return { pointsEarned, settings, expiryDate };
};

export const getRewardBalanceDetails = async (userId) => {
  await syncExpiredRewardPoints(userId);
  const [balance, settings] = await Promise.all([
    ensureRewardBalance(userId),
    ensureRewardSettings(),
  ]);

  return {
    balance,
    settings,
    equivalentValue: calculateRewardEquivalent(balance.points, settings),
  };
};

export const getRewardHistory = async (userId) => {
  await syncExpiredRewardPoints(userId);
  return getRewardTransactionsByUserId(userId);
};
