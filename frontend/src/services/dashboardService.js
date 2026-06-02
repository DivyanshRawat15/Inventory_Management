import api from "./api";

const downloadCsv = async (endpoint, filename) => {
  const response = await api.get(endpoint, { responseType: "blob" });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: "text/csv" }));
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(blobUrl);
};

const downloadFile = async (endpoint, filename, mimeType) => {
  const response = await api.get(endpoint, { responseType: "blob" });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: mimeType }));
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(blobUrl);
};

const dashboardService = {
  getUsers: async (params = {}) => (await api.get("/users", { params })).data,
  createUser: async (payload) => (await api.post("/users", payload)).data,
  updateUser: async (id, payload) => (await api.put(`/users/${id}`, payload)).data,
  exportUsers: async () => downloadCsv("/users/export", "users.csv"),
  getProducts: async (params = {}) => (await api.get("/products", { params })).data,
  getProduct: async (id) => (await api.get(`/products/${id}`)).data,
  createProduct: async (payload) => (await api.post("/products", payload)).data,
  updateProduct: async (id, payload) => (await api.put(`/products/${id}`, payload)).data,
  deleteProduct: async (id) => (await api.delete(`/products/${id}`)).data,
  exportProducts: async () => downloadCsv("/products/export", "products.csv"),
  importProducts: async (payload) => (await api.post("/products/import", payload)).data,
  getSales: async (params = {}) => (await api.get("/sales", { params })).data,
  addSale: async (payload) => (await api.post("/sales", payload)).data,
  exportSales: async () => downloadCsv("/sales/export", "sales.csv"),
  getSalesGraph: async () => (await api.get("/dashboard/sales-graph")).data,
  getCategoryDistribution: async () =>
    (await api.get("/dashboard/category-distribution")).data,
  getInventory: async (params = {}) => (await api.get("/inventory", { params })).data,
  updateInventory: async (payload) => (await api.put("/inventory", payload)).data,
  exportInventory: async () => downloadCsv("/inventory/export", "inventory.csv"),
  exportResource: async (resource, format) =>
    downloadFile(
      `/export/${resource}?format=${format}`,
      `${resource}.${format}`,
      format === "pdf" ? "application/pdf" : "text/csv"
    ),
  getDashboardOverview: async (params = {}) => (await api.get("/dashboard", { params })).data,
  createOrder: async (payload) => (await api.post("/orders", payload)).data,
  getMyOrders: async (params = {}) => (await api.get("/orders", { params })).data,
  cancelMyOrder: async (id) => (await api.put(`/orders/${id}`)).data,
  getAdminOrders: async (params = {}) => (await api.get("/admin/orders", { params })).data,
  updateAdminOrder: async (id, payload) => (await api.put(`/admin/orders/${id}`, payload)).data,
  getAuditLogs: async (params = {}) => (await api.get("/audit-logs", { params })).data,
  getCoupons: async (params = {}) => (await api.get("/coupons", { params })).data,
  createCoupon: async (payload) => (await api.post("/coupons", payload)).data,
  getCouponUsages: async (id) => (await api.get(`/coupons/${id}/usages`)).data,
  applyCoupon: async (payload) => (await api.post("/coupons/apply", payload)).data,
  getAddresses: async (userId) => (await api.get(`/addresses/${userId}`)).data,
  createAddress: async (payload) => (await api.post("/addresses", payload)).data,
  updateAddress: async (id, payload) => (await api.put(`/addresses/${id}`, payload)).data,
  deleteAddress: async (id) => (await api.delete(`/addresses/${id}`)).data,
  getRewardSettings: async () => (await api.get("/rewards/settings")).data,
  updateRewardSettings: async (payload) => (await api.put("/rewards/settings", payload)).data,
  getRewardBalance: async () => (await api.get("/rewards/balance")).data,
  getRewardHistory: async () => (await api.get("/rewards/history")).data,
  applyRewardPoints: async (payload) => (await api.post("/rewards/apply", payload)).data,
  getCart: async (userId) => (await api.get(`/cart/${userId}`)).data,
  addToCart: async (payload) => (await api.post("/cart", payload)).data,
  updateCartItem: async (id, payload) => (await api.put(`/cart/${id}`, payload)).data,
  removeCartItem: async (id) => (await api.delete(`/cart/${id}`)).data,
  clearCart: async (userId) => (await api.delete(`/cart/user/${userId}`)).data,
  deleteUser: async (id) => (await api.delete(`/users/${id}`)).data,
  getWishlist: async (userId) => (await api.get(`/wishlist/${userId}`)).data,
  addToWishlist: async (productId) => (await api.post("/wishlist", { product_id: productId })).data,
  removeFromWishlist: async (productId) => (await api.delete(`/wishlist/${productId}`)).data,
  getNotifications: async () => (await api.get("/notifications")).data,
};

export default dashboardService;
