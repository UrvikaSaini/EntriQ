
import axios from "axios";

const adminAPI = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Automatically attach the logged-in user's JWT token.
adminAPI.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default adminAPI;

export const adminAccountAPI = {
  // Fetch all resident and guard accounts
  getAccounts: () => adminAPI.get("/admin/users"),

  // Create a resident account
  createResident: (data) =>
    adminAPI.post("/admin/users/residents", data),

  // Create a guard account
  createGuard: (data) =>
    adminAPI.post("/admin/users/guards", data),
};
