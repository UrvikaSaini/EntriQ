
import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Automatically attach the logged-in user's JWT.
API.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export const guardApi = {
  // Dashboard and QR functionality
  getDashboard: () => API.get("/guard/dashboard"),
  verifyQR: (code) => API.post("/guard/verify-qr", { qr: code }),

  // Visitor functionality
  getVisitors: () => API.get("/visitors"),

  // Entry and Exit Logs
  entryLogs: () => API.get("/visitors?logType=entry"),
  exitLogs: () => API.get("/visitors?logType=exit"),

  // Record visitor entry and exit
  recordEntry: (id) => API.patch(`/visitors/${id}/entry`),
  recordExit: (id) => API.patch(`/visitors/${id}/exit`),

  // Search visitor
  searchVisitor: (phone) =>
    API.get(`/visitors?search=${encodeURIComponent(phone)}`),

  // Guard information
  getGuard: (id) => API.get(`/guard/${id}`),

  // Unannounced visitor requests
  getRequests: () => API.get("/visitor_requests/guard"),

  getRequest: (requestId) =>
    API.get(`/visitor_requests/${requestId}`),

  createVisitor: (data) =>
    API.post("/visitor_requests/create", data),

  // Record entry for approved requests
  recordRequestEntry: (requestId) =>
    API.patch(`/visitor_requests/${requestId}/entry`),

  // Record exit for visitors who have entered
  recordRequestExit: (requestId) =>
    API.patch(`/visitor_requests/${requestId}/exit`),

  // Guard can deny pending or approved requests
  updateRequestStatus: (requestId, status) =>
    API.patch(`/visitor_requests/${requestId}/status`, { status }),

  // Delete denied requests (subject to backend permissions)
  deleteRequest: (requestId) =>
    API.delete(`/visitor_requests/${requestId}`),
};
