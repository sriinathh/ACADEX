import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import CertificateVerifyPage from "./pages/CertificateVerifyPage";

// Multi-Role Pages
import RoleSelectPage from "./pages/RoleSelectPage";

import FacultyHome from "./pages/FacultyHome";
import SeatingHome from "./pages/SeatingHome";
import ClubHome from "./pages/ClubHome";
// Role-specific auth pages
import StudentLogin from "./pages/auth/StudentLogin";
import FacultyLogin from "./pages/auth/FacultyLogin";
import SeatingLogin from "./pages/auth/SeatingLogin";
import EventsLogin from "./pages/auth/EventsLogin";
import AdminLogin from "./pages/auth/AdminLogin";

// Profile Page
import ProfilePage from "./pages/ProfilePage";

// Admin Pages
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminGrantRole from "./pages/AdminGrantRole";
import StudentDashboard from "./pages/StudentDashboard";
import FacultyDashboard from "./pages/FacultyDashboard";
import FacultyDashboardNew from "./pages/FacultyDashboardNew";
import SeatingManagerDashboard from "./pages/SeatingManagerDashboard";
import EventsDashboard from "./pages/EventManagerDashboard";
import QRVerification from "./pages/QRVerification";
import HallTicketVerifyPage from "./pages/HallTicketVerifyPage";
import HallTicketVerify from "./pages/HallTicketVerify";
import SimpleHallTicket from "./pages/SimpleHallTicket";
import VerifyTicketPage from "./pages/VerifyTicketPage";
import PlainTextHallTicket from "./pages/PlainTextHallTicket";

// Student Components
import CoursePage from "./components/student/CoursePage";
import CoursesPage from "./pages/CoursesPage";
import CertificatesPage from "./pages/CertificatesPage";
import EventsPage from "./pages/EventsPage";
import AdminEventsApproval from "./pages/AdminEventsApproval";

// Components
import ProtectedRoute from "./components/ProtectedRoute";






function App() {
  return (
    <Router>
      <Routes>

        {/* ⭐ Landing Page Loads First ⭐ */}
        <Route path="/" element={<LandingPage />} />
        
        {/* ⭐ QR Code Verification (Public Route) ⭐ */}
        <Route path="/verify-qr" element={<QRVerification />} />
        
        {/* Hall Ticket Verification (Public - QR Scan) */}
        <Route path="/hallticket/verify/:ticketId" element={<HallTicketVerifyPage />} />
        <Route path="/verify/hallticket/:ticketId" element={<HallTicketVerify />} />
        <Route path="/verify/:ticketId" element={<VerifyTicketPage />} />
        
        {/* ⭐ Certificate Verification (Public - QR Scan) ⭐ */}
        <Route path="/certificate/verify/:certificateNumber" element={<CertificateVerifyPage />} />
        <Route path="/certificate/verify" element={<CertificateVerifyPage />} />

        {/* ⭐ Combined Login + Register + OTP Page ⭐ */}

        {/* ⭐ Role-specific login pages (explicit routes) ⭐ */}
        <Route path="/login/student" element={<StudentLogin />} />
        <Route path="/login/faculty" element={<FacultyLogin />} />
        <Route path="/login/seating" element={<SeatingLogin />} />
        <Route path="/login/events" element={<EventsLogin />} />
        <Route path="/login/admin" element={<AdminLogin />} />

        {/* ⭐ ROLE SELECT PAGE (For multi-role users) ⭐ */}
        <Route path="/role-select" element={<RoleSelectPage />} />

        {/* ⭐ PROTECTED STUDENT ROUTES ⭐ */}
        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/student/course/:courseId"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <CoursePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/courses"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <CoursesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/certificates"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <CertificatesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/events"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <EventsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/hallticket"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <SimpleHallTicket />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hall-ticket"
          element={
            <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
              <SimpleHallTicket />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-hallticket"
          element={
            <ProtectedRoute allowedRoles={["student", "faculty", "admin"]}>
              <PlainTextHallTicket />
            </ProtectedRoute>
          }
        />
      
    

        {/* ⭐ PROTECTED FACULTY ROUTES ⭐ */}
        <Route
          path="/dashboard/faculty"
          element={
            <ProtectedRoute allowedRoles={["faculty", "admin"]}>
              <FacultyDashboardNew />
            </ProtectedRoute>
          }
        />

        {/* ⭐ PROTECTED SEATING MANAGER ROUTE ⭐ */}
        <Route
          path="/dashboard/seating"
          element={
            <ProtectedRoute allowedRoles={["seating"]}>
              <SeatingManagerDashboard />
            </ProtectedRoute>
          }
        />

        {/* ⭐ PROTECTED EVENTS DASHBOARD ⭐ */}
        <Route
          path="/dashboard/events"
          element={
            <ProtectedRoute allowedRoles={["clubCoordinator","events","eventManager","organizer","eventsOrganizer"]}>
              <EventsDashboard />
            </ProtectedRoute>
          }
        />
      

        {/* ⭐ PROTECTED SEATING ROUTES ⭐ */}
        <Route
          path="/seating/home"
          element={
            <ProtectedRoute allowedRoles={["seating"]}>
              <SeatingHome />
            </ProtectedRoute>
          }
        />

        {/* ⭐ PROTECTED CLUB ROUTES ⭐ */}
        <Route
          path="/club/home"
          element={
            <ProtectedRoute allowedRoles={["club"]}>
              <ClubHome />
            </ProtectedRoute>
          }
        />

        {/* ⭐ ADMIN ROUTES ⭐ */}
        <Route path="/admin-login" element={<AdminLoginPage />} />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/grant-role"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminGrantRole />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/events-approval"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminEventsApproval />
            </ProtectedRoute>
          }
        />

        {/* ⭐ PROFILE PAGE ⭐ */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute allowedRoles={["student", "faculty", "seating", "club", "admin"]}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* ⭐ LEGACY ROUTES ⭐ */}
        

      </Routes>
    </Router>
  );
}

export default App;
