import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import ExportButton from "../components/ExportButton";
import PageCard from "../components/PageCard";
import PaginationControls from "../components/PaginationControls";
import { useAuth } from "../context/AuthContext";
import dashboardService from "../services/dashboardService";
import { formatDate } from "../utils/formatters";

const initialForm = {
  product_id: "",
  quantity: "",
  date: new Date().toISOString().slice(0, 10),
};

const SalesPage = () => {
  const { user } = useAuth();
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState({ startDate: "", endDate: "" });
  const [form, setForm] = useState(initialForm);
  const [modalOpen, setModalOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);

  const loadPage = async () => {
    const [salesData, productsData] = await Promise.all([
      dashboardService.getSales({
        page,
        limit: 8,
        search: deferredSearch,
        ...dateFilter,
      }),
      dashboardService.getProducts({ page: 1, limit: 100 }),
    ]);
    setSales(salesData.items);
    setPagination(salesData.pagination);
    setProducts(productsData.items);
  };

  useEffect(() => {
    loadPage();
  }, [page, deferredSearch, dateFilter.startDate, dateFilter.endDate]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, dateFilter.startDate, dateFilter.endDate]);

  const handleCloseModal = () => {
    setModalOpen(false);
    setForm(initialForm);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await dashboardService.addSale({
      product_id: Number(form.product_id),
      quantity: Number(form.quantity),
      date: form.date,
    });
    handleCloseModal();
    loadPage();
  };

  return (
    <>
      <PageCard
        title="Sales"
        action={
          <div className="flex gap-2">
            {user?.role === "admin" ? (
              <>
                <ExportButton
                  label="Export CSV"
                  onClick={() => dashboardService.exportResource("sales", "csv")}
                />
                <ExportButton
                  label="Export PDF"
                  onClick={() => dashboardService.exportResource("sales", "pdf")}
                />
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
                >
                  Add Sale
                </button>
              </>
            ) : null}
          </div>
        }
      >
        <div className="mb-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Search by product or date"
          />
          <input
            type="date"
            value={dateFilter.startDate}
            onChange={(e) =>
              setDateFilter((current) => ({
                ...current,
                startDate: e.target.value,
              }))
            }
            className="rounded-2xl border border-slate-200 px-4 py-3"
          />
          <input
            type="date"
            value={dateFilter.endDate}
            onChange={(e) =>
              setDateFilter((current) => ({
                ...current,
                endDate: e.target.value,
              }))
            }
            className="rounded-2xl border border-slate-200 px-4 py-3"
          />
        </div>

        <DataTable
          columns={[
            { key: "product_name", label: "Product" },
            { key: "quantity", label: "Quantity" },
            { key: "date", label: "Date", render: (value) => formatDate(value) },
          ]}
          rows={sales}
        />
        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </PageCard>

      {/* Add Sale Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={handleCloseModal}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">Add Sale</h2>
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            {/* Modal Form */}
            <form className="space-y-4" onSubmit={handleSubmit}>
              <select
                value={form.product_id}
                onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                required
              >
                <option value="">Select product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Quantity sold"
                required
              />
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                required
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white"
              >
                Add sale
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
};

export default SalesPage;