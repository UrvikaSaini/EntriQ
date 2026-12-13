
import { useEffect, useState } from "react";
import { FaShieldAlt } from "react-icons/fa";
import { useLocation, useNavigate } from "react-router-dom";

import GuardRoutes from "./routes/GuardRoutes";
import "./App.css";

const menuItems = [
  { name: "Dashboard", icon: "▦", path: "/guard-dashboard" },
  { name: "QR Scanner", icon: "▣", path: "/scanner" },
  { name: "Visitors", icon: "♙", path: "/visitor" },
  { name: "Entry Logs", icon: "↘", path: "/entry-logs" },
  { name: "Exit Logs", icon: "↗", path: "/exit-logs" },
  { name: "Parking", icon: "P", path: "/parking" },
  { name: "Complaints", icon: "⚠", path: "/complaints" }
];

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // Get logged-in guard details
  let user = null;

  try {
    user = JSON.parse(sessionStorage.getItem("user"));
  } catch (error) {
    user = null;
  }

  const token = sessionStorage.getItem("token");

  const isGuard = Boolean(
    token && user && user.role === "guard"
  );

  const displayName = user?.name || "Guard";

  // Automatically identify the active page from the URL
  const activeItem = menuItems.find(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
  );

  const active = activeItem?.name || "Dashboard";

  // Redirect users who are not logged in as guards
  useEffect(() => {
    if (!isGuard) {
      navigate("/", { replace: true });
    }
  }, [isGuard, navigate]);

  // Temporary state for compatibility with existing GuardRoutes.
  // Parking and complaints must ultimately use the shared backend API.
  const [slots, setSlots] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const handleNavigation = (item) => {
    navigate(item.path);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    navigate("/", { replace: true });
  };

  // Avoid rendering the Guard portal without valid authentication
  if (!isGuard) {
    return null;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">
            <FaShieldAlt />
          </div>

          <div>
            <h2>EntriQ</h2>
            <span>Guard Portal</span>
          </div>
        </div>

        <div className="menu-title">MAIN MENU</div>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`menu-item ${
                active === item.name ? "active" : ""
              }`}
              onClick={() => handleNavigation(item)}
              aria-current={active === item.name ? "page" : undefined}
            >
              <span className="menu-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className="logout" onClick={handleLogout}>
            <span>↪</span>
            Logout
          </button>
        </div>
      </aside>

      <main className="guard-main">
        <header className="guard-navbar">
          <div className="page-title">
            <h1>{active}</h1>
            <p>Welcome back, {displayName} 👋</p>
          </div>

          <div className="nav-right">
            <button
              className="notification"
              type="button"
              aria-label="Notifications"
            >
              🔔
              <span className="notification-dot"></span>
            </button>

            <div className="profile">
              <div className="avatar">
                {displayName.charAt(0).toUpperCase()}
              </div>

              <div className="profile-info">
                <strong>{displayName}</strong>
                <span>Security Staff</span>
              </div>

              <span className="arrow">⌄</span>
            </div>
          </div>
        </header>

        <GuardRoutes
          slots={slots}
          setSlots={setSlots}
          complaints={complaints}
          setComplaints={setComplaints}
        />
      </main>
    </div>
  );
}

export default App;
