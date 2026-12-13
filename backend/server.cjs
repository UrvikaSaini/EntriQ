const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, ".env") });

const visitorRoute = require("./routes/visitor.cjs");
const residentRoute = require("./routes/resident.cjs");
const visitorPassRoute = require("./routes/visitorPass.cjs");
const visitorRequestRoute = require("./routes/visitorRequest.cjs");
const parkingRoute = require("./routes/parking.cjs");
const complaintsRoute = require("./routes/complaints.cjs");
const noticeRoutes = require("./routes/notice.cjs");
const guardRoute = require("./routes/guard.cjs");
const adminNotificationsRoute = require("./routes/adminNotifications.cjs");
const authRoute = require("./routes/auth.cjs");
const adminUsersRoute = require("./routes/adminUsers.cjs");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoute);
app.use("/api/admin/users", adminUsersRoute);

app.use("/api/visitors", visitorRoute);
app.use("/api/resident", residentRoute);
app.use("/api/visitor_passes", visitorPassRoute);
app.use("/api/visitor_requests", visitorRequestRoute);
app.use("/api/parking", parkingRoute);
app.use("/api/complaints", complaintsRoute);
app.use("/api/notices", noticeRoutes);
app.use("/api/guard", guardRoute);
app.use("/api/admin-notifications", adminNotificationsRoute);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be set in backend/.env and contain at least 32 characters.");
}

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`EntriQ Backend running on port ${PORT}`);
});
