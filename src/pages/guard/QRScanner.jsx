
import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import "./QRScanner.css";

const API = "http://localhost:5000/api";

function QRScanner() {
  const scannerRef = useRef(null);

  const [qrCode, setQrCode] = useState("");
  const [visitor, setVisitor] = useState(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);

  // Stop camera when leaving the page
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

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

      setVisitor(data.visitor || data.data || data);
      setQrCode(value);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Start camera
  const startCamera = async () => {
    try {
      setError("");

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
          await scannerRef.current.stop();
          setCameraActive(false);
          setQrCode(decodedText);
          handleVerify(decodedText);
        },
        () => {}
      );

      setCameraActive(true);

    } catch (err) {
      setError("Unable to access camera. Please allow camera permission.");
    }
  };

  // Allow entry
  const handleAllowEntry = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API}/visitor/${visitor.id}/entry`,
        { method: "POST" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Entry failed.");
      }

      setVisitor({
        ...visitor,
        status: "Entered",
      });

      setActionMessage("Visitor entry recorded successfully.");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Mark exit
  const handleMarkExit = async () => {
    try {
      setLoading(true);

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
      });

      setActionMessage("Visitor exit recorded successfully.");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const status = visitor?.status;

  return (
    <section className="qr-page">

      <div className="qr-page-header">
        <div>
          <span className="qr-label">SECURITY VERIFICATION</span>
          <h2>QR Scanner</h2>
          <p>Scan or enter a visitor QR code to verify access.</p>
        </div>

        <div className="scanner-status">
          <span className="status-dot"></span>
          {cameraActive ? "Camera Active" : "Scanner Ready"}
        </div>
      </div>

      <div className="scanner-layout">

        <div className="scanner-card">

          <div className="scanner-card-header">
            <div>
              <h3>Scan Visitor QR</h3>
              <p>Position the QR code inside the scanner area</p>
            </div>
            <div className="scanner-icon">▣</div>
          </div>

          <div className="scanner-box">
            <div id="qr-reader"></div>
          </div>

          <button
            className="verify-button"
            onClick={startCamera}
            disabled={cameraActive || loading}
          >
            {cameraActive ? "Camera Active" : "Start Camera"}
          </button>

          <div className="scanner-info">
            <span>●</span>
            Camera scanner ready
          </div>

        </div>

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

          {error && (
            <div className="qr-result error-result">
              <div className="result-icon">!</div>
              <div>
                <strong>Verification Failed</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

          {visitor && (
            <div className="visitor-verification-result">

              <div className="verified-heading">
                <div className="result-icon">✓</div>
                <div>
                  <strong>Visitor Verified</strong>
                  <p>Visitor details retrieved from backend.</p>
                </div>
              </div>

              <div className="visitor-details">

                <div>
                  <span>Visitor</span>
                  <strong>{visitor.visitor_name}</strong>
                </div>

                <div>
                  <span>Flat</span>
                  <strong>{visitor.flat_number}</strong>
                </div>

                <div>
                  <span>Purpose</span>
                  <strong>{visitor.purpose}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{visitor.phone}</strong>
                </div>

                <div>
                  <span>QR ID</span>
                  <strong>{visitor.qr_code}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{status}</strong>
                </div>

              </div>

              <div className="visitor-status">
                <span className="status-dot"></span>
                {status}
              </div>

              {status === "Approved" && (
                <button
                  className="allow-entry-button"
                  onClick={handleAllowEntry}
                  disabled={loading}
                >
                  ✓ Allow Entry
                </button>
              )}

              {status === "Entered" && (
                <button
                  className="exit-button"
                  onClick={handleMarkExit}
                  disabled={loading}
                >
                  ↗ Mark Exit
                </button>
              )}

              {status === "Exited" && (
                <p>Visitor has already exited.</p>
              )}

              {status === "Pending" && (
                <p>Waiting for resident approval.</p>
              )}

              {status === "Rejected" && (
                <p>Entry denied. Visitor was rejected.</p>
              )}

            </div>
          )}

          {actionMessage && (
            <div className="action-message">
              ✓ {actionMessage}
            </div>
          )}

        </div>
      </div>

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
