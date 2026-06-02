import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import ExportButton from "../components/ExportButton";
import PageCard from "../components/PageCard";
import PaginationControls from "../components/PaginationControls";
import { useAuth } from "../context/AuthContext";
import dashboardService from "../services/dashboardService";
import { formatCurrency } from "../utils/formatters";

const InventoryPage = () => {
  const { user } = useAuth();
  const [inventory, setInventory] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [lowStockFilter, setLowStockFilter] = useState("");
  const [editMap, setEditMap] = useState({});
  const deferredSearch = useDeferredValue(search);

  const loadInventory = async () => {
    const data = await dashboardService.getInventory({
      page,
      limit: 8,
      search: deferredSearch,
      lowStock: lowStockFilter,
    });
    setInventory(data.items);
    setPagination(data.pagination);
    setEditMap(
      data.items.reduce((accumulator, item) => {
        accumulator[item.product_id] = item.quantity;
        return accumulator;
      }, {})
    );
  };

  useEffect(() => {
    loadInventory();
  }, [page, deferredSearch, lowStockFilter]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, lowStockFilter]);

  const handleSave = async (productId) => {
    await dashboardService.updateInventory({
      product_id: productId,
      quantity: Number(editMap[productId]),
    });
    loadInventory();
  };

  return (
    <PageCard
      title="Inventory"
      action={
        user?.role === "admin" ? (
          <div className="flex gap-2">
            <ExportButton
              label="Export CSV"
              onClick={() => dashboardService.exportResource("inventory", "csv")}
            />
            <ExportButton
              label="Export PDF"
              onClick={() => dashboardService.exportResource("inventory", "pdf")}
            />
          </div>
        ) : null
      }
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 lg:max-w-sm"
          placeholder="Search by product"
        />
        <select
          value={lowStockFilter}
          onChange={(e) => setLowStockFilter(e.target.value)}
          className="rounded-2xl border border-slate-200 px-4 py-3"
        >
          <option value="">All inventory</option>
          <option value="true">Low stock </option>
          <option value="false">Healthy stock</option>
        </select>
      </div>

      <DataTable
        columns={[
          { key: "name", label: "Product" },
          { key: "category", label: "Category" },
          { key: "price", label: "Price", render: (value) => formatCurrency(value) },
          {
            key: "quantity",
            label: "Quantity",
            render: (_value, row) => (
              <input
                type="number"
                value={editMap[row.product_id] ?? row.quantity}
                onChange={(e) =>
                  setEditMap((current) => ({ ...current, [row.product_id]: e.target.value }))
                }
                className="w-24 rounded-xl border border-slate-200 px-3 py-2"
                disabled={user?.role !== "admin"}
              />
            ),
          },
          {
            key: "predictedDemand",
            label: "Predicted / Day",
          },
          {
            key: "lowStock",
            label: "Status",
            render: (value) =>
              value ? (
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                  Low stock
                </span>
              ) : (
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
                  Healthy
                </span>
              ),
          },
          ...(user?.role === "admin"
            ? [
                {
                  key: "actions",
                  label: "Actions",
                  render: (_value, row) => (
                    <button
                      type="button"
                      onClick={() => handleSave(row.product_id)}
                      className="rounded-full bg-slate-950 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                  ),
                },
              ]
            : []),
        ]}
        rows={inventory}
      />
      <PaginationControls pagination={pagination} onPageChange={setPage} />
    </PageCard>
  );
};

export default InventoryPage;
