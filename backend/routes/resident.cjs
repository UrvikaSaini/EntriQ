
const express = require("express");
const router = express.Router();
const db = require("../config/db.cjs");

const {
  authenticateToken,
  requireRole
} = require("../middleware/authMiddleware.cjs");

// All routes below require a logged-in resident
router.use(authenticateToken);
router.use(requireRole("resident"));

// Always use the resident ID from the verified JWT
function getResidentId(req) {
  return req.user.id;
}

// GET /api/resident/:residentId
// Get logged-in resident's profile
router.get("/:residentId", async (req, res) => {
  try {
    const residentId = getResidentId(req);

    if (String(req.params.residentId) !== String(residentId)) {
      return res.status(403).json({ error: "Access denied." });
    }

    const [rows] = await db.query(
      `SELECT residentId, resName, email, phoneno, unit, vehicle, createdAt
       FROM resident
       WHERE residentId = ?`,
      [residentId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Resident not found." });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Error fetching resident profile:", error);
    res.status(500).json({ error: "Unable to fetch resident profile." });
  }
});

// PUT /api/resident/:residentId
// Update logged-in resident's profile
router.put("/:residentId", async (req, res) => {
  try {
    const residentId = getResidentId(req);

    if (String(req.params.residentId) !== String(residentId)) {
      return res.status(403).json({ error: "Access denied." });
    }

const { resName, email, phoneno, unit, vehicle } = req.body;
    if (!resName || !email || !phoneno || !unit) {
      return res.status(400).json({
        error: "Please provide name, email, phone number and unit."
      });
    }

    const [existing] = await db.query(
      "SELECT residentId FROM resident WHERE email = ? AND residentId != ?",
      [email, residentId]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        error: "This email is already used by another resident."
      });
    }

    const [result] = await db.query(
  `UPDATE resident
   SET resName = ?, email = ?, phoneno = ?, unit = ?, vehicle = ?
   WHERE residentId = ?`,
  [resName, email, phoneno, unit, vehicle || null, residentId]
);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Resident not found." });
    }

    res.json({ message: "Profile updated successfully!" });
  } catch (error) {
    console.error("Error updating resident profile:", error);
    res.status(500).json({ error: "Unable to update resident profile." });
  }
});

// GET /api/resident/:residentId/stats
// Get logged-in resident's dashboard statistics
router.get("/:residentId/stats", async (req, res) => {
  try {
    const residentId = getResidentId(req);

    if (String(req.params.residentId) !== String(residentId)) {
      return res.status(403).json({ error: "Access denied." });
    }

    const [[{ pendingCount }]] = await db.query(
      `SELECT COUNT(*) AS pendingCount
       FROM visitor_requests
       WHERE residentId = ? AND status = 'Pending'`,
      [residentId]
    );

    const [[{ activePassesCount }]] = await db.query(
      `SELECT COUNT(*) AS activePassesCount
       FROM visitor_passes
       WHERE residentId = ? AND status = 'Active'`,
      [residentId]
    );

    const [[{ insideCount }]] = await db.query(
      `SELECT COUNT(*) AS insideCount
       FROM visitor_requests
       WHERE residentId = ?
       AND status = 'Approved'
       AND exitTime IS NULL`,
      [residentId]
    );

    const [[{ totalTodayCount }]] = await db.query(
      `SELECT COUNT(*) AS totalTodayCount
       FROM visitor_requests
       WHERE residentId = ?
       AND DATE(createdAt) = CURDATE()`,
      [residentId]
    );

    res.json({
      pendingCount: pendingCount || 0,
      activePassesCount: activePassesCount || 0,
      insideCount: insideCount || 0,
      totalTodayCount: totalTodayCount || 0
    });
  } catch (error) {
    console.error("Error fetching resident stats:", error);
    res.status(500).json({ error: "Unable to fetch resident statistics." });
  }
});

// GET /api/resident/:residentId/pending_requests
// Fetch logged-in resident's pending gate requests
router.get("/:residentId/pending_requests", async (req, res) => {
  try {
    const residentId = getResidentId(req);

    if (String(req.params.residentId) !== String(residentId)) {
      return res.status(403).json({ error: "Access denied." });
    }

    const [rows] = await db.query(
      `SELECT id, residentId, visitorId, visName, guardId,
              entryGate, status, entryTime, createdAt, type
       FROM visitor_requests
       WHERE residentId = ? AND status = 'Pending'
       ORDER BY id DESC`,
      [residentId]
    );

    res.json(rows);
  } catch (error) {
    console.error("Error fetching pending requests:", error);
    res.status(500).json({ error: "Unable to fetch pending requests." });
  }
});

// PUT /api/resident/request/:requestId/status
// Respond to a gate request
router.put("/request/:requestId/status", async (req, res) => {
  try {
    const residentId = getResidentId(req);
    const requestId = req.params.requestId;
    const { status } = req.body;

    const allowedStatuses = ["Approved", "Denied", "Leave At Gate"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: "Invalid status value provided."
      });
    }

    let updateQuery = `
      UPDATE visitor_requests
      SET status = ?
    `;

    const queryParams = [status];

    if (status === "Approved") {
      updateQuery += ", entryTime = NOW()";
    }

    updateQuery += " WHERE id = ? AND residentId = ? AND status = 'Pending'";
    queryParams.push(requestId, residentId);

    const [result] = await db.query(updateQuery, queryParams);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: "Pending visitor request not found."
      });
    }

    res.json({
      message: `Gate request ${status.toLowerCase()} successfully.`,
      requestId,
      status
    });
  } catch (error) {
    console.error("Error updating request status:", error);
    res.status(500).json({ error: "Unable to update visitor request." });
  }
});

// GET /api/resident/:residentId/visitor_logs
// Fetch logged-in resident's visitor history
router.get("/:residentId/visitor_logs", async (req, res) => {
  try {
    const residentId = getResidentId(req);

    if (String(req.params.residentId) !== String(residentId)) {
      return res.status(403).json({ error: "Access denied." });
    }

    const [rows] = await db.query(
      `SELECT id, residentId, visitorId, visName, guardId,
              entryGate, status, entryTime, exitTime, createdAt, type
       FROM visitor_requests
       WHERE residentId = ?
       ORDER BY id DESC
       LIMIT 50`,
      [residentId]
    );

    res.json(rows);
  } catch (error) {
    console.error("Error fetching visitor logs:", error);
    res.status(500).json({ error: "Unable to fetch visitor logs." });
  }
});

module.exports = router;