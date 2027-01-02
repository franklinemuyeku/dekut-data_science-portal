import { getLocalDateString, getScheduleBriefing, getTodayWeekdayName } from "../utils/validation.js";

const ALERTS_ENABLED_KEY = "dsa_portal_notifications_enabled";
const BASELINE_KEY = "dsa_portal_reminder_baseline_v1";
const SENT_KEY = "dsa_portal_notified_events_v1";

const stateListeners = new Set();
let deferredInstallPrompt = null;
let initialized = false;

function detectStandalone() {
  if (typeof window === "undefined") return false;
  try {
    if (typeof document !== "undefined" && document.referrer?.startsWith("android-app://")) {
      window.sessionStorage?.setItem("dkut_ds_twa_mode", "1");
    }
    return Boolean(
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
        window.navigator?.standalone === true ||
        window.sessionStorage?.getItem("dkut_ds_twa_mode") === "1"
    );
  } catch {
    return false;
  }
}

function detectIos() {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent || "");
}

function getPermissionState() {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

function readAlertsEnabledPref() {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(ALERTS_ENABLED_KEY);
    if (raw === null) {
      return getPermissionState() === "granted";
    }
    return raw === "true";
  } catch {
    return false;
  }
}

function writeAlertsEnabledPref(enabled) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ALERTS_ENABLED_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage errors.
  }
}

export function getInstallAndAlertState() {
  const permission = getPermissionState();
  const isInstalled = detectStandalone();
  const alertsEnabled = permission === "granted" && readAlertsEnabledPref();
  const webPushConfigured = Boolean(getWebPushPublicKey());
  return {
    canInstall: Boolean(deferredInstallPrompt) && !isInstalled,
    isInstalled,
    isIos: detectIos(),
    notificationSupported: permission !== "unsupported",
    permission,
    alertsEnabled,
    webPushConfigured,
    closedAppPushReady: alertsEnabled && webPushConfigured
  };
}

function emitState() {
  const snapshot = getInstallAndAlertState();
  stateListeners.forEach((fn) => fn(snapshot));
}

export function subscribeInstallAndAlertState(listener) {
  stateListeners.add(listener);
  listener(getInstallAndAlertState());
  return () => stateListeners.delete(listener);
}

async function getSwRegistration() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing) return existing;
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

async function registerPeriodicReminderSync(reg) {
  if (!reg || !("periodicSync" in reg)) return;
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({ name: "periodic-background-sync" });
      if (status.state !== "granted") return;
    }
    await reg.periodicSync.register("dsa-portal-reminders", {
      minInterval: 15 * 60 * 1000
    });
  } catch {
    // Periodic background sync is only enabled by browsers on installed PWAs.
  }
}

export function initPortalPwa(onNavigateRoute) {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (getInstallAndAlertState().alertsEnabled) {
          registerPeriodicReminderSync(reg);
        }
      })
      .catch(() => {});

    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data?.type === "PORTAL_NAVIGATE" && event.data.to && onNavigateRoute) {
        onNavigateRoute(event.data.to);
      }
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    emitState();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    if (getPermissionState() === "granted") {
      writeAlertsEnabledPref(true);
      getSwRegistration().then(registerPeriodicReminderSync);
      ensureWebPushSubscription();
    }
    emitState();
  });

  const media = window.matchMedia?.("(display-mode: standalone)");
  if (media?.addEventListener) {
    media.addEventListener("change", emitState);
  }
}

export async function promptInstallPortalApp() {
  if (!deferredInstallPrompt) {
    return { outcome: "unavailable" };
  }
  const promptEvent = deferredInstallPrompt;
  deferredInstallPrompt = null;
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  emitState();
  return choice || { outcome: "dismissed" };
}

