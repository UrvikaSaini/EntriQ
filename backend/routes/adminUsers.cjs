const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../config/db.cjs");
const { authenticateToken, requireRole } = require("../middleware/authMiddleware.cjs");

const router = express.Router();
router.use(authenticateToken, requireRole("admin"));

function validAccount({ name, email, password }) {
  return Boolean(
    String(name || "").trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim()) &&
    String(password || "").length >= 8
  );
}

router.get("/", async (req, res) => {
  try {
    const [[residents], [guards]] = await Promise.all([
      db.query("SELECT residentId AS id, resName AS name, email, phoneno AS phone, unit, createdAt FROM resident ORDER BY residentId DESC"),
      db.query("SELECT id, name, email, phone, guard_code AS guardCode, created_at AS createdAt FROM guards ORDER BY id DESC")
    ]);
    res.json({ residents, guards });
  } catch (error) {
    console.error("Admin user list error:", error);
    res.status(500).json({ message: "Unable to load accounts." });
  }
});

router.post("/residents", async (req, res) => {
  try {
    const { name, email, phone, unit, password } = req.body;
    if (!validAccount({ name, email, password }) || !String(phone || "").trim() || !String(unit || "").trim()) {
      return res.status(400).json({ message: "Enter a valid name, email, phone, flat number and password (at least 8 characters)." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      "INSERT INTO resident (resName, email, phoneno, password, unit, createdAt) VALUES (?, ?, ?, ?, ?, NOW())",
      [String(name).trim(), String(email).trim().toLowerCase(), String(phone).trim(), passwordHash, String(unit).trim()]
    );

    res.status(201).json({ message: "Resident account created.", user: { id: result.insertId, name: String(name).trim(), email: String(email).trim().toLowerCase(), phone: String(phone).trim(), unit: String(unit).trim() } });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "That email or flat number is already registered." });
    console.error("Create resident error:", error);
    res.status(500).json({ message: "Unable to create resident account." });
  }
});

router.post("/guards", async (req, res) => {
  try {
    const { name, email, phone, guardCode, password } = req.body;
    if (!validAccount({ name, email, password }) || !String(phone || "").trim() || !String(guardCode || "").trim()) {
      return res.status(400).json({ message: "Enter a valid name, email, phone, guard ID and password (at least 8 characters)." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await db.query(
      "INSERT INTO guards (name, email, phone, guard_code, password) VALUES (?, ?, ?, ?, ?)",
      [String(name).trim(), String(email).trim().toLowerCase(), String(phone).trim(), String(guardCode).trim(), passwordHash]
    );

    res.status(201).json({ message: "Guard account created.", user: { id: result.insertId, name: String(name).trim(), email: String(email).trim().toLowerCase(), phone: String(phone).trim(), guardCode: String(guardCode).trim() } });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "That email or Guard ID is already registered." });
    console.error("Create guard error:", error);
    res.status(500).json({ message: "Unable to create guard account." });
  }
});

module.exports = router;
