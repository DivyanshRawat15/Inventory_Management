import asyncHandler from "../utils/asyncHandler.js";
import { hashPassword } from "../utils/hashPassword.js";
import {
  deleteUserById,
  findUserById,
  updateUserById,
} from "../models/userModel.js";

export const getProfile = asyncHandler(async (req, res) => {
  const user = await findUserById(req.user.id);

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  res.json(user);
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, gender = "", number = "", password = "" } = req.body;
  const currentUser = await findUserById(req.user.id);

  if (!currentUser) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (!name || !email) {
    const error = new Error("Name and email are required");
    error.statusCode = 400;
    throw error;
  }

  let image = currentUser.image;

  if (req.file) {
    image = req.file.path;
  }

  const updatedUser = await updateUserById(req.user.id, {
    name,
    email,
    role: currentUser.role,
    gender,
    image,
    number,
    password: password ? await hashPassword(password) : "",
  });

  res.json(updatedUser);
});

export const deleteProfile = asyncHandler(async (req, res) => {
  await deleteUserById(req.user.id);
  res.json({ message: "Account deleted successfully" });
});
