
const express = require("express");
const router = express.Router();
const db = require("../config/db.cjs");

const {
  authenticateToken,
  requireRole
} = require("../middleware/authMiddleware.cjs");

// Only authenticated Admins and Residents can access complaints.
router.use(authenticateToken, requireRole("admin", "resident"));

// Save a notification without interrupting the original complaint action.
async function createAdminNotification(type, message) {
  try {
    await db.query(
      "INSERT INTO admin_notifications (type, message) VALUES (?, ?)",
      [type, message]
    );
  } catch (err) {
    console.error("Could not create Admin notification:", err);
  }
}

// Get all complaints.
router.get("/", async (req, res) => {
  try {
    const [results] = await db.query(
      "SELECT * FROM complaints ORDER BY created_at DESC"
    );

    res.json(results);
  } catch (err) {
    console.error("Failed to fetch complaints:", err);

    res.status(500).json({
      message: "Failed to fetch complaints"
    });
  }
});

// Add a new complaint (Admin and Resident).
router.post("/", async (req, res) => {
  const { resident_name, flat_no, description, category } = req.body;

  if (
    !resident_name?.trim() ||
    !flat_no?.trim() ||
    !description?.trim() ||
    !category?.trim()
  ) {
    return res.status(400).json({
      message: "Name, flat number, description and category are required"
    });
  }

  try {
    const cleanName = resident_name.trim();
    const cleanFlat = flat_no.trim().toUpperCase();

    const [result] = await db.query(
      `INSERT INTO complaints
       (resident_name, flat_no, description, category)
       VALUES (?, ?, ?, ?)`,
      [
        cleanName,
        cleanFlat,
        description.trim(),
        category.trim()
      ]
    );

    await createAdminNotification(
      "complaint_new",
      `New complaint submitted by ${cleanName} (Flat ${cleanFlat}).`
    );

    res.status(201).json({
      message: "Complaint added successfully",
      id: result.insertId
    });

  } catch (err) {
    console.error("Failed to add complaint:", err);

    res.status(500).json({
      message: "Failed to add complaint"
    });
  }
});

// Resolve a complaint (Admin only).
router.patch(
  "/:id/resolve",
  requireRole("admin"),
  async (req, res) => {
    const { id } = req.params;

    try {
      const [result] = await db.query(
        `UPDATE complaints
         SET status = 'Resolved'
         WHERE id = ? AND status = 'Pending'`,
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Pending complaint not found"
        });
      }

      const [rows] = await db.query(
        "SELECT resident_name, flat_no FROM complaints WHERE id = ?",
        [id]
      );

      if (rows.length > 0) {
        await createAdminNotification(
          "complaint_resolved",
          `Complaint from ${rows[0].resident_name} (Flat ${rows[0].flat_no}) was marked as resolved.`
        );
      }

      res.json({
        message: "Complaint resolved successfully"
      });

    } catch (err) {
      console.error("Failed to resolve complaint:", err);

      res.status(500).json({
        message: "Failed to resolve complaint"
      });
    }
  }
);

// Delete a complaint (Admin only).
router.delete(
  "/:id",
  requireRole("admin"),
  async (req, res) => {
    const { id } = req.params;

    try {
      const [result] = await db.query(
        "DELETE FROM complaints WHERE id = ?",
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Complaint not found"
        });
      }

      res.json({
        message: "Complaint deleted successfully"
      });

    } catch (err) {
      console.error("Failed to delete complaint:", err);

      res.status(500).json({
        message: "Failed to delete complaint"
      });
    }
  }
);

module.exports = router;
