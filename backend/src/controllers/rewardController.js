import asyncHandler from "../utils/asyncHandler.js";
import { logAudit } from "../services/auditService.js";
import {
  calculateRewardEquivalent,
  ensureRewardSettings,
  getRewardBalanceDetails,
  getRewardHistory,
  updateRewardSettings,
  validateRewardRedemption,
} from "../services/rewardService.js";

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await ensureRewardSettings();
  res.json(settings);
});

export const putSettings = asyncHandler(async (req, res) => {
  const settings = await updateRewardSettings(req.body);

  await logAudit({
    user_id: req.user.id,
    action: "UPDATE_REWARD_SETTINGS",
    entity: "reward_settings",
    entity_id: settings.id,
    details: "Updated reward settings",
  });

  res.json(settings);
});

export const getBalance = asyncHandler(async (req, res) => {
  const data = await getRewardBalanceDetails(req.user.id);
  res.json({
    points: Number(data.balance.points || 0),
    equivalentValue: data.equivalentValue,
    settings: data.settings,
  });
});

export const getHistory = asyncHandler(async (req, res) => {
  const history = await getRewardHistory(req.user.id);
  res.json(history);
});

export const applyRewards = asyncHandler(async (req, res) => {
  const subtotal = Number(req.body.subtotal);
  const validation = await validateRewardRedemption({
    userId: req.user.id,
    points: req.body.points,
    subtotal,
  });

  res.json({
    pointsUsed: validation.pointsUsed,
    discountAmount: validation.discountAmount,
    equivalentValue: calculateRewardEquivalent(validation.balance.points, validation.settings),
    remainingPoints: Math.max(0, Number(validation.balance.points || 0) - validation.pointsUsed),
  });
});
