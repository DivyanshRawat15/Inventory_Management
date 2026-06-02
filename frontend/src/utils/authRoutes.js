export const getDashboardPath = (role) =>
  role === "admin" ? "/admin/dashboard" : "/user/dashboard";
