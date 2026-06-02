import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import dashboardService from "../services/dashboardService";

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { user, loading } = useAuth();
  const [items, setItems] = useState([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);

  const refreshWishlist = async () => {
    if (!user?.id) {
      setItems([]);
      return [];
    }

    setLoadingWishlist(true);

    try {
      const data = await dashboardService.getWishlist(user.id);
      setItems(data);
      return data;
    } finally {
      setLoadingWishlist(false);
    }
  };

  useEffect(() => {
    if (!loading) {
      refreshWishlist();
    }
  }, [loading, user?.id]);

  const isWishlisted = (productId) =>
    items.some((item) => Number(item.id) === Number(productId));

  const toggleWishlist = async (productId) => {
    if (!user?.id) {
      return false;
    }

    if (isWishlisted(productId)) {
      await dashboardService.removeFromWishlist(productId);
    } else {
      await dashboardService.addToWishlist(productId);
    }

    await refreshWishlist();
    return true;
  };

  const removeFromWishlist = async (productId) => {
    await dashboardService.removeFromWishlist(productId);
    await refreshWishlist();
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        loadingWishlist,
        refreshWishlist,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => useContext(WishlistContext);
