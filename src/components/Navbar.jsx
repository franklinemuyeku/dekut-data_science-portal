import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { signOutPortal } from "../services/portalApi";
import {
  disablePortalNotifications,
  enablePortalNotifications,
  getInstallAndAlertState,
  promptInstallPortalApp,
  subscribeInstallAndAlertState
} from "../services/portalNotifications";
import { getTheme, subscribeTheme, toggleTheme } from "../utils/theme";
import {
  getAccessibleMode,
  getLanguage,
  subscribeAccessibleMode,
  subscribeLanguage,
  t,
  toggleAccessibleMode,
  toggleLanguage
} from "../utils/i18n";
import {
  getUserFestiveEnabled,
  subscribeUserFestiveEnabled,
  toggleUserFestiveEnabled
} from "../utils/holidays";
import { isAdminIdentity } from "../utils/validation";

export default function Navbar({ profile }) {
  const navigate = useNavigate();
  const [pwaState, setPwaState] = useState(() => getInstallAndAlertState());
  const [theme, setThemeState] = useState(() => getTheme());
  const [festiveVisualsOn, setFestiveVisualsOn] = useState(() => getUserFestiveEnabled());
  const [lang, setLangState] = useState(() => getLanguage());
  const [a11yOn, setA11yState] = useState(() => getAccessibleMode());

  useEffect(() => subscribeInstallAndAlertState(setPwaState), []);
  useEffect(() => subscribeTheme(setThemeState), []);
  useEffect(() => subscribeUserFestiveEnabled(setFestiveVisualsOn), []);
  useEffect(() => subscribeLanguage(setLangState), []);
  useEffect(() => subscribeAccessibleMode(setA11yState), []);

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
        <NavLink to="/dashboard">{t("navHome", lang)}</NavLink>
        <NavLink to="/timetable">{t("navTimetable", lang)}</NavLink>
        <NavLink to="/study-hub">{t("navStudyHub", lang)}</NavLink>
        <NavLink to="/assignments">{t("navAssignments", lang)}</NavLink>
        <NavLink to="/exams">{t("navExams", lang)}</NavLink>
        <NavLink to="/materials">{t("navMaterials", lang)}</NavLink>
        <NavLink to="/timeline">{t("navTimeline", lang)}</NavLink>
        <NavLink to="/announcements">{t("navNotices", lang)}</NavLink>
        <NavLink to="/feedback">{t("navFeedback", lang)}</NavLink>
        <NavLink to="/profile">{t("navProfile", lang)}</NavLink>
        {isMainAdmin && <NavLink to="/admin">{t("navAdmin", lang)}</NavLink>}
      </nav>
      <div className="topbar-actions">
        <button
          type="button"
          className="button button-outline small"
          onClick={toggleLanguage}
          title={lang === "sw" ? "Switch to English" : "Badilisha kwenda Kiswahili"}
        >
          {lang === "sw" ? "🌐 SW" : "🌐 EN"}
        </button>
        <button
          type="button"
          className={`button button-outline small ${a11yOn ? "alert-btn active" : ""}`}
          onClick={toggleAccessibleMode}
          title="Toggle larger text & high-contrast accessibility mode"
          aria-pressed={a11yOn}
        >
          {a11yOn ? "Aa+ On" : "Aa"}
        </button>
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
        <NavLink className="role-chip" to="/profile" title="Open my student profile & account">
          {isMainAdmin ? "ADMIN" : "STUDENT"} · {profile?.admission_number}
        </NavLink>
        <button className="button button-outline small" onClick={signOut}>
          {t("signOut", lang)}
        </button>
      </div>
    </header>
  );
}
