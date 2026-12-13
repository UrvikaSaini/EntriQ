
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaShieldAlt,
  FaUserTie,
  FaUserCheck,
  FaQrcode,
  FaBell,
  FaChartLine,
  FaEye,
  FaEyeSlash
} from "react-icons/fa";
import "./LandingPage.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function LandingPage() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [selectRole, setSelectRole] = useState("resident");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Open login modal for selected role
  const handleRoleSelect = (role) => {
    setSelectRole(role);
    setErrorMessage("");
    setFormData({ email: "", password: "" });
    setShowAuthModal(true);
  };

  // Switch role inside login modal
  const handleTabChange = (role) => {
    setSelectRole(role);
    setErrorMessage("");
    setFormData({ email: "", password: "" });
  };

  // Handle input changes
  const handleInputChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  // Login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: selectRole,
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          data.error ||
          "Login failed. Check your email and password."
        );
      }

      if (!data.token) {
        throw new Error(
          "Login response did not include an authentication token. Please check the backend login route."
        );
      }

      // Store authentication details for this browser session
      sessionStorage.setItem("token", data.token);

      sessionStorage.setItem(
        "user",
        JSON.stringify({
          ...(data.user || {}),
          role: selectRole,
        })
      );

      setShowAuthModal(false);

      // Redirect according to role
      if (selectRole === "admin") {
        navigate("/admin-dashboard");
      } else if (selectRole === "guard") {
        navigate("/guard-dashboard");
      } else {
        navigate("/resident-dashboard");
      }
    } catch (error) {
      console.error("Login error:", error);

      setErrorMessage(
        error.message === "Failed to fetch"
          ? "Cannot connect to the server. Make sure the backend is running on port 5000."
          : error.message
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="landing-page">

      {/* NAVBAR */}
      <header className="landing-nav">
        <div className="brand-logo">
          <FaShieldAlt className="logo-icon" />
          <span className="brand-name">EntriQ</span>
        </div>

        <div className="nav-actions">
          <button
            className="signin-btn"
            onClick={() => handleRoleSelect("resident")}
          >
            Sign In
          </button>
        </div>
      </header>

      {/* HERO */}
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-badge">
            Smart Gate Management System
          </span>

          <h1>
            Seamless and Secure Community Access Control
          </h1>

          <p>
            EntriQ simplifies visitor registration, gate approvals,
            digital pass generation, and resident security management
            in real time.
          </p>

          {/* THREE PORTAL BUTTONS */}
          <div className="hero-cta">
            <button
              className="btn-hero-secondary"
              onClick={() => handleRoleSelect("resident")}
            >
              Resident Access
            </button>

            <button
              className="btn-hero-secondary"
              onClick={() => handleRoleSelect("guard")}
            >
              Guard Desk
            </button>

            <button
              className="btn-hero-secondary"
              onClick={() => handleRoleSelect("admin")}
            >
              <FaUserTie /> Admin Portal
            </button>
          </div>
        </div>
      </section>

      {/* ROLES */}
      <section className="roles-section">
        <h2>Choose Your Portal</h2>

        <p className="section-subtitle">
          Select your role to sign in to the platform
        </p>

        <div className="roles-grid">
          <div
            className="role-card"
            onClick={() => handleRoleSelect("admin")}
          >
            <div className="role-icon admin">
              <FaUserTie />
            </div>

            <h3>Administrator</h3>

            <p>
              Manage society settings, audit gate logs, view analytics,
              and control resident databases.
            </p>
          </div>

          <div
            className="role-card"
            onClick={() => handleRoleSelect("resident")}
          >
            <div className="role-icon resident">
              <FaUserCheck />
            </div>

            <h3>Resident</h3>

            <p>
              Approve/reject incoming visitors, pre-invite guests,
              generate QR passes, and update your profile.
            </p>
          </div>

          <div
            className="role-card"
            onClick={() => handleRoleSelect("guard")}
          >
            <div className="role-icon guard">
              <FaShieldAlt />
            </div>

            <h3>Gate Guard</h3>

            <p>
              Verify visitor credentials, scan entry passes,
              log vehicle entries, and send approval requests.
            </p>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section">
        <h2>Platform Key Features</h2>

        <div className="features-grid">
          <div className="feature-item">
            <FaQrcode className="feature-icon" />
            <h4>Digital QR Passes</h4>
            <p>
              Pre-invite visitors with temporary QR code passes for
              fast-track entry validation.
            </p>
          </div>

          <div className="feature-item">
            <FaBell className="feature-icon" />
            <h4>Real-time Notifications</h4>
            <p>
              Get instant notifications when visitors arrive at the
              main gate.
            </p>
          </div>

          <div className="feature-item">
            <FaShieldAlt className="feature-icon" />
            <h4>Visitor Request Logs</h4>
            <p>
              Track visitor history, vehicle numbers, entry/exit
              timestamps, and approval statuses.
            </p>
          </div>

          <div className="feature-item">
            <FaChartLine className="feature-icon" />
            <h4>Admin Dashboard Analytics</h4>
            <p>
              Comprehensive reports and real-time occupancy metrics
              for total community security.
            </p>
          </div>
        </div>
      </section>

      {/* AUTH MODAL */}
      {showAuthModal && (
        <div
          className="modal-overlay"
          onClick={(e) => {
            if (
              e.target.className === "modal-overlay" &&
              !isLoading
            ) {
              setShowAuthModal(false);
              setErrorMessage("");
            }
          }}
        >
          <div className="auth-modal">
            <button
              className="modal-close"
              onClick={() => {
                if (!isLoading) {
                  setShowAuthModal(false);
                  setErrorMessage("");
                }
              }}
              disabled={isLoading}
            >
              &times;
            </button>

            <div className="modal-header">
              <h3>Welcome Back</h3>

              <p>
                Logging in as{" "}
                <span className="highlight-role">
                  {selectRole.toUpperCase()}
                </span>
              </p>
            </div>

            {/* ROLE TABS */}
            <div className="auth-tabs">
              <button
                type="button"
                className={
                  selectRole === "resident" ? "active" : ""
                }
                onClick={() => handleTabChange("resident")}
                disabled={isLoading}
              >
                Resident
              </button>

              <button
                type="button"
                className={
                  selectRole === "guard" ? "active" : ""
                }
                onClick={() => handleTabChange("guard")}
                disabled={isLoading}
              >
                Guard
              </button>

              <button
                type="button"
                className={
                  selectRole === "admin" ? "active" : ""
                }
                onClick={() => handleTabChange("admin")}
                disabled={isLoading}
              >
                Admin
              </button>
            </div>

            {/* LOGIN FORM */}
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="input-group">
                <label>Email</label>

                <input
                  type="email"
                  name="email"
                  placeholder="name@entriq.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  autoComplete="username"
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="input-group">
                <label>Password</label>
                <div className="credentials-input">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleInputChange}
                    autoComplete="current-password"
                    required
                    disabled={isLoading}
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)}
                    className="eye-button">
                    {showPassword ? <FaEye size={20} /> : <FaEyeSlash size={20} />}
                  </button>
                </div>
              </div>
              <div>
                {errorMessage && (
                  <p
                    className="auth-error"
                    role="alert"
                    style={{
                      color: "#c62828",
                      marginTop: "8px",
                    }}
                  >
                    {errorMessage}
                  </p>
                )}
              </div>


              <button
                type="submit"
                className="btn-submit-auth"
                disabled={isLoading}
              >
                {isLoading ? "Signing In..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
