import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import {
  getPortalSession,
  isLiveSupabase,
  subscribePortalAuth
} from "./services/portalApi";
import { isAdminAdmission } from "./utils/validation";
import Navbar from "./components/Navbar";
import CampusBackground from "./components/CampusBackground";
import PortalChatbot from "./components/PortalChatbot";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Timetable from "./pages/Timetable";
import Assignments from "./pages/Assignments";
import Materials from "./pages/Materials";
import Announcements from "./pages/Announcements";
import Feedback from "./pages/Feedback";
import Admin from "./pages/Admin";
import Students from "./pages/Students";

export default function App() {
  const [session, setSession] = useState(() => getPortalSession());
  const [profile, setProfile] = useState(() => getPortalSession()?.profile || null);

  useEffect(() => {
    return subscribePortalAuth((nextSession) => {
      setSession(nextSession);
      setProfile(nextSession?.profile || null);
    });
  }, []);

  const protectedProps = { session, profile };
  const isAuthenticated = Boolean(session && profile);
  const isMainAdmin =
    isAuthenticated &&
    profile.role === "admin" &&
    isAdminAdmission(profile.admission_number);
  const homePath = isMainAdmin ? "/admin" : "/dashboard";

  return (
    <>
      <CampusBackground variant={isAuthenticated ? "portal" : "auth"} />
      {!isLiveSupabase && (
        <div className="demo-banner">
          <span>
            <strong>Preview Mode</strong> — running locally without Supabase <code>.env</code>. Changes stay in this browser session until you connect Supabase.
          </span>
        </div>
      )}
      {isAuthenticated && <Navbar profile={profile} />}
      <Routes>
        <Route path="/" element={<Navigate to={isAuthenticated ? homePath : "/login"} replace />} />
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to={homePath} replace /> : <Login />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to={homePath} replace /> : <Register />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute {...protectedProps}>
              <Dashboard profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/timetable"
          element={
            <ProtectedRoute {...protectedProps}>
              <Timetable />
            </ProtectedRoute>
          }
        />
        <Route
          path="/assignments"
          element={
            <ProtectedRoute {...protectedProps}>
              <Assignments profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/materials"
          element={
            <ProtectedRoute {...protectedProps}>
              <Materials profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/announcements"
          element={
            <ProtectedRoute {...protectedProps}>
              <Announcements />
            </ProtectedRoute>
          }
        />
        <Route
          path="/feedback"
          element={
            <ProtectedRoute {...protectedProps}>
              <Feedback profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute {...protectedProps} adminOnly>
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route
          path="/students"
          element={
            <ProtectedRoute {...protectedProps} adminOnly>
              <Students />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {isAuthenticated && <PortalChatbot profile={profile} />}
    </>
  );
}