export async function showPortalNotification({ title, body, tag, to = "/dashboard", renotify = false }) {
  if (typeof window === "undefined") return false;
  if (getPermissionState() !== "granted") return false;
  if (!readAlertsEnabledPref()) return false;

  const options = {
    body,
    icon: "/pwa-192x192.png",
    badge: "/pwa-badge-96x96.png",
    tag,
    renotify,
    data: { to }
  };

  try {
    const reg = await getSwRegistration();
    if (reg && typeof reg.showNotification === "function") {
      await reg.showNotification(title, options);
      return true;
    }
    if (typeof Notification !== "undefined") {
      const n = new Notification(title, options);
      n.onclick = () => {
        window.focus();
        window.location.assign(to);
      };
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function getWebPushPublicKey() {
  return typeof import.meta.env !== "undefined"
    ? import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY?.trim() || ""
    : "";
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function ensureWebPushSubscription(profile = null) {
  if (typeof window === "undefined") return { subscribed: false, reason: "no_window" };
  if (getPermissionState() !== "granted" || !readAlertsEnabledPref()) {
    return { subscribed: false, reason: "disabled" };
  }
  const publicKey = getWebPushPublicKey();
  if (!publicKey) return { subscribed: false, reason: "missing_vapid_key" };

  const reg = await getSwRegistration();
  if (!reg?.pushManager) return { subscribed: false, reason: "no_push_manager" };

  try {
    const expectedKey = urlBase64ToUint8Array(publicKey);
    let sub = await reg.pushManager.getSubscription();
    if (sub?.options?.applicationServerKey) {
      const existingKey = new Uint8Array(sub.options.applicationServerKey);
      const keysMatch =
        existingKey.length === expectedKey.length &&
        existingKey.every((b, idx) => b === expectedKey[idx]);
      if (!keysMatch) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
    }
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKey
      });
    }
    const json = sub.toJSON();
    const { supabaseUrl, supabaseAnonKey } = getSupabaseRestConfig();
    if (supabaseUrl && supabaseAnonKey && json?.endpoint && json?.keys?.p256dh && json?.keys?.auth) {
      await fetch(`${supabaseUrl}/rest/v1/rpc/save_push_subscription`, {
        method: "POST",
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_endpoint: json.endpoint,
          p_p256dh: json.keys.p256dh,
          p_auth: json.keys.auth,
          p_admission: profile?.admission_number || "",
          p_first_name: profile?.first_name || "",
          p_user_agent: navigator.userAgent || ""
        })
      });
    }
    return { subscribed: true };
  } catch (err) {
    return { subscribed: false, reason: err?.message || "subscribe_failed" };
  }
}

export function requestNotificationOnUserGesture() {
  if (typeof window === "undefined" || typeof Notification === "undefined") {
    return Promise.resolve("unsupported");
  }
  try {
    if (window.localStorage?.getItem(ALERTS_ENABLED_KEY) === "false") {
      return Promise.resolve("paused");
    }
  } catch {
    // Ignore storage read errors.
  }

  if (Notification.permission === "granted") {
    writeAlertsEnabledPref(true);
    emitState();
    return Promise.resolve("granted");
  }
  if (Notification.permission !== "default") {
    return Promise.resolve(Notification.permission);
  }

  try {
    return Promise.resolve(Notification.requestPermission()).then(async (perm) => {
      if (perm === "granted") {
        writeAlertsEnabledPref(true);
        const reg = await getSwRegistration();
        await registerPeriodicReminderSync(reg);
        await ensureWebPushSubscription();
      } else {
        writeAlertsEnabledPref(false);
      }
      emitState();
      return perm;
    });
  } catch {
    return Promise.resolve("default");
  }
}

export async function enablePortalNotifications(profile = null) {
  if (typeof Notification === "undefined") {
    return { ok: false, reason: "unsupported" };
  }

  let perm = Notification.permission;
  if (perm === "default") {
    perm = await Notification.requestPermission();
  }

  if (perm !== "granted") {
    writeAlertsEnabledPref(false);
    emitState();
    return { ok: false, reason: perm };
  }

  writeAlertsEnabledPref(true);
  const reg = await getSwRegistration();
  await registerPeriodicReminderSync(reg);
  const pushResult = await ensureWebPushSubscription(profile);
  emitState();

  await showPortalNotification({
    title: "DSA Portal Notifications Active",
    body: pushResult.subscribed
      ? "Background phone alerts enabled — you'll get notifications even when the app is closed."
      : "You'll receive alerts for classes, CATs & exams, assignment dues, notices, and downloaded materials.",
    tag: "dsa-alerts-enabled",
    to: "/dashboard",
    renotify: true
  });

  return { ok: true, reason: "granted", webPushSubscribed: pushResult.subscribed };
}

