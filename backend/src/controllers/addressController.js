import asyncHandler from "../utils/asyncHandler.js";
import {
  createAddress,
  deleteAddressById,
  getAddressById,
  getAddressesByUserId,
  updateAddressById,
} from "../models/addressModel.js";

const validateAddressPayload = (payload) => {
  const normalized = {
    name: String(payload.name || "").trim(),
    phone: String(payload.phone || "").trim(),
    address_line: String(payload.address_line || "").trim(),
    city: String(payload.city || "").trim(),
    state: String(payload.state || "").trim(),
    pincode: String(payload.pincode || "").trim(),
    is_default: payload.is_default === true || payload.is_default === "true",
  };

  if (
    !normalized.name ||
    !normalized.phone ||
    !normalized.address_line ||
    !normalized.city ||
    !normalized.state ||
    !normalized.pincode
  ) {
    const error = new Error("All address fields are required");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[0-9]{10,15}$/.test(normalized.phone)) {
    const error = new Error("Phone number must be 10 to 15 digits");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[0-9]{4,10}$/.test(normalized.pincode)) {
    const error = new Error("Pincode must be 4 to 10 digits");
    error.statusCode = 400;
    throw error;
  }

  return normalized;
};

const ensureCanAccessUserAddresses = (req, userId) => {
  if (req.user.role !== "admin" && Number(req.user.id) !== Number(userId)) {
    const error = new Error("Not authorized to access these addresses");
    error.statusCode = 403;
    throw error;
  }
};

export const createUserAddress = asyncHandler(async (req, res) => {
  const payload = validateAddressPayload(req.body);
  const address = await createAddress({
    user_id: req.user.id,
    ...payload,
  });

  res.status(201).json(address);
});

export const listUserAddresses = asyncHandler(async (req, res) => {
  ensureCanAccessUserAddresses(req, req.params.user_id);
  const addresses = await getAddressesByUserId(req.params.user_id);
  res.json(addresses);
});

export const updateUserAddress = asyncHandler(async (req, res) => {
  const existing = await getAddressById(req.params.id);

  if (!existing) {
    const error = new Error("Address not found");
    error.statusCode = 404;
    throw error;
  }

  ensureCanAccessUserAddresses(req, existing.user_id);
  const payload = validateAddressPayload(req.body);
  const address = await updateAddressById(req.params.id, {
    user_id: existing.user_id,
    ...payload,
  });

  res.json(address);
});

export const deleteUserAddress = asyncHandler(async (req, res) => {
  const existing = await getAddressById(req.params.id);

  if (!existing) {
    const error = new Error("Address not found");
    error.statusCode = 404;
    throw error;
  }

  ensureCanAccessUserAddresses(req, existing.user_id);
  await deleteAddressById(req.params.id);

  res.json({ message: "Address deleted successfully" });
});
