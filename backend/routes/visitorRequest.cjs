
const express = require("express");
const router = express.Router();

const db = require("../config/db.cjs");
const {
  authenticateToken,
  requireRole
} = require("../middleware/authMiddleware.cjs");

// --------------------------------------------------
// GET: Requests for a particular resident
// Resident can only view their own requests
// --------------------------------------------------

router.get(
  "/resident/:residentId",
  authenticateToken,
  requireRole("resident"),
  async (req, res) => {
    const { residentId } = req.params;
    const { status } = req.query;

    if (String(req.user.id) !== String(residentId)) {
      return res.status(403).json({
        error: "You can only view your own requests"
      });
    }

    try {
      let query = `
        SELECT *
        FROM visitor_requests
        WHERE residentId = ?
      `;

      const params = [residentId];

      if (status && status !== "all") {
        query += " AND status = ?";
        params.push(status);
      }

      query += " ORDER BY createdAt DESC";

      const [rows] = await db.query(query, params);

      res.json(rows);
    } catch (error) {
      console.error("Error fetching resident requests:", error);

      res.status(500).json({
        error: "Failed to fetch requests"
      });
    }
  }
);

// --------------------------------------------------
// GET: All requests for Guard/Admin
// Includes linked visitor details
// --------------------------------------------------

router.get(
  "/guard",
  authenticateToken,
  requireRole("guard", "admin"),
  async (req, res) => {
    try {
      const [rows] = await db.query(`
        SELECT
          vr.id,
          vr.visitorId,
          vr.residentId,
          vr.visName,
          vr.guardId,
          vr.entryGate,
          vr.status,
          vr.entryTime,
          vr.exitTime,
          vr.createdAt,
          vr.type,
          v.phone,
          v.flat_number,
          v.purpose,
          v.vehicle_number,
          v.status AS visitorStatus,
          v.entry_time,
          v.exit_time
        FROM visitor_requests vr
        LEFT JOIN visitors v ON vr.visitorId = v.id
        ORDER BY vr.createdAt DESC
      `);

      res.json(rows);
    } catch (error) {
      console.error("Error fetching Guard requests:", error);

      res.status(500).json({
        error: "Failed to fetch Guard requests"
      });
    }
  }
);

// --------------------------------------------------
// GET: One request by request ID
// --------------------------------------------------

router.get(
  "/:id",
  authenticateToken,
  async (req, res) => {
    try {
      const [rows] = await db.query(
        `
        SELECT
          vr.*,
          v.phone,
          v.flat_number,
          v.purpose,
          v.vehicle_number,
          v.status AS visitorStatus
        FROM visitor_requests vr
        LEFT JOIN visitors v ON vr.visitorId = v.id
        WHERE vr.id = ?
        `,
        [req.params.id]
      );

      if (rows.length === 0) {
        return res.status(404).json({
          error: "Request not found"
        });
      }

      const request = rows[0];

      const isOwner =
        req.user.role === "resident" &&
        String(req.user.id) === String(request.residentId);

      const isStaff =
        ["guard", "admin"].includes(req.user.role);

      if (!isOwner && !isStaff) {
        return res.status(403).json({
          error: "You cannot access this request"
        });
      }

      res.json(request);
    } catch (error) {
      console.error("Error fetching request:", error);

      res.status(500).json({
        error: "Failed to fetch request"
      });
    }
  }
);

// --------------------------------------------------
// POST: Guard registers an unannounced visitor
// Saves visitor + request in one transaction
// --------------------------------------------------