export async function disablePortalNotifications() {
  writeAlertsEnabledPref(false);
  emitState();
  syncReminderStateToSw();

  try {
    const reg = await getSwRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe();
      const { supabaseUrl, supabaseAnonKey } = getSupabaseRestConfig();
      if (supabaseUrl && supabaseAnonKey && endpoint) {
        await fetch(`${supabaseUrl}/rest/v1/rpc/remove_push_subscription`, {
          method: "POST",
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ p_endpoint: endpoint })
        });
      }
    }
  } catch {
    // Ignore unsubscribe network failures.
  }
}

function readJsonStorage(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors.
  }
}

function buildLessonSignature(lesson) {
  return [
    lesson.title || "",
    lesson.day_of_week || "",
    String(lesson.start_time || "").slice(0, 5),
    String(lesson.end_time || "").slice(0, 5),
    lesson.venue || "",
    lesson.lecturer || ""
  ].join("|");
}

function getSupabaseRestConfig() {
  const rawUrl =
    typeof import.meta.env !== "undefined" ? import.meta.env.VITE_SUPABASE_URL?.trim() : "";
  const url = rawUrl ? rawUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "") : "";
  const anonKey =
    typeof import.meta.env !== "undefined" ? import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || "" : "";
  return { supabaseUrl: url, supabaseAnonKey: anonKey };
}

async function syncReminderStateToSw(baseline = null, sent = null) {
  const reg = await getSwRegistration();
  const worker = reg?.active || navigator.serviceWorker?.controller;
  if (!worker) return;
  const currentBaseline = baseline || readJsonStorage(BASELINE_KEY, {});
  const currentSent = sent || readJsonStorage(SENT_KEY, {});
  const { supabaseUrl, supabaseAnonKey } = getSupabaseRestConfig();

  worker.postMessage({
    type: "SYNC_PORTAL_REMINDER_STATE",
    state: {
      enabled: readAlertsEnabledPref() && getPermissionState() === "granted",
      supabaseUrl,
      supabaseAnonKey,
      lessonSignatures: currentBaseline.lessonSignatures || null,
      assignmentIds: currentBaseline.assignmentIds || null,
      materialIds: currentBaseline.materialIds || null,
      announcementIds: currentBaseline.announcementIds || null,
      examAnnouncementIds: currentBaseline.examAnnouncementIds || null,
      timelinePostIds: currentBaseline.timelinePostIds || null,
      sent: currentSent
    }
  });
}

export async function checkAndApplyAppUpdates() {
  if (typeof window === "undefined") {
    return { updatedApp: false, ok: true };
  }
  let updatedApp = false;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        if (reg.waiting) {
          updatedApp = true;
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
        await reg.update().catch(() => {});
        if (reg.waiting) {
          updatedApp = true;
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        } else if (reg.installing) {
          updatedApp = true;
          const installing = reg.installing;
          await new Promise((resolve) => {
            const timeout = setTimeout(resolve, 2500);
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed") {
                if (reg.waiting) reg.waiting.postMessage({ type: "SKIP_WAITING" });
                clearTimeout(timeout);
                resolve();
              }
            });
          });
        }
        const activeWorker = reg.active || navigator.serviceWorker.controller;
        activeWorker?.postMessage({ type: "CLEAR_SHELL_CACHE" });
      }
    }
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("dsa-portal-shell-"))
          .map((k) => caches.delete(k))
      );
    }
  } catch {
    // Proceed with data refresh even if SW update check hits network lag.
  }

  window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
  return { updatedApp, ok: true };
}

