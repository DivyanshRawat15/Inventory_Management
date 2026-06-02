import api from "./api";

const authService = {
  signup: async (payload) => {
    const { data } = await api.post("/auth/signup", payload, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post("/login", payload);
    return data;
  },
  forgotPassword: async (payload) => {
    const { data } = await api.post("/forgot-password", payload);
    return data;
  },
  resetPassword: async (payload) => {
    const { data } = await api.post("/reset-password", payload);
    return data;
  },
  getProfile: async () => {
    const { data } = await api.get("/profile");
    return data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put("/profile", payload);
    return data;
  },
  deleteProfile: async () => {
    const { data } = await api.delete("/profile");
    return data;
  },
};

export default authService;
