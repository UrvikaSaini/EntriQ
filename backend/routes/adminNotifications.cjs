
const express = require("express");
const router = express.Router();
const db = require("../config/db.cjs");

const {
  authenticateToken,
  requireRole,
} = require("../middleware/authMiddleware.cjs");

// Only authenticated Admins can access these notifications.
router.use(authenticateToken, requireRole("admin"));

// Get all Admin notifications, newest first
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, type, message, is_read, created_at
       FROM admin_notifications
       ORDER BY created_at DESC, id DESC`
    );

    res.json(rows);
  } catch (err) {
    console.error("Failed to fetch Admin notifications:", err);
    res.status(500).json({
      message: "Failed to fetch notifications",
    });
  }
});

// Mark every notification as viewed/read
router.patch("/read-all", async (req, res) => {
  try {
    await db.query(
      "UPDATE admin_notifications SET is_read = 1 WHERE is_read = 0"
    );

    res.json({
      message: "Notifications marked as read",
    });
  } catch (err) {
    console.error("Failed to mark notifications as read:", err);
    res.status(500).json({
      message: "Failed to update notifications",
    });
  }
});

// Delete all notifications from the Admin panel
router.delete("/", async (req, res) => {
  try {
    await db.query("DELETE FROM admin_notifications");

    res.json({
      message: "All notifications cleared",
    });
  } catch (err) {
    console.error("Failed to clear notifications:", err);
    res.status(500).json({
      message: "Failed to clear notifications",
    });
  }
});

// Delete one notification
router.delete("/:id", async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM admin_notifications WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Notification not found",
      });
    }

    res.json({
      message: "Notification deleted",
    });
  } catch (err) {
    console.error("Failed to delete notification:", err);
    res.status(500).json({
      message: "Failed to delete notification",
    });
  }
});

module.exports = router;
