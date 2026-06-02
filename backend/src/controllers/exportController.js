import asyncHandler from "../utils/asyncHandler.js";
import { convertToCsv, sendCsvResponse } from "../utils/csv.js";
import { sendPdfResponse } from "../utils/pdf.js";
import { getInventoryForExport } from "../models/inventoryModel.js";
import { getProductsForExport } from "../models/productModel.js";
import { getSalesForExport } from "../models/salesModel.js";
import { getUsersForExport } from "../models/userModel.js";

const exportConfig = {
  users: {
    filename: "users",
    title: "Users Report",
    columns: [
      { key: "name", header: "name" },
      { key: "email", header: "email" },
      { key: "role", header: "role" },
      { key: "gender", header: "gender" },
      { key: "number", header: "number" },
    ],
    load: getUsersForExport,
  },
  products: {
    filename: "products",
    title: "Products Report",
    columns: [
      { key: "name", header: "name" },
      { key: "price", header: "price" },
      { key: "category", header: "category" },
      { key: "inventory_quantity", header: "inventory_quantity" },
    ],
    load: getProductsForExport,
  },
  inventory: {
    filename: "inventory",
    title: "Inventory Report",
    columns: [
      { key: "product", header: "product" },
      { key: "quantity", header: "quantity" },
    ],
    load: getInventoryForExport,
  },
  sales: {
    filename: "sales",
    title: "Sales Report",
    columns: [
      { key: "product", header: "product" },
      { key: "quantity", header: "quantity" },
      { key: "date", header: "date" },
    ],
    load: getSalesForExport,
  },
};

export const exportResource = asyncHandler(async (req, res) => {
  const { resource } = req.params;
  const format = (req.query.format || "csv").toLowerCase();
  const config = exportConfig[resource];

  if (!config) {
    const error = new Error("Unsupported export resource");
    error.statusCode = 404;
    throw error;
  }

  const rows = await config.load();

  if (format === "pdf") {
    sendPdfResponse(res, config.title, config.columns, rows, `${config.filename}.pdf`);
    return;
  }

  if (format === "csv") {
    const csv = convertToCsv(rows, config.columns);
    sendCsvResponse(res, csv, `${config.filename}.csv`);
    return;
  }

  const error = new Error("Unsupported export format");
  error.statusCode = 400;
  throw error;
});