export async function checkPortalRemindersNow(
  {
    lessons = [],
    assignments = [],
    materials = [],
    announcements = [],
    examAnnouncements = [],
    timelinePosts = []
  },
  now = new Date()
) {
  const alertsActive = getPermissionState() === "granted" && readAlertsEnabledPref();
  const todayStr = getLocalDateString(now);
  const todayName = getTodayWeekdayName(now);

  const baseline = readJsonStorage(BASELINE_KEY, null);
  const sent = readJsonStorage(SENT_KEY, {});
  const cutoff = now.getTime() - 3 * 24 * 60 * 60 * 1000;
  for (const [k, ts] of Object.entries(sent)) {
    if (ts < cutoff) delete sent[k];
  }

  async function notifyOnce(dedupeKey, payload) {
    if (sent[dedupeKey]) return;
    const delivered = await showPortalNotification(payload);
    if (delivered) {
      sent[dedupeKey] = now.getTime();
    }
  }

  if (alertsActive) {
    // 1. Lesson reminders (upcoming soon, starting now, and next-day evening summary)
    for (const lesson of lessons) {
      if (lesson.day_of_week !== todayName || !lesson.start_time) continue;
      const startStr = String(lesson.start_time).slice(0, 5);
      const endStr = String(lesson.end_time || "").slice(0, 5);
      const start = new Date(`${todayStr}T${startStr}:00`);
      if (Number.isNaN(start.getTime())) continue;

      const minsUntil = Math.round((start.getTime() - now.getTime()) / 60000);
      if (minsUntil >= 1 && minsUntil <= 20) {
        await notifyOnce(`lesson-soon-${todayStr}-${lesson.id}`, {
          title: `Lesson in ${minsUntil} min: ${lesson.title}`,
          body: `${startStr}–${endStr} · ${lesson.venue || "Check timetable"}${lesson.lecturer ? ` · ${lesson.lecturer}` : ""}`,
          tag: `lesson-soon-${lesson.id}`,
          to: "/timetable"
        });
      } else if (minsUntil <= 0 && minsUntil >= -5 && !sent[`lesson-soon-${todayStr}-${lesson.id}`]) {
        await notifyOnce(`lesson-now-${todayStr}-${lesson.id}`, {
          title: `Lesson starting now: ${lesson.title}`,
          body: `${startStr}–${endStr} · ${lesson.venue || "Check timetable"}`,
          tag: `lesson-now-${lesson.id}`,
          to: "/timetable"
        });
      }
    }

    const briefing = getScheduleBriefing(lessons, now);
    if (briefing.rolledOverToNextDay && briefing.reminderLessons.length > 0) {
      await notifyOnce(`lesson-tmrw-${todayStr}-${briefing.reminderDay}`, {
        title: `Tomorrow (${briefing.reminderDay}): ${briefing.reminderLessons.length} class${briefing.reminderLessons.length === 1 ? "" : "es"}`,
        body: briefing.reminderLessons
          .slice(0, 3)
          .map((l) => `${String(l.start_time || "").slice(0, 5)} ${l.title}`)
          .join(" · "),
        tag: `lesson-tmrw-${briefing.reminderDay}`,
        to: "/timetable"
      });
    }

    // 2. Assignment due reminders
    const startOfToday = new Date(`${todayStr}T00:00:00`);
    for (const a of assignments) {
      if (!a.due_date) continue;
      const timePart = a.due_time ? String(a.due_time).slice(0, 5) : "23:59";
      const due = new Date(`${a.due_date}T${timePart}:00`);
      if (Number.isNaN(due.getTime()) || now > due) continue;

      const hoursLeft = (due.getTime() - now.getTime()) / 3600000;
      if (a.due_date === todayStr && a.due_time && hoursLeft > 0 && hoursLeft <= 2) {
        await notifyOnce(`asg-2h-${todayStr}-${a.id}`, {
          title: `Assignment due very soon: ${a.title}`,
          body: `${a.unit ? `${a.unit} · ` : ""}Due today at ${timePart}`,
          tag: `asg-due-${a.id}`,
          to: "/assignments"
        });
      } else if (a.due_date === todayStr) {
        await notifyOnce(`asg-today-${todayStr}-${a.id}`, {
          title: `Assignment due today: ${a.title}`,
          body: `${a.unit ? `${a.unit} · ` : ""}Due at ${timePart}`,
          tag: `asg-due-${a.id}`,
          to: "/assignments"
        });
      } else {
        const startOfDue = new Date(`${a.due_date}T00:00:00`);
        const diffDays = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000);
        if (diffDays === 1) {
          await notifyOnce(`asg-tmrw-${todayStr}-${a.id}`, {
            title: `Assignment due tomorrow: ${a.title}`,
            body: `${a.unit ? `${a.unit} · ` : ""}Due ${a.due_date}${a.due_time ? ` at ${timePart}` : ""}`,
            tag: `asg-due-${a.id}`,
            to: "/assignments"
          });
        }
      }
    }

    // 3. Diff changes since baseline (skip on very first run to avoid spamming history)
    if (baseline) {
      const prevLessons = baseline.lessonSignatures || {};
      const nextIds = new Set(lessons.map((l) => l.id));
      for (const lesson of lessons) {
        const prevSig = prevLessons[lesson.id];
        const nextSig = buildLessonSignature(lesson);
        if (!prevSig) {
          await notifyOnce(`chg-les-add-${lesson.id}-${nextSig}`, {
            title: `Timetable change: Class added`,
            body: `${lesson.title} · ${lesson.day_of_week} ${String(lesson.start_time || "").slice(0, 5)} (${lesson.venue || "Venue TBA"})`,
            tag: `chg-les-${lesson.id}`,
            to: "/timetable"
          });
        } else if (prevSig !== nextSig) {
          await notifyOnce(`chg-les-edit-${lesson.id}-${nextSig}`, {
            title: `Timetable updated: ${lesson.title}`,
            body: `${lesson.day_of_week} ${String(lesson.start_time || "").slice(0, 5)}–${String(lesson.end_time || "").slice(0, 5)} · ${lesson.venue || "Venue TBA"}`,
            tag: `chg-les-${lesson.id}`,
            to: "/timetable"
          });
        }
      }
      for (const [oldId, oldSig] of Object.entries(prevLessons)) {
        if (!nextIds.has(oldId)) {
          const oldTitle = oldSig.split("|")[0] || "Scheduled lesson";
          await notifyOnce(`chg-les-del-${oldId}-${oldSig}`, {
            title: `Timetable change: Class removed`,
            body: `${oldTitle} was removed from the timetable.`,
            tag: `chg-les-${oldId}`,
            to: "/timetable"
          });
        }
      }

      const prevAsg = new Set(baseline.assignmentIds || []);
      for (const a of assignments) {
        if (!prevAsg.has(a.id)) {
          await notifyOnce(`new-asg-${a.id}`, {
            title: `New assignment posted: ${a.title}`,
            body: `${a.unit ? `${a.unit} · ` : ""}Due ${a.due_date || "soon"}`,
            tag: `new-asg-${a.id}`,
            to: "/assignments"
          });
        }
      }

      const prevNotices = new Set(baseline.announcementIds || []);
      for (const notice of announcements) {
        if (!prevNotices.has(notice.id)) {
          await notifyOnce(`new-notice-${notice.id}`, {
            title: `Notice: ${notice.title}`,
            body: String(notice.body || "").slice(0, 140),
            tag: `new-notice-${notice.id}`,
            to: "/announcements"
          });
        }
      }

      const prevMaterials = new Set(baseline.materialIds || []);
      for (const mat of materials) {
        if (!prevMaterials.has(mat.id)) {
          await notifyOnce(`new-mat-${mat.id}`, {
            title: `New material uploaded: ${mat.title}`,
            body: `[${mat.unit || "General"}] ${mat.file_name} — tap to view or download`,
            tag: `new-mat-${mat.id}`,
            to: "/materials"
          });
        }
      }

      const prevExams = new Set(baseline.examAnnouncementIds || []);
      for (const ex of examAnnouncements) {
        if (!prevExams.has(ex.id)) {
          const exType = String(ex.exam_type || "CAT").toUpperCase();
          const startStr = String(ex.start_time || "").slice(0, 5);
          await notifyOnce(`new-exam-${ex.id}`, {
            title: `New ${exType} announcement: ${ex.title}`,
            body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.exam_date} at ${startStr} · ${ex.venue || "Venue TBA"}`,
            tag: `new-exam-${ex.id}`,
            to: "/exams"
          });
        }
      }

      const prevTimeline = new Set(baseline.timelinePostIds || []);
      for (const post of timelinePosts) {
        if (!prevTimeline.has(post.id)) {
          const author = post.author_name || post.author_admission || "Member";
          const preview =
            String(post.body || "").trim().slice(0, 120) ||
            (post.media_name
              ? `Shared media: ${post.media_name}`
              : post.link_url || "Shared an update on Class Timeline");
          await notifyOnce(`new-tl-${post.id}`, {
            title: `New Timeline post by ${author}`,
            body: preview,
            tag: `tl-post-${post.id}`,
            to: "/timeline"
          });
        }
      }
    }

    // 4. Early CATs & Exams starting reminders (up to 3 hours & 45 min ahead so students arrive on time)
    for (const ex of examAnnouncements) {
      if (!ex.exam_date || !ex.start_time) continue;
      const exType = String(ex.exam_type || "CAT").toUpperCase() === "EXAM" ? "EXAM" : "CAT";
      const startStr = String(ex.start_time).slice(0, 5);
      const start = new Date(`${ex.exam_date}T${startStr}:00`);
      if (Number.isNaN(start.getTime())) continue;

      const minsUntil = Math.round((start.getTime() - now.getTime()) / 60000);
      if (minsUntil >= 1 && minsUntil <= 45) {
        await notifyOnce(`exam-soon-${ex.exam_date}-${ex.id}`, {
          title: `${exType} starting in ${minsUntil} min: ${ex.title}`,
          body: `Starts at ${startStr} · ${ex.venue || "Check CATs & Exams"} — head to the room early to be on time.`,
          tag: `exam-soon-${ex.id}`,
          to: "/exams",
          renotify: true
        });
      } else if (minsUntil > 45 && minsUntil <= 180) {
        await notifyOnce(`exam-early-${ex.exam_date}-${ex.id}`, {
          title: `${exType} today at ${startStr}: ${ex.title}`,
          body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.venue || "Venue TBA"} — arrive early ahead of check-in.`,
          tag: `exam-early-${ex.id}`,
          to: "/exams"
        });
      } else if (minsUntil <= 0 && minsUntil >= -5 && !sent[`exam-soon-${ex.exam_date}-${ex.id}`]) {
        await notifyOnce(`exam-now-${ex.exam_date}-${ex.id}`, {
          title: `${exType} starting now: ${ex.title}`,
          body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.venue || "Venue TBA"}`,
          tag: `exam-now-${ex.id}`,
          to: "/exams"
        });
      } else {
        const startOfExam = new Date(`${ex.exam_date}T00:00:00`);
        const diffDays = Math.round((startOfExam.getTime() - startOfToday.getTime()) / 86400000);
        if (diffDays === 1) {
          await notifyOnce(`exam-tmrw-${todayStr}-${ex.id}`, {
            title: `Tomorrow ${exType}: ${ex.title}`,
            body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.exam_date} at ${startStr} · ${ex.venue || "Venue TBA"}`,
            tag: `exam-tmrw-${ex.id}`,
            to: "/exams"
          });
        }
      }
    }
  }

  const nextBaseline = {
    lessonSignatures: Object.fromEntries(lessons.map((l) => [l.id, buildLessonSignature(l)])),
    assignmentIds: assignments.map((a) => a.id),
    materialIds: materials.map((m) => m.id),
    announcementIds: announcements.map((n) => n.id),
    examAnnouncementIds: examAnnouncements.map((ex) => ex.id),
    timelinePostIds: timelinePosts.map((p) => p.id),
    updatedAt: now.toISOString()
  };

  writeJsonStorage(BASELINE_KEY, nextBaseline);
  writeJsonStorage(SENT_KEY, sent);
  syncReminderStateToSw(nextBaseline, sent);
  await scheduleOsTimestampTriggers({ lessons, assignments, examAnnouncements }, now);
}

