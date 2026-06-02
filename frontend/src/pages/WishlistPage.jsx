import { useState } from "react";
import ProductModal from "../components/ProductModal";
import PageCard from "../components/PageCard";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { formatCurrency } from "../utils/formatters";
import { getImageUrl } from "../utils/images";

const WishlistPage = () => {
  const { items, removeFromWishlist, loadingWishlist } = useWishlist();
  const { addItem } = useCart();
  const [selectedProductId, setSelectedProductId] = useState(null);

  const handleAddToCart = async (product) => {
    await addItem(
      {
        product_id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1,
      },
      Number(product.inventory_quantity || 0)
    );
  };

  return (
    <PageCard title="Wishlist">
      {loadingWishlist ? (
        <p className="py-10 text-center text-sm text-slate-500">Loading wishlist...</p>
      ) : null}

      {!loadingWishlist && !items.length ? (
        <p className="py-10 text-center text-sm text-slate-500">Your wishlist is empty.</p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {items.map((product) => (
          <article key={product.id} className="rounded-3xl border border-slate-100 bg-slate-50 p-5">
            <img
              alt={product.name}
              className="mb-4 h-40 w-full rounded-2xl object-cover"
              src={getImageUrl(product.image)}
              onClick={() => setSelectedProductId(product.id)}
            />
            <button
              type="button"
              onClick={() => setSelectedProductId(product.id)}
              className="text-left text-xl font-extrabold text-slate-900"
            >
              {product.name}
            </button>
            <p className="mt-2 text-lg font-semibold text-brand-700">
              {formatCurrency(product.price)}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  handleAddToCart(product).catch(() => {});
                }}
                disabled={Number(product.inventory_quantity || 0) <= 0}
                className="flex-1 rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Add to Cart
              </button>
              <button
                type="button"
                onClick={() => removeFromWishlist(product.id)}
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>

      <ProductModal
        productId={selectedProductId}
        isOpen={Boolean(selectedProductId)}
        onClose={() => setSelectedProductId(null)}
        allowCartActions
      />
    </PageCard>
  );
};

export default WishlistPage;
