import asyncHandler from "../utils/asyncHandler.js";
import { createSale, getSales, getSalesForExport } from "../models/salesModel.js";
import {
  getInventoryByProductId,
  updateInventoryQuantity,
} from "../models/inventoryModel.js";
import { convertToCsv, sendCsvResponse } from "../utils/csv.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";

export const addSale = asyncHandler(async (req, res) => {
  const { product_id, quantity, date } = req.body;

  if (!product_id || !quantity || !date) {
    const error = new Error("product_id, quantity and date are required");
    error.statusCode = 400;
    throw error;
  }

  const inventory = await getInventoryByProductId(product_id);

  if (!inventory) {
    const error = new Error("Inventory record not found for product");
    error.statusCode = 404;
    throw error;
  }

  if (Number(inventory.quantity) < Number(quantity)) {
    const error = new Error("Insufficient inventory");
    error.statusCode = 400;
    throw error;
  }

  const sale = await createSale({ product_id, quantity, date });
  await updateInventoryQuantity(product_id, Number(inventory.quantity) - Number(quantity));

  res.status(201).json(sale);
});

export const getSalesList = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const startDate = (req.query.startDate || "").trim();
  const endDate = (req.query.endDate || "").trim();
  const result = await getSales({ page, limit, offset, search, startDate, endDate });

  res.json(buildPaginatedResponse({ ...result, page, limit }));
});

export const exportSales = asyncHandler(async (_req, res) => {
  const rows = await getSalesForExport();
  const csv = convertToCsv(rows, [
    { key: "product", header: "product" },
    { key: "quantity", header: "quantity" },
    { key: "date", header: "date" },
  ]);

  sendCsvResponse(res, csv, "sales.csv");
});