async function scheduleOsTimestampTriggers(
  { lessons = [], assignments = [], examAnnouncements = [] },
  now = new Date()
) {
  if (typeof window === "undefined" || typeof Notification === "undefined") return;
  if (!("TimestampTrigger" in window) || !("showTrigger" in Notification.prototype)) return;
  if (getPermissionState() !== "granted" || !readAlertsEnabledPref()) return;

  const reg = await getSwRegistration();
  if (!reg || typeof reg.showNotification !== "function") return;
  const TriggerCtor = window.TimestampTrigger;
  const nowMs = now.getTime();
  const maxMs = nowMs + 24 * 60 * 60 * 1000;
  const todayStr = getLocalDateString(now);
  const todayName = getTodayWeekdayName(now);

  async function trySchedule(timestampMs, title, body, tag, to) {
    if (timestampMs <= nowMs + 30000 || timestampMs > maxMs) return;
    try {
      await reg.showNotification(title, {
        body,
        icon: "/pwa-192x192.png",
        badge: "/pwa-badge-96x96.png",
        tag,
        data: { to },
        showTrigger: new TriggerCtor(timestampMs)
      });
    } catch {
      // Ignore if notification trigger API is restricted on this platform.
    }
  }

  for (const lesson of lessons) {
    if (lesson.day_of_week !== todayName || !lesson.start_time) continue;
    const startStr = String(lesson.start_time).slice(0, 5);
    const start = new Date(`${todayStr}T${startStr}:00`);
    if (Number.isNaN(start.getTime())) continue;
    await trySchedule(
      start.getTime() - 15 * 60000,
      `Lesson in 15 min: ${lesson.title}`,
      `${startStr}–${String(lesson.end_time || "").slice(0, 5)} · ${lesson.venue || "Check timetable"}`,
      `trig-lesson-${todayStr}-${lesson.id}`,
      "/timetable"
    );
  }

  for (const ex of examAnnouncements) {
    if (!ex.exam_date || !ex.start_time) continue;
    const startStr = String(ex.start_time).slice(0, 5);
    const start = new Date(`${ex.exam_date}T${startStr}:00`);
    if (Number.isNaN(start.getTime())) continue;
    const exType = String(ex.exam_type || "CAT").toUpperCase() === "EXAM" ? "EXAM" : "CAT";
    await trySchedule(
      start.getTime() - 45 * 60000,
      `${exType} starting in 45 min: ${ex.title}`,
      `Starts at ${startStr} · ${ex.venue || "Check CATs & Exams"} — arrive early!`,
      `trig-exam-45m-${ex.exam_date}-${ex.id}`,
      "/exams"
    );
  }

  for (const a of assignments) {
    if (!a.due_date) continue;
    const timePart = a.due_time ? String(a.due_time).slice(0, 5) : "23:59";
    const due = new Date(`${a.due_date}T${timePart}:00`);
    if (Number.isNaN(due.getTime())) continue;
    await trySchedule(
      due.getTime() - 120 * 60000,
      `Assignment due in 2h: ${a.title}`,
      `${a.unit ? `${a.unit} · ` : ""}Due at ${timePart}`,
      `trig-asg-2h-${a.due_date}-${a.id}`,
      "/assignments"
    );
  }
}

