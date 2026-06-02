import { formatCurrency } from "../utils/formatters";
import { getImageUrl } from "../utils/images";

const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

const OrderDetailsModal = ({ order, onClose }) => {
  if (!order) {
    return null;
  }

  const totalAmount = Number(order.price || 0) * Number(order.quantity || 0);
  const couponDiscountAmount = Number(order.discount_amount || 0);
  const rewardDiscountAmount = Number(order.reward_discount_amount || 0);
  const finalAmount = Math.max(0, totalAmount - couponDiscountAmount - rewardDiscountAmount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6">
      <div className="w-full max-w-3xl rounded-[2rem] bg-white p-6 shadow-panel">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Order Details</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              Order #{order.order_number || order.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
          >
            Close
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-3xl bg-slate-50 p-5">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.18em] text-slate-500">
              Order Details
            </h3>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p>
                <span className="font-semibold text-slate-900">Order ID:</span> {order.id}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Date and time:</span>{" "}
                {formatDateTime(order.created_at)}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Status:</span> {order.status}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Total amount:</span>{" "}
                {formatCurrency(finalAmount)}
              </p>
              {couponDiscountAmount > 0 ? (
                <p>
                  <span className="font-semibold text-slate-900">Coupon discount:</span>{" "}
                  {formatCurrency(couponDiscountAmount)}
                  {order.coupon_code ? ` (${order.coupon_code})` : ""}
                </p>
              ) : null}
              {rewardDiscountAmount > 0 ? (
                <p>
                  <span className="font-semibold text-slate-900">Reward discount:</span>{" "}
                  {formatCurrency(rewardDiscountAmount)}
                  {Number(order.reward_points_used || 0) > 0
                    ? ` (${order.reward_points_used} points)`
                    : ""}
                </p>
              ) : null}
              <p>
                <span className="font-semibold text-slate-900">Payment method:</span>{" "}
                {order.payment_method || "COD"}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Address:</span>{" "}
                {order.address || "N/A"}
              </p>
            </div>
          </section>

          <section className="rounded-3xl bg-slate-50 p-5">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.18em] text-slate-500">
              Customer Details
            </h3>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p>
                <span className="font-semibold text-slate-900">Name:</span> {order.user_name}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Email:</span> {order.user_email}
              </p>
            </div>
          </section>
        </div>

        <section className="mt-5 rounded-3xl bg-white p-5 ring-1 ring-slate-100">
          <h3 className="text-sm font-extrabold uppercase tracking-[0.18em] text-slate-500">
            Ordered Products
          </h3>
          <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 md:flex-row md:items-center">
            <img
              alt={order.product_name}
              className="h-24 w-24 rounded-2xl object-cover"
              src={getImageUrl(order.image)}
            />
            <div className="space-y-2 text-sm text-slate-700">
              <p>
                <span className="font-semibold text-slate-900">Product name:</span>{" "}
                {order.product_name}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Product price:</span>{" "}
                {formatCurrency(order.price)}
              </p>
              <p>
                <span className="font-semibold text-slate-900">Quantity:</span> {order.quantity}
              </p>
              {couponDiscountAmount > 0 || rewardDiscountAmount > 0 ? (
                <p>
                  <span className="font-semibold text-slate-900">Line total after discount:</span>{" "}
                  {formatCurrency(finalAmount)}
                </p>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default OrderDetailsModal;
