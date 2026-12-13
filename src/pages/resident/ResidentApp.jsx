import { useState } from "react";
import { Navigate } from "react-router-dom";

import Navigation from "./Navigation.jsx";
import Navbar from "./Navbar.jsx";
import Visitor from "./Visitor.jsx";
import Dashboard from "./Dashboard.jsx";
import VisitorPass from "./VisitorPass.jsx";
import Profile from "./Profile.jsx";
import VisitorRequest from "./VisitorRequest.jsx";
import NoticeBoard from "./NoticeBoard.jsx";
import Parking from "../Parking.jsx";
import Complaints from "../Complaints.jsx";

import "./ResApp.css";
import "../ParkingComplaints.css";

// Safely read saved data from localStorage
function getSavedData(key, fallback) {
  try {
    const savedData = localStorage.getItem(key);
    return savedData ? JSON.parse(savedData) : fallback;
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return fallback;
  }
}

function ResidentApp() {
  // Get the logged-in user's information
  const [savedUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "null");
    } catch (error) {
      console.error("Error reading user session:", error);
      return null;
    }
  });

  const residentId = savedUser?.id;

  const [activeTab, setActiveTab] = useState("dashboard");

  // Parking data
  const [slots, setSlots] = useState(() =>
    getSavedData("parkingSlots", [
      { id: "A1", status: "Occupied", vehicle: "PB10CD5678" },
      { id: "A2", status: "Available", vehicle: "" },
      { id: "A3", status: "Occupied", vehicle: "PB10AB1234" },
      { id: "A4", status: "Available", vehicle: "" },
      { id: "A5", status: "Occupied", vehicle: "PB10XY4567" },
      { id: "A6", status: "Available", vehicle: "" },
      { id: "A7", status: "Available", vehicle: "" },
      { id: "A8", status: "Occupied", vehicle: "PB10PQ7890" },
      { id: "A9", status: "Available", vehicle: "" },
      { id: "A10", status: "Available", vehicle: "" },
    ])
  );

  // Complaints data
  const [complaints, setComplaints] = useState(() =>
    getSavedData("complaints", [])
  );

  // Update parking data
  function updateSlots(updatedSlots) {
    setSlots(updatedSlots);
    localStorage.setItem("parkingSlots", JSON.stringify(updatedSlots));
  }

  // Update complaints data
  function updateComplaints(updatedComplaints) {
    setComplaints(updatedComplaints);
    localStorage.setItem("complaints", JSON.stringify(updatedComplaints));
  }

  // Allow access only to logged-in residents
  if (
    !savedUser ||
    savedUser.role !== "resident" ||
    residentId === undefined ||
    residentId === null
  ) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="resident-app">
      <Navigation
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        residentId={residentId}
      />

      <Navbar residentId={residentId} />

      <main className="resident-main-content">
        {activeTab === "dashboard" && (
          <Dashboard residentId={residentId} />
        )}

        {activeTab === "myProfile" && (
          <Profile residentId={residentId} />
        )}

        {activeTab === "myVisitors" && (
          <Visitor residentId={residentId} />
        )}

        {activeTab === "visitorPass" && (
          <VisitorPass residentId={residentId} />
        )}

        {activeTab === "visitorRequest" && (
          <VisitorRequest residentId={residentId} />
        )}

        {activeTab === "noticeBoard" && (
          <NoticeBoard residentId={residentId} />
        )}

        {activeTab === "parking" && (
          <Parking
            slots={slots}
            setSlots={updateSlots}
          />
        )}

        {activeTab === "complaints" && (
          <Complaints
            complaints={complaints}
            setComplaints={updateComplaints}
            role="resident"
          />
        )}
      </main>
    </div>
  );
}

export default ResidentApp;