import { useDeferredValue, useEffect, useState } from "react";
import OrderDetailsModal from "../components/OrderDetailsModal";
import ProductModal from "../components/ProductModal";
import PaginationControls from "../components/PaginationControls";
import PageCard from "../components/PageCard";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import dashboardService from "../services/dashboardService";
import { formatCurrency, formatDate } from "../utils/formatters";
import { getImageUrl } from "../utils/images";

const MyOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    pending: 0,
    processing: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("desc");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const { user } = useAuth();
  const deferredSearch = useDeferredValue(search);

  const loadOrders = async () => {
    const data = await dashboardService.getMyOrders({
      page,
      limit: 6,
      search: deferredSearch,
      sort,
    });
    setOrders(data.items);
    setSummary(data.summary);
    setPagination(data.pagination);
  };

  useEffect(() => {
    loadOrders();
  }, [page, deferredSearch, sort]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, sort]);

  const handleCancel = async (id) => {
    await dashboardService.cancelMyOrder(id);
    loadOrders();
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total Orders" value={summary.totalOrders} accent="bg-sky-100" />
        <StatCard label="Pending" value={summary.pending} accent="bg-amber-100" />
        <StatCard label="Processing" value={summary.processing} accent="bg-cyan-100" />
        <StatCard label="Delivered" value={summary.delivered} accent="bg-emerald-100" />
        <StatCard label="Cancelled" value={summary.cancelled} accent="bg-rose-100" />
      </section>

      <PageCard title="My Orders">
        <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 lg:max-w-sm"
            placeholder="Search by product name"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>

        <div className="grid gap-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="flex flex-col gap-4 rounded-3xl border border-slate-100 bg-slate-50 p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-center gap-4">
                <img
                  alt={order.product_name}
                  className="h-20 w-20 rounded-2xl object-cover"
                  src={getImageUrl(order.image)}
                  onClick={() => setSelectedProductId(order.product_id)}
                />
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedProductId(order.product_id)}
                    className="text-left text-lg font-extrabold text-slate-900"
                  >
                    {order.product_name}
                  </button>
                  <p className="mt-1 text-sm text-slate-500">
                    Quantity: {order.quantity} | {formatCurrency(order.price)} each
                  </p>
                  <p className="mt-1 text-sm text-slate-500">{formatDate(order.created_at)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold uppercase text-slate-700">
                  {order.status}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedOrder({
                      ...order,
                      user_name: user?.name,
                      user_email: user?.email,
                    })
                  }
                  className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700"
                >
                  View
                </button>
                {["pending", "processing"].includes(order.status) ? (
                  <button
                    type="button"
                    onClick={() => handleCancel(order.id)}
                    className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600"
                  >
                    Cancel
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </PageCard>

      <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      <ProductModal
        productId={selectedProductId}
        isOpen={Boolean(selectedProductId)}
        onClose={() => setSelectedProductId(null)}
      />
    </div>
  );
};

export default MyOrdersPage;
