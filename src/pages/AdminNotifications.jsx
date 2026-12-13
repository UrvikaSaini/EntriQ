
import { useEffect, useState } from "react";
import {
  FaBell,
  FaTrashAlt,
  FaExclamationCircle,
  FaCheckCircle,
  FaCar,
} from "react-icons/fa";
import "./AdminNotifications.css";

const API_URL = "http://localhost:5000/api/admin-notifications";

// Attach the logged-in Admin's JWT token.
function getAuthHeaders() {
  const token = sessionStorage.getItem("token");

  return {
    Authorization: `Bearer ${token}`,
  };
}

function getNotificationIcon(type) {
  if (type === "complaint_new") return <FaExclamationCircle />;
  if (type === "complaint_resolved") return <FaCheckCircle />;
  return <FaCar />;
}

function getNotificationLabel(type) {
  const labels = {
    complaint_new: "New complaint",
    complaint_resolved: "Complaint resolved",
    parking_assigned: "Parking assigned",
    parking_released: "Parking released",
  };

  return labels[type] || "Admin notification";
}

function formatDate(value) {
  if (!value) return "Just now";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString();
}

function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    async function loadNotifications() {
      try {
        setLoading(true);
        setError("");

        // Fetch notifications
        const response = await fetch(API_URL, {
          headers: getAuthHeaders(),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Could not load notifications"
          );
        }

        setNotifications(data);

        // Mark notifications as read when the page opens.
        const readResponse = await fetch(`${API_URL}/read-all`, {
          method: "PATCH",
          headers: getAuthHeaders(),
        });

        const readData = await readResponse.json();

        if (!readResponse.ok) {
          throw new Error(
            readData.message || "Could not update read status"
          );
        }

        setNotifications((current) =>
          current.map((item) => ({
            ...item,
            is_read: 1,
          }))
        );
      } catch (err) {
        setError(
          err.message || "Could not load notifications"
        );
      } finally {
        setLoading(false);
      }
    }

    loadNotifications();
  }, []);

  async function clearAllNotifications() {
    if (notifications.length === 0) return;

    try {
      setClearing(true);

      const response = await fetch(API_URL, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not clear notifications"
        );
      }

      setNotifications([]);
      setError("");
    } catch (err) {
      setError(
        err.message || "Could not clear notifications"
      );
    } finally {
      setClearing(false);
    }
  }

  async function deleteNotification(id) {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Could not delete notification"
        );
      }

      setNotifications((current) =>
        current.filter((item) => item.id !== id)
      );

      setError("");
    } catch (err) {
      setError(
        err.message || "Could not delete notification"
      );
    }
  }

  return (
    <section className="admin-notifications-page">
      <div className="admin-notifications-header">
        <div>
          <span className="admin-notifications-eyebrow">
            ADMIN ACTIVITY
          </span>

          <h2>
            <FaBell /> Notifications
          </h2>

          <p>
            Updates about complaints and parking activity.
          </p>
        </div>

        <button
          type="button"
          className="admin-notifications-clear"
          onClick={clearAllNotifications}
          disabled={
            clearing || notifications.length === 0
          }
        >
          <FaTrashAlt />{" "}
          {clearing ? "Clearing..." : "Clear all"}
        </button>
      </div>

      {error && (
        <p
          className="admin-notifications-error"
          role="alert"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="admin-notifications-empty">
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="admin-notifications-empty">
          <FaBell />
          <h3>No notifications yet</h3>
          <p>
            New complaints and parking updates will appear here.
          </p>
        </div>
      ) : (
        <div className="admin-notifications-list">
          {notifications.map((item) => (
            <article
              className={`admin-notification-item ${
                Number(item.is_read) === 0 ? "unread" : ""
              }`}
              key={item.id}
            >
              <div
                className={`admin-notification-icon ${item.type}`}
              >
                {getNotificationIcon(item.type)}
              </div>

              <div className="admin-notification-content">
                <strong>
                  {getNotificationLabel(item.type)}
                </strong>

                <p>{item.message}</p>

                <time>
                  {formatDate(item.created_at)}
                </time>
              </div>

              <button
                type="button"
                className="admin-notification-delete"
                onClick={() => deleteNotification(item.id)}
                aria-label="Delete notification"
                title="Delete notification"
              >
                <FaTrashAlt />
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminNotifications;
