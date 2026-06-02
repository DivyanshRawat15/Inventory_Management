import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import dashboardService from "../services/dashboardService";
import { formatCurrency } from "../utils/formatters";
import { getImageUrl } from "../utils/images";

const ProductModal = ({
  productId,
  isOpen,
  onClose,
  allowCartActions = false,
  initialQuantity = 1,
  onAdded,
}) => {
  const { addItem } = useCart();
  const { user } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [wishlistSubmitting, setWishlistSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !productId) {
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError("");
    setQuantity(initialQuantity);

    dashboardService
      .getProduct(productId)
      .then((data) => {
        if (isMounted) {
          setProduct(data);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError(err.response?.data?.message || "Failed to load product details");
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [initialQuantity, isOpen, productId]);

  if (!isOpen) {
    return null;
  }

  const stock = Number(product?.inventory_quantity || 0);
  const inStock = stock > 0;
  const wishlisted = product ? isWishlisted(product.id) : false;

  const handleToggleWishlist = async () => {
    if (!product) {
      return;
    }

    setWishlistSubmitting(true);
    setError("");

    try {
      await toggleWishlist(product.id);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to update wishlist");
    } finally {
      setWishlistSubmitting(false);
    }
  };

  const handleAddToCart = async () => {
    if (!product) {
      return;
    }

    const parsedQuantity = Number(quantity);

    setSubmitting(true);
    setError("");

    try {
      if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
        throw new Error("Enter a valid quantity");
      }

      await addItem(
        {
          product_id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          quantity: parsedQuantity,
        },
        stock
      );
      onAdded?.(product);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to add product to cart");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-4 py-6">
      <div className="w-full max-w-3xl rounded-[2rem] bg-white p-6 shadow-panel">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Product Details</p>
            <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
              {product?.name || "Loading..."}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {user?.role !== "admin" ? (
              <button
                type="button"
                onClick={handleToggleWishlist}
                disabled={wishlistSubmitting || !product}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {wishlisted ? "❤️" : "🤍"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
            >
              Close
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-slate-500">Loading product details...</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-[280px_1fr]">
            <img
              alt={product?.name}
              className="h-72 w-full rounded-3xl object-cover"
              src={getImageUrl(product?.image)}
            />

            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-500">{product?.category}</p>
                <p className="mt-2 text-2xl font-extrabold text-brand-700">
                  {formatCurrency(product?.price)}
                </p>
              </div>

              <p className="text-sm leading-6 text-slate-600">
                {product?.description || "No description added"}
              </p>

              <p className={`text-sm font-semibold ${inStock ? "text-emerald-600" : "text-red-600"}`}>
                {inStock ? `Available (${stock} in stock)` : "Not available"}
              </p>

              {allowCartActions ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-semibold text-slate-700">Quantity</label>
                    <input
                      type="number"
                      min="1"
                      max={stock || 1}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      className="w-24 rounded-2xl border border-slate-200 px-3 py-2"
                      disabled={!inStock || submitting}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!inStock || submitting}
                    className="rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? "Adding..." : "Add to Cart"}
                  </button>
                </div>
              ) : null}

              {error ? <p className="text-sm text-red-600">{error}</p> : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductModal;
