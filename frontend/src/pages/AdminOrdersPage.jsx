import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import OrderDetailsModal from "../components/OrderDetailsModal";
import PaginationControls from "../components/PaginationControls";
import PageCard from "../components/PageCard";
import dashboardService from "../services/dashboardService";
import { formatDate } from "../utils/formatters";

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [statusMap, setStatusMap] = useState({});
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const deferredSearch = useDeferredValue(search);

  const optionsByCurrentStatus = {
    pending: ["processing", "cancelled"],
    processing: ["delivered", "cancelled"],
    delivered: [],
    cancelled: [],
  };

  const loadOrders = async () => {
    const data = await dashboardService.getAdminOrders({
      page,
      limit: 8,
      search: deferredSearch,
      status,
    });
    setOrders(data.items);
    setPagination(data.pagination);
    setStatusMap(
      data.items.reduce((accumulator, order) => {
        const options = optionsByCurrentStatus[order.status] || [];
        accumulator[order.id] = options[0] || order.status;
        return accumulator;
      }, {})
    );
  };

  useEffect(() => {
    loadOrders();
  }, [page, deferredSearch, status]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, status]);

  const handleUpdate = async (id) => {
    await dashboardService.updateAdminOrder(id, { status: statusMap[id] });
    loadOrders();
  };

  return (
    <PageCard title="Orders">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 lg:max-w-sm"
          placeholder="Search by product, customer, or email"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-2xl border border-slate-200 px-4 py-3"
        >
          <option value="">All</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <DataTable
        columns={[
          { key: "user_name", label: "Customer" },
          { key: "user_email", label: "Email" },
          { key: "product_name", label: "Product" },
          { key: "quantity", label: "Quantity" },
          { key: "created_at", label: "Date", render: (value) => formatDate(value) },
          { key: "status", label: "Current Status" },
          {
            key: "view",
            label: "View",
            render: (_value, row) => (
              <button
                type="button"
                onClick={() => setSelectedOrder(row)}
                className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                View
              </button>
            ),
          },
          {
            key: "next_status",
            label: "Update Status",
            render: (_value, row) =>
              optionsByCurrentStatus[row.status]?.length ? (
                <div className="flex gap-2">
                  <select
                    value={statusMap[row.id] || optionsByCurrentStatus[row.status][0]}
                    onChange={(e) =>
                      setStatusMap((current) => ({ ...current, [row.id]: e.target.value }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2"
                  >
                    {optionsByCurrentStatus[row.status].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleUpdate(row.id)}
                    className="rounded-full bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <span className="text-sm text-slate-400">Locked</span>
              ),
          },
        ]}
        rows={orders}
      />
      <PaginationControls pagination={pagination} onPageChange={setPage} />
      <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </PageCard>
  );
};

export default AdminOrdersPage;