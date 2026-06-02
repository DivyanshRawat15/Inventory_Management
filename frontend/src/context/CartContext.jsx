import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import dashboardService from "../services/dashboardService";

const CART_STORAGE_KEY = "cart";
const TAX_RATE = 0.18;

const CartContext = createContext(null);

const readLegacyCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_error) {
    return [];
  }
};

const clearLegacyCart = () => {
  localStorage.removeItem(CART_STORAGE_KEY);
};

export const CartProvider = ({ children }) => {
  const { user, loading } = useAuth();
  const [items, setItems] = useState([]);
  const [loadingCart, setLoadingCart] = useState(false);

  const refreshCart = async () => {
    if (!user?.id) {
      setItems([]);
      return [];
    }

    setLoadingCart(true);

    try {
      const data = await dashboardService.getCart(user.id);
      setItems(data);
      return data;
    } finally {
      setLoadingCart(false);
    }
  };

  const syncLegacyCart = async () => {
    const legacyItems = readLegacyCart();

    if (!user?.id || !legacyItems.length) {
      clearLegacyCart();
      return;
    }

    for (const item of legacyItems) {
      if (!Number.isInteger(Number(item.product_id)) || Number(item.quantity) <= 0) {
        continue;
      }

      try {
        await dashboardService.addToCart({
          product_id: Number(item.product_id),
          quantity: Number(item.quantity),
        });
      } catch (_error) {
        // Ignore individual sync failures so the rest of the cart can still migrate.
      }
    }

    clearLegacyCart();
  };

  useEffect(() => {
    const loadCart = async () => {
      if (loading) {
        return;
      }

      if (!user?.id) {
        setItems([]);
        return;
      }

      await syncLegacyCart();
      await refreshCart();
    };

    loadCart();
  }, [loading, user?.id]);

  const addItem = async (item, availableStock) => {
    const quantity = Number(item.quantity || 1);

    if (!user?.id) {
      throw new Error("Please login to add items to cart");
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("Enter a valid quantity");
    }

    const currentItem = items.find((entry) => Number(entry.product_id) === Number(item.product_id));
    const nextQuantity = Number(currentItem?.quantity || 0) + quantity;

    if (nextQuantity > Number(availableStock)) {
      throw new Error("Requested quantity exceeds available stock");
    }

    await dashboardService.addToCart({
      product_id: item.product_id,
      quantity,
    });
    await refreshCart();
  };

  const updateQuantity = async (cartItemId, quantity, availableStock) => {
    const nextQuantity = Number(quantity);

    if (!user?.id) {
      throw new Error("Please login to update cart");
    }

    if (nextQuantity <= 0) {
      await removeItem(cartItemId);
      return;
    }

    if (nextQuantity > Number(availableStock)) {
      throw new Error("Requested quantity exceeds available stock");
    }

    await dashboardService.updateCartItem(cartItemId, { quantity: nextQuantity });
    await refreshCart();
  };

  const removeItem = async (cartItemId) => {
    if (!user?.id) {
      return;
    }

    await dashboardService.removeCartItem(cartItemId);
    await refreshCart();
  };

  const clearCart = async () => {
    if (!user?.id) {
      setItems([]);
      return;
    }

    await dashboardService.clearCart(user.id);
    setItems([]);
  };

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);

  return (
    <CartContext.Provider
      value={{
        items,
        loadingCart,
        refreshCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        subtotal,
        tax,
        total,
        itemCount,
        taxRate: TAX_RATE,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
