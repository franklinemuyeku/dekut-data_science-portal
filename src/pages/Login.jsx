import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  demoQuickLogin,
  isLiveSupabase,
  signInWithAdmission
} from "../services/portalApi";
import {
  enablePortalNotifications,
  getInstallAndAlertState,
  promptInstallPortalApp,
  requestNotificationOnUserGesture,
  subscribeInstallAndAlertState
} from "../services/portalNotifications";
import { getTheme, subscribeTheme, toggleTheme } from "../utils/theme";
import {
  getUserFestiveEnabled,
  subscribeUserFestiveEnabled,
  toggleUserFestiveEnabled
} from "../utils/holidays";
import {
  ADMISSION_NUMBER_EXAMPLE,
  extractAdmissionYear,
  isValidDataScienceAdmission,
  isValidEnteredName,
  validateAdmissionNumber,
  validateEnteredName
} from "../utils/validation";

export default function Login() {
  const [firstName, setFirstName] = useState("");
  const [admission, setAdmission] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pwaState, setPwaState] = useState(() => getInstallAndAlertState());
  const [theme, setThemeState] = useState(() => getTheme());
  const [festiveVisualsOn, setFestiveVisualsOn] = useState(() => getUserFestiveEnabled());
  const navigate = useNavigate();

  useEffect(() => subscribeInstallAndAlertState(setPwaState), []);
  useEffect(() => subscribeTheme(setThemeState), []);
  useEffect(() => subscribeUserFestiveEnabled(setFestiveVisualsOn), []);

  const firstNameOk = isValidEnteredName(firstName);
  const admissionOk = isValidDataScienceAdmission(admission);
  const detectedYear = extractAdmissionYear(admission);

  async function submit(e) {
    e.preventDefault();
    setStatus(null);

    const nameError = validateEnteredName(firstName);
    if (nameError) return setStatus({ type: "error", text: nameError });

    const admissionError = validateAdmissionNumber(admission);
    if (admissionError) return setStatus({ type: "error", text: admissionError });

    // Trigger notification permission inside the synchronous Sign In tap so all users get subscribed.
    const permPromise = requestNotificationOnUserGesture();

    setBusy(true);
    const result = await signInWithAdmission(admission, firstName);
    await permPromise;
    setBusy(false);

    if (result.error) {
      setStatus({ type: "error", text: result.error.message });
      return;
    }

    navigate(result.role === "admin" ? "/admin" : "/dashboard");
  }

  function handleQuickDemo(role) {
    const res = demoQuickLogin(role);
    navigate(res.role === "admin" ? "/admin" : "/dashboard");
  }

  return (
    <main className="auth-wrap">
      <section className="auth-card">
        <div className="auth-card-top">
          <div className="logo-mark" style={{ marginBottom: 0 }}>DSA</div>
          <div className="topbar-actions" style={{ gap: "6px" }}>
            <button
              type="button"
              className="button button-outline small"
              onClick={toggleUserFestiveEnabled}
              title={festiveVisualsOn ? "Switch off festive visuals" : "Switch on festive visuals"}
            >
              {festiveVisualsOn ? "✨ Visuals On" : "✨ Visuals Off"}
            </button>
            <button
              type="button"
              className="button button-outline small"
              onClick={toggleTheme}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
            </button>
          </div>
        </div>
        <p className="eyebrow">DATA SCIENCE AND ANALYTICS PORTAL</p>
        <h1>Student Sign in</h1>
        <p className="muted">
          {pwaState.isInstalled
            ? "Installed App Mode — enter any of your registered names (first or second name) and admission number once to stay signed in."
            : "Enter any of your registered names (first or second name) and your Data Science admission number to enter the portal."}
        </p>

        <form onSubmit={submit}>
          <label>First or second name</label>
          <input
            required
            autoComplete="name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="e.g. Alaric or Frankline"
          />

          <label>Data Science student admission number</label>
          <input
            required
            value={admission}
            onChange={(e) => setAdmission(e.target.value)}
            placeholder={ADMISSION_NUMBER_EXAMPLE}
          />

          <div className="live-checks" aria-live="polite">
            <span className={`check-pill ${firstNameOk ? "ok" : "warn"}`}>
              {firstNameOk ? "✓" : "•"} First / second name
            </span>
            <span className={`check-pill ${admissionOk ? "ok" : "warn"}`}>
              {admissionOk ? `✓ C041-01 (${detectedYear})` : "• C041-01-XXXX/YYYY"}
            </span>
          </div>

          <button className="button full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {status && <p className={status.type}>{status.text}</p>}

        <div className="pwa-install-box">
          <p className="demo-box-title">Mobile &amp; Desktop App</p>
          <div className="demo-box-actions">
            <Link className="button button-outline small" to="/download">
              Download Android APK
            </Link>
            {pwaState.canInstall && (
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
                Install DSA App
              </button>
            )}
            {pwaState.notificationSupported && !pwaState.alertsEnabled && (
              <button
                type="button"
                className="button button-outline small"
                onClick={() => enablePortalNotifications()}
              >
                Enable Notifications
              </button>
            )}
          </div>
        </div>

        {!isLiveSupabase && (
          <div className="demo-box">
            <p className="demo-box-title">Quick preview login:</p>
            <div className="demo-box-actions">
              <button
                type="button"
                className="button button-outline small"
                onClick={() => handleQuickDemo("student")}
              >
                Preview as Student
              </button>
              <button
                type="button"
                className="button small"
                onClick={() => handleQuickDemo("admin")}
              >
                Preview as Admin
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
