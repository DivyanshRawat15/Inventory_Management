import fs from "fs";
import fsp from "fs/promises";
import csvParser from "csv-parser";
import asyncHandler from "../utils/asyncHandler.js";
import { convertToCsv, sendCsvResponse } from "../utils/csv.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";
import {
  bulkCreateProducts,
  createProduct as createProductModel,
  deleteProduct as deleteProductModel,
  getProductById,
  getProductsForExport,
  getProducts as getProductsModel,
  updateProduct as updateProductModel,
} from "../models/productModel.js";
import { logAudit } from "../services/auditService.js";

export const createProduct = asyncHandler(async (req, res) => {
  const { name, price, category, inventory_quantity, description } = req.body;
  const parsedInventoryQuantity = Number(inventory_quantity);
  const image = req.file ? req.file.path : null;

  if (!name || price === undefined || !category || inventory_quantity === undefined) {
    const error = new Error("Name, price, category and inventory_quantity are required");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(parsedInventoryQuantity) || parsedInventoryQuantity < 0) {
    const error = new Error("inventory_quantity must be a valid non-negative number");
    error.statusCode = 400;
    throw error;
  }

  const product = await createProductModel({
    name,
    price,
    category,
    inventory_quantity: parsedInventoryQuantity,
    description: description?.trim() || "No description added",
    image,
  });

  await logAudit({
    user_id: req.user.id,
    action: "CREATE_PRODUCT",
    entity: "product",
    entity_id: product.id,
    details: `Created product ${product.name}`,
  });

  res.status(201).json(product);
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await getProductById(req.params.id);

  if (!product) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  res.json(product);
});

export const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const category = (req.query.category || req.query.filter || "").trim();
  const sort = (req.query.sort || "").trim();
  const stockFilter = (req.query.stockFilter || "").trim();
  const result = await getProductsModel({
    page,
    limit,
    offset,
    search,
    category,
    stockFilter,
    sort,
  });

  res.json(buildPaginatedResponse({ ...result, page, limit }));
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { name, price, category, inventory_quantity, description } = req.body;
  const parsedInventoryQuantity = Number(inventory_quantity);
  const existingProduct = await getProductById(req.params.id);

  if (!existingProduct) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  const image = req.file ? req.file.path : existingProduct.image;

  if (!name || price === undefined || !category || inventory_quantity === undefined) {
    const error = new Error("Name, price, category and inventory_quantity are required");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isFinite(parsedInventoryQuantity) || parsedInventoryQuantity < 0) {
    const error = new Error("inventory_quantity must be a valid non-negative number");
    error.statusCode = 400;
    throw error;
  }

  const product = await updateProductModel(req.params.id, {
    name,
    price,
    category,
    inventory_quantity: parsedInventoryQuantity,
    description: description?.trim() || existingProduct.description || "No description added",
    image,
  });

  await logAudit({
    user_id: req.user.id,
    action: "UPDATE_PRODUCT",
    entity: "product",
    entity_id: product.id,
    details: `Updated product ${product.name}`,
  });

  res.json(product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const existingProduct = await getProductById(req.params.id);

  if (!existingProduct) {
    const error = new Error("Product not found");
    error.statusCode = 404;
    throw error;
  }

  await deleteProductModel(req.params.id);

  await logAudit({
    user_id: req.user.id,
    action: "DELETE_PRODUCT",
    entity: "product",
    entity_id: Number(req.params.id),
    details: `Deleted product ${existingProduct.name}`,
  });

  res.json({ message: "Product deleted successfully" });
});

export const exportProducts = asyncHandler(async (_req, res) => {
  const rows = await getProductsForExport();
  const csv = convertToCsv(rows, [
    { key: "name", header: "name" },
    { key: "price", header: "price" },
    { key: "category", header: "category" },
    { key: "inventory_quantity", header: "inventory_quantity" },
  ]);

  sendCsvResponse(res, csv, "products.csv");
});

export const importProducts = asyncHandler(async (req, res) => {
  if (!req.file) {
    const error = new Error("CSV file is required");
    error.statusCode = 400;
    throw error;
  }

  const rows = [];
  const invalidRows = [];

  await new Promise((resolve, reject) => {
    const stream = fs.createReadStream(req.file.path);

    stream
      .pipe(csvParser())
      .on("data", (row) => {
        rows.push({
          name: row.name,
          price: Number(row.price),
          category: row.category,
          inventory_quantity: Number(row.inventory_quantity),
          description: row.description?.trim() || "No description added",
        });
      })
      .on("end", resolve)
      .on("error", reject);
  });

  const validRows = rows.filter((row, index) => {
    const errors = [];

    if (!row.name?.trim()) {
      errors.push("name is required");
    }

    if (!row.category?.trim()) {
      errors.push("category is required");
    }

    if (!Number.isFinite(row.price)) {
      errors.push("price must be a valid number");
    }

    if (!Number.isFinite(row.inventory_quantity) || row.inventory_quantity < 0) {
      errors.push("inventory_quantity must be a non-negative number");
    }

    if (errors.length) {
      invalidRows.push({
        row: index + 2,
        errors,
      });
      return false;
    }

    return true;
  });

  if (!validRows.length) {
    await fsp.unlink(req.file.path).catch(() => {});

    const error = new Error(
      "No valid rows found. Required CSV headers: name, price, category, inventory_quantity"
    );
    error.statusCode = 400;
    error.details = invalidRows;
    throw error;
  }

  await bulkCreateProducts(validRows);
  await fsp.unlink(req.file.path).catch(() => {});

  res.status(201).json({
    message:
      invalidRows.length > 0
        ? "Products imported with some skipped rows"
        : "Products imported successfully",
    imported: validRows.length,
    skipped: invalidRows.length,
    invalidRows,
  });
});
