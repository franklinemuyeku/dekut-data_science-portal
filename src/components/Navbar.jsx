import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { signOutPortal } from "../services/portalApi";
import {
  checkAndApplyAppUpdates,
  disablePortalNotifications,
  enablePortalNotifications,
  getInstallAndAlertState,
  promptInstallPortalApp,
  subscribeInstallAndAlertState
} from "../services/portalNotifications";
import { getTheme, subscribeTheme, toggleTheme } from "../utils/theme";
import {
  getUserFestiveEnabled,
  subscribeUserFestiveEnabled,
  toggleUserFestiveEnabled
} from "../utils/holidays";
import { isAdminIdentity } from "../utils/validation";

export default function Navbar({ profile }) {
  const navigate = useNavigate();
  const [pwaState, setPwaState] = useState(() => getInstallAndAlertState());
  const [updateState, setUpdateState] = useState("idle"); // idle | busy | done
  const [theme, setThemeState] = useState(() => getTheme());
  const [festiveVisualsOn, setFestiveVisualsOn] = useState(() => getUserFestiveEnabled());

  useEffect(() => subscribeInstallAndAlertState(setPwaState), []);
  useEffect(() => subscribeTheme(setThemeState), []);
  useEffect(() => subscribeUserFestiveEnabled(setFestiveVisualsOn), []);

  async function handleInstantUpdate() {
    if (updateState === "busy") return;
    setUpdateState("busy");
    const res = await checkAndApplyAppUpdates();
    if (res?.updatedApp) {
      window.location.reload();
      return;
    }
    setUpdateState("done");
    setTimeout(() => setUpdateState("idle"), 2500);
  }

  const isMainAdmin =
    profile?.role === "admin" && isAdminIdentity(profile?.email, profile?.admission_number);

  async function signOut() {
    await signOutPortal();
    navigate("/login");
  }

  async function toggleAlerts() {
    if (pwaState.alertsEnabled) {
      disablePortalNotifications();
    } else {
      const res = await enablePortalNotifications(profile);
      if (!res.ok && res.reason === "denied") {
        window.alert(
          "Notifications are blocked by your browser. Open browser site settings and allow Notifications for this app, then tap Enable Alerts again."
        );
      }
    }
  }

  return (
    <header className="topbar">
      <NavLink className="brand" to={isMainAdmin ? "/admin" : "/dashboard"}>
        <span className="brand-badge">DSA</span>
        <span className="brand-text">
          <span className="brand-title">DATA SCIENCE AND ANALYTICS PORTAL</span>
          <span className="brand-sub">DeKUT · STUDENT PORTAL</span>
        </span>
      </NavLink>
      <nav>
        <NavLink to="/dashboard">Home</NavLink>
        <NavLink to="/timetable">Timetable</NavLink>
        <NavLink to="/assignments">Assignments</NavLink>
        <NavLink to="/exams">CATs &amp; Exams</NavLink>
        <NavLink to="/materials">Materials</NavLink>
        <NavLink to="/timeline">Timeline</NavLink>
        <NavLink to="/announcements">Notices</NavLink>
        <NavLink to="/feedback">Write to Admin</NavLink>
        {isMainAdmin && <NavLink to="/admin">Admin</NavLink>}
      </nav>
      <div className="topbar-actions">
        <button
          type="button"
          className="button button-outline small"
          onClick={toggleTheme}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        >
          {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>
        <button
          type="button"
          className={`button button-outline small ${festiveVisualsOn ? "alert-btn active" : ""}`}
          onClick={toggleUserFestiveEnabled}
          title={festiveVisualsOn ? "Switch off festive/holiday visuals" : "Switch on festive/holiday visuals"}
          aria-label={festiveVisualsOn ? "Switch off festive visuals" : "Switch on festive visuals"}
        >
          {festiveVisualsOn ? "✨ Visuals On" : "✨ Visuals Off"}
        </button>
        <button
          type="button"
          className={`button button-outline small ${updateState === "done" ? "alert-btn active" : ""}`}
          disabled={updateState === "busy"}
          onClick={handleInstantUpdate}
          title="Check for app updates and instantly refresh classes, materials, notices, and timeline"
        >
          {updateState === "busy"
            ? "Updating…"
            : updateState === "done"
              ? "✓ Updated"
              : "↻ Update"}
        </button>
        {pwaState.canInstall && (
          <button
            type="button"
            className="button small"
            onClick={promptInstallPortalApp}
            title="Install DSA Portal app"
          >
            Install App
          </button>
        )}
        {pwaState.notificationSupported && (
          <button
            type="button"
            className={`button button-outline small alert-btn ${pwaState.alertsEnabled ? "active" : ""}`}
            onClick={toggleAlerts}
            title={
              pwaState.permission === "denied"
                ? "Notifications blocked in browser settings"
                : pwaState.alertsEnabled
                  ? "Phone notifications enabled (click to pause)"
                  : "Enable lesson, due date, notice, and download alerts"
            }
          >
            {pwaState.alertsEnabled ? "🔔 Alerts On" : "🔕 Enable Alerts"}
          </button>
        )}
        <span className="role-chip" title={profile?.email}>
          {isMainAdmin ? "ADMIN" : "STUDENT"} · {profile?.admission_number}
        </span>
        <button className="button button-outline small" onClick={signOut}>
          Sign out
        </button>
      </div>
    </header>
  );
}
