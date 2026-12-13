
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
  fetchParkingSlots,
  addVehicle as addVehicleAction,
  removeVehicle as removeVehicleAction,
} from "../store/parkingSlice";

import "./ParkingComplaints.css";
import { useToast } from "./ToastContext";

function ParkingIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 19V5h7a4 4 0 0 1 0 8H9" />
      <path d="M9 9h4a1 1 0 0 0 0-2H9v2Z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="6" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function CarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 16l1-5 2-4h8l2 4 1 5" />
      <path d="M4 16h16v3H4z" />
      <circle cx="7" cy="18" r="1.5" />
      <circle cx="17" cy="18" r="1.5" />
    </svg>
  );
}

function Parking() {
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const { slots = [], loading, error } = useSelector(
    (state) => state.parking
  );

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [residentName, setResidentName] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [searchVehicle, setSearchVehicle] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchParkingSlots());
  }, [dispatch]);

  // Keep selected slot synchronized with the latest Redux data.
  useEffect(() => {
    if (!selectedSlot) return;

    const updatedSlot = slots.find(
      (slot) => slot.id === selectedSlot.id
    );

    setSelectedSlot(updatedSlot || null);
  }, [slots]);

  const availableSlots = slots.filter(
    (slot) => slot.status === "Available"
  ).length;

  const occupiedSlots = slots.filter(
    (slot) => slot.status === "Occupied"
  ).length;

  // Normalize vehicle numbers for searching.
  const normalizeVehicleNumber = (number) =>
    number.replace(/\s+/g, "").toUpperCase();

  // Add a resident and vehicle to a parking slot.
  async function addVehicle() {
    if (!selectedSlot) {
      showToast("Please select a parking slot.", "error");
      return;
    }

    if (!residentName.trim()) {
      showToast("Please enter resident name.", "error");
      return;
    }

    if (!vehicleNumber.trim()) {
      showToast("Please enter vehicle number.", "error");
      return;
    }

    const cleanResidentName = residentName.trim();
    const cleanVehicleNumber = normalizeVehicleNumber(vehicleNumber);

    setActionLoading(true);

    try {
      await dispatch(
        addVehicleAction({
          slotId: selectedSlot.id,
          residentName: cleanResidentName,
          vehicleNumber: cleanVehicleNumber,
        })
      ).unwrap();

      setResidentName("");
      setVehicleNumber("");

      showToast(
        `Parking assigned to ${cleanResidentName} in slot ${selectedSlot.id}.`
      );
    } catch (error) {
      showToast(
        typeof error === "string"
          ? error
          : error.message || "Failed to add vehicle.",
        "error"
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Remove resident and vehicle details from a parking slot.
  async function removeVehicle() {
    if (!selectedSlot || actionLoading) return;

    setActionLoading(true);

    try {
      await dispatch(
        removeVehicleAction(selectedSlot.id)
      ).unwrap();

      showToast(
        `Vehicle removed from slot ${selectedSlot.id}.`
      );
    } catch (error) {
      showToast(
        typeof error === "string"
          ? error
          : error.message || "Failed to remove vehicle.",
        "error"
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Search for a vehicle.
  function searchVehicleSlot() {
    const searchValue = normalizeVehicleNumber(searchVehicle);

    if (!searchValue) {
      setSearchResult(null);
      return;
    }

    const foundSlot = slots.find(
      (slot) =>
        slot.vehicle &&
        normalizeVehicleNumber(slot.vehicle) === searchValue
    );

    setSearchResult(foundSlot || "not found");
  }

  return (
    <div className="parking-page">
      {loading && (
        <p role="status">Loading parking slots...</p>
      )}

      {error && (
        <p role="alert">
          Error: {error}
        </p>
      )}

      {/* HEADER */}
      <div className="park-page-header">
        <h1>Parking Management</h1>
        <p>Manage your society parking and vehicles.</p>
      </div>

      {/* HERO */}
      <div className="dashboard-hero">
        <div className="hero-content">
          <span className="hero-small">
            PARKING CONTROL CENTER
          </span>

          <h2>
            Smart parking,
            <br />
            <span>simple management.</span>
          </h2>

          <p className="hero-description">
            Manage parking spaces and vehicles from one place.
          </p>
        </div>

        <div className="hero-icon">
          <ParkingIcon />
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="stats">
        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-box">
              <ParkingIcon />
            </div>
            <span>PARKING</span>
          </div>

          <div className="stat-number">{slots.length}</div>
          <p>Total Parking Slots</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-box available-icon">
              <CheckIcon />
            </div>
            <span>AVAILABLE</span>
          </div>

          <div className="stat-number">{availableSlots}</div>
          <p>Available Slots</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <div className="stat-icon-box occupied-icon">
              <CarIcon />
            </div>
            <span>OCCUPIED</span>
          </div>

          <div className="stat-number">{occupiedSlots}</div>
          <p>Occupied Slots</p>
        </div>
      </div>

      {/* FIND VEHICLE */}
      <div className="vehicle-search">
        <div className="section-heading">
          <div>
            <h2>Find Vehicle</h2>
            <p>
              Search for a vehicle using its registration number.
            </p>
          </div>

          <span className="section-icon">
            <SearchIcon />
          </span>
        </div>

        <div className="search-box">
          <input
            type="text"
            placeholder="Enter vehicle number"
            aria-label="Search vehicle registration number"
            value={searchVehicle}
            onChange={(e) => {
              setSearchVehicle(e.target.value);
              setSearchResult(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                searchVehicleSlot();
              }
            }}
          />

          <button
            type="button"
            onClick={searchVehicleSlot}
            disabled={loading}
          >
            Search
          </button>
        </div>

        {searchResult && searchResult !== "not found" && (
          <p className="search-result">
            Vehicle <b>{searchResult.vehicle}</b> belonging to{" "}
            <b>{searchResult.residentName || "Unknown resident"}</b>{" "}
            is parked in Slot <b>{searchResult.id}</b>.
          </p>
        )}

        {searchResult === "not found" && (
          <p className="not-found">Vehicle not found.</p>
        )}
      </div>

      {/* PARKING SECTION */}
      <div className="parking-section">
        <div className="parking-layout-container">
          <div className="section-heading">
            <div>
              <h2>Parking Layout</h2>
              <p>Select a slot to view or manage it.</p>
            </div>
          </div>

          <div className="parking-legend">
            <div>
              <span className="legend-box available-box"></span>
              Available
            </div>

            <div>
              <span className="legend-box occupied-box"></span>
              Occupied
            </div>
          </div>

          <div className="parking-grid">
            {!loading && slots.length === 0 ? (
              <p>No parking slots found.</p>
            ) : (
              slots.map((slot) => (
                <button
                  type="button"
                  key={slot.id}
                  className={`slot ${slot.status.toLowerCase()} ${
                    selectedSlot?.id === slot.id ? "selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedSlot(slot);
                    setResidentName("");
                    setVehicleNumber("");
                  }}
                  disabled={loading || actionLoading}
                  aria-label={`Slot ${slot.id}, ${slot.status}`}
                  aria-pressed={selectedSlot?.id === slot.id}
                >
                  <div className="slot-number">{slot.id}</div>

                  <p>{slot.status}</p>

                  {slot.status === "Occupied" && (
                    <small>
                      {slot.residentName || "Vehicle parked"}
                    </small>
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* SLOT DETAILS */}
        <div className="slot-details-container">
          {selectedSlot ? (
            <div className="slot-details">
              <div className="details-icon">
                <ParkingIcon />
              </div>

              <h2>Slot Details</h2>

              <div className="detail-row">
                <span>Slot</span>
                <b>{selectedSlot.id}</b>
              </div>

              <div className="detail-row">
                <span>Status</span>
                <b
                  className={
                    selectedSlot.status === "Occupied"
                      ? "detail-occupied"
                      : "detail-available"
                  }
                >
                  {selectedSlot.status}
                </b>
              </div>

              {selectedSlot.status === "Occupied" ? (
                <div>
                  <div className="detail-row">
                    <span>Resident Name</span>
                    <b>
                      {selectedSlot.residentName || "Not available"}
                    </b>
                  </div>

                  <div className="detail-row">
                    <span>Vehicle Number</span>
                    <b>{selectedSlot.vehicle}</b>
                  </div>

                  <button
                    type="button"
                    className="remove-button"
                    onClick={removeVehicle}
                    disabled={actionLoading || loading}
                  >
                    {actionLoading ? "Please wait..." : "Remove Vehicle"}
                  </button>
                </div>
              ) : (
                <div className="add-vehicle">
                  <label htmlFor="resident-name">
                    Resident Name
                  </label>

                  <input
                    id="resident-name"
                    type="text"
                    placeholder="Enter resident name"
                    value={residentName}
                    onChange={(e) => setResidentName(e.target.value)}
                    disabled={actionLoading}
                  />

                  <label htmlFor="vehicle-number">
                    Vehicle Number
                  </label>

                  <input
                    id="vehicle-number"
                    type="text"
                    placeholder="e.g. PB10AB1234"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    disabled={actionLoading}
                  />

                  <button
                    type="button"
                    onClick={addVehicle}
                    disabled={actionLoading || loading}
                  >
                    {actionLoading ? "Please wait..." : "Add Vehicle"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="slot-details empty-details">
              <div className="details-icon">
                <ParkingIcon />
              </div>

              <h2>Slot Details</h2>

              <p>
                Select a parking slot to view its details.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Parking;
