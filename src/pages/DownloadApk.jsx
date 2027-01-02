import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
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

const DEFAULT_APK_PATH = "/downloads/dsa-portal.apk";

export default function DownloadApk({ isAuthenticated = false }) {
  const configuredUrl =
    typeof import.meta.env !== "undefined"
      ? import.meta.env.VITE_APK_DOWNLOAD_URL?.trim() || DEFAULT_APK_PATH
      : DEFAULT_APK_PATH;

  const [apkAvailable, setApkAvailable] = useState(configuredUrl !== DEFAULT_APK_PATH);
  const [checkingApk, setCheckingApk] = useState(configuredUrl === DEFAULT_APK_PATH);
  const [pwaState, setPwaState] = useState(() => getInstallAndAlertState());
  const [theme, setThemeState] = useState(() => getTheme());
  const [festiveVisualsOn, setFestiveVisualsOn] = useState(() => getUserFestiveEnabled());

  useEffect(() => subscribeInstallAndAlertState(setPwaState), []);
  useEffect(() => subscribeTheme(setThemeState), []);
  useEffect(() => subscribeUserFestiveEnabled(setFestiveVisualsOn), []);

  useEffect(() => {
    if (configuredUrl !== DEFAULT_APK_PATH) {
      setApkAvailable(true);
      setCheckingApk(false);
      return;
    }

    let cancelled = false;
    fetch(DEFAULT_APK_PATH, { method: "HEAD" })
      .then((res) => {
        if (cancelled) return;
        const type = (res.headers.get("content-type") || "").toLowerCase();
        // SPA hosts often return 200 text/html for missing static files; verify it is not HTML.
        const isBinaryApk =
          res.ok && !type.includes("text/html");
        setApkAvailable(isBinaryApk);
      })
      .catch(() => {
        if (!cancelled) setApkAvailable(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingApk(false);
      });

    return () => {
      cancelled = true;
    };
  }, [configuredUrl]);

  return (
    <main className="auth-wrap">
      <section className="auth-card" style={{ width: "min(100%, 560px)" }}>
        <div className="auth-card-top">
          <div className="logo-mark" style={{ marginBottom: 0 }}>DSA</div>
          <div className="topbar-actions" style={{ gap: "6px" }}>
            <button
              type="button"
              className="button button-outline small"
              onClick={toggleUserFestiveEnabled}
            >
              {festiveVisualsOn ? "✨ Visuals On" : "✨ Visuals Off"}
            </button>
            <button
              type="button"
              className="button button-outline small"
              onClick={toggleTheme}
            >
              {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </div>

        <p className="eyebrow">DEKUT DATA SCIENCE &amp; ANALYTICS</p>
        <h1>Download DSA Portal Android App (APK)</h1>
        <p className="muted">
          Get the official DeKUT Data Science and Analytics Portal app on your Android phone for instant access to timetables, CATs &amp; Exams reminders, unit ZIP downloads, class timelines, and background notifications.
        </p>

        <div className="pwa-install-box" style={{ marginTop: "16px" }}>
          <p className="demo-box-title">Option 1 — Direct Android APK Download</p>
          {checkingApk ? (
            <p className="muted" style={{ margin: "6px 0" }}>
              Checking APK package availability…
            </p>
          ) : apkAvailable ? (
            <>
              <a
                className="button full"
                href={configuredUrl}
                download="dsa-portal.apk"
                rel="noopener noreferrer"
              >
                Download DSA Portal APK (Android)
              </a>
              <small className="muted" style={{ display: "block", marginTop: "8px" }}>
                After downloading, tap <strong>dsa-portal.apk</strong> and allow Chrome/Files to install apps if prompted.
              </small>
            </>
          ) : (
            <p className="muted" style={{ margin: "6px 0", fontSize: "0.86rem" }}>
              Direct APK file has not been uploaded yet (place <code>dsa-portal.apk</code> in{" "}
              <code>public/downloads/dsa-portal.apk</code> or set <code>VITE_APK_DOWNLOAD_URL</code>). You can install instantly via Option 2 below.
            </p>
          )}
        </div>

        <div className="pwa-install-box">
          <p className="demo-box-title">Option 2 — Instant Browser App Install (Works Immediately)</p>
          <div className="demo-box-actions">
            {pwaState.canInstall ? (
              <button
                type="button"
                className="button small"
                onClick={async () => {
                  const res = await promptInstallPortalApp();
                  if (res?.outcome === "accepted" && pwaState.notificationSupported) {
                    await enablePortalNotifications();
                  }
                }}
              >
                Install App Now
              </button>
            ) : (
              <small className="muted">
                On Android Chrome, open menu (<strong>⋮</strong>) → <strong>Install app</strong> /{" "}
                <strong>Add to Home screen</strong>. On iPhone Safari, tap Share →{" "}
                <strong>Add to Home Screen</strong>.
              </small>
            )}
          </div>
        </div>

        <div className="demo-box" style={{ marginTop: "16px" }}>
          <p className="demo-box-title">What you get inside the app:</p>
          <ul style={{ margin: "6px 0 0 18px", padding: 0, fontSize: "0.86rem", color: "var(--ink-muted)", lineHeight: 1.6 }}>
            <li>Live timetable, next-class briefing &amp; early CATs/Exams reminders</li>
            <li>Background phone notifications even when the app is closed</li>
            <li>Preview documents &amp; download all materials for a unit as a ZIP</li>
            <li>Class Timeline for sharing notes, photos, links &amp; media</li>
          </ul>
        </div>

        <div className="center" style={{ marginTop: "18px" }}>
          <Link className="button button-outline small" to={isAuthenticated ? "/dashboard" : "/login"}>
            {isAuthenticated ? "← Back to Dashboard" : "Sign in to Portal →"}
          </Link>
        </div>
      </section>
    </main>
  );
}
