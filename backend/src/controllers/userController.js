import asyncHandler from "../utils/asyncHandler.js";
import { convertToCsv, sendCsvResponse } from "../utils/csv.js";
import { hashPassword } from "../utils/hashPassword.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";
import { normalizeUserImage, validateUserFields } from "../utils/userValidation.js";
import {
  createUser as createUserModel,
  deleteUserById,
  findUserByEmail,
  getAllUsers,
  getUsersForExport,
  updateUserById,
} from "../models/userModel.js";

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = "user", gender = "", number = "" } = req.body;
  const image = normalizeUserImage(req.file);

  const validationError = validateUserFields({ name, email, password, number });

  if (validationError) {
    const error = new Error(validationError);
    error.statusCode = 400;
    throw error;
  }

  if (gender && !["male", "female"].includes(gender)) {
    const error = new Error("Gender must be male or female");
    error.statusCode = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    const error = new Error("User already exists");
    error.statusCode = 409;
    throw error;
  }

  const hashedPassword = await hashPassword(password);
  const user = await createUserModel({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
    gender,
    image,
    number: number?.trim(),
  });

  res.status(201).json(user);
});

export const getUsers = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const role = (req.query.role || req.query.filter || "").trim();
  const result = await getAllUsers({ page, limit, offset, search, role });

  res.json(buildPaginatedResponse({ ...result, page, limit }));
});

export const updateUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    role = "user",
    gender = "",
    image = "",
    number = "",
    password = "",
  } = req.body;

  if (!name || !email) {
    const error = new Error("Name and email are required");
    error.statusCode = 400;
    throw error;
  }

  const validationError = validateUserFields({
    name,
    email,
    password,
    number,
    requirePassword: false,
  });

  if (validationError) {
    const error = new Error(validationError);
    error.statusCode = 400;
    throw error;
  }

  if (gender && !["male", "female"].includes(gender)) {
    const error = new Error("Gender must be male or female");
    error.statusCode = 400;
    throw error;
  }

  const user = await updateUserById(req.params.id, {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    role,
    gender,
    image,
    number: number?.trim(),
    password: password ? await hashPassword(password) : "",
  });
  res.json(user);
});

export const exportUsers = asyncHandler(async (_req, res) => {
  const rows = await getUsersForExport();
  const csv = convertToCsv(rows, [
    { key: "name", header: "name" },
    { key: "email", header: "email" },
    { key: "role", header: "role" },
    { key: "gender", header: "gender" },
    { key: "number", header: "number" },
  ]);

  sendCsvResponse(res, csv, "users.csv");
});

export const deleteUser = asyncHandler(async (req, res) => {
  await deleteUserById(req.params.id);
  res.json({ message: "User deleted successfully" });
});
