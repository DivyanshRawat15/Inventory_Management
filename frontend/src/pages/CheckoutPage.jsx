import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import PageCard from "../components/PageCard";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import dashboardService from "../services/dashboardService";
import { formatCurrency } from "../utils/formatters";

const createEmptyAddressForm = (user) => ({
  name: user?.name || "",
  phone: user?.number || "",
  address_line: "",
  city: "",
  state: "",
  pincode: "",
  is_default: false,
});

const formatSavedAddress = (address) =>
  [address.address_line, address.city, address.state, address.pincode].filter(Boolean).join(", ");

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, loadingCart, subtotal, tax, total, taxRate, clearCart } = useCart();
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.number || "",
    address: "",
    payment_method: "COD",
  });
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState(() => createEmptyAddressForm(user));
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponData, setCouponData] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [rewardBalance, setRewardBalance] = useState(null);
  const [rewardHistoryLoading, setRewardHistoryLoading] = useState(true);
  const [rewardPointsInput, setRewardPointsInput] = useState("");
  const [rewardData, setRewardData] = useState(null);
  const [rewardLoading, setRewardLoading] = useState(false);
  const [rewardError, setRewardError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const orderItems = useMemo(
    () =>
      items.map((item) => ({
        product_id: item.product_id,
        quantity: Number(item.quantity),
      })),
    [items]
  );

  const couponDiscountAmount = Number(couponData?.discountAmount || 0);
  const rewardDiscountAmount = Number(rewardData?.discountAmount || 0);
  const discountedSubtotal = Math.max(0, subtotal - couponDiscountAmount);
  const finalTotal = Math.max(0, total - couponDiscountAmount - rewardDiscountAmount);

  useEffect(() => {
    setAddressForm(createEmptyAddressForm(user));
    setForm((current) => ({
      ...current,
      name: user?.name || "",
      phone: user?.number || "",
    }));
  }, [user]);

  useEffect(() => {
    const loadAddresses = async () => {
      if (!user?.id) {
        return;
      }

      setLoadingAddresses(true);

      try {
        const data = await dashboardService.getAddresses(user.id);
        setAddresses(data);

        const defaultAddress = data.find((entry) => entry.is_default) || data[0];

        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.id);
          setForm((current) => ({
            ...current,
            name: defaultAddress.name || current.name,
            phone: defaultAddress.phone || current.phone,
            address: formatSavedAddress(defaultAddress),
          }));
        }
      } catch (err) {
        setAddressError(err.response?.data?.message || "Failed to load addresses");
      } finally {
        setLoadingAddresses(false);
      }
    };

    loadAddresses();
  }, [user]);

  useEffect(() => {
    const loadRewardBalance = async () => {
      setRewardHistoryLoading(true);

      try {
        const data = await dashboardService.getRewardBalance();
        setRewardBalance(data);
      } catch (_err) {
        setRewardBalance(null);
      } finally {
        setRewardHistoryLoading(false);
      }
    };

    loadRewardBalance();
  }, []);

  useEffect(() => {
    setCouponData(null);
    setCouponError("");
    setRewardData(null);
    setRewardError("");
    setRewardPointsInput("");
  }, [subtotal, items]);

  useEffect(() => {
    setRewardData(null);
    setRewardError("");
    setRewardPointsInput("");
  }, [couponDiscountAmount]);

  if (loadingCart) {
    return (
      <PageCard title="Checkout">
        <p className="py-10 text-center text-sm text-slate-500">Loading cart...</p>
      </PageCard>
    );
  }

  if (!items.length) {
    return <Navigate to="/cart" replace />;
  }

  const refreshAddresses = async (nextSelectedId = selectedAddressId) => {
    const data = await dashboardService.getAddresses(user.id);
    setAddresses(data);

    const preferred =
      data.find((entry) => Number(entry.id) === Number(nextSelectedId)) ||
      data.find((entry) => entry.is_default) ||
      data[0] ||
      null;

    if (preferred) {
      setSelectedAddressId(preferred.id);
      setForm((current) => ({
        ...current,
        name: preferred.name || current.name,
        phone: preferred.phone || current.phone,
        address: formatSavedAddress(preferred),
      }));
    } else {
      setSelectedAddressId(null);
    }
  };

  const refreshRewardBalance = async () => {
    const data = await dashboardService.getRewardBalance();
    setRewardBalance(data);
  };

  const handleAddressSelect = (address) => {
    setSelectedAddressId(address.id);
    setForm((current) => ({
      ...current,
      name: address.name || current.name,
      phone: address.phone || current.phone,
      address: formatSavedAddress(address),
    }));
  };

  const handleAddressSubmit = async (event) => {
    event.preventDefault();
    setAddressSaving(true);
    setAddressError("");

    try {
      if (editingAddressId) {
        await dashboardService.updateAddress(editingAddressId, addressForm);
      } else {
        await dashboardService.createAddress(addressForm);
      }

      await refreshAddresses(editingAddressId);
      setEditingAddressId(null);
      setAddressForm(createEmptyAddressForm(user));
    } catch (err) {
      setAddressError(err.response?.data?.message || "Failed to save address");
    } finally {
      setAddressSaving(false);
    }
  };

  const handleEditAddress = (address) => {
    setEditingAddressId(address.id);
    setAddressForm({
      name: address.name || "",
      phone: address.phone || "",
      address_line: address.address_line || "",
      city: address.city || "",
      state: address.state || "",
      pincode: address.pincode || "",
      is_default: Boolean(address.is_default),
    });
  };

  const handleDeleteAddress = async (id) => {
    setAddressError("");

    try {
      await dashboardService.deleteAddress(id);
      const nextSelected = Number(selectedAddressId) === Number(id) ? null : selectedAddressId;
      await refreshAddresses(nextSelected);
      if (editingAddressId === id) {
        setEditingAddressId(null);
        setAddressForm(createEmptyAddressForm(user));
      }
    } catch (err) {
      setAddressError(err.response?.data?.message || "Failed to delete address");
    }
  };

  const handleCouponApply = async () => {
    setCouponLoading(true);
    setCouponError("");

    try {
      const data = await dashboardService.applyCoupon({
        code: couponCode,
        subtotal,
      });
      setCouponData(data);
    } catch (err) {
      setCouponData(null);
      setCouponError(err.response?.data?.message || "Failed to apply coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRewardApply = async (points) => {
    setRewardLoading(true);
    setRewardError("");

    try {
      const data = await dashboardService.applyRewardPoints({
        points,
        subtotal: discountedSubtotal,
      });
      setRewardData(data);
      await refreshRewardBalance();
    } catch (err) {
      setRewardData(null);
      setRewardError(err.response?.data?.message || "Failed to apply reward points");
    } finally {
      setRewardLoading(false);
    }
  };

  const handleApplyMaxRewards = () => {
    const availablePoints = Number(rewardBalance?.points || 0);
    const step = Number(rewardBalance?.settings?.redeem_points || 0);
    const redeemValue = Number(rewardBalance?.settings?.redeem_value || 0);

    if (!availablePoints || !step || !redeemValue) {
      return;
    }

    const maxByBalance = Math.floor(availablePoints / step) * step;
    const maxUnitsBySubtotal = Math.floor(discountedSubtotal / redeemValue);
    const maxBySubtotal = maxUnitsBySubtotal * step;
    const maxPoints = Math.max(0, Math.min(maxByBalance, maxBySubtotal));

    setRewardPointsInput(String(maxPoints));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await dashboardService.createOrder({
        items: orderItems,
        address: form.address,
        phone: form.phone,
        payment_method: form.payment_method,
        coupon_code: couponData?.coupon?.code || "",
        reward_points_used: rewardData?.pointsUsed || 0,
      });
      await clearCart();
      navigate("/my-orders", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr]">
      {/* Checkout Card */}
      <PageCard title="Checkout">
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold uppercase tracking-[0.18em] text-slate-500">
                Saved Addresses
              </h3>
              {loadingAddresses ? <span className="text-sm text-slate-400">Loading...</span> : null}
            </div>

            <div className="grid gap-3">
              {addresses.map((address) => (
                <div
                  key={address.id}
                  className={`rounded-2xl border px-4 py-3 ${
                    Number(selectedAddressId) === Number(address.id)
                      ? "border-slate-950 bg-slate-50"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="text-sm text-slate-600">
                      <p className="font-semibold text-slate-900">
                        {address.name}
                        {address.is_default ? " (Default)" : ""}
                      </p>
                      <p>{address.phone}</p>
                      <p>{formatSavedAddress(address)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddressSelect(address)}
                        className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        Use
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditAddress(address)}
                        className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(address.id)}
                        className="rounded-full border border-red-200 px-3 py-2 text-xs font-semibold text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form className="grid gap-3 md:grid-cols-2" onSubmit={handleAddressSubmit}>
              <input
                value={addressForm.name}
                onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Address name"
              />
              <input
                value={addressForm.phone}
                onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Phone"
              />
              <textarea
                value={addressForm.address_line}
                onChange={(e) => setAddressForm({ ...addressForm, address_line: e.target.value })}
                className="min-h-24 w-full rounded-2xl border border-slate-200 px-4 py-3 md:col-span-2"
                placeholder="Address line"
              />
              <input
                value={addressForm.city}
                onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="City"
              />
              <input
                value={addressForm.state}
                onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="State"
              />
              <input
                value={addressForm.pincode}
                onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Pincode"
              />
              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={addressForm.is_default}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, is_default: e.target.checked })
                  }
                />
                Set as default address
              </label>
              <div className="md:col-span-2 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={addressSaving}
                  className="rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {addressSaving
                    ? "Saving..."
                    : editingAddressId
                      ? "Update Address"
                      : "Add Address"}
                </button>
                {editingAddressId ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddressId(null);
                      setAddressForm(createEmptyAddressForm(user));
                    }}
                    className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold text-slate-700"
                  >
                    Cancel Edit
                  </button>
                ) : null}
              </div>
            </form>

            {addressError ? <p className="text-sm text-red-600">{addressError}</p> : null}
          </section>

          <form className="space-y-4" onSubmit={handleSubmit}>
            {/* <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              placeholder="Name"
              required
            />
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              placeholder="Phone"
              required
            />
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="min-h-32 w-full rounded-2xl border border-slate-200 px-4 py-3"
              placeholder="Address"
              required
            /> */}
            <select
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3"
            >
              <option value="COD">Cash on Delivery</option>
            </select>

            {error ? <p className="text-sm text-red-600">{error}</p> : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Placing order..." : "Place Order"}
            </button>
          </form>
        </div>
      </PageCard>

      {/* Summary Card */}
      <PageCard title="Summary">
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.product_id} className="flex items-center justify-between text-sm text-slate-600">
              <span>
                {item.name} x {item.quantity}
              </span>
              <span>{formatCurrency(Number(item.price) * Number(item.quantity))}</span>
            </div>
          ))}

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-600">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>Tax ({Math.round(taxRate * 100)}%)</span>
            <span>{formatCurrency(tax)}</span>
          </div>
          {couponDiscountAmount > 0 ? (
            <div className="flex items-center justify-between text-sm text-emerald-600">
              <span>Coupon Discount</span>
              <span>-{formatCurrency(couponDiscountAmount)}</span>
            </div>
          ) : null}
          {rewardDiscountAmount > 0 ? (
            <div className="flex items-center justify-between text-sm text-emerald-600">
              <span>Reward Discount</span>
              <span>-{formatCurrency(rewardDiscountAmount)}</span>
            </div>
          ) : null}
          <div className="flex items-center justify-between text-base font-extrabold text-slate-900">
            <span>Final Price</span>
            <span>{formatCurrency(finalTotal)}</span>
          </div>

          {/* Coupon — moved from Checkout card */}
          <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 md:flex-row">
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3"
              placeholder="Coupon code"
            />
            <button
              type="button"
              onClick={handleCouponApply}
              disabled={couponLoading || !couponCode.trim()}
              className="rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {couponLoading ? "Applying..." : "Apply Coupon"}
            </button>
            {couponData ? (
              <button
                type="button"
                onClick={() => {
                  setCouponData(null);
                  setCouponCode("");
                  setCouponError("");
                }}
                className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold text-slate-700"
              >
                Remove
              </button>
            ) : null}
          </div>
          {couponData ? (
            <p className="text-sm text-emerald-600">
              Coupon {couponData.coupon.code} applied. Discount {formatCurrency(couponDiscountAmount)}.
            </p>
          ) : null}
          {couponError ? <p className="text-sm text-red-600">{couponError}</p> : null}

          {/* Reward Points — moved from Checkout card */}
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-[0.18em] text-slate-500">
                  Apply Reward Points
                </h3>
                {rewardHistoryLoading ? (
                  <p className="mt-1 text-sm text-slate-400">Loading reward balance...</p>
                ) : (
                  <p className="mt-1 text-sm text-slate-600">
                    Available: {Number(rewardBalance?.points || 0)} points
                    {rewardBalance ? ` (${formatCurrency(rewardBalance.equivalentValue || 0)})` : ""}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleApplyMaxRewards}
                className="rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                Max
              </button>
            </div>

            <div className="flex flex-col gap-3 md:flex-row">
              <input
                value={rewardPointsInput}
                onChange={(e) => setRewardPointsInput(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3"
                placeholder="Reward points"
              />
              <button
                type="button"
                onClick={() => handleRewardApply(rewardPointsInput)}
                disabled={rewardLoading || !rewardPointsInput.trim()}
                className="rounded-2xl bg-slate-950 px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {rewardLoading ? "Applying..." : "Apply Rewards"}
              </button>
              {rewardData ? (
                <button
                  type="button"
                  onClick={() => {
                    setRewardData(null);
                    setRewardPointsInput("");
                    setRewardError("");
                  }}
                  className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold text-slate-700"
                >
                  Remove
                </button>
              ) : null}
            </div>

            {rewardBalance?.settings?.is_enabled === false ? (
              <p className="text-sm text-slate-500">Reward points are currently disabled.</p>
            ) : null}
            {rewardData ? (
              <p className="text-sm text-emerald-600">
                Redeeming {rewardData.pointsUsed} points for {formatCurrency(rewardDiscountAmount)}.
              </p>
            ) : null}
            {rewardError ? <p className="text-sm text-red-600">{rewardError}</p> : null}
          </div>
        </div>
      </PageCard>
    </div>
  );
};

export default CheckoutPage;
