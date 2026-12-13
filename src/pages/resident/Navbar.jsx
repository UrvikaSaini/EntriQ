
import { FaShieldAlt } from "react-icons/fa";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import "./Navbar.css";

function Navbar() {
  const [profile, setProfile] = useState({
    resName: "",
    unit: ""
  });

  const [errorMsg, setErrorMsg] = useState("");

  const fetchProfile = useCallback(async () => {
    try {
      setErrorMsg("");

      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      // Get the logged-in resident's ID from the JWT.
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

      setErrorMsg(
        error.response?.data?.message ||
        error.message ||
        "Failed to load resident profile."
      );
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  return (
    <header className="resident-top-navbar">

      <div className="resident-top-brand">
        <FaShieldAlt />
        <span>EntriQ</span>
      </div>

      <div className="resident-top-profile">

        <div className="resident-avatar">
          {profile.resName
            ? profile.resName.charAt(0).toUpperCase()
            : "R"}
        </div>

        <div className="resident-top-user-info">
          <strong>{profile.resName || "Resident"}</strong>
          <span>{profile.unit || "N/A"}</span>
        </div>

      </div>

      {errorMsg && (
        <span className="navbar-error">
          {errorMsg}
        </span>
      )}

    </header>
  );
}

export default Navbar;
