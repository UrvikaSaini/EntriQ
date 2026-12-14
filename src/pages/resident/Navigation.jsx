
import {
  FaHome,
  FaUser,
  FaUsers,
  FaTicketAlt,
  FaBell,
  FaShieldAlt,
  FaParking,
  FaFileAlt,
  FaSignOutAlt,
  FaEnvelope
} from "react-icons/fa";

import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useState, useEffect, useCallback } from "react";

function Navigation({ activeTab, setActiveTab }) {
  const navigate = useNavigate();

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const [profile, setProfile] = useState({
    resName: "",
    unit: ""
  });

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <FaHome />
    },
    {
      id: "myProfile",
      label: "Profile",
      icon: <FaUser />
    },
    {
      id: "myVisitors",
      label: "Visitors",
      icon: <FaUsers />
    },
    {
      id: "visitorPass",
      label: "Visitor Pass",
      icon: <FaTicketAlt />
    },
    {
      id: "visitorRequest",
      label: "Visitor Request",
      icon: <FaBell />
    },
    {
      id: "noticeBoard",
      label: "Notifications",
      icon: <FaEnvelope />
    },
    {
      id: "parking",
      label: "Parking",
      icon: <FaParking />
    },
    {
      id: "complaints",
      label: "Complaints",
      icon: <FaFileAlt />
    }
  ];

  const fetchProfile = useCallback(async () => {
    try {
      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      // Decode the logged-in resident's JWT.
      const payload = JSON.parse(
        atob(
          token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/")
        )
      );

      if (!payload.id || payload.role !== "resident") {
        throw new Error("Invalid resident session.");
      }

      const res = await axios.get(
        `http://localhost:5000/api/resident/${payload.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (res.data) {
        setProfile(res.data);
      }

    } catch (error) {
      console.error("Error fetching resident profile:", error);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSelect = (id) => {
    setActiveTab(id);
    setIsMobileOpen(false);
  };

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/", { replace: true });
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        type="button"
        className="resident-mobile-toggle-btn"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        {isMobileOpen ? "X" : "☰"}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="resident-sidebar-overlay"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`resident-sidebar ${
          isMobileOpen ? "resident-mobile-open" : ""
        }`}
      >
        {/* Brand */}
        <div className="resident-sidebar-brand">
          <span className="resident-brand-logo">
            <FaShieldAlt />
          </span>

          <h1>EntriQ</h1>
        </div>

        {/* Navigation Items */}
        <nav className="resident-sidebar-nav">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;

            return (
              <button
                type="button"
                key={item.id}
                className={`resident-nav-item ${
                  isActive ? "active" : ""
                }`}
                onClick={() => handleSelect(item.id)}
              >
                <span className="resident-nav-icon">
                  {item.icon}
                </span>

                <span className="resident-nav-label">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="resident-sidebar-footer">

          {/* Resident Profile */}
          <div className="resident-user-profile-summary">
            <div className="resident-avatar">
              {profile.resName
                ? profile.resName.charAt(0).toUpperCase()
                : "R"}
            </div>

            <div className="resident-user-info">
              <p className="resident-user-name">
                {profile.resName || "Resident"}
              </p>

              <p className="resident-user-unit">
                {profile.unit || "N/A"}
              </p>
            </div>
          </div>

          {/* Logout */}
          <div className="resident-logout">
            <button
              type="button"
              className="logout-btn"
              onClick={handleLogout}
            >
              <FaSignOutAlt />
              <span>Logout</span>
            </button>
          </div>

        </div>
      </aside>
    </>
  );
}

export default Navigation;
