import asyncHandler from "../utils/asyncHandler.js";
import {
  createOrdersFromCart,
  findOrderById,
  getAllOrders,
  getOrdersByUserId,
  getOrderSummaryByUserId,
  markOrderAsDelivered,
  updateOrderStatus,
} from "../models/orderModel.js";
import generateOrderNumber from "../utils/generateOrderNumber.js";
import { buildPaginatedResponse, parsePagination } from "../utils/pagination.js";
import { logAudit } from "../services/auditService.js";

const adminAllowedTransitions = {
  pending: ["processing", "cancelled"],
  processing: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export const createOrder = asyncHandler(async (req, res) => {
  const { items, address, phone, payment_method = "COD", coupon_code = "", reward_points_used = 0 } = req.body;

  if (!Array.isArray(items) || !items.length) {
    const error = new Error("At least one cart item is required");
    error.statusCode = 400;
    throw error;
  }

  if (!address?.trim() || !phone?.trim()) {
    const error = new Error("Address and phone are required");
    error.statusCode = 400;
    throw error;
  }

  if (!/^[0-9]{10,15}$/.test(phone.trim())) {
    const error = new Error("Phone number must be 10 to 15 digits");
    error.statusCode = 400;
    throw error;
  }

  if (payment_method !== "COD") {
    const error = new Error("Only COD payment method is supported");
    error.statusCode = 400;
    throw error;
  }

  const normalizedItems = Object.values(
    items.reduce((accumulator, item) => {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);

      if (!accumulator[productId]) {
        accumulator[productId] = {
          product_id: productId,
          quantity: 0,
        };
      }

      accumulator[productId].quantity += quantity;
      return accumulator;
    }, {})
  );

  const invalidItem = normalizedItems.find(
    (item) => !Number.isInteger(item.product_id) || !Number.isInteger(item.quantity) || item.quantity <= 0
  );

  if (invalidItem) {
    const error = new Error("Each cart item must include a valid product_id and quantity");
    error.statusCode = 400;
    throw error;
  }

  const orderNumber = generateOrderNumber();
  const orders = await createOrdersFromCart({
    user: req.user,
    items: normalizedItems,
    address: address.trim(),
    phone: phone.trim(),
    payment_method,
    order_number: orderNumber,
    coupon_code,
    reward_points_used,
  });

  await logAudit({
    user_id: req.user.id,
    action: "CREATE_ORDER",
    entity: "order",
    entity_id: orders[0]?.id || null,
    details: [
      `Created order ${orderNumber}`,
      coupon_code?.trim() ? `coupon ${coupon_code.trim().toUpperCase()}` : "",
      Number(reward_points_used) > 0 ? `reward points ${Number(reward_points_used)}` : "",
    ]
      .filter(Boolean)
      .join(" with "),
  });

  res.status(201).json({
    message: "Order placed successfully",
    orderNumber,
    items: orders,
  });
});

export const getUserOrders = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const sort = (req.query.sort || "desc").trim().toLowerCase();

  const [orders, summary] = await Promise.all([
    getOrdersByUserId({ userId: req.user.id, search, sort, limit, offset }),
    getOrderSummaryByUserId(req.user.id),
  ]);

  res.json({
    summary: {
      totalOrders: Number(summary.totalOrders || 0),
      pending: Number(summary.pending || 0),
      processing: Number(summary.processing || 0),
      delivered: Number(summary.delivered || 0),
      cancelled: Number(summary.cancelled || 0),
    },
    ...buildPaginatedResponse({ ...orders, page, limit }),
  });
});

export const cancelUserOrder = asyncHandler(async (req, res) => {
  const order = await findOrderById(req.params.id);

  if (!order || Number(order.user_id) !== Number(req.user.id)) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (!["pending", "processing"].includes(order.status)) {
    const error = new Error("Only pending or processing orders can be cancelled");
    error.statusCode = 400;
    throw error;
  }

  await updateOrderStatus(order.id, "cancelled");

  await logAudit({
    user_id: req.user.id,
    action: "CANCEL_ORDER",
    entity: "order",
    entity_id: order.id,
    details: `Cancelled order ${order.order_number || order.id}`,
  });

  res.json({ message: "Order cancelled successfully" });
});

export const getAdminOrders = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePagination(req.query);
  const search = (req.query.search || "").trim();
  const status = (req.query.status || "").trim().toLowerCase();
  const orders = await getAllOrders({ search, status, limit, offset });

  res.json(buildPaginatedResponse({ ...orders, page, limit }));
});

export const updateAdminOrder = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await findOrderById(req.params.id);

  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  if (!adminAllowedTransitions[order.status]?.includes(status)) {
    const error = new Error("Invalid status transition");
    error.statusCode = 400;
    throw error;
  }

  if (order.status !== "delivered" && status === "delivered") {
    const updatedOrder = await markOrderAsDelivered({
      orderId: order.id,
      productId: order.product_id,
      quantity: order.quantity,
    });

    await logAudit({
      user_id: req.user.id,
      action: "UPDATE_ORDER_STATUS",
      entity: "order",
      entity_id: order.id,
      details: `Updated order ${order.order_number || order.id} to delivered`,
    });

    res.json(updatedOrder);
    return;
  }

  const updatedOrder = await updateOrderStatus(order.id, status);

  await logAudit({
    user_id: req.user.id,
    action: "UPDATE_ORDER_STATUS",
    entity: "order",
    entity_id: order.id,
    details: `Updated order ${order.order_number || order.id} to ${status}`,
  });

  res.json(updatedOrder);
});