export async function notifyMaterialDownloaded(item) {
  if (!item) return false;
  return showPortalNotification({
    title: `Material downloaded: ${item.title || item.file_name || "Learning file"}`,
    body: `[${item.unit || "General"}] ${item.file_name || "File"} downloaded — tap to open Materials.`,
    tag: `mat-dl-${item.id || item.file_name || Date.now()}`,
    to: "/materials",
    renotify: true
  });
}

export async function checkReviewedStudentFeedbackAlerts(myReviews = [], admissionNumber = "") {
  if (typeof window === "undefined" || !admissionNumber || !Array.isArray(myReviews)) {
    return [];
  }
  const cleanAdm = String(admissionNumber).trim().toUpperCase();
  const seenKey = `dsa_seen_reviewed_reviews_v1_${cleanAdm}`;
  const seenSet = new Set(readJsonStorage(seenKey, []));

  const reviewedRows = myReviews.filter((r) => r?.id && r.status === "reviewed");
  const newlyReviewed = reviewedRows.filter((r) => !seenSet.has(r.id));

  for (const r of newlyReviewed) {
    seenSet.add(r.id);
    await showPortalNotification({
      title: "Review marked reviewed & worked on!",
      body: `[${r.category}] ${r.subject} — The portal admin has reviewed your request and is working on it.`,
      tag: `rev-done-${r.id}`,
      to: "/feedback",
      renotify: true
    });
  }

  if (newlyReviewed.length > 0) {
    writeJsonStorage(seenKey, Array.from(seenSet));
  }
  return newlyReviewed;
}

export async function checkRejectedProfilePhotoAlert(photoRecord, admissionNumber = "") {
  if (
    typeof window === "undefined" ||
    !admissionNumber ||
    !photoRecord ||
    photoRecord.status !== "rejected"
  ) {
    return false;
  }
  const cleanAdm = String(admissionNumber).trim().toUpperCase();
  const stamp = String(photoRecord.rejected_at || photoRecord.updated_at || "rejected");
  const seenKey = `dsa_seen_rejected_photo_v1_${cleanAdm}`;
  try {
    if (window.localStorage?.getItem(seenKey) === stamp) {
      return false;
    }
    window.localStorage?.setItem(seenKey, stamp);
  } catch {
    // Continue to notify even if storage fails.
  }

  await showPortalNotification({
    title: "Profile photo removed by Admin",
    body: `${
      photoRecord.rejection_reason ||
      "Your profile picture was deemed irrelevant. Please upload a clear personal photo."
    }`,
    tag: `photo-rejected-${cleanAdm}`,
    to: "/dashboard",
    renotify: true
  });
  return true;
}
