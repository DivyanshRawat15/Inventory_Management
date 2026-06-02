import { useDeferredValue, useEffect, useState } from "react";
import ProductModal from "../components/ProductModal";
import PageCard from "../components/PageCard";
import PaginationControls from "../components/PaginationControls";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import dashboardService from "../services/dashboardService";
import { formatCurrency } from "../utils/formatters";
import { getImageUrl } from "../utils/images";

const ShopPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({
    page: 1,
    search: "",
    category: "",
    sort: "",
  });
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [modalQuantity, setModalQuantity] = useState(1);
  const { itemCount } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const deferredSearch = useDeferredValue(filters.search);

  const loadProducts = async () => {
    const data = await dashboardService.getProducts({
      page: filters.page,
      limit: 8,
      search: deferredSearch,
      category: filters.category,
      sort: filters.sort,
    });

    setProducts(data.items);
    setCategories((current) => {
      const merged = new Set([...current, ...data.items.map((item) => item.category).filter(Boolean)]);
      return Array.from(merged);
    });
    setPagination(data.pagination);
    setQuantities((current) => {
      const next = { ...current };
      data.items.forEach((item) => {
        if (!next[item.id]) {
          next[item.id] = 1;
        }
      });
      return next;
    });
  };

  useEffect(() => {
    loadProducts();
  }, [filters.page, deferredSearch, filters.category, filters.sort]);

  useEffect(() => {
    setFilters((current) => ({ ...current, page: 1 }));
  }, [deferredSearch, filters.category, filters.sort]);

  const openProductModal = (productId, quantity = 1) => {
    setSelectedProductId(productId);
    setModalQuantity(quantity);
  };

  return (
    <div className="space-y-6">
      <PageCard title="Shop">
        <div className="mb-6 grid gap-3 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
          <input
            value={filters.search}
            onChange={(e) => setFilters((current) => ({ ...current, search: e.target.value }))}
            className="rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Search products"
          />
          <select
            value={filters.category}
            onChange={(e) => setFilters((current) => ({ ...current, category: e.target.value }))}
            className="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select
            value={filters.sort}
            onChange={(e) => setFilters((current) => ({ ...current, sort: e.target.value }))}
            className="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="">Sort products</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>

        <div className="mb-5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
          {message ? <p className="text-sm text-emerald-600">{message}</p> : <span />}
          <p className="text-sm font-semibold text-slate-500">Cart items: {itemCount}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {products.map((product) => {
            const inStock = Number(product.quantity) > 0;

            return (
              <article
                key={product.id}
                className="relative rounded-3xl border border-slate-100 bg-slate-50 p-5"
              >
                <button
                  type="button"
                  onClick={() => {
                    toggleWishlist(product.id).catch(() => {});
                  }}
                  className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {isWishlisted(product.id) ? "❤️" : "🤍"}
                </button>
                <img
                  alt={product.name}
                  className="mb-4 h-40 w-full rounded-2xl object-cover"
                  src={getImageUrl(product.image)}
                  onClick={() => openProductModal(product.id, Number(quantities[product.id] || 1))}
                />
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  {product.category}
                </p>
                <button
                  type="button"
                  onClick={() => openProductModal(product.id, Number(quantities[product.id] || 1))}
                  className="mt-3 text-left text-xl font-extrabold text-slate-900"
                >
                  {product.name}
                </button>
                <p className="mt-2 text-lg font-semibold text-brand-700">
                  {formatCurrency(product.price)}
                </p>
                {/* <p className="mt-2 text-sm text-slate-500">
                  {product.description || "No description added"}
                </p> */}
                <p className={`mt-2 text-sm font-semibold ${inStock ? "text-emerald-600" : "text-red-600"}`}>
                  {inStock ? "Available" : "Not Available"}
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max={product.quantity}
                    value={quantities[product.id] || 1}
                    onChange={(e) =>
                      setQuantities((current) => ({
                        ...current,
                        [product.id]: e.target.value,
                      }))
                    }
                    className="w-20 rounded-2xl border border-slate-200 px-3 py-2"
                    disabled={!inStock}
                  />
                  <button
                    type="button"
                    onClick={() => openProductModal(product.id, Number(quantities[product.id] || 1))}
                    disabled={!inStock}
                    className="flex-1 rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Add to Cart
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <PaginationControls
          pagination={pagination}
          onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
        />
      </PageCard>

      <ProductModal
        productId={selectedProductId}
        isOpen={Boolean(selectedProductId)}
        onClose={() => setSelectedProductId(null)}
        allowCartActions
        initialQuantity={modalQuantity}
        onAdded={(product) => setMessage(`${product.name} added to cart`)}
      />
    </div>
  );
};

export default ShopPage;