router.post(
  "/create",
  authenticateToken,
  requireRole("guard"),
  async (req, res) => {
    const visitorName = (
      req.body.visitorName || req.body.visName || ""
    ).trim();

    const phone = (req.body.phone || "").trim();

    const flatNumber = (
      req.body.flatNumber || req.body.flat || ""
    ).trim();

    const purpose = (
      req.body.purpose || "Guest Visit"
    ).trim();

    const vehicleNumber = (
      req.body.vehicleNumber || ""
    ).trim();

    const guardId = req.user.id;
    const entryGate = req.body.entryGate || "Main Gate";

    if (!visitorName || !phone || !flatNumber || !purpose) {
      return res.status(400).json({
        error: "Visitor name, phone, flat number and purpose are required"
      });
    }

    const typeMap = {
      "Guest Visit": "Guest",
      "Family Visit": "Guest",
      "Personal Visit": "Guest",
      "Other": "Guest",
      "Delivery": "Delivery",
      "Maintenance": "Service",
      "Cab": "Cab"
    };

    const visitorType = typeMap[purpose] || "Guest";

    let connection;
    let transactionStarted = false;

    try {
      connection = await db.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      // Find resident using flat number
      const [residents] = await connection.query(
        `
        SELECT residentId, unit
        FROM resident
        WHERE UPPER(unit) = UPPER(?)
        `,
        [flatNumber]
      );

      if (residents.length === 0) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          error: "No resident found for this flat number"
        });
      }

      if (residents.length > 1) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(409).json({
          error: "More than one resident found for this flat number"
        });
      }

      const resident = residents[0];

      // Insert visitor into shared visitors table
      const [visitorResult] = await connection.query(
        `
        INSERT INTO visitors
        (
          visitor_name,
          phone,
          flat_number,
          resident_id,
          purpose,
          vehicle_number,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'Pending')
        `,
        [
          visitorName,
          phone,
          resident.unit,
          resident.residentId,
          purpose,
          vehicleNumber || null
        ]
      );

      const visitorId = visitorResult.insertId;

      // Create linked resident approval request
      const [requestResult] = await connection.query(
        `
        INSERT INTO visitor_requests
        (
          residentId,
          visitorId,
          visName,
          guardId,
          entryGate,
          status,
          type
        )
        VALUES (?, ?, ?, ?, ?, 'Pending', ?)
        `,
        [
          resident.residentId,
          visitorId,
          visitorName,
          guardId,
          entryGate,
          visitorType
        ]
      );

      await connection.commit();
      transactionStarted = false;

      res.status(201).json({
        message: "Visitor registered and approval request sent",
        visitorId,
        requestId: requestResult.insertId,
        residentId: resident.residentId
      });

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback();
      }

      console.error("Error creating visitor request:", error);

      res.status(500).json({
        error: "Failed to create visitor request"
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// --------------------------------------------------
// PATCH: Resident approves or denies own request
// Updates both linked records
// --------------------------------------------------

router.patch(
  "/:id/status",
  authenticateToken,
  requireRole("resident"),
  async (req, res) => {
    const { status } = req.body;
    const { id } = req.params;

    if (!["Approved", "Denied"].includes(status)) {
      return res.status(400).json({
        error: "Invalid status value"
      });
    }

    let connection;
    let transactionStarted = false;

    try {
      connection = await db.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      const [requests] = await connection.query(
        `
        SELECT residentId, visitorId, status
        FROM visitor_requests
        WHERE id = ?
        FOR UPDATE
        `,
        [id]
      );

      if (requests.length === 0) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          error: "Visitor request not found"
        });
      }

      const request = requests[0];

      if (String(request.residentId) !== String(req.user.id)) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(403).json({
          error: "You can only update your own requests"
        });
      }

      if (request.status !== "Pending") {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          error: "Only pending requests can be approved or denied"
        });
      }

      await connection.query(
        `
        UPDATE visitor_requests
        SET status = ?
        WHERE id = ?
        `,
        [status, id]
      );

      if (request.visitorId) {
        await connection.query(
          `
          UPDATE visitors
          SET status = ?
          WHERE id = ?
          `,
          [status, request.visitorId]
        );
      }

      await connection.commit();
      transactionStarted = false;

      res.json({
        message: `Request updated to ${status}`
      });

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback();
      }

      console.error("Error updating request:", error);

      res.status(500).json({
        error: "Failed to update request"
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// --------------------------------------------------
// PATCH: Guard allows an approved visitor to enter
// Updates both tables in one transaction
// --------------------------------------------------

router.patch(
  "/:id/entry",
  authenticateToken,
  requireRole("guard"),
  async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
      connection = await db.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      const [requests] = await connection.query(
        `
        SELECT visitorId, status
        FROM visitor_requests
        WHERE id = ?
        FOR UPDATE
        `,
        [req.params.id]
      );

      if (requests.length === 0) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          error: "Request not found"
        });
      }

      const request = requests[0];

      if (request.status !== "Approved") {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          error: "Visitor must be approved before entry"
        });
      }

      if (!request.visitorId) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          error: "No linked visitor record found"
        });
      }

      const [visitorResult] = await connection.query(
        `
        UPDATE visitors
        SET status = 'Entered', entry_time = NOW()
        WHERE id = ?
        `,
        [request.visitorId]
      );

      if (visitorResult.affectedRows === 0) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          error: "Linked visitor record not found"
        });
      }

      await connection.query(
        `
        UPDATE visitor_requests
        SET status = 'Entered', entryTime = NOW()
        WHERE id = ?
        `,
        [req.params.id]
      );

      await connection.commit();
      transactionStarted = false;

      res.json({
        message: "Visitor entry recorded successfully"
      });

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback();
      }

      console.error("Error recording visitor entry:", error);

      res.status(500).json({
        error: "Failed to record visitor entry"
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// --------------------------------------------------
// PATCH: Guard records visitor exit
// Only visitors who entered can exit
// --------------------------------------------------

router.patch(
  "/:id/exit",
  authenticateToken,
  requireRole("guard"),
  async (req, res) => {
    let connection;
    let transactionStarted = false;

    try {
      connection = await db.getConnection();

      await connection.beginTransaction();
      transactionStarted = true;

      const [requests] = await connection.query(
        `
        SELECT visitorId, status
        FROM visitor_requests
        WHERE id = ?
        FOR UPDATE
        `,
        [req.params.id]
      );

      if (requests.length === 0) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          error: "Request not found"
        });
      }

      const request = requests[0];

      if (request.status !== "Entered") {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          error: "Only visitors who have entered can exit"
        });
      }

      if (!request.visitorId) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(400).json({
          error: "No linked visitor record found"
        });
      }

      const [visitorResult] = await connection.query(
        `
        UPDATE visitors
        SET status = 'Exited', exit_time = NOW()
        WHERE id = ?
        `,
        [request.visitorId]
      );

      if (visitorResult.affectedRows === 0) {
        await connection.rollback();
        transactionStarted = false;

        return res.status(404).json({
          error: "Linked visitor record not found"
        });
      }

      await connection.query(
        `
        UPDATE visitor_requests
        SET status = 'Exited', exitTime = NOW()
        WHERE id = ?
        `,
        [req.params.id]
      );

      await connection.commit();
      transactionStarted = false;

      res.json({
        message: "Visitor exit recorded successfully"
      });

    } catch (error) {
      if (connection && transactionStarted) {
        await connection.rollback();
      }

      console.error("Error recording visitor exit:", error);

      res.status(500).json({
        error: "Failed to record visitor exit"
      });

    } finally {
      if (connection) {
        connection.release();
      }
    }
  }
);

// --------------------------------------------------
// DELETE: Remove a denied request only
// Resident can delete own request; Guard can delete
// denied requests from the Guard interface.
// Shared visitor record is NOT deleted.
// --------------------------------------------------

router.delete(
  "/:id",
  authenticateToken,
  async (req, res) => {
    const { id } = req.params;

    if (!["resident", "guard"].includes(req.user.role)) {
      return res.status(403).json({
        error: "You do not have permission to delete requests"
      });
    }

    try {
      let query = `
        DELETE FROM visitor_requests
        WHERE id = ? AND status = 'Denied'
      `;

      const params = [id];

      if (req.user.role === "resident") {
        query += " AND residentId = ?";
        params.push(req.user.id);
      }

      const [result] = await db.query(query, params);

      if (result.affectedRows === 0) {
        return res.status(404).json({
          error: "Denied request not found or you do not have permission to delete it"
        });
      }

      res.json({
        message: "Denied request deleted successfully"
      });

    } catch (error) {
      console.error("Error deleting request:", error);

      res.status(500).json({
        error: "Failed to delete request"
      });
    }
  }
);

module.exports = router;
