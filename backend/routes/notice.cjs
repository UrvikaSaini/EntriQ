
const express = require("express");
const router = express.Router();
const db = require("../config/db.cjs");

const {
    authenticateToken,
    requireRole
} = require("../middleware/authMiddleware.cjs");

// Only authenticated Admins and Residents can access notices.
router.use(authenticateToken, requireRole("admin", "resident"));

// GET: Fetch all notices with read status.
router.get("/", async (req, res) => {
    // Read receipts belong to Residents, not Admins.
    const residentId = req.user.role === "resident" ? req.user.id : null;

    const query = `
        SELECT
            n.*,
            IF(nrr.id IS NOT NULL, TRUE, FALSE) AS is_read
        FROM notices n
        LEFT JOIN notice_read_receipts nrr
            ON n.id = nrr.notice_id
            AND nrr.resident_id = ?
        ORDER BY n.is_pinned DESC, n.created_at DESC;
    `;

    try {
        const [rows] = await db.query(query, [residentId]);

        res.json({
            success: true,
            data: rows
        });
    } catch (err) {
        console.error("Error fetching notices:", err.message);

        res.status(500).json({
            success: false,
            message: "Database error"
        });
    }
});

// POST: Create a new notice (Admin only).
router.post("/create", requireRole("admin"), async (req, res) => {
    const {
        title,
        category,
        content,
        priority,
        is_pinned,
        attachment_url
    } = req.body;

    if (!title?.trim() || !content?.trim()) {
        return res.status(400).json({
            success: false,
            message: "Title and content are required"
        });
    }

    const query = `
        INSERT INTO notices
        (title, category, content, priority, is_pinned, attachment_url)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    try {
        const [result] = await db.query(query, [
            title.trim(),
            category || "General",
            content.trim(),
            priority || "Medium",
            Boolean(is_pinned),
            attachment_url || null
        ]);

        res.status(201).json({
            success: true,
            noticeId: result.insertId,
            message: "Notice broadcasted successfully"
        });
    } catch (err) {
        console.error("Error creating notice:", err.message);

        res.status(500).json({
            success: false,
            message: "Failed to create notice"
        });
    }
});

// POST: Mark a notice as read (Resident only).
router.post("/:id/read", requireRole("resident"), async (req, res) => {
    const noticeId = req.params.id;
    const residentId = req.user.id;

    try {
        const [notices] = await db.query(
            "SELECT id FROM notices WHERE id = ?",
            [noticeId]
        );

        if (notices.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notice not found"
            });
        }

        await db.query(
            `INSERT IGNORE INTO notice_read_receipts
             (notice_id, resident_id)
             VALUES (?, ?)`,
            [noticeId, residentId]
        );

        res.json({
            success: true,
            message: "Marked as read"
        });
    } catch (err) {
        console.error("Error updating read receipt:", err.message);

        res.status(500).json({
            success: false,
            message: "Failed to update read receipt"
        });
    }
});

module.exports = router;
