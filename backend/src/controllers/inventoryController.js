import asyncHandler from "../utils/asyncHandler.js";
import {
  getInventoryForExport,
  getInventory as getInventoryModel,
  updateInventoryQuantity,
} from "../models/inventoryModel.js";
import { calculatePredictedDemand } from "../services/demandService.js";
import { convertToCsv, sendCsvResponse } from "../utils/csv.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";
import { logAudit } from "../services/auditService.js";

export const getInventory = asyncHandler(async (req, res) => {
  const threshold = Number(process.env.LOW_STOCK_THRESHOLD || 10);
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const lowStock = (req.query.lowStock || req.query.filter || "").trim();
  const result = await getInventoryModel({
    page,
    limit,
    offset,
    search,
    lowStock,
    threshold,
  });

  const enrichedInventory = await Promise.all(
    result.items.map(async (item) => {
      const predictedDemand = await calculatePredictedDemand(item.product_id);
      return {
        ...item,
        lowStock: Number(item.quantity) < threshold,
        predictedDemand,
      };
    })
  );

  res.json(buildPaginatedResponse({ items: enrichedInventory, total: result.total, page, limit }));
});

export const updateInventory = asyncHandler(async (req, res) => {
  const { product_id, quantity } = req.body;

  if (!product_id || quantity === undefined) {
    const error = new Error("product_id and quantity are required");
    error.statusCode = 400;
    throw error;
  }

  const updated = await updateInventoryQuantity(product_id, quantity);

  await logAudit({
    user_id: req.user.id,
    action: "UPDATE_INVENTORY",
    entity: "inventory",
    entity_id: Number(product_id),
    details: `Inventory updated to ${quantity} for product ${product_id}`,
  });

  res.json(updated);
});

export const exportInventory = asyncHandler(async (_req, res) => {
  const rows = await getInventoryForExport();
  const csv = convertToCsv(rows, [
    { key: "product", header: "product" },
    { key: "quantity", header: "quantity" },
  ]);

  sendCsvResponse(res, csv, "inventory.csv");
});
