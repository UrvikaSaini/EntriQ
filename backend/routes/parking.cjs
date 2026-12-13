
const express = require("express");
const router = express.Router();
const db = require("../config/db.cjs");

const {
  authenticateToken,
  requireRole
} = require("../middleware/authMiddleware.cjs");

// Save a notification without interrupting the original parking action.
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

// GET: Admin, Resident and Guard can view parking slots.
router.get(
  "/",
  authenticateToken,
  requireRole("admin", "resident", "guard"),
  async (req, res) => {
    try {
      const [results] = await db.query(
        "SELECT * FROM parking_slots ORDER BY slot_id"
      );

      res.json(results);
    } catch (err) {
      console.error("Parking fetch error:", err);
      res.status(500).json({
        message: "Failed to fetch parking slots"
      });
    }
  }
);

// PUT: Only Admin can assign a resident and vehicle.
router.put(
  "/:slotId/vehicle",
  authenticateToken,
  requireRole("admin"),
  async (req, res) => {
    const { slotId } = req.params;
    const { residentName, vehicleNumber } = req.body;

    if (!residentName || !residentName.trim()) {
      return res.status(400).json({
        message: "Resident name is required"
      });
    }

    if (!vehicleNumber || !vehicleNumber.trim()) {
      return res.status(400).json({
        message: "Vehicle number is required"
      });
    }

    try {
      const cleanResidentName = residentName.trim();
      const cleanVehicleNumber = vehicleNumber.trim().toUpperCase();

      const [result] = await db.query(
        `UPDATE parking_slots
         SET status = 'Occupied',
             resident_name = ?,
             vehicle_number = ?
         WHERE slot_id = ? AND status = 'Available'`,
        [cleanResidentName, cleanVehicleNumber, slotId]
      );

      if (result.affectedRows === 0) {
        return res.status(409).json({
          message: "Slot not found or already occupied"
        });
      }

      await createAdminNotification(
        "parking_assigned",
        `${cleanResidentName}'s vehicle ${cleanVehicleNumber} assigned to parking slot ${slotId}.`
      );

      res.json({
        message: "Parking slot assigned successfully"
      });

    } catch (err) {
      console.error("Parking update error:", err);

      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          message: "This vehicle is already assigned to a slot"
        });
      }

      res.status(500).json({
        message: "Failed to assign parking slot"
      });
    }
  }
);

// DELETE: Only Admin can release a parking slot.
router.delete(
  "/:slotId/vehicle",
  authenticateToken,
  requireRole("admin"),
  async (req, res) => {
    const { slotId } = req.params;

    try {
      const [existingSlots] = await db.query(
        `SELECT vehicle_number
         FROM parking_slots
         WHERE slot_id = ? AND status = 'Occupied'`,
        [slotId]
      );

      if (existingSlots.length === 0) {
        return res.status(404).json({
          message: "Slot not found or already available"
        });
      }

      const vehicleNumber = existingSlots[0].vehicle_number;

      const [result] = await db.query(
        `UPDATE parking_slots
         SET status = 'Available',
             resident_name = NULL,
             vehicle_number = NULL
         WHERE slot_id = ? AND status = 'Occupied'`,
        [slotId]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          message: "Slot not found or already available"
        });
      }

      await createAdminNotification(
        "parking_released",
        `Vehicle ${vehicleNumber || ""} released from parking slot ${slotId}.`
      );

      res.json({
        message: "Parking slot released successfully"
      });

    } catch (err) {
      console.error("Parking delete error:", err);

      res.status(500).json({
        message: "Failed to remove vehicle"
      });
    }
  }
);

module.exports = router;
