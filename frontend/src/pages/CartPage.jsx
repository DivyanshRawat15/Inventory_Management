import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ProductModal from "../components/ProductModal";
import PageCard from "../components/PageCard";
import { useCart } from "../context/CartContext";
import { formatCurrency } from "../utils/formatters";
import { getImageUrl } from "../utils/images";

const CartPage = () => {
  const navigate = useNavigate();
  const { items, loadingCart, updateQuantity, removeItem, clearCart, subtotal, tax, total, taxRate } =
    useCart();
  const [error, setError] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(null);

  if (loadingCart) {
    return (
      <PageCard title="Cart">
        <div className="space-y-4 py-10 text-center">
          <p className="text-slate-500">Loading cart...</p>
        </div>
      </PageCard>
    );
  }

  if (!items.length) {
    return (
      <PageCard title="Cart">
        <div className="space-y-4 py-10 text-center">
          <p className="text-slate-500">Your cart is empty.</p>
          <Link
            to="/shop"
            className="inline-flex rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
          >
            Continue shopping
          </Link>
        </div>
      </PageCard>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
      <PageCard title="Cart Items">
        {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.product_id}
              className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-slate-50 p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-center gap-4">
                <img
                  alt={item.name}
                  className="h-20 w-20 rounded-2xl object-cover"
                  src={getImageUrl(item.image)}
                  onClick={() => setSelectedProductId(item.product_id)}
                />
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedProductId(item.product_id)}
                    className="text-left text-lg font-extrabold text-slate-900"
                  >
                    {item.name}
                  </button>
                  <p className="mt-1 text-sm text-slate-500">{formatCurrency(item.price)} each</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">
                    Stock available: {item.stock}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    updateQuantity(item.id, Number(item.quantity) - 1, item.stock).catch((err) => {
                      setError(err.response?.data?.message || err.message || "Unable to update quantity");
                    });
                  }}
                  className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"
                >
                  -
                </button>
                <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      setError("");
                      await updateQuantity(item.id, Number(item.quantity) + 1, item.stock);
                    } catch (err) {
                      setError(err.response?.data?.message || err.message || "Unable to update quantity");
                    }
                  }}
                  disabled={Number(item.quantity) >= Number(item.stock)}
                  className="rounded-full border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeItem(item.id).catch((err) => {
                      setError(err.response?.data?.message || err.message || "Unable to remove item");
                    });
                  }}
                  className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-600"
                >
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      </PageCard>

      <PageCard title="Order Summary">
        <div className="space-y-4">
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Tax ({Math.round(taxRate * 100)}%)</span>
            <span>{formatCurrency(tax)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-base font-extrabold text-slate-900">
            <span>Total</span>
            <span>{formatCurrency(total)}</span>
          </div>

          <button
            type="button"
            onClick={() => navigate("/checkout")}
            className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white"
          >
            Proceed to Checkout
          </button>
          <button
            type="button"
            onClick={() => {
              clearCart().catch((err) => {
                setError(err.response?.data?.message || err.message || "Unable to clear cart");
              });
            }}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 font-semibold text-slate-700"
          >
            Clear Cart
          </button>
        </div>
      </PageCard>

      <ProductModal
        productId={selectedProductId}
        isOpen={Boolean(selectedProductId)}
        onClose={() => setSelectedProductId(null)}
      />
    </div>
  );
};

export default CartPage;
