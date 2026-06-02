import { useDeferredValue, useEffect, useState } from "react";
import DataTable from "../components/DataTable";
import PaginationControls from "../components/PaginationControls";
import PageCard from "../components/PageCard";
import dashboardService from "../services/dashboardService";
import { formatCurrency, formatDate } from "../utils/formatters";

const USER_SEARCH_LIMIT = 10;

const createInitialForm = () => ({
  code: "",
  discount_type: "percentage",
  discount_value: "",
  min_order_amount: "0",
  max_discount_amount: "",
  start_date: "",
  expiry_date: "",
  usage_limit: "",
  per_user_limit: "1",
  is_active: true,
});

const CouponsPage = () => {
  const [form, setForm] = useState(createInitialForm());
  const [coupons, setCoupons] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [selectedCoupon, setSelectedCoupon] = useState(null);
  const [couponDetails, setCouponDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userOptions, setUserOptions] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const deferredUserSearch = useDeferredValue(userSearch);

  const loadCoupons = async () => {
    const data = await dashboardService.getCoupons({
      page,
      limit: 8,
      search: deferredSearch,
    });

    setCoupons(data.items);
    setPagination(data.pagination);
  };

  useEffect(() => {
    loadCoupons();
  }, [page, deferredSearch]);

  useEffect(() => {
    setPage(1);
  }, [deferredSearch]);

  useEffect(() => {
    const loadUsers = async () => {
      setLoadingUsers(true);

      try {
        const data = await dashboardService.getUsers({
          page: 1,
          limit: USER_SEARCH_LIMIT,
          search: deferredUserSearch,
        });
        setUserOptions(data.items || []);
      } catch (_err) {
        setUserOptions([]);
      } finally {
        setLoadingUsers(false);
      }
    };

    loadUsers();
  }, [deferredUserSearch]);

  const handleSelectUser = (user) => {
    setSelectedUsers((current) =>
      current.some((entry) => Number(entry.id) === Number(user.id)) ? current : [...current, user]
    );
    setUserSearch("");
    setUserOptions([]);
  };

  const handleRemoveUser = (id) => {
    setSelectedUsers((current) => current.filter((user) => Number(user.id) !== Number(id)));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await dashboardService.createCoupon({
        ...form,
        allowed_users: selectedUsers.map((user) => Number(user.id)),
      });
      setForm(createInitialForm());
      setSelectedUsers([]);
      setUserSearch("");
      setUserOptions([]);
      await loadCoupons();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create coupon");
    } finally {
      setSaving(false);
    }
  };

  const handleView = async (coupon) => {
    setSelectedCoupon(coupon);
    setCouponDetails(null);
    setLoadingDetails(true);

    try {
      const data = await dashboardService.getCouponUsages(coupon.id);
      setCouponDetails(data);
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedCoupon(null);
    setCouponDetails(null);
  };

  return (
    <div className="space-y-6">
      <PageCard title="Create Coupon">
        <form className="grid gap-3 md:grid-cols-2" onSubmit={handleSubmit}>
          <input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Code"
          />
          <select
            value={form.discount_type}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
          >
            <option value="percentage">Percentage</option>
            <option value="fixed">Amount</option>
          </select>
          <input
            value={form.discount_value}
            onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Discount value"
          />
          <input
            value={form.min_order_amount}
            onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Minimum order amount"
          />
          <input
            value={form.max_discount_amount}
            onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Max discount amount"
          />
          <input
            type="date"
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
          />
          <input
            type="date"
            value={form.expiry_date}
            onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
          />
          <input
            value={form.usage_limit}
            onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Usage limit"
          />
          <input
            value={form.per_user_limit}
            onChange={(e) => setForm({ ...form, per_user_limit: e.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            placeholder="Per user limit"
          />
          <div className="relative md:col-span-2">
            <div className="rounded-2xl border border-slate-200 px-4 py-3">
              <div className="mb-2 flex flex-wrap gap-2">
                {selectedUsers.map((user) => (
                  <span
                    key={user.id}
                    className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    #{user.id} {user.name}
                    <button
                      type="button"
                      onClick={() => handleRemoveUser(user.id)}
                      className="text-slate-500 hover:text-slate-900"
                    >
                      x
                    </button>
                  </span>
                ))}
              </div>
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full border-0 p-0 outline-none"
                placeholder="Search allowed users by name, email, or user ID"
              />
            </div>

            {(userSearch.trim() || loadingUsers) && (
              <div className="absolute z-20 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                {loadingUsers ? (
                  <p className="px-3 py-2 text-sm text-slate-500">Searching users...</p>
                ) : userOptions.length ? (
                  userOptions
                    .filter(
                      (user) => !selectedUsers.some((selectedUser) => Number(selectedUser.id) === Number(user.id))
                    )
                    .map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => handleSelectUser(user)}
                        className="block w-full rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100"
                      >
                        #{user.id} {user.name} ({user.email})
                      </button>
                    ))
                ) : (
                  <p className="px-3 py-2 text-sm text-slate-500">No users found.</p>
                )}
              </div>
            )}
          </div>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-600 md:col-span-2">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            Active coupon
          </label>

          {error ? <p className="text-sm text-red-600 md:col-span-2">{error}</p> : null}

          <button
            type="submit"
            disabled={saving}
            className="rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saving..." : "Create Coupon"}
          </button>
        </form>
      </PageCard>

      <PageCard title="Coupons">
        <div className="mb-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 lg:max-w-sm"
            placeholder="Search by code or allowed users"
          />
        </div>

        <DataTable
          columns={[
            { key: "code", label: "Code" },
            {
              key: "discount_value",
              label: "Discount",
              render: (value, row) =>
                row.discount_type === "percentage" ? `${value}%` : formatCurrency(value),
            },
            {
              key: "min_order_amount",
              label: "Min Order",
              render: (value) => formatCurrency(value),
            },
            {
              key: "used_count",
              label: "Usage",
              render: (value, row) =>
                `${value}${row.usage_limit ? ` / ${row.usage_limit}` : ""}`,
            },
            { key: "per_user_limit", label: "Per User" },
            {
              key: "is_active",
              label: "Status",
              render: (value) => (value ? "Active" : "Inactive"),
            },
            { key: "created_at", label: "Created", render: (value) => formatDate(value) },
            {
              key: "view",
              label: "View",
              render: (_value, row) => (
                <button
                  type="button"
                  onClick={() => handleView(row)}
                  className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  View
                </button>
              ),
            },
          ]}
          rows={coupons}
        />
        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </PageCard>

      {/* Modal */}
      {selectedCoupon ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={handleCloseModal} // 👈 click outside to close
        >
          <div
            className="w-full max-w-6xl rounded-3xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()} // 👈 prevent closing when clicking inside
          >
            {/* Modal Header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-slate-900">
                Coupon Usage: {selectedCoupon.code}
              </h2>
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                Close
              </button>
            </div>

            {/* Modal Body */}
            {loadingDetails ? (
              <p className="text-sm text-slate-500">Loading usage details...</p>
            ) : (
              <DataTable
                columns={[
                  {
                    key: "user_name",
                    label: "User",
                    render: (_value, row) => `${row.user_name} (${row.user_email})`,
                  },
                  { key: "order_number", label: "Order" },
                  { key: "status", label: "Order Status" },
                  { key: "used_at", label: "Used On", render: (value) => formatDate(value) },
                ]}
                rows={couponDetails?.usages || []}
                emptyText="No coupon usages yet."
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default CouponsPage;
