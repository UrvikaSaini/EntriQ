
import { Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "./pages/guard/LandingPage";
import App from "./App";
import AdminApp from "./AdminApp";
import ResidentApp from "./pages/resident/ResidentApp";
import { ToastProvider } from "./pages/ToastContext";

function ProtectedRoute({ allowedRole, children }) {
  const token = sessionStorage.getItem("token");
  const savedUser = sessionStorage.getItem("user");

  if (!token || !savedUser) {
    return <Navigate to="/" replace />;
  }

  let user;

  try {
    user = JSON.parse(savedUser);
  } catch {
    sessionStorage.removeItem("token");
sessionStorage.removeItem("user");
    return <Navigate to="/" replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function MainRouter() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route
          path="/resident-dashboard"
          element={
            <ProtectedRoute allowedRole="resident">
              <ResidentApp />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminApp />
            </ProtectedRoute>
          }
        />

        {/* Guard module uses additional routes such as /scanner and /visitor */}
        <Route
          path="/*"
          element={
            <ProtectedRoute allowedRole="guard">
              <App />
            </ProtectedRoute>
          }
        />
      </Routes>
    </ToastProvider>
  );
}

export default MainRouter;
