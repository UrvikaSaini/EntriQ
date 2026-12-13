
import { useState, useEffect, useRef } from "react";
import { FaTrash } from "react-icons/fa";
import { useLocation } from "react-router-dom";
import "./VisitorVerification.css";
import { guardApi } from "../../services/guardApi";

function VisitorVerification() {
  const location = useLocation();

  const previousStatusesRef = useRef(null);

  const [visitorName, setVisitorName] = useState("");
  const [phone, setPhone] = useState("");
  const [flat, setFlat] = useState("");
  const [purpose, setPurpose] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");

  const [visitor, setVisitor] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [requests, setRequests] = useState([]);

  // Normalize request statuses received from the backend.
  const normalizeStatus = (status) => {
    const value = String(status || "Pending").toLowerCase();

    if (value === "approved") return "Approved";
    if (value === "entered") return "Entered";
    if (value === "exited") return "Exited";

    if (
      value === "denied" ||
      value === "rejected" ||
      value === "declined"
    ) {
      return "Denied";
    }

    return "Pending";
  };

  const showMessage = (text, type = "error") => {
    setMessage(text);
    setMessageType(type);
  };

  // Save notifications when visitor requests or their statuses change.
  const saveNotification = (request, status) => {
    try {
      const notifications = JSON.parse(
        localStorage.getItem("entriqNotifications") || "[]"
      );

      const notificationDetails = {
        id: `${request.id}-${status}-${Date.now()}`,
        visitorName:
          request.name || request.visName || "Visitor",
        status,
        message: {
          Pending: "New visitor request received.",
          Approved: "Visitor request has been approved.",
          Declined: "Visitor request has been declined.",
          Entered: "Visitor has entered the premises.",
          Exited: "Visitor has exited the premises.",
        }[status] || `Visitor status changed to ${status}.`,
        time: new Date().toISOString(),
        read: false,
      };

      const updatedNotifications = [
        notificationDetails,
        ...notifications,
      ].slice(0, 50);

      localStorage.setItem(
        "entriqNotifications",
        JSON.stringify(updatedNotifications)
      );

      window.dispatchEvent(
        new CustomEvent("entriq-notifications-updated", {
          detail: updatedNotifications,
        })
      );
    } catch (error) {
      console.error("Could not save notification:", error);
    }
  };

  // Fetch and format visitor requests.
  const loadRequests = async () => {
    try {
      const response = await guardApi.getRequests();

      const data = Array.isArray(response.data)
        ? response.data
        : [];

      const savedRequests = data.map((request) => ({
        ...request,

        // Request ID and visitor ID are different.
        id: request.id,
        visitorId: request.visitorId,

        name:
          request.visName ||
          request.name ||
          request.visitor_name ||
          "Visitor",

        phone: request.phone || "",
        flat: request.flat_number || "",
        purpose: request.purpose || request.type || "",
        vehicle: request.vehicle_number || "No vehicle",

        approval: normalizeStatus(request.status),
        status: normalizeStatus(request.status),

        createdAt: request.createdAt || request.created_at,
        entry: request.entry_time || null,
        exit: request.exit_time || null,
      }));

      // Detect newly created requests and status changes.
      const previousStatuses = previousStatusesRef.current;

      if (previousStatuses !== null) {
        savedRequests.forEach((request) => {
          const requestId = String(request.id);
          const currentStatus = normalizeStatus(request.status);
          const previousStatus = previousStatuses[requestId];

          const notificationStatus =
            currentStatus === "Denied"
              ? "Declined"
              : currentStatus;

          if (!previousStatus) {
            saveNotification(request, notificationStatus);
          } else if (previousStatus !== currentStatus) {
            saveNotification(request, notificationStatus);
          }
        });
      }

      // Remember statuses for the next refresh.
      previousStatusesRef.current = Object.fromEntries(
        savedRequests.map((request) => [
          String(request.id),
          normalizeStatus(request.status),
        ])
      );

      setRequests(savedRequests);

      // Keep selected request updated with the latest backend data.
      setSelectedRequest((current) => {
        if (!current) return null;

        return (
          savedRequests.find(
            (request) =>
              String(request.id) === String(current.id)
          ) || null
        );
      });

      // Keep the verification result updated as well.
      setVisitor((current) => {
        if (!current) return null;

        return (
          savedRequests.find(
            (request) =>
              String(request.id) === String(current.id)
          ) || null
        );
      });

      return savedRequests;
    } catch (error) {
      console.error("Failed to load visitor requests:", error);
      showMessage("Could not load visitor requests.", "error");
      return [];
    }
  };

  // Scroll to saved requests when redirected from the dashboard.
  useEffect(() => {
    if (location.state?.scrollTo === "pending-requests") {
      const timer = setTimeout(() => {
        document
          .getElementById("pending-requests")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [location.key, location.state]);

  // Initial load and automatic refresh every five seconds.
  useEffect(() => {
    loadRequests();

    const interval = setInterval(() => {
      loadRequests();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Register a new visitor request.
  const handleVerify = async (event) => {
    event.preventDefault();

    if (
      !visitorName.trim() ||
      !phone.trim() ||
      !flat.trim() ||
      !purpose.trim()
    ) {
      showMessage("Please fill in all required fields.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone.trim())) {
      showMessage("Enter a valid 10-digit phone number.");
      return;
    }

    try {
      const response = await guardApi.createVisitor({
        visitorName: visitorName.trim(),
        phone: phone.trim(),
        flatNumber: flat.trim().toUpperCase(),
        purpose: purpose.trim(),
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
      });

      const savedRequests = await loadRequests();

      const newRequest = savedRequests.find(
        (request) =>
          String(request.id) ===
          String(response.data.requestId)
      );

      if (newRequest) {
        setVisitor(newRequest);
        setSelectedRequest(newRequest);
      }

      showMessage(
        "Visitor request submitted. Waiting for resident approval.",
        "success"
      );

      setVisitorName("");
      setPhone("");
      setFlat("");
      setPurpose("");
      setVehicleNumber("");
    } catch (error) {
      console.error("Visitor registration failed:", error);

      showMessage(
        error.response?.data?.error ||
          "Could not save visitor. Please check the backend.",
        "error"
      );
    }
  };

  // Refresh the approval status of the currently selected visitor.
  const handleRefreshApproval = async () => {
    if (!visitor) return;

    try {
      const response = await guardApi.getRequest(visitor.id);

      const status = normalizeStatus(response.data.status);

      await loadRequests();

      if (status === "Approved") {
        showMessage(
          "Resident has approved this visitor.",
          "success"
        );
      } else if (status === "Denied") {
        showMessage(
          "Resident has denied this visitor.",
          "denied"
        );
      } else {
        showMessage(
          "Resident approval is still pending.",
          "pending"
        );
      }
    } catch (error) {
      console.error("Could not refresh visitor:", error);

      showMessage(
        "Could not refresh approval. Check the backend.",
        "error"
      );
    }
  };

  // Allow entry only after resident approval.
  const handleAllowEntry = async (requestToAllow = visitor) => {
    if (!requestToAllow) return;

    if (
      normalizeStatus(requestToAllow.status) !== "Approved"
    ) {
      showMessage(
        "Resident approval is required before allowing entry."
      );
      return;
    }

    try {
      await guardApi.recordRequestEntry(requestToAllow.id);

      const savedRequests = await loadRequests();

      const updatedRequest = savedRequests.find(
        (request) =>
          String(request.id) === String(requestToAllow.id)
      );

      if (updatedRequest) {
        setVisitor(updatedRequest);
        setSelectedRequest(updatedRequest);
      }

      showMessage(
        "Visitor entry recorded successfully.",
        "success"
      );
    } catch (error) {
      console.error("Could not record visitor entry:", error);

      showMessage(
        error.response?.data?.error ||
          "Could not record visitor entry.",
        "error"
      );
    }
  };

  // Mark exit only for visitors whose entry has been recorded.
  const handleMarkExit = async (requestToExit = visitor) => {
    if (!requestToExit) return;

    if (
      normalizeStatus(requestToExit.status) !== "Entered"
    ) {
      showMessage(
        "Only visitors who have entered can be marked as exited."
      );
      return;
    }

    try {
      await guardApi.recordRequestExit(requestToExit.id);

      const savedRequests = await loadRequests();

      const updatedRequest = savedRequests.find(
        (request) =>
          String(request.id) === String(requestToExit.id)
      );

      if (updatedRequest) {
        setVisitor(updatedRequest);
        setSelectedRequest(updatedRequest);
      }

      showMessage(
        "Visitor exit recorded successfully.",
        "success"
      );
    } catch (error) {
      console.error("Could not record visitor exit:", error);

      showMessage(
        error.response?.data?.error ||
          "Could not record visitor exit.",
        "error"
      );
    }
  };

  // Deny entry for requests that have not entered or exited.
  const handleDenyEntry = async (requestToDeny = visitor) => {
    if (!requestToDeny) return;

    const status = normalizeStatus(requestToDeny.status);

    if (status === "Entered" || status === "Exited") {
      showMessage(
        "This visitor has already entered or exited."
      );
      return;
    }

    if (status === "Denied") {
      showMessage(
        "Entry has already been denied.",
        "denied"
      );
      return;
    }

    try {
      await guardApi.updateRequestStatus(
        requestToDeny.id,
        "Denied"
      );

      await loadRequests();

      showMessage(
        "Entry denied for this visitor.",
        "denied"
      );
    } catch (error) {
      console.error("Could not deny visitor entry:", error);

      showMessage(
        error.response?.data?.error ||
          "Could not update visitor status.",
        "error"
      );
    }
  };

  // Delete only denied visitor requests.
  const handleDeleteRequest = async (requestToDelete) => {
    if (!requestToDelete) return;

    if (
      normalizeStatus(requestToDelete.status) !== "Denied"
    ) {
      showMessage("Only denied requests can be deleted.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this denied visitor request?"
    );

    if (!confirmed) return;

    try {
      await guardApi.deleteRequest(requestToDelete.id);

      setRequests((current) =>
        current.filter(
          (request) =>
            String(request.id) !== String(requestToDelete.id)
        )
      );

      setSelectedRequest((current) =>
        current &&
        String(current.id) === String(requestToDelete.id)
          ? null
          : current
      );

      setVisitor((current) =>
        current &&
        String(current.id) === String(requestToDelete.id)
          ? null
          : current
      );

      showMessage(
        "Denied visitor request deleted.",
        "success"
      );
    } catch (error) {
      console.error("Could not delete visitor request:", error);

      showMessage(
        error.response?.data?.error ||
          "Could not delete the request.",
        "error"
      );
    }
  };

  // Reset the visitor form and current verification result.
  const handleReset = () => {
    setVisitorName("");
    setPhone("");
    setFlat("");
    setPurpose("");
    setVehicleNumber("");
    setVisitor(null);
    setMessage("");
    setMessageType("");
  };

  const approvalStatus = visitor
    ? normalizeStatus(visitor.status)
    : "Pending";

  const isApproved = approvalStatus === "Approved";
  const isDenied = approvalStatus === "Denied";
  const isEntered = approvalStatus === "Entered";
  const isExited = approvalStatus === "Exited";

  const selectedApproval = selectedRequest
    ? normalizeStatus(selectedRequest.status)
    : "Pending";

  const getRequestStatusClass = (status) => {
    const normalized = String(status).toLowerCase();

    if (normalized === "approved") {
      return "request-status-approved";
    }

    if (normalized === "entered") {
      return "request-status-entered";
    }

    if (normalized === "exited") {
      return "request-status-exited";
    }

    if (
      normalized === "denied" ||
      normalized === "rejected" ||
      normalized === "declined"
    ) {
      return "request-status-denied";
    }

    return "request-status-pending";
  };

  return (
    <div className="visitor-page">
      <div className="visitor-page-header">
        <div>
          <span className="visitor-label">
            VISITOR MANAGEMENT
          </span>
          <h2>Visitor Verification</h2>
          <p>
            Register visitors and check resident approval.
          </p>
        </div>

        <div className="visitor-status-ready">
          <span></span>
          Guard Portal
        </div>
      </div>

      <div className="visitor-layout">
        {/* VISITOR REGISTRATION FORM */}
        <div className="visitor-form-card">
          <div className="visitor-card-header">
            <div>
              <h3>Visitor Details</h3>
              <p>Enter the visitor's information below.</p>
            </div>

            <div className="visitor-card-icon">♙</div>
          </div>

          <form onSubmit={handleVerify}>
            <div className="visitor-form-group">
              <label>
                Visitor Name <span>*</span>
              </label>

              <input
                type="text"
                value={visitorName}
                onChange={(e) => setVisitorName(e.target.value)}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="visitor-form-group">
              <label>
                Phone Number <span>*</span>
              </label>

              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter 10-digit number"
                maxLength={10}
                required
              />
            </div>

            <div className="visitor-form-group">
              <label>
                Flat Number <span>*</span>
              </label>

              <input
                type="text"
                value={flat}
                onChange={(e) => setFlat(e.target.value)}
                placeholder="Example: A-204"
                required
              />
            </div>

            <div className="visitor-form-group">
              <label>
                Purpose of Visit <span>*</span>
              </label>

              <select
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                required
              >
                <option value="">Select purpose</option>
                <option value="Guest Visit">Guest Visit</option>
                <option value="Family Visit">Family Visit</option>
                <option value="Delivery">Delivery</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Personal Visit">Personal Visit</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="visitor-form-group">
              <label>
                Vehicle Number <small>(Optional)</small>
              </label>

              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) =>
                  setVehicleNumber(e.target.value)
                }
                placeholder="Enter vehicle number"
              />
            </div>

            <div className="visitor-form-buttons">
              <button
                type="submit"
                className="visitor-verify-button"
              >
                Submit for Approval
              </button>

              <button
                type="button"
                className="visitor-reset-button"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          </form>

          {message && (
            <div className={`visitor-message ${messageType}`}>
              <span>
                {messageType === "success" ? "✓" : "!"}
              </span>
              <p>{message}</p>
            </div>
          )}
        </div>

        {/* VERIFICATION RESULT */}
        <div className="visitor-result-card">
          <div className="visitor-result-header">
            <div>
              <h3>Verification Result</h3>
              <p>Visitor request and entry status.</p>
            </div>

            <div className="visitor-card-icon">✓</div>
          </div>

          {!visitor ? (
            <div className="visitor-empty">
              <div className="visitor-empty-icon">♙</div>

              <strong>No Visitor Selected</strong>

              <p>
                Submit the visitor details to create a request.
                <br />
                The request status will appear here.
              </p>
            </div>
          ) : (
            <div className="visitor-result">
              <div
                className="visitor-verified-icon"
                style={
                  isDenied
                    ? {
                        background: "#FBEAEA",
                        color: "#B22222",
                        borderColor: "#E5C5C5",
                      }
                    : {}
                }
              >
                {isDenied
                  ? "✕"
                  : isEntered || isExited
                  ? "✓"
                  : "!"}
              </div>

              <h3>
                {isEntered
                  ? "Entry Recorded"
                  : isExited
                  ? "Visitor Exited"
                  : isDenied
                  ? "Entry Denied"
                  : isApproved
                  ? "Resident Approved"
                  : "Request Submitted"}
              </h3>

              <p className="visitor-result-subtitle">
                {isEntered
                  ? "This visitor's entry has been recorded."
                  : isExited
                  ? "This visitor's exit has been recorded."
                  : isDenied
                  ? "This visitor's entry request was denied."
                  : isApproved
                  ? "The resident has approved this visitor."
                  : "Waiting for the resident to respond."}
              </p>

              <div className="visitor-detail-list">
                <div className="visitor-detail">
                  <span>Visitor Name</span>
                  <strong>
                    {visitor.name || visitor.visitor_name}
                  </strong>
                </div>

                <div className="visitor-detail">
                  <span>Phone Number</span>
                  <strong>{visitor.phone}</strong>
                </div>

                <div className="visitor-detail">
                  <span>Flat Number</span>
                  <strong>
                    {visitor.flat || visitor.flat_number}
                  </strong>
                </div>

                <div className="visitor-detail">
                  <span>Purpose</span>
                  <strong>{visitor.purpose}</strong>
                </div>

                <div className="visitor-detail">
                  <span>Vehicle</span>
                  <strong>
                    {visitor.vehicle ||
                      visitor.vehicle_number ||
                      "No vehicle"}
                  </strong>
                </div>
              </div>

              <div className="resident-approval">
                <div className="approval-header">
                  <span>Resident Approval</span>

                  <span
                    className={
                      isApproved
                        ? "approval-approved"
                        : "approval-pending"
                    }
                  >
                    {approvalStatus}
                  </span>
                </div>

                <div className="approval-details">
                  <span>Flat to Contact</span>
                  <strong>
                    {visitor.flat || visitor.flat_number}
                  </strong>
                </div>

                <div className="approval-details">
                  <span>Request Time</span>
                  <strong>
                    {visitor.createdAt || visitor.created_at
                      ? new Date(
                          visitor.createdAt ||
                            visitor.created_at
                        ).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </strong>
                </div>
              </div>

              {/* PENDING REQUEST */}
              {!isApproved &&
                !isDenied &&
                !isEntered &&
                !isExited && (
                  <>
                    <div className="pending-approval">
                      <span>◷</span>

                      <div>
                        <strong>Approval Pending</strong>

                        <p>
                          Entry must not be allowed until the
                          resident approves the request.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="visitor-reset-button"
                      onClick={handleRefreshApproval}
                      style={{
                        width: "100%",
                        marginTop: "14px",
                      }}
                    >
                      Refresh Approval Status
                    </button>

                    <div className="visitor-decision-buttons">
                      <button
                        type="button"
                        className="deny-visitor-button"
                        onClick={() =>
                          handleDenyEntry(visitor)
                        }
                      >
                        Deny Entry
                      </button>
                    </div>
                  </>
                )}

              {/* APPROVED REQUEST */}
              {isApproved && (
                <div className="visitor-decision-buttons">
                  <button
                    type="button"
                    className="allow-visitor-button"
                    onClick={() =>
                      handleAllowEntry(visitor)
                    }
                  >
                    Allow Entry
                  </button>

                  <button
                    type="button"
                    className="deny-visitor-button"
                    onClick={() =>
                      handleDenyEntry(visitor)
                    }
                  >
                    Deny Entry
                  </button>
                </div>
              )}

              {/* ENTRY RECORDED */}
              {isEntered && (
                <>
                  <div className="final-entry-status">
                    <span>✓</span>

                    <div>
                      <strong>
                        Entry Successfully Recorded
                      </strong>

                      <small>
                        {visitor.entry
                          ? new Date(
                              visitor.entry
                            ).toLocaleString()
                          : "Entry saved"}
                      </small>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="mark-exit-button"
                    onClick={() =>
                      handleMarkExit(visitor)
                    }
                    style={{
                      width: "100%",
                      marginTop: "14px",
                    }}
                  >
                    Mark Exit
                  </button>
                </>
              )}

              {/* EXIT RECORDED */}
              {isExited && (
                <div className="final-entry-status">
                  <span>✓</span>

                  <div>
                    <strong>
                      Exit Successfully Recorded
                    </strong>

                    <small>
                      {visitor.exit
                        ? new Date(
                            visitor.exit
                          ).toLocaleString()
                        : "Exit saved"}
                    </small>
                  </div>
                </div>
              )}

              {/* DENIED REQUEST */}
              {isDenied && (
                <div className="final-denied-status">
                  <span>✕</span>

                  <div>
                    <strong>Entry Denied</strong>

                    <small>
                      The visitor has not been allowed inside.
                    </small>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SAVED VISITOR REQUESTS */}
        <div
          id="pending-requests"
          className="saved-requests-card"
        >
          <div className="visitor-card-header">
            <div>
              <h3>Saved Visitor Requests</h3>
              <p>{requests.length} request(s) saved</p>
            </div>
          </div>

          <button
            type="button"
            className="visitor-reset-button"
            onClick={loadRequests}
          >
            Refresh Requests
          </button>

          {requests.length === 0 ? (
            <p>No visitor requests found.</p>
          ) : (
            requests.map((request) => {
              const status = normalizeStatus(request.status);

              return (
                <div
                  key={request.id}
                  className="saved-request-item"
                >
                  <div className="saved-request-top">
                    <strong>{request.name}</strong>

                    {status === "Denied" && (
                      <button
                        type="button"
                        className="delete-request-icon"
                        title="Delete denied request"
                        aria-label={`Delete request for ${request.name}`}
                        onClick={() =>
                          handleDeleteRequest(request)
                        }
                      >
                        <FaTrash />
                      </button>
                    )}
                  </div>

                  <p>Flat: {request.flat}</p>
                  <p>Purpose: {request.purpose}</p>

                  <p>
                    Status:{" "}
                    <span
                      className={getRequestStatusClass(status)}
                    >
                      {status}
                    </span>
                  </p>

                  <div className="saved-request-actions">
                    <button
                      type="button"
                      className="visitor-verify-button"
                      onClick={() => {
                        setSelectedRequest(request);
                        setVisitor(request);
                        setMessage("");
                      }}
                    >
                      View Request
                    </button>

                    {status === "Entered" && (
                      <button
                        type="button"
                        className="mark-exit-button"
                        onClick={() =>
                          handleMarkExit(request)
                        }
                      >
                        <span>↗</span>
                        Mark Exit
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* SELECTED REQUEST DETAILS */}
        {selectedRequest && (
          <div className="selected-request-card">
            <div className="selected-request-header">
              <div>
                <span className="visitor-label">
                  REQUEST INFORMATION
                </span>

                <h3>Selected Request Details</h3>

                <p>
                  Complete details of the selected visitor request.
                </p>
              </div>

              <button
                type="button"
                className="visitor-reset-button"
                onClick={() => setSelectedRequest(null)}
              >
                Close ×
              </button>
            </div>

            <div className="selected-request-status-row">
              <span>Request Status</span>

              <strong
                className={getRequestStatusClass(selectedApproval)}
              >
                {selectedApproval}
              </strong>
            </div>

            <div className="selected-request-details-grid">
              <div className="selected-request-detail">
                <span>Visitor Name</span>
                <strong>
                  {selectedRequest.name ||
                    selectedRequest.visitor_name ||
                    "—"}
                </strong>
              </div>

              <div className="selected-request-detail">
                <span>Phone Number</span>
                <strong>
                  {selectedRequest.phone || "—"}
                </strong>
              </div>

              <div className="selected-request-detail">
                <span>Flat Number</span>
                <strong>
                  {selectedRequest.flat ||
                    selectedRequest.flat_number ||
                    "—"}
                </strong>
              </div>

              <div className="selected-request-detail">
                <span>Purpose of Visit</span>
                <strong>
                  {selectedRequest.purpose || "—"}
                </strong>
              </div>

              <div className="selected-request-detail">
                <span>Vehicle Number</span>
                <strong>
                  {selectedRequest.vehicle ||
                    selectedRequest.vehicle_number ||
                    "No vehicle"}
                </strong>
              </div>

              <div className="selected-request-detail">
                <span>Request Date &amp; Time</span>
                <strong>
                  {selectedRequest.createdAt ||
                  selectedRequest.created_at
                    ? new Date(
                        selectedRequest.createdAt ||
                          selectedRequest.created_at
                      ).toLocaleString()
                    : "—"}
                </strong>
              </div>

              {selectedRequest.entry && (
                <div className="selected-request-detail">
                  <span>Entry Time</span>
                  <strong>
                    {new Date(
                      selectedRequest.entry
                    ).toLocaleString()}
                  </strong>
                </div>
              )}

              {selectedRequest.exit && (
                <div className="selected-request-detail">
                  <span>Exit Time</span>
                  <strong>
                    {new Date(
                      selectedRequest.exit
                    ).toLocaleString()}
                  </strong>
                </div>
              )}
            </div>

            <p className="selected-request-note">
              Review the visitor's current status and take action below.
            </p>

            <div className="visitor-decision-buttons">
              {selectedApproval !== "Denied" &&
                selectedApproval !== "Entered" &&
                selectedApproval !== "Exited" && (
                  <button
                    type="button"
                    className="deny-visitor-button"
                    onClick={() =>
                      handleDenyEntry(selectedRequest)
                    }
                  >
                    Deny Entry
                  </button>
                )}

              {selectedApproval === "Approved" && (
                <button
                  type="button"
                  className="allow-visitor-button"
                  onClick={() =>
                    handleAllowEntry(selectedRequest)
                  }
                >
                  Allow Entry
                </button>
              )}

              {selectedApproval === "Entered" && (
                <button
                  type="button"
                  className="mark-exit-button"
                  onClick={() =>
                    handleMarkExit(selectedRequest)
                  }
                >
                  Mark Exit
                </button>
              )}

              {selectedApproval === "Denied" && (
                <button
                  type="button"
                  className="delete-request-icon"
                  title="Delete denied request"
                  aria-label="Delete selected request"
                  onClick={() =>
                    handleDeleteRequest(selectedRequest)
                  }
                >
                  <FaTrash />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="visitor-security-note">
        <div className="visitor-security-icon">🔒</div>

        <div>
          <strong>Security Reminder</strong>

          <p>
            Verify visitor details and confirm resident approval
            before allowing entry into the premises.
          </p>
        </div>
      </div>
    </div>
  );
}

export default VisitorVerification;
