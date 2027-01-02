import { useCallback, useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import {
  getMyProfilePhoto,
  getPortalSession,
  isLiveSupabase,
  listAnnouncements,
  listAssignments,
  listExamAnnouncements,
  listLessons,
  listMaterials,
  listMyReviews,
  listTimelinePosts,
  recordInstalledAppOpenUsage,
  subscribePortalAuth
} from "./services/portalApi";
import {
  checkPortalRemindersNow,
  checkRejectedProfilePhotoAlert,
  checkReviewedStudentFeedbackAlerts,
  enablePortalNotifications,
  ensureWebPushSubscription,
  getInstallAndAlertState,
  initPortalPwa,
  promptInstallPortalApp,
  subscribeInstallAndAlertState
} from "./services/portalNotifications";
import { isAdminAdmission } from "./utils/validation";
import { subscribeOfflineState } from "./utils/offlineStore";
import Navbar from "./components/Navbar";
import CampusBackground from "./components/CampusBackground";
import FestiveGreeting from "./components/FestiveGreeting";
import PortalChatbot from "./components/PortalChatbot";
import ProtectedRoute from "./components/ProtectedRoute";
import UpdatePromptModal from "./components/UpdatePromptModal";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Timetable from "./pages/Timetable";
import Assignments from "./pages/Assignments";
import Materials from "./pages/Materials";
import Announcements from "./pages/Announcements";
import DownloadApk from "./pages/DownloadApk";
import Exams from "./pages/Exams";
import Feedback from "./pages/Feedback";
import Admin from "./pages/Admin";
import Students from "./pages/Students";
import Timeline from "./pages/Timeline";
import Profile from "./pages/Profile";
import StudyHub from "./pages/StudyHub";

export default function App() {
  const [session, setSession] = useState(() => getPortalSession());
  const [profile, setProfile] = useState(() => getPortalSession()?.profile || null);
  const [pwaState, setPwaState] = useState(() => getInstallAndAlertState());
  const [offlineState, setOfflineState] = useState(() => ({
    isOnline: true,
    usingCachedData: false,
    lastSyncedAt: null
  }));
  const [reviewedAlert, setReviewedAlert] = useState(null);
  const [rejectedPhotoAlert, setRejectedPhotoAlert] = useState(null);
  const [dismissedBanner, setDismissedBanner] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    return subscribePortalAuth((nextSession) => {
      setSession(nextSession);
      setProfile(nextSession?.profile || null);
    });
  }, []);

  useEffect(() => {
    return subscribeOfflineState(setOfflineState);
  }, []);

  useEffect(() => {
    initPortalPwa((route) => navigate(route));
    return subscribeInstallAndAlertState(setPwaState);
  }, [navigate]);

  const syncPortalReminders = useCallback(async () => {
    const [lessonsRes, assignmentsRes, materialsRes, noticesRes, examRes, timelineRes] =
      await Promise.all([
        listLessons(),
        listAssignments(),
        listMaterials(),
        listAnnouncements(),
        listExamAnnouncements(),
        listTimelinePosts({ limit: 30 })
      ]);
    await checkPortalRemindersNow({
      lessons: lessonsRes.data || [],
      assignments: assignmentsRes.data || [],
      materials: materialsRes.data || [],
      announcements: noticesRes.data || [],
      examAnnouncements: examRes.data || [],
      timelinePosts: timelineRes.data || []
    });

    if (profile?.admission_number && !isAdminAdmission(profile.admission_number)) {
      const [{ data: myReviews }, { data: myPhoto }] = await Promise.all([
        listMyReviews(profile.admission_number),
        getMyProfilePhoto(profile.admission_number)
      ]);
      const newlyReviewed = await checkReviewedStudentFeedbackAlerts(
        myReviews || [],
        profile.admission_number
      );
      if (newlyReviewed.length > 0) {
        setReviewedAlert(newlyReviewed[0]);
      }
      if (myPhoto?.status === "rejected") {
        setRejectedPhotoAlert(myPhoto);
        await checkRejectedProfilePhotoAlert(myPhoto, profile.admission_number);
      } else {
        setRejectedPhotoAlert(null);
      }
    }
  }, [profile?.admission_number]);

  useEffect(() => {
    syncPortalReminders();
    const timer = setInterval(syncPortalReminders, 60000);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        syncPortalReminders();
      }
    };
    const onManualRefresh = () => {
      syncPortalReminders();
    };
    const onBackOnline = () => {
      window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", syncPortalReminders);
    window.addEventListener("dsa-portal-refresh", onManualRefresh);
    window.addEventListener("online", onBackOnline);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", syncPortalReminders);
      window.removeEventListener("dsa-portal-refresh", onManualRefresh);
      window.removeEventListener("online", onBackOnline);
    };
  }, [syncPortalReminders, pwaState.alertsEnabled]);

  useEffect(() => {
    if (session?.profile) {
      recordInstalledAppOpenUsage(session);
    }
  }, [session]);

  useEffect(() => {
    if (pwaState.alertsEnabled) {
      ensureWebPushSubscription(profile);
    }
  }, [pwaState.alertsEnabled, profile]);

  const protectedProps = { session, profile };
  const isAuthenticated = Boolean(session && profile);
  const isMainAdmin =
    isAuthenticated &&
    profile.role === "admin" &&
    isAdminAdmission(profile.admission_number);
  const homePath = isMainAdmin ? "/admin" : "/dashboard";

  const showInstallPromptBanner =
    isAuthenticated &&
    !dismissedBanner &&
    (pwaState.canInstall ||
      (pwaState.notificationSupported &&
        pwaState.permission !== "denied" &&
        !pwaState.alertsEnabled));

  async function handleEnableAlertsBanner() {
    const res = await enablePortalNotifications(profile);
    if (res.ok) {
      await syncPortalReminders();
      setDismissedBanner(true);
    } else if (res.reason === "denied") {
      window.alert(
        "Notifications are blocked by your browser. Open browser site settings and allow Notifications for this app."
      );
    }
  }

  return (
    <>
      <CampusBackground variant={isAuthenticated ? "portal" : "auth"} />
      <UpdatePromptModal />
      {!isLiveSupabase && (
        <div className="demo-banner">
          <span>
            <strong>Preview Mode</strong> — running locally without Supabase <code>.env</code>. Changes stay in this browser session until you connect Supabase.
          </span>
        </div>
      )}
      {isAuthenticated && <Navbar profile={profile} />}
      {isLiveSupabase && (!offlineState.isOnline || offlineState.usingCachedData) && (
        <div className="offline-banner" role="status" aria-live="polite">
          <span>
            <strong>Offline App Mode</strong> — No Wi-Fi or data bundles. Showing your saved timetable, DS 1.1 exams, assignments, notices &amp; offline files
            {offlineState.lastSyncedAt
              ? ` (last synced ${new Date(offlineState.lastSyncedAt).toLocaleString()}).`
              : "."}
          </span>
        </div>
      )}
      <FestiveGreeting profile={profile} />
      {isAuthenticated && rejectedPhotoAlert && (
        <div className="photo-rejection-banner" role="alert">
          <span>
            <strong>Profile Photo Action Needed:</strong> Your profile picture was removed by the administrator (
            {rejectedPhotoAlert.rejection_reason || "Deemed irrelevant — please upload a proper personal photo"}).
          </span>
          <div className="pwa-banner-actions">
            <button
              type="button"
              className="button small"
              onClick={() => navigate("/dashboard")}
            >
              Change Profile Photo
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => setRejectedPhotoAlert(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      {isAuthenticated && reviewedAlert && (
        <div className="review-alert-banner" role="alert">
          <span>
            <strong>Review Update:</strong> &ldquo;{reviewedAlert.subject}&rdquo; has been marked{" "}
            <strong>Reviewed &amp; Worked On</strong> by the administrator!
          </span>
          <div className="pwa-banner-actions">
            <button
              type="button"
              className="button small"
              onClick={() => {
                setReviewedAlert(null);
                navigate("/feedback");
              }}
            >
              View Queue
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => setReviewedAlert(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
      {showInstallPromptBanner && (
        <div className="pwa-banner" role="region" aria-label="App installation and phone notifications">
          <span>
            {pwaState.isInstalled
              ? "App installed! Turn on phone alerts for lesson reminders, assignment dues, notices, and downloaded materials."
              : "Install the DSA Portal app on your phone or device for quick access and alerts."}
          </span>
          <div className="pwa-banner-actions">
            {pwaState.canInstall && (
              <button
                type="button"
                className="button small"
                onClick={async () => {
                  const res = await promptInstallPortalApp();
                  if (res?.outcome === "accepted" && pwaState.notificationSupported) {
                    await handleEnableAlertsBanner();
                  }
                }}
              >
                Install App
              </button>
            )}
            {pwaState.notificationSupported && !pwaState.alertsEnabled && (
              <button
                type="button"
                className="button button-outline small"
                onClick={handleEnableAlertsBanner}
              >
                Enable Phone Alerts
              </button>
            )}
            <button
              type="button"
              className="link-button"
              onClick={() => setDismissedBanner(true)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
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
          path="/download"
          element={<DownloadApk isAuthenticated={isAuthenticated} />}
        />
        <Route path="/apk" element={<Navigate to="/download" replace />} />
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
          path="/exams"
          element={
            <ProtectedRoute {...protectedProps}>
              <Exams />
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
          path="/timeline"
          element={
            <ProtectedRoute {...protectedProps}>
              <Timeline profile={profile} />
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
          path="/profile"
          element={
            <ProtectedRoute {...protectedProps}>
              <Profile profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/study-hub"
          element={
            <ProtectedRoute {...protectedProps}>
              <StudyHub profile={profile} />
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
