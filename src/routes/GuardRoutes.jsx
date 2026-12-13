
import { Routes, Route } from "react-router-dom";

import GuardDashboard from "../pages/guard/GuardDashboard";
import QRScanner from "../pages/guard/QRScanner";
import VisitorVerification from "../pages/guard/VisitorVerification";
import EntryLogs from "../pages/guard/EntryLogs";
import ExitLogs from "../pages/guard/ExitLogs";

import Parking from "../pages/Parking";
import Complaints from "../pages/Complaints";

function GuardRoutes() {
  return (
    <Routes>
      <Route
        path="/guard-dashboard"
        element={<GuardDashboard />}
      />

      <Route
        path="/scanner"
        element={<QRScanner />}
      />

      <Route
        path="/visitor"
        element={<VisitorVerification />}
      />

      <Route
        path="/entry-logs"
        element={<EntryLogs />}
      />

      <Route
        path="/exit-logs"
        element={<ExitLogs />}
      />

      <Route
        path="/parking"
        element={<Parking />}
      />

      <Route
        path="/complaints"
        element={<Complaints role="guard" />}
      />
    </Routes>
  );
}

export default GuardRoutes;
