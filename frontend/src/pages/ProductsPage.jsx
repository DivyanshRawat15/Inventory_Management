import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import ExportButton from "../components/ExportButton";
import PageCard from "../components/PageCard";
import PaginationControls from "../components/PaginationControls";
import ProductModal from "../components/ProductModal";
import dashboardService from "../services/dashboardService";
import { formatCurrency } from "../utils/formatters";

const initialForm = {
  name: "",
  price: "",
  category: "",
  inventory_quantity: "",
  description: "",
};

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const [importFile, setImportFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");

  const loadProducts = async () => {
    const data = await dashboardService.getProducts({
      page,
      limit: 8,
      search: deferredSearch,
      stockFilter,
    });
    setProducts(data.items);
    setPagination(data.pagination);
  };

  useEffect(() => {
    loadProducts();
  }, [page, deferredSearch, stockFilter]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch, stockFilter]);

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setImageFile(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const payload = {
      name: form.name,
      price: Number(form.price),
      category: form.category,
      inventory_quantity: Number(form.inventory_quantity),
      description: form.description,
    };

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => formData.append(key, value));
    if (imageFile) {
      formData.append("image", imageFile);
    }

    if (editingId) {
      await dashboardService.updateProduct(editingId, formData);
    } else {
      await dashboardService.createProduct(formData);
    }

    handleCloseModal();
    loadProducts();
  };

  const handleEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      price: String(product.price),
      category: product.category,
      inventory_quantity: String(product.inventory_quantity ?? product.quantity ?? 0),
      description: product.description || "",
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const handleDelete = async (id) => {
    await dashboardService.deleteProduct(id);
    if (editingId === id) {
      handleCloseModal();
    }
    loadProducts();
  };

  const handleImport = async () => {
    if (!importFile) {
      return;
    }

    const formData = new FormData();
    formData.append("file", importFile);
    setImportMessage("");
    setImportError("");

    try {
      const response = await dashboardService.importProducts(formData);
      setImportMessage(
        `${response.message}. Imported: ${response.imported}. Skipped: ${response.skipped || 0}.`
      );
      setImportFile(null);
      loadProducts();
    } catch (error) {
      const details = error.response?.data?.details;
      const detailMessage = Array.isArray(details?.slice?.(0, 3))
        ? details
            .slice(0, 3)
            .map((item) => `Row ${item.row}: ${item.errors.join(", ")}`)
            .join(" | ")
        : "";

      setImportError(
        [error.response?.data?.message || "Import failed", detailMessage].filter(Boolean).join(" ")
      );
    }
  };

  return (
    <>
      <PageCard
        title="Products"
        action={
          <div className="flex flex-wrap gap-2">
            
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="max-w-[220px] rounded-full border border-slate-200 px-3 py-2 text-sm"
            />
            <ExportButton label="Import CSV" onClick={handleImport} />
            <ExportButton
              label="Export CSV"
              onClick={() => dashboardService.exportResource("products", "csv")}
            />
            <ExportButton
              label="Export PDF"
              onClick={() => dashboardService.exportResource("products", "pdf")}
            />
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
            >
              Add Product
            </button>
          </div>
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
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            className="rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="">Filter by stock</option>
            <option value="healthy">Healthy Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out-of-Stock</option>
          </select>
        </div>

        {importMessage ? <p className="mb-4 text-sm text-emerald-600">{importMessage}</p> : null}
        {importError ? <p className="mb-4 text-sm text-red-600">{importError}</p> : null}

        <DataTable
          columns={[
            {
              key: "name",
              label: "Name",
              render: (value, row) => (
                <button
                  type="button"
                  onClick={() => setSelectedProductId(row.id)}
                  className="font-semibold text-slate-900"
                >
                  {value}
                </button>
              ),
            },
            { key: "category", label: "Category" },
            { key: "price", label: "Price", render: (value) => formatCurrency(value) },
            { key: "quantity", label: "Product Qty" },
            {
              key: "actions",
              label: "Actions",
              render: (_value, row) => (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProductId(row.id)}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(row)}
                    className="rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(row.id)}
                    className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600"
                  >
                    Delete
                  </button>
                </div>
              ),
            },
          ]}
          rows={products}
        />
        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </PageCard>

      {/* Add/Edit Product Modal */}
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
              <h2 className="text-lg font-extrabold text-slate-900">
                {editingId ? "Edit Product" : "Add Product"}
              </h2>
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
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Product name"
                required
              />
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Price"
                required
              />
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Category"
                required
              />
              <input
                type="number"
                min="0"
                value={form.inventory_quantity}
                onChange={(e) => setForm({ ...form, inventory_quantity: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Product quantity"
                required
              />
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="min-h-28 w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Description"
              />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              />
              <button
                type="submit"
                className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white"
              >
                {editingId ? "Update product" : "Add product"}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      <ProductModal
        productId={selectedProductId}
        isOpen={Boolean(selectedProductId)}
        onClose={() => setSelectedProductId(null)}
      />
    </>
  );
};

export default ProductsPage;