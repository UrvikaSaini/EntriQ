const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db.cjs");

const router = express.Router();
const validRoles = ["admin", "guard", "resident"];

router.post("/login", async (req, res) => {
  try {
    const role = String(req.body.role || "").toLowerCase();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!validRoles.includes(role) || !email || !password) {
      return res.status(400).json({ message: "Please provide your role, email and password." });
    }

    let rows;
    let idColumn;
    let nameColumn;
    let table;

    if (role === "admin") {
      table = "admins";
      idColumn = "id";
      nameColumn = "name";
    } else if (role === "guard") {
      table = "guards";
      idColumn = "id";
      nameColumn = "name";
    } else {
      table = "resident";
      idColumn = "residentId";
      nameColumn = "resName";
    }

    const [accounts] = await db.query(
      `SELECT ${idColumn} AS id, ${nameColumn} AS name, email, password FROM ${table} WHERE LOWER(email) = ? LIMIT 1`,
      [email]
    );
    rows = accounts;

    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const account = rows[0];
    const passwordMatches = await bcrypt.compare(password, account.password);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = jwt.sign(
      { id: account.id, name: account.name, email: account.email, role },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      message: "Login successful.",
      token,
      user: { id: account.id, name: account.name, email: account.email, role }
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Unable to log in right now." });
  }
});

module.exports = router;
