import crypto from "crypto";
import asyncHandler from "../utils/asyncHandler.js";
import generateToken from "../utils/generateToken.js";
import { comparePassword, hashPassword } from "../utils/hashPassword.js";
import sendEmail from "../utils/sendEmail.js";
import {
  createUser,
  findUserByEmail,
  updateUserPassword,
} from "../models/userModel.js";
import { normalizeUserImage, validateUserFields } from "../utils/userValidation.js";
import {
  createResetToken,
  deleteResetToken,
  findResetToken,
} from "../models/resetTokenModel.js";
import { logAudit } from "../services/auditService.js";

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, gender = "", image = "", number = "" } = req.body;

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
  const user = await createUser({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "user",
    gender,
    image,
    number: number?.trim(),
  });
  const token = generateToken({ id: user.id, email: user.email, role: user.role });

  res.status(201).json({ user, token });
});

export const signup = asyncHandler(async (req, res) => {
  const { name, email, password, gender = "", number = "" } = req.body;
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
  const user = await createUser({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "user",
    gender,
    image,
    number: number?.trim(),
  });

  res.status(201).json({
    message: "Signup successful. Please login to continue.",
    user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    throw error;
  }

  const user = await findUserByEmail(email.trim().toLowerCase());

  if (!user || !(await comparePassword(password, user.password))) {
    const error = new Error("Invalid credentials");
    error.statusCode = 401;
    throw error;
  }

  const token = generateToken({ id: user.id, email: user.email, role: user.role });

  await logAudit({
    user_id: user.id,
    action: "LOGIN",
    entity: "user",
    entity_id: user.id,
    details: `User ${user.email} logged in`,
  });

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      gender: user.gender,
      image: user.image,
      number: user.number,
    },
    token,
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    const error = new Error("Email is required");
    error.statusCode = 400;
    throw error;
  }

  const user = await findUserByEmail(email.trim().toLowerCase());

  if (!user) {
    res.json({ message: "If that email exists, a reset link has been sent" });
    return;
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await createResetToken({
    user_id: user.id,
    token,
    expires_at: expiresAt,
  });

  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const resetLink = `${clientUrl}/reset-password?token=${token}`;

  await sendEmail({
    to: user.email,
    subject: "Reset your password",
    text: `Reset your password using this link: ${resetLink}`,
    html: `<p>Reset your password using the link below. It expires in 15 minutes.</p><p><a href="${resetLink}">${resetLink}</a></p>`,
  });

  res.json({ message: "If that email exists, a reset link has been sent" });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    const error = new Error("Token and password are required");
    error.statusCode = 400;
    throw error;
  }

  const resetToken = await findResetToken(token);

  if (!resetToken || new Date(resetToken.expires_at) < new Date()) {
    const error = new Error("Reset token is invalid or expired");
    error.statusCode = 400;
    throw error;
  }

  const hashedPassword = await hashPassword(password);
  await updateUserPassword(resetToken.user_id, hashedPassword);
  await deleteResetToken(token);

  res.json({ message: "Password reset successfully" });
});
