
const express = require("express");
const router = express.Router();
const db = require("../config/db.cjs");

const {
  authenticateToken,
  requireRole
} = require("../middleware/authMiddleware.cjs");

// All visitor pass routes require a logged-in resident
router.use(authenticateToken, requireRole("resident"));

// Always use the resident ID from the verified JWT
function getResidentId(req) {
  return req.user.id;
}

// Generate a unique passcode
function generatePassCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "PASS-";

  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return code;
}

// Convert datetime-local into MySQL DATETIME format
function toMySQLDateTime(value) {
  if (!value) return null;

  return value.replace("T", " ") +
    (value.length === 16 ? ":00" : "");
}

// GET: Fetch passes belonging to the logged-in resident
router.get("/:residentId", async (req, res) => {
  try {
    const residentId = getResidentId(req);

    // Prevent residents from accessing another resident's passes
    if (String(req.params.residentId) !== String(residentId)) {
      return res.status(403).json({
        error: "Access denied."
      });
    }

    const [rows] = await db.query(
      `SELECT *
       FROM visitor_passes
       WHERE residentId = ?
       ORDER BY id DESC`,
      [residentId]
    );

    res.json(rows);

  } catch (error) {
    console.error("Fetch Visitor Passes Error:", error);

    res.status(500).json({
      error: "Failed to fetch visitor passes"
    });
  }
});

// POST: Generate a visitor pass
router.post("/", async (req, res) => {
  const residentId = getResidentId(req);

  const {
    visitorName,
    visitorPhone,
    visitorType,
    validFrom,
    validUntil
  } = req.body;

  if (
    typeof visitorName !== "string" ||
    !visitorName.trim() ||
    typeof visitorPhone !== "string" ||
    !visitorPhone.trim()
  ) {
    return res.status(400).json({
      error: "Visitor name and phone number are required"
    });
  }

  const phone = visitorPhone.trim();

  if (!/^[0-9+\-\s]{10,15}$/.test(phone)) {
    return res.status(400).json({
      error: "Please enter a valid visitor phone number"
    });
  }

  if (!validFrom || !validUntil) {
    return res.status(400).json({
      error: "Valid From and Valid Until dates are required"
    });
  }

  const mysqlValidFrom = toMySQLDateTime(validFrom);
  const mysqlValidUntil = toMySQLDateTime(validUntil);

  if (
    !mysqlValidFrom ||
    !mysqlValidUntil ||
    new Date(mysqlValidUntil) <= new Date(mysqlValidFrom)
  ) {
    return res.status(400).json({
      error: "Valid Until must be later than Valid From"
    });
  }

  const passCode = generatePassCode();
  const visitorPurpose = visitorType || "Guest";

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    // 1. Verify the logged-in resident and get their flat number
    const [residents] = await connection.query(
      `SELECT residentId, unit
       FROM resident
       WHERE residentId = ?`,
      [residentId]
    );

    if (residents.length === 0) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        error: "Resident not found"
      });
    }

    const flatNumber = residents[0].unit;

    // 2. Insert the visitor pass
    const [passResult] = await connection.query(
      `INSERT INTO visitor_passes
       (residentId, visName, visPhone, passCode, type,
        validFrom, validUpto, status, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Active', NOW())`,
      [
        residentId,
        visitorName.trim(),
        phone,
        passCode,
        visitorPurpose,
        mysqlValidFrom,
        mysqlValidUntil
      ]
    );

    const passId = passResult.insertId;

    // 3. Insert the same visitor into the shared visitors table
    const [visitorResult] = await connection.query(
      `INSERT INTO visitors
       (visitor_name, phone, flat_number, resident_id,
        purpose, passid, passcode, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Expected')`,
      [
        visitorName.trim(),
        phone,
        flatNumber,
        residentId,
        visitorPurpose,
        passId,
        passCode
      ]
    );

    // 4. Commit both inserts together
    await connection.commit();
    transactionStarted = false;

    res.status(201).json({
      message: "Visitor pass generated successfully",
      id: passId,
      passId,
      visitorId: visitorResult.insertId,
      passCode,
      passcode: passCode,
      visitorName: visitorName.trim(),
      visitorPhone: phone,
      status: "Active"
    });

  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    console.error("Create Visitor Pass Error:", error);

    res.status(500).json({
      error: "Failed to generate visitor pass"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// PUT: Cancel only a pass belonging to the logged-in resident
router.put("/revoke/:id", async (req, res) => {
  try {
    const residentId = getResidentId(req);
    const passId = req.params.id;

    const [result] = await db.query(
      `UPDATE visitor_passes
       SET status = 'Cancelled'
       WHERE id = ? AND residentId = ?`,
      [passId, residentId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        error: "Visitor pass not found"
      });
    }

    res.json({
      message: "Visitor pass cancelled successfully"
    });

  } catch (error) {
    console.error("Cancel Visitor Pass Error:", error);

    res.status(500).json({
      error: "Failed to cancel visitor pass"
    });
  }
});

module.exports = router;
