
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import "./QRScanner.css";

const API = "http://localhost:5000/api";

function QRScanner() {
  const scannerRef = useRef(null);
  const processingRef = useRef(false);

  const [qrCode, setQrCode] = useState("");
  const [visitor, setVisitor] = useState(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [scanHistory, setScanHistory] = useState([]);

  // Stop camera when leaving the page
  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Add scan to recent history
  const addToHistory = (code, name, status) => {
    setScanHistory((previous) => [
      {
        id: Date.now() + Math.random(),
        code,
        name,
        status,
        time: new Date().toLocaleTimeString(),
        date: new Date().toLocaleDateString(),
      },
      ...previous,
    ].slice(0, 10));
  };

  // Get status color
  const getStatusClass = (status) => {
    switch (status?.toLowerCase()) {
      case "approved":
        return "status-approved";
      case "pending":
        return "status-pending";
      case "rejected":
        return "status-rejected";
      case "entered":
        return "status-entered";
      case "exited":
        return "status-exited";
      default:
        return "status-unknown";
    }
  };

  // Verify QR code with backend
  const handleVerify = async (code = qrCode) => {
    const value = code.trim();

    if (!value) {
      setError("Please enter a QR code.");
      return;
    }

    setLoading(true);
    setError("");
    setVisitor(null);
    setActionMessage("");

    try {
      const response = await fetch(`${API}/guard/verify-qr`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ qr: value }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "QR verification failed.");
      }

      const visitorData = data.visitor || data.data || data;

      setVisitor(visitorData);
      setQrCode(value);

      addToHistory(
        value,
        visitorData.visitor_name || "Unknown Visitor",
        visitorData.status || "Verified"
      );

    } catch (err) {
      setError(err.message);

      addToHistory(value, "Unknown Visitor", "Failed");
    } finally {
      setLoading(false);
    }
  };

  // Start camera
  const startCamera = async () => {
    try {
      setError("");
      processingRef.current = false;

      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode("qr-reader");
      }

      await scannerRef.current.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        async (decodedText) => {
          if (processingRef.current) return;

          processingRef.current = true;

          try {
            await scannerRef.current.stop();
            setCameraActive(false);
            setQrCode(decodedText);
            await handleVerify(decodedText);
          } catch (err) {
            setError("Unable to process scanned QR code.");
          }
        },
        () => {}
      );

      setCameraActive(true);

    } catch (err) {
      setCameraActive(false);
      setError(
        "Unable to access camera. Please allow camera permission."
      );
    }
  };

  // Stop camera manually
  const stopCamera = async () => {
    if (scannerRef.current?.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.error("Camera stop error:", err);
      }
    }

    setCameraActive(false);
    processingRef.current = false;
  };

  // Allow entry
  const handleAllowEntry = async () => {
    if (!visitor?.id || visitor.status !== "Approved") return;

    try {
      setLoading(true);
      setError("");
      setActionMessage("");

      const response = await fetch(
        `${API}/visitor/${visitor.id}/entry`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Entry failed.");
      }

      const updatedVisitor = {
        ...visitor,
        status: "Entered",
        entry_time: new Date().toISOString(),
      };

      setVisitor(updatedVisitor);

      addToHistory(
        visitor.qr_code || qrCode,
        visitor.visitor_name || "Visitor",
        "Entered"
      );

      setActionMessage("Visitor entry recorded successfully.");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Mark exit
  const handleMarkExit = async () => {
    if (!visitor?.id || visitor.status !== "Entered") return;

    try {
      setLoading(true);
      setError("");
      setActionMessage("");

      const response = await fetch(
        `${API}/visitor/${visitor.id}/exit`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Exit failed.");
      }

      setVisitor({
        ...visitor,
        status: "Exited",
        exit_time: new Date().toISOString(),
      });

      addToHistory(
        visitor.qr_code || qrCode,
        visitor.visitor_name || "Visitor",
        "Exited"
      );

      setActionMessage("Visitor exit recorded successfully.");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Clear recent history
  const clearHistory = () => {
    setScanHistory([]);
  };

  // Calculate entry duration if timestamp exists
  const getEntryDuration = () => {
    const entryTime =
      visitor?.entry_time ||
      visitor?.entered_at ||
      visitor?.entryTime;

    if (!entryTime) return null;

    const difference = Math.max(
      0,
      Date.now() - new Date(entryTime).getTime()
    );

    if (!Number.isFinite(difference)) return null;

    const minutes = Math.floor(difference / 60000);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }

    return `${minutes} minutes`;
  };

  const status = visitor?.status;

  return (
    <section className="qr-page">

      {/* PAGE HEADER */}
      <div className="qr-page-header">
        <div>
          <span className="qr-label">
            SECURITY VERIFICATION
          </span>
          <h2>QR Scanner</h2>
          <p>
            Scan or enter a visitor QR code to verify access.
          </p>
        </div>

        <div className="scanner-status">
          <span className="status-dot"></span>
          {cameraActive ? "Camera Active" : "Scanner Ready"}
        </div>
      </div>

      {/* SCANNER LAYOUT */}
      <div className="scanner-layout">

        {/* CAMERA CARD */}
        <div className="scanner-card">

          <div className="scanner-card-header">
            <div>
              <h3>Scan Visitor QR</h3>
              <p>
                Position the QR code inside the scanner area
              </p>
            </div>

            <div className="scanner-icon">▣</div>
          </div>

          <div className="scanner-box">
            <div id="qr-reader"></div>
          </div>

          {!cameraActive ? (
            <button
              className="verify-button"
              onClick={startCamera}
              disabled={loading}
            >
              Start Camera
            </button>
          ) : (
            <button
              className="stop-camera-button"
              onClick={stopCamera}
            >
              Stop Camera
            </button>
          )}

          <div className="scanner-info">
            <span>●</span>
            {cameraActive
              ? "Camera is scanning for QR codes"
              : "Camera scanner ready"}
          </div>

        </div>

        {/* MANUAL VERIFICATION CARD */}
        <div className="verification-card">

          <div className="verification-header">
            <div>
              <h3>Manual Verification</h3>
              <p>Enter a visitor QR code manually</p>
            </div>
          </div>

          <label>QR Code ID</label>

          <div className="qr-input-wrapper">
            <span>#</span>

            <input
              type="text"
              placeholder="Enter QR Code"
              value={qrCode}
              onChange={(e) => {
                setQrCode(e.target.value);
                setError("");
                setVisitor(null);
                setActionMessage("");
              }}
            />
          </div>

          <button
            className="verify-button"
            onClick={() => handleVerify()}
            disabled={loading}
          >
            {loading ? "Verifying..." : "✓ Verify QR Code"}
          </button>

          {/* ERROR */}
          {error && (
            <div className="qr-result error-result">
              <div className="result-icon">!</div>
              <div>
                <strong>Verification Failed</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* VISITOR DETAILS */}
          {visitor && (
            <div className="visitor-verification-result">

              <div className="verified-heading">
                <div className="result-icon">✓</div>

                <div>
                  <strong>Visitor Verified</strong>
                  <p>
                    Visitor details retrieved from backend.
                  </p>
                </div>
              </div>

              <div className="visitor-details">

                <div>
                  <span>Visitor</span>
                  <strong>{visitor.visitor_name || "N/A"}</strong>
                </div>

                <div>
                  <span>Flat</span>
                  <strong>{visitor.flat_number || "N/A"}</strong>
                </div>

                <div>
                  <span>Purpose</span>
                  <strong>{visitor.purpose || "N/A"}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{visitor.phone || "N/A"}</strong>
                </div>

                <div>
                  <span>QR ID</span>
                  <strong>{visitor.qr_code || qrCode}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong className={getStatusClass(status)}>
                    {status}
                  </strong>
                </div>

              </div>

              {/* STATUS BADGE */}
              <div className={`visitor-status ${getStatusClass(status)}`}>
                <span className="status-dot"></span>
                {status}
              </div>

              {/* ENTRY DURATION */}
              {status === "Entered" && getEntryDuration() && (
                <div className="entry-duration">
                  <span>Time inside</span>
                  <strong>{getEntryDuration()}</strong>
                </div>
              )}

              {/* ACTION BUTTONS */}
              {status === "Approved" && (
                <button
                  className="allow-entry-button"
                  onClick={handleAllowEntry}
                  disabled={loading}
                >
                  {loading ? "Processing..." : "✓ Allow Entry"}
                </button>
              )}

              {status === "Entered" && (
                <button
                  className="exit-button"
                  onClick={handleMarkExit}
                  disabled={loading}
                >
                  {loading ? "Processing..." : "↗ Mark Exit"}
                </button>
              )}

              {status === "Exited" && (
                <p className="status-message">
                  Visitor has already exited.
                </p>
              )}

              {status === "Pending" && (
                <p className="status-message">
                  Waiting for resident approval.
                </p>
              )}

              {status === "Rejected" && (
                <p className="status-message">
                  Entry denied. Visitor was rejected.
                </p>
              )}

            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {actionMessage && (
            <div className="action-message">
              ✓ {actionMessage}
            </div>
          )}

        </div>
      </div>

      {/* RECENT SCAN HISTORY */}
      <div className="scan-history-card">

        <div className="scan-history-header">
          <div>
            <h3>Recent Scan History</h3>
            <p>Last 10 scans performed during this session</p>
          </div>

          <button
            className="clear-history-button"
            onClick={clearHistory}
            disabled={scanHistory.length === 0}
          >
            Clear History
          </button>
        </div>

        {scanHistory.length === 0 ? (
          <div className="empty-history">
            <div className="empty-history-icon">▣</div>
            <strong>No recent scans</strong>
            <p>
              Scanned visitor records will appear here.
            </p>
          </div>
        ) : (
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>QR Code</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {scanHistory.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name}</td>
                    <td>{item.code}</td>
                    <td>{item.date}</td>
                    <td>{item.time}</td>
                    <td>
                      <span className={`history-status ${getStatusClass(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* SECURITY NOTE */}
      <div className="security-note">
        <span className="security-note-icon">🔒</span>

        <div>
          <strong>Secure Verification</strong>
          <p>
            Always verify visitor approval before allowing entry.
          </p>
        </div>
      </div>

    </section>
  );
}

export default QRScanner;
