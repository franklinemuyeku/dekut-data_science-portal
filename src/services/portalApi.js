import { supabase } from "../supabase";
import { DATA_SCIENCE_STUDENTS, findSeededStudent } from "../utils/studentRoster";
import { DEFAULT_FESTIVE_SETTINGS } from "../utils/holidays";
import { createZipBlob } from "../utils/zipDownload";
import { compressImageFile, compressProfileAvatar } from "../utils/imageCompression";
import { getStudentExperienceLog, recordStudentExperienceEvent } from "../utils/ecosystemInsights";
import { notifyMaterialDownloaded } from "./portalNotifications";
import {
  cacheOfflineDocument,
  isDeviceOffline,
  isLikelyNetworkError,
  loadOfflineSnapshot,
  markLiveSyncSuccess,
  markOfflineFallbackUsed,
  readOfflineCachedDocument,
  saveOfflineSnapshot
} from "../utils/offlineStore";
import {
  ADMIN_ADMISSION,
  ADMIN_EMAIL,
  WEEKDAYS,
  doesNameMatchStudentRecord,
  getLocalDateString,
  isAdminAdmission,
  isAdminIdentity,
  isImageFileName,
  isValidDataScienceAdmission,
  isValidEnteredName,
  normalizeAdmissionNumber,
  normalizeEmail,
  normalizeEnteredName
} from "../utils/validation";

export const isLiveSupabase = Boolean(supabase);
const PORTAL_SESSION_KEY = "dkut_ds_portal_session";
const PORTAL_APP_SESSION_KEY = "dkut_ds_portal_app_session";
const PORTAL_APP_OPEN_LOGGED_KEY = "dkut_ds_portal_app_open_logged";

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

const initialDemoState = () => ({
  session: null,
  approved_students: DATA_SCIENCE_STUDENTS.map((s, idx) => ({
    id: `seed-stu-${idx + 1}`,
    email: isAdminAdmission(s.admission_number) ? ADMIN_EMAIL : "",
    admission_number: s.admission_number,
    full_name: s.full_name,
    role: isAdminAdmission(s.admission_number) ? "admin" : "student"
  })),
  usage_logs: [],
  lessons: [
    {
      id: "demo-les-1",
      title: "CDS 2104 · Statistical Learning & Regression",
      day_of_week: "Monday",
      lecturer: "Dr. Grace Wanjiku",
      start_time: "08:00",
      end_time: "10:00",
      venue: "Resource Centre Lab 2",
      description: "Bring laptops with Python & scikit-learn installed."
    },
    {
      id: "demo-les-2",
      title: "CDS 2201 · Data Engineering & SQL Pipelines",
      day_of_week: "Monday",
      lecturer: "Mr. Samuel Karanja",
      start_time: "14:00",
      end_time: "16:00",
      venue: "Science Complex Room B14",
      description: "Normalization, indexing, and ETL lab walkthrough."
    },
    {
      id: "demo-les-3",
      title: "CDS 2302 · Applied Machine Learning",
      day_of_week: "Tuesday",
      lecturer: "Dr. Peter Njoroge",
      start_time: "10:00",
      end_time: "12:00",
      venue: "Engineering Block Room 302",
      description: "Cross-validation and hyperparameter tuning."
    },
    {
      id: "demo-les-4",
      title: "CDS 2204 · Probability & Stochastic Processes",
      day_of_week: "Wednesday",
      lecturer: "Prof. Anne Muthoni",
      start_time: "08:00",
      end_time: "10:00",
      venue: "Lecture Theatre 4",
      description: "Markov chains and Bayesian inference."
    },
    {
      id: "demo-les-5",
      title: "CDS 2305 · Big Data & Cloud Computing",
      day_of_week: "Thursday",
      lecturer: "Mr. Samuel Karanja",
      start_time: "11:00",
      end_time: "13:00",
      venue: "Resource Centre Lab 1",
      description: "Spark DataFrames and distributed joins."
    },
    {
      id: "demo-les-6",
      title: "CDS 2108 · Data Visualization & Storytelling",
      day_of_week: "Friday",
      lecturer: "Dr. Grace Wanjiku",
      start_time: "09:00",
      end_time: "11:00",
      venue: "Science Complex Room A02",
      description: "Interactive dashboards and visual encoding."
    }
  ],
  assignments: [
    {
      id: "demo-asg-1",
      title: "CAT 1: Linear & Ridge Regression Notebook",
      unit: "CDS 2104 · Statistical Learning",
      lecturer: "Dr. Grace Wanjiku",
      due_date: offsetDate(2),
      due_time: "17:00",
      instructions: "Complete parts A–C in Python and submit your PDF report + notebook.",
      file_path: null,
      file_name: null,
      created_at: new Date().toISOString()
    }
  ],
  student_reviews: [],
  units: [
    {
      id: "demo-unit-1",
      name: "Intro to Data Science",
      code: "CDS 2101",
      description: "Foundations, Python basics, exploratory analysis, and data ethics.",
      created_at: new Date().toISOString()
    },
    {
      id: "demo-unit-2",
      name: "Statistical Learning",
      code: "CDS 2104",
      description: "Regression, regularization, and statistical inference.",
      created_at: new Date().toISOString()
    },
    {
      id: "demo-unit-3",
      name: "Data Engineering",
      code: "CDS 2201",
      description: "SQL pipelines, normalization, and ETL labs.",
      created_at: new Date().toISOString()
    },
    {
      id: "demo-unit-4",
      name: "Machine Learning",
      code: "CDS 2302",
      description: "Supervised and unsupervised models and evaluation.",
      created_at: new Date().toISOString()
    }
  ],
  materials: [
    {
      id: "demo-mat-1",
      title: "Week 4: Linear & Ridge Regression Notes",
      unit: "Statistical Learning",
      unit_id: "demo-unit-2",
      description: "Lecture slides + Python notebook exercises",
      file_path: "demo/week4-regression.pdf",
      file_name: "week4-regression.pdf",
      created_at: new Date().toISOString(),
      demoContent:
        "DeKUT BSc Data Science - Week 4 Statistical Learning Summary\n\nTopics:\n1. Ordinary Least Squares\n2. Ridge & Lasso Regularization\n3. Bias-Variance Tradeoff\n"
    },
    {
      id: "demo-mat-2",
      title: "SQL Window Functions Lab Dataset",
      unit: "Data Engineering",
      description: "Practice queries and sample schema",
      file_path: "demo/window-functions.sql",
      file_name: "window-functions.sql",
      created_at: new Date(Date.now() - 86400000).toISOString(),
      demoContent:
        "-- DeKUT Data Science Lab\nSELECT student_id, unit_code, score, RANK() OVER (PARTITION BY unit_code ORDER BY score DESC) FROM results;\n"
    },
    {
      id: "demo-mat-3",
      title: "Model Evaluation Slides",
      unit: "Machine Learning",
      description: "ROC-AUC, precision-recall, and confusion matrices",
      file_path: "demo/model-evaluation.pptx",
      file_name: "model-evaluation.pptx",
      created_at: new Date(Date.now() - 172800000).toISOString(),
      demoContent: "DeKUT Data Science - Model Evaluation Slide Summary\n"
    }
  ],
  announcements: [
    {
      id: "demo-ann-1",
      title: "Welcome to the DeKUT Data Science Portal",
      body: "All class timetables and lecture files are posted here. Check the Timetable tab before each session for room updates.",
      created_at: new Date().toISOString()
    },
    {
      id: "demo-ann-2",
      title: "CAT 1 Dataset Submission Reminder",
      body: "Download the Week 4 regression starter pack from Materials and submit your notebook before Friday 5:00 PM.",
      created_at: new Date(Date.now() - 72000000).toISOString()
    }
  ],
  exam_announcements: [
    {
      id: "ds11-exam-2027-01-11",
      exam_type: "EXAM",
      unit: "CIT 1101 · Introduction to Programming",
      title: "Introduction to Programming (DS 1.1)",
      exam_date: "2027-01-11",
      start_time: "11:00",
      venue: "RC15/RC14",
      notes: "11:00 AM – 1:00 PM · Count: 110 · Chief Inv: S. Muchina · Asst Inv: Dr. Elizabeth, Hellen",
      created_at: new Date().toISOString()
    },
    {
      id: "ds11-exam-2027-01-12",
      exam_type: "EXAM",
      unit: "SMA 1108 · Algebra",
      title: "Algebra (DS 1.1)",
      exam_date: "2027-01-12",
      start_time: "11:00",
      venue: "RC13/RC15",
      notes: "11:00 AM – 1:00 PM · Count: 110 · Chief Inv: P. Ndungu · Asst Inv: Wachepele, P. Ndungu",
      created_at: new Date().toISOString()
    },
    {
      id: "ds11-exam-2027-01-14",
      exam_type: "EXAM",
      unit: "IGS 1104 · Introduction to Philosophy and Critical Thinking",
      title: "Introduction to Philosophy & Critical Thinking (DS 1.1)",
      exam_date: "2027-01-14",
      start_time: "14:00",
      venue: "RC13 / RC15 / PGD Seminar Rm",
      notes: "2:00 PM – 4:00 PM · Count: 120 · Chief Inv: Dr. Wandeto · Asst Inv: Dr. Jane, Dr. Maina, Dr. Muchiri, Hellen",
      created_at: new Date().toISOString()
    },
    {
      id: "ds11-exam-2027-01-15",
      exam_type: "EXAM",
      unit: "SMA 1105 · Discrete Mathematics",
      title: "Discrete Mathematics (DS 1.1)",
      exam_date: "2027-01-15",
      start_time: "11:00",
      venue: "RC13/RC14",
      notes: "11:00 AM – 1:00 PM · Count: 120 · Chief Inv: Dr. Wandeto · Asst Inv: Dr. Maina, Dr. Muchiri",
      created_at: new Date().toISOString()
    },
    {
      id: "ds11-exam-2027-01-19",
      exam_type: "EXAM",
      unit: "CIT 1100 · Introduction to Data Science and Analytics",
      title: "Introduction to Data Science & Analytics (DS 1.1)",
      exam_date: "2027-01-19",
      start_time: "11:00",
      venue: "RC15/RC13",
      notes: "11:00 AM – 1:00 PM · Count: 110 · Chief Inv: Dr. Maina · Asst Inv: D. Wachepele",
      created_at: new Date().toISOString()
    },
    {
      id: "ds11-exam-2027-01-21",
      exam_type: "EXAM",
      unit: "CIT 3204 · Computer Systems Organisation and Architecture",
      title: "Computer Systems Organisation & Architecture (DS 1.1)",
      exam_date: "2027-01-21",
      start_time: "11:00",
      venue: "RC13/RC14",
      notes: "11:00 AM – 1:00 PM · Count: 110 · Chief Inv: Wachepele · Asst Inv: Hellen, Dr. Jane, Muchiri, Kinyanjui",
      created_at: new Date().toISOString()
    },
    {
      id: "ds11-exam-2027-01-22",
      exam_type: "EXAM",
      unit: "HNS 1100 · Gender, HIV/AIDS and Substance Abuse",
      title: "Gender, HIV/AIDS & Substance Abuse (DS 1.1)",
      exam_date: "2027-01-22",
      start_time: "08:00",
      venue: "ONLINE",
      notes: "8:00 AM – 6:00 PM · Count: 120 · Online Examination",
      created_at: new Date().toISOString()
    }
  ],
  timeline_posts: [
    {
      id: "demo-tl-1",
      author_name: "Frankline",
      author_admission: ADMIN_ADMISSION,
      body: "Welcome to the Class Timeline! Share study links, class photos, datasets, or quick updates with the group.",
      link_url: "https://colab.research.google.com/",
      media_path: null,
      media_name: null,
      media_type: "none",
      signed_url: null,
      created_at: new Date().toISOString()
    }
  ],
  student_profile_photos: []
});

let demoState = initialDemoState();
const portalListeners = new Set();

export function isInstalledApp() {
  if (typeof window === "undefined") return false;
  try {
    if (typeof document !== "undefined" && document.referrer?.startsWith("android-app://")) {
      window.sessionStorage?.setItem("dkut_ds_twa_mode", "1");
    }
    return Boolean(
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
        window.matchMedia?.("(display-mode: fullscreen)")?.matches ||
        window.matchMedia?.("(display-mode: minimal-ui)")?.matches ||
        window.navigator?.standalone === true ||
        window.sessionStorage?.getItem("dkut_ds_twa_mode") === "1"
    );
  } catch {
    return false;
  }
}

function isPageReload() {
  if (typeof window === "undefined") return false;
  try {
    const entries = window.performance?.getEntriesByType?.("navigation");
    if (Array.isArray(entries) && entries.length > 0) {
      return entries[0]?.type === "reload";
    }
    return window.performance?.navigation?.type === 1;
  } catch {
    return false;
  }
}

function parseStoredSession(raw) {
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  const cleanAdmission = normalizeAdmissionNumber(parsed?.profile?.admission_number);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return null;
  }
  const role = isAdminAdmission(cleanAdmission) ? "admin" : "student";
  const cleanEmail = role === "admin" ? ADMIN_EMAIL : normalizeEmail(parsed?.profile?.email);
  const cleanFirstName = normalizeEnteredName(parsed?.profile?.first_name);
  const seeded = findSeededStudent(cleanAdmission);
  const cleanFullName =
    String(parsed?.profile?.full_name || "").trim() ||
    seeded?.full_name ||
    cleanFirstName;
  return {
    user: { id: cleanAdmission, email: cleanEmail },
    profile: {
      id: cleanAdmission,
      email: cleanEmail,
      first_name: cleanFirstName,
      full_name: cleanFullName,
      admission_number: cleanAdmission,
      role
    }
  };
}

function loadStoredSession() {
  if (typeof window === "undefined") return null;
  try {
    window.localStorage?.removeItem(PORTAL_SESSION_KEY);
    if (isInstalledApp()) {
      const appRaw =
        window.localStorage?.getItem(PORTAL_APP_SESSION_KEY) ||
        window.sessionStorage?.getItem(PORTAL_SESSION_KEY);
      return parseStoredSession(appRaw);
    }

    // Web browser users only keep session across an active page reload, never across exits.
    if (!isPageReload()) {
      window.sessionStorage?.removeItem(PORTAL_SESSION_KEY);
      return null;
    }
    return parseStoredSession(window.sessionStorage?.getItem(PORTAL_SESSION_KEY));
  } catch {
    return null;
  }
}

function saveStoredSession(session, { explicitSignOut = false } = {}) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.removeItem(PORTAL_SESSION_KEY);
    if (session) {
      const serialized = JSON.stringify(session);
      window.sessionStorage?.setItem(PORTAL_SESSION_KEY, serialized);
      if (isInstalledApp()) {
        window.localStorage?.setItem(PORTAL_APP_SESSION_KEY, serialized);
      }
    } else {
      window.sessionStorage?.removeItem(PORTAL_SESSION_KEY);
      window.sessionStorage?.removeItem(PORTAL_APP_OPEN_LOGGED_KEY);
      if (explicitSignOut || isInstalledApp()) {
        window.localStorage?.removeItem(PORTAL_APP_SESSION_KEY);
      }
    }
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

let activePortalSession = loadStoredSession();

function notifyPortal(nextSession, options = {}) {
  activePortalSession = nextSession;
  demoState.session = nextSession;
  saveStoredSession(nextSession, options);
  portalListeners.forEach((fn) => fn(nextSession));
}

if (typeof window !== "undefined") {
  window.addEventListener("pageshow", (event) => {
    if (event?.persisted && activePortalSession && !isInstalledApp()) {
      notifyPortal(null);
    }
  });
}

function markAppOpenLoggedForWindow() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage?.setItem(PORTAL_APP_OPEN_LOGGED_KEY, "1");
  } catch {
    // Ignore storage errors.
  }
}

export async function recordInstalledAppOpenUsage(session = activePortalSession) {
  if (typeof window === "undefined" || !isInstalledApp()) return false;
  const profile = session?.profile;
  const cleanAdmission = normalizeAdmissionNumber(profile?.admission_number);
  if (!isValidDataScienceAdmission(cleanAdmission)) return false;

  try {
    if (window.sessionStorage?.getItem(PORTAL_APP_OPEN_LOGGED_KEY) === "1") {
      return false;
    }
  } catch {
    // Continue if sessionStorage check fails.
  }

  markAppOpenLoggedForWindow();
  recordStudentExperienceEvent(cleanAdmission, "app_open", "Opened installed app");

  const role = isAdminAdmission(cleanAdmission) ? "admin" : profile?.role || "student";
  const cleanEmail = role === "admin" ? ADMIN_EMAIL : normalizeEmail(profile?.email);
  const cleanFirstName = normalizeEnteredName(profile?.first_name);

  if (supabase) {
    try {
      const { error } = await supabase.from("usage_logs").insert({
        email: cleanEmail,
        first_name: cleanFirstName,
        admission_number: cleanAdmission,
        role,
        event_type: "app_open",
        details: "Opened installed app"
      });
      if (error) {
        await supabase.rpc("check_login_and_record_usage", {
          p_email: cleanEmail,
          p_admission: cleanAdmission,
          p_first_name: cleanFirstName
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  pushDemoUsage(cleanEmail, cleanAdmission, role, "app_open", "Opened installed app", cleanFirstName);
  return true;
}

export function subscribePortalAuth(cb) {
  portalListeners.add(cb);
  return () => portalListeners.delete(cb);
}

export function getPortalSession() {
  return activePortalSession;
}

function pushDemoUsage(email, admissionNumber, role, eventType, details, firstName = "") {
  demoState.usage_logs.unshift({
    id: `demo-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    email,
    first_name: firstName,
    admission_number: admissionNumber,
    role,
    event_type: eventType,
    details,
    created_at: new Date().toISOString()
  });
}

export function demoQuickLogin(role = "student") {
  const user =
    role === "admin"
      ? demoState.approved_students.find((s) => isAdminIdentity(s.email, s.admission_number))
      : demoState.approved_students.find((s) => !isAdminIdentity(s.email, s.admission_number));

  const resolvedRole = isAdminIdentity(user.email, user.admission_number) ? "admin" : "student";
  const demoFullName = user.full_name || (resolvedRole === "admin" ? "Frankline Muyeku" : "Precious Waithira Jomo");
  const demoFirstName = demoFullName.split(/\s+/)[0] || "Student";
  const nextSession = {
    user: { id: user.id, email: user.email },
    profile: {
      id: user.id,
      email: user.email,
      first_name: demoFirstName,
      full_name: demoFullName,
      admission_number: user.admission_number,
      role: resolvedRole
    }
  };
  pushDemoUsage(
    user.email,
    user.admission_number,
    resolvedRole,
    "login",
    "Signed in (preview)",
    demoFirstName
  );
  markAppOpenLoggedForWindow();
  recordStudentExperienceEvent(cleanAdmission, "login", "Portal login");
  notifyPortal(nextSession);
  return { role: resolvedRole, error: null };
}

export async function signInWithAdmission(admission, enteredName = "") {
  const cleanEnteredName = normalizeEnteredName(enteredName);
  const cleanAdmission = normalizeAdmissionNumber(admission);

  if (!isValidEnteredName(cleanEnteredName)) {
    return {
      error: {
        message: "Enter your first or second name (at least 2 letters)."
      }
    };
  }

  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return {
      error: {
        message: "Enter a valid Data Science admission number (C041-01-XXXX/YYYY)."
      }
    };
  }

  let role = isAdminAdmission(cleanAdmission) ? "admin" : "student";
  let cleanEmail = role === "admin" ? ADMIN_EMAIL : "";
  let matchedFullName = "";

  if (supabase) {
    const { data, error: verifyError } = await supabase.rpc("verify_student_login", {
      p_admission: cleanAdmission,
      p_name: cleanEnteredName,
      p_email: cleanEmail
    });

    if (!verifyError && data?.ok) {
      role = data.role === "admin" && isAdminAdmission(cleanAdmission) ? "admin" : "student";
      cleanEmail = data.email || cleanEmail;
      matchedFullName = data.full_name || findSeededStudent(cleanAdmission)?.full_name || "";
      markLiveSyncSuccess();
    } else if (verifyError) {
      const msg = String(verifyError.message || "");
      const missingRpc =
        verifyError.code === "PGRST202" ||
        verifyError.code === "42883" ||
        /could not find the function|verify_student_login/i.test(msg);
      const offlineFallback = isLikelyNetworkError(verifyError);

      if (!missingRpc && !offlineFallback) {
        return { error: { message: msg || "Admission number and name do not match our Data Science list." } };
      }

      // Fallback when offline (no Wi-Fi/bundles) or before SQL migration is applied: verify against the synced student list.
      const localRecord = findSeededStudent(cleanAdmission);
      if (!localRecord) {
        return {
          error: {
            message: "This admission number is not on the approved Data Science student list."
          }
        };
      }
      if (!doesNameMatchStudentRecord(cleanEnteredName, localRecord.full_name)) {
        return {
          error: {
            message: "The name entered does not match any name registered for this admission number."
          }
        };
      }
      matchedFullName = localRecord.full_name;
      if (offlineFallback) {
        markOfflineFallbackUsed();
      } else {
        try {
          await supabase.rpc("check_login_and_record_usage", {
            p_email: cleanEmail,
            p_admission: cleanAdmission,
            p_first_name: cleanEnteredName
          });
        } catch {
          // Ignore legacy logging errors.
        }
      }
    }
  } else {
    const record = demoState.approved_students.find(
      (s) => normalizeAdmissionNumber(s.admission_number) === cleanAdmission
    );
    if (!record) {
      return {
        error: {
          message: "This admission number is not on the approved Data Science student list."
        }
      };
    }
    if (record.full_name && !doesNameMatchStudentRecord(cleanEnteredName, record.full_name)) {
      return {
        error: {
          message: "The name entered does not match any name registered for this admission number."
        }
      };
    }
    matchedFullName = record.full_name || "";
    cleanEmail = record.email || cleanEmail;
    pushDemoUsage(cleanEmail, cleanAdmission, role, "login", "Portal login", cleanEnteredName);
  }

  const nextSession = {
    user: { id: cleanAdmission, email: cleanEmail },
    profile: {
      id: cleanAdmission,
      email: cleanEmail,
      first_name: cleanEnteredName,
      full_name: matchedFullName || findSeededStudent(cleanAdmission)?.full_name || cleanEnteredName,
      admission_number: cleanAdmission,
      role
    }
  };

  markAppOpenLoggedForWindow();
  recordStudentExperienceEvent(cleanAdmission, "login", "Portal login");
  notifyPortal(nextSession);
  return { error: null, role };
}

export async function signOutPortal() {
  notifyPortal(null, { explicitSignOut: true });
  return { error: null };
}

async function withOfflineFallback(cacheKey, fetcher) {
  if (isDeviceOffline()) {
    const cached = loadOfflineSnapshot(cacheKey);
    if (Array.isArray(cached)) {
      markOfflineFallbackUsed();
      return { data: cached, error: null, offline: true };
    }
  }
  try {
    const res = await fetcher();
    if (!res?.error && Array.isArray(res?.data)) {
      saveOfflineSnapshot(cacheKey, res.data);
      markLiveSyncSuccess();
      return res;
    }
    if (res?.error && isLikelyNetworkError(res.error)) {
      const cached = loadOfflineSnapshot(cacheKey);
      if (Array.isArray(cached)) {
        markOfflineFallbackUsed();
        return { data: cached, error: null, offline: true };
      }
    }
    return res;
  } catch (err) {
    if (isLikelyNetworkError(err)) {
      const cached = loadOfflineSnapshot(cacheKey);
      if (Array.isArray(cached)) {
        markOfflineFallbackUsed();
        return { data: cached, error: null, offline: true };
      }
    }
    return { data: null, error: { message: err?.message || "Network unavailable." } };
  }
}

export async function listLessons({ dayOfWeek = null, limit = null } = {}) {
  if (supabase) {
    const res = await withOfflineFallback("lessons", () => supabase.rpc("portal_list_lessons"));
    if (res.error) return { data: null, error: res.error };
    let rows = res.data || [];
    if (dayOfWeek) rows = rows.filter((l) => l.day_of_week === dayOfWeek);
    if (limit) rows = rows.slice(0, limit);
    return { data: rows, error: null, offline: Boolean(res.offline) };
  }
  let data = [...demoState.lessons];
  if (dayOfWeek) data = data.filter((l) => l.day_of_week === dayOfWeek);
  data.sort((a, b) => {
    const dayDiff = WEEKDAYS.indexOf(a.day_of_week) - WEEKDAYS.indexOf(b.day_of_week);
    if (dayDiff !== 0) return dayDiff;
    return `${a.start_time}`.localeCompare(`${b.start_time}`);
  });
  if (limit) data = data.slice(0, limit);
  return { data, error: null };
}

function requireAdminProfile() {
  const profile = activePortalSession?.profile;
  if (
    !profile ||
    profile.role !== "admin" ||
    !isAdminAdmission(profile.admission_number)
  ) {
    return {
      admin: null,
      error: { message: "Only the designated portal administrator can perform this action." }
    };
  }
  return {
    admin: {
      ...profile,
      email: ADMIN_EMAIL
    },
    error: null
  };
}

async function sendAdminPushBroadcast(admin, { title, body, to = "/dashboard", tag = "dsa-push", renotify = true }) {
  if (!supabase || !admin) return;
  try {
    await supabase.functions.invoke("send-push", {
      body: {
        action: "broadcast",
        email: admin.email,
        admission_number: admin.admission_number,
        title,
        body,
        to,
        tag,
        renotify
      }
    });
  } catch {
    // Edge Function is optional until deployed; DB write already succeeded.
  }
}

export async function getPushSubscriberCount() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: 0, error: authError };
  if (!supabase) return { data: 0, error: null };
  const { data, error } = await supabase.rpc("admin_get_push_subscriber_count", {
    p_email: admin.email,
    p_admission: admin.admission_number
  });
  if (error) return { data: 0, error: null };
  return { data: Number(data || 0), error: null };
}

async function extractEdgeFunctionError(error) {
  if (!error) return null;
  try {
    const ctx = error.context;
    if (ctx && typeof ctx.text === "function") {
      const text = await ctx.text();
      if (text) {
        try {
          const parsed = JSON.parse(text);
          if (parsed?.error) return { message: parsed.error };
        } catch {
          return { message: text };
        }
      }
    }
  } catch {
    // Fallback to default message below.
  }
  return error;
}

export async function testAdminPushBroadcast() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: null, error: authError };
  if (!supabase) {
    return { data: null, error: { message: "Preview Mode is active. Connect Supabase and deploy send-push first." } };
  }
  const { data, error } = await supabase.functions.invoke("send-push", {
    body: {
      action: "broadcast",
      email: admin.email,
      admission_number: admin.admission_number,
      title: "DSA Portal Push Test",
      body: "Closed-app phone push notifications are active!",
      to: "/dashboard",
      tag: `dsa-push-test-${Date.now()}`,
      renotify: true
    }
  });
  if (error) return { data: null, error: await extractEdgeFunctionError(error) };
  if (data?.error) return { data: null, error: { message: data.error } };
  return { data, error: null };
}

export async function runScheduledPushNow() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: null, error: authError };
  if (!supabase) {
    return { data: null, error: { message: "Preview Mode is active." } };
  }
  const { data, error } = await supabase.functions.invoke("send-push", {
    body: {
      action: "check-scheduled",
      email: admin.email,
      admission_number: admin.admission_number
    }
  });
  if (error) return { data: null, error: await extractEdgeFunctionError(error) };
  if (data?.error) return { data: null, error: { message: data.error } };
  return { data, error: null };
}

export async function createLesson(lesson) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    const res = await supabase.rpc("admin_create_lesson", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_title: lesson.title.trim(),
      p_day_of_week: lesson.day_of_week,
      p_lecturer: (lesson.lecturer || "").trim(),
      p_start_time: lesson.start_time,
      p_end_time: lesson.end_time,
      p_venue: (lesson.venue || "").trim(),
      p_description: (lesson.description || "").trim()
    });
    if (!res.error) {
      sendAdminPushBroadcast(admin, {
        title: `Timetable update: New class added`,
        body: `${lesson.title.trim()} · ${lesson.day_of_week} ${String(lesson.start_time || "").slice(0, 5)} (${lesson.venue?.trim() || "Venue TBA"})`,
        to: "/timetable",
        tag: "dsa-lesson-add"
      });
    }
    return res;
  }
  demoState.lessons.push({
    id: `demo-les-${Date.now()}`,
    title: lesson.title.trim(),
    day_of_week: lesson.day_of_week,
    lecturer: (lesson.lecturer || "").trim(),
    start_time: lesson.start_time,
    end_time: lesson.end_time,
    venue: (lesson.venue || "").trim(),
    description: (lesson.description || "").trim()
  });
  return { error: null };
}

export async function updateLesson(id, lesson) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    const res = await supabase.rpc("admin_update_lesson", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id,
      p_title: lesson.title.trim(),
      p_day_of_week: lesson.day_of_week,
      p_lecturer: (lesson.lecturer || "").trim(),
      p_start_time: lesson.start_time,
      p_end_time: lesson.end_time,
      p_venue: (lesson.venue || "").trim(),
      p_description: (lesson.description || "").trim()
    });
    if (!res.error) {
      sendAdminPushBroadcast(admin, {
        title: `Timetable updated: ${lesson.title.trim()}`,
        body: `${lesson.day_of_week} ${String(lesson.start_time || "").slice(0, 5)}–${String(lesson.end_time || "").slice(0, 5)} · ${lesson.venue?.trim() || "Venue TBA"}`,
        to: "/timetable",
        tag: `dsa-lesson-${id}`
      });
    }
    return res;
  }
  demoState.lessons = demoState.lessons.map((l) =>
    l.id === id
      ? {
          ...l,
          title: lesson.title.trim(),
          day_of_week: lesson.day_of_week,
          lecturer: (lesson.lecturer || "").trim(),
          start_time: lesson.start_time,
          end_time: lesson.end_time,
          venue: (lesson.venue || "").trim(),
          description: (lesson.description || "").trim()
        }
      : l
  );
  return { error: null };
}

export async function removeLesson(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_lesson", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  demoState.lessons = demoState.lessons.filter((l) => l.id !== id);
  return { error: null };
}

export async function listUnits() {
  if (supabase) {
    return withOfflineFallback("units", () => supabase.rpc("portal_list_units"));
  }
  const sorted = [...demoState.units].sort((a, b) => a.name.localeCompare(b.name));
  return { data: sorted, error: null };
}

export async function createUnit(unit) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: null, error: authError };

  const name = String(unit?.name || "").trim();
  if (!name) return { data: null, error: { message: "Unit name is required." } };

  if (supabase) {
    return supabase.rpc("admin_create_unit", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_name: name,
      p_code: String(unit?.code || "").trim(),
      p_description: String(unit?.description || "").trim()
    });
  }

  const exists = demoState.units.some((u) => u.name.toLowerCase() === name.toLowerCase());
  if (exists) return { data: null, error: { message: "A unit with that name already exists." } };

  const created = {
    id: `demo-unit-${Date.now()}`,
    name,
    code: String(unit?.code || "").trim(),
    description: String(unit?.description || "").trim(),
    created_at: new Date().toISOString()
  };
  demoState.units.push(created);
  return { data: [created], error: null };
}

export async function removeUnit(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_unit", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  demoState.units = demoState.units.filter((u) => u.id !== id);
  demoState.materials = demoState.materials.map((m) =>
    m.unit_id === id ? { ...m, unit_id: null } : m
  );
  return { error: null };
}

export async function updateUnit(id, unit) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  const name = String(unit?.name || "").trim();
  if (!id || !name) return { error: { message: "Unit name is required." } };

  if (supabase) {
    return supabase.rpc("admin_update_unit", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id,
      p_name: name,
      p_code: String(unit?.code || "").trim(),
      p_description: String(unit?.description || "").trim()
    });
  }

  demoState.units = demoState.units.map((u) =>
    u.id === id
      ? {
          ...u,
          name,
          code: String(unit?.code || "").trim(),
          description: String(unit?.description || "").trim()
        }
      : u
  );
  demoState.materials = demoState.materials.map((m) =>
    m.unit_id === id ? { ...m, unit: name } : m
  );
  return { error: null };
}

export async function listMaterials() {
  if (supabase) {
    return withOfflineFallback("materials", () => supabase.rpc("portal_list_materials"));
  }
  return { data: [...demoState.materials], error: null };
}

export async function uploadMaterialItem(meta, file) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  const unitId = meta.unit_id || null;
  const unitName = String(meta.unit || "").trim();
  const preparedFile = await compressImageFile(file);

  if (supabase) {
    const safeName = preparedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from("materials").upload(path, preparedFile);
    if (uploadError) return { error: uploadError };

    const { error } = await supabase.rpc("admin_create_material", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_title: meta.title.trim(),
      p_unit: unitName,
      p_description: meta.description.trim(),
      p_file_path: path,
      p_file_name: preparedFile.name,
      p_unit_id: unitId
    });
    if (error) {
      await supabase.storage.from("materials").remove([path]);
      return { error };
    }
    sendAdminPushBroadcast(admin, {
      title: `New material uploaded: ${meta.title.trim()}`,
      body: `[${unitName || "General"}] ${preparedFile.name} — tap to open Materials`,
      to: "/materials",
      tag: "dsa-material-new"
    });
    return { error: null };
  }

  const blobUrl = URL.createObjectURL(preparedFile);
  demoState.materials.unshift({
    id: `demo-mat-${Date.now()}`,
    title: meta.title.trim(),
    unit: unitName,
    unit_id: unitId,
    description: meta.description.trim(),
    file_path: blobUrl,
    file_name: preparedFile.name,
    created_at: new Date().toISOString(),
    blobUrl
  });
  return { error: null };
}

export async function updateMaterialItem(existingItem, meta, newFile = null) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  if (!existingItem?.id) return { error: { message: "Missing material ID." } };

  const unitId = meta.unit_id || null;
  const unitName = String(meta.unit || "").trim();
  const preparedFile = newFile ? await compressImageFile(newFile) : null;

  if (supabase) {
    let nextPath = null;
    let nextName = null;
    if (preparedFile) {
      const safeName = preparedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      nextPath = `${crypto.randomUUID()}-${safeName}`;
      nextName = preparedFile.name;
      const { error: uploadError } = await supabase.storage.from("materials").upload(nextPath, preparedFile);
      if (uploadError) return { error: uploadError };
    }

    const { error } = await supabase.rpc("admin_update_material", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: existingItem.id,
      p_title: meta.title.trim(),
      p_unit: unitName,
      p_description: (meta.description || "").trim(),
      p_file_path: nextPath,
      p_file_name: nextName,
      p_unit_id: unitId
    });

    if (error) {
      if (nextPath) await supabase.storage.from("materials").remove([nextPath]);
      return { error };
    }

    if (nextPath && existingItem.file_path && existingItem.file_path !== nextPath) {
      await supabase.storage.from("materials").remove([existingItem.file_path]);
    }
    return { error: null };
  }

  const nextBlob = preparedFile ? URL.createObjectURL(preparedFile) : null;
  demoState.materials = demoState.materials.map((m) =>
    m.id === existingItem.id
      ? {
          ...m,
          title: meta.title.trim(),
          unit: unitName,
          unit_id: unitId,
          description: (meta.description || "").trim(),
          file_path: nextBlob || m.file_path,
          file_name: preparedFile ? preparedFile.name : m.file_name,
          blobUrl: nextBlob || m.blobUrl
        }
      : m
  );
  return { error: null };
}

export async function removeMaterialItem(item) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    const { error } = await supabase.rpc("admin_delete_material", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: item.id
    });
    if (error) return { error };
    await supabase.storage.from("materials").remove([item.file_path]);
    return { error: null };
  }
  demoState.materials = demoState.materials.filter((m) => m.id !== item.id);
  return { error: null };
}

export async function recordMaterialDownload(item, profile) {
  if (profile?.admission_number) {
    recordStudentExperienceEvent(
      profile.admission_number,
      "material_download",
      item?.file_name || item?.title || "",
      item?.unit || ""
    );
  }
  if (supabase) {
    if (!profile?.admission_number) return;
    try {
      const payload = {
        email: profile.email || "",
        first_name: profile.first_name || "",
        admission_number: profile.admission_number,
        role: profile.role || "student",
        event_type: "material_download",
        details: item.file_name || item.title
      };
      const { error } = await supabase.from("usage_logs").insert(payload);
      if (error) {
        await supabase.from("usage_logs").insert({
          email: profile.email || "",
          admission_number: profile.admission_number,
          role: profile.role || "student",
          event_type: "material_download",
          details: item.file_name || item.title
        });
      }
    } catch {
      // Ignore usage-log failures during file download.
    }
    return;
  }
  if (profile?.admission_number) {
    pushDemoUsage(
      profile.email || "",
      profile.admission_number,
      profile.role || "student",
      "material_download",
      item.file_name || item.title,
      profile.first_name || ""
    );
  }
}

export async function getMaterialPreviewUrl(item) {
  if (!item?.file_path) {
    return { url: null, isDemoText: false, isObjectUrl: false, demoText: "", error: { message: "No file attached." } };
  }
  const activeAdm = activePortalSession?.profile?.admission_number;
  if (activeAdm) {
    recordStudentExperienceEvent(
      activeAdm,
      "material_preview",
      item?.file_name || item?.title || "",
      item?.unit || ""
    );
  }
  if (supabase) {
    if (!isDeviceOffline()) {
      try {
        const { data, error } = await supabase.storage
          .from("materials")
          .createSignedUrl(item.file_path, 300);
        if (!error && data?.signedUrl) {
          cacheOfflineDocument(item, data.signedUrl);
          return { url: data.signedUrl, isDemoText: false, isObjectUrl: false, demoText: "", error: null };
        }
      } catch {
        // Fall through to offline document cache.
      }
    }
    const cached = await readOfflineCachedDocument(item);
    if (cached?.url) {
      markOfflineFallbackUsed();
      return { url: cached.url, isDemoText: false, isObjectUrl: true, demoText: "", error: null };
    }
    return {
      url: null,
      isDemoText: false,
      isObjectUrl: false,
      demoText: "",
      error: {
        message: isDeviceOffline()
          ? "Offline: open or download this file once while connected so it stays saved offline."
          : "Unable to load preview."
      }
    };
  }

  if (item.blobUrl || String(item.file_path).startsWith("blob:")) {
    return {
      url: item.blobUrl || item.file_path,
      isDemoText: false,
      isObjectUrl: false,
      demoText: "",
      error: null
    };
  }

  const demoText = item.demoContent || `${item.title || item.file_name || "Document"}\n`;
  const url = URL.createObjectURL(new Blob([demoText], { type: "text/plain;charset=utf-8" }));
  return { url, isDemoText: true, isObjectUrl: true, demoText, error: null };
}

export async function downloadMaterialItem(item, profile = null) {
  if (supabase) {
    if (!isDeviceOffline()) {
      try {
        const { data, error } = await supabase.storage
          .from("materials")
          .createSignedUrl(item.file_path, 60, { download: item.file_name || true });
        if (!error && data?.signedUrl) {
          // Cache a clean preview/offline copy alongside the download.
          supabase.storage
            .from("materials")
            .createSignedUrl(item.file_path, 120)
            .then(({ data: viewSigned }) => {
              if (viewSigned?.signedUrl) cacheOfflineDocument(item, viewSigned.signedUrl);
            })
            .catch(() => {});
          await recordMaterialDownload(item, profile);
          const a = document.createElement("a");
          a.href = data.signedUrl;
          a.download = item.file_name || "learning-material";
          a.target = "_blank";
          a.rel = "noreferrer";
          a.click();
          notifyMaterialDownloaded(item);
          return { error: null };
        }
      } catch {
        // Fall through to offline cached copy below.
      }
    }

    const cached = await readOfflineCachedDocument(item);
    if (cached?.url) {
      const a = document.createElement("a");
      a.href = cached.url;
      a.download = item.file_name || "learning-material";
      a.click();
      setTimeout(() => URL.revokeObjectURL(cached.url), 4000);
      notifyMaterialDownloaded(item);
      return { error: null };
    }
    return {
      error: {
        message: "You are offline and this file hasn't been saved offline yet. Open or download it once on Wi-Fi or data first."
      }
    };
  }

  await recordMaterialDownload(item, profile);
  const href =
    item.blobUrl ||
    URL.createObjectURL(
      new Blob([item.demoContent || `${item.title}\n`], { type: "text/plain;charset=utf-8" })
    );
  const a = document.createElement("a");
  a.href = href;
  a.download = item.file_name || "learning-material.txt";
  a.click();
  notifyMaterialDownloaded(item);
  return { error: null };
}

export async function downloadUnitMaterialsBundle(
  unitName,
  items = [],
  profile = null,
  onProgress = null
) {
  if (!Array.isArray(items) || items.length === 0) {
    return { error: { message: "No materials available in this unit to download." } };
  }

  const encoder = new TextEncoder();
  const zipEntries = [];
  const failedFiles = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (onProgress) onProgress({ completed: i, total: items.length });

    try {
      let bytes = null;
      if (supabase && item.file_path && !String(item.file_path).startsWith("demo/")) {
        const { data, error } = await supabase.storage
          .from("materials")
          .createSignedUrl(item.file_path, 120);
        if (error || !data?.signedUrl) {
          throw new Error(error?.message || "Could not sign file URL");
        }
        const res = await fetch(data.signedUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        bytes = new Uint8Array(await res.arrayBuffer());
      } else if (item.blobUrl || String(item.file_path || "").startsWith("blob:")) {
        const res = await fetch(item.blobUrl || item.file_path);
        bytes = new Uint8Array(await res.arrayBuffer());
      } else {
        const demoText = item.demoContent || `${item.title || item.file_name || "Material"}\n`;
        bytes = encoder.encode(demoText);
      }
      zipEntries.push({
        name: item.file_name || `${item.title || `material-${i + 1}`}.txt`,
        data: bytes
      });
    } catch {
      failedFiles.push(item.file_name || item.title || `File ${i + 1}`);
    }
  }

  if (onProgress) onProgress({ completed: items.length, total: items.length });

  if (zipEntries.length === 0) {
    return {
      error: {
        message: "Could not bundle the unit materials for download. Try downloading individual files."
      }
    };
  }

  const cleanSlug =
    String(unitName || "unit")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "unit";
  const zipName = `${cleanSlug}-materials.zip`;
  const zipBlob = createZipBlob(zipEntries);
  const zipUrl = URL.createObjectURL(zipBlob);
  const a = document.createElement("a");
  a.href = zipUrl;
  a.download = zipName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(zipUrl), 4000);

  await recordMaterialDownload(
    {
      title: `${unitName || "Unit"} (${zipEntries.length} files)`,
      file_name: zipName
    },
    profile
  );
  notifyMaterialDownloaded({
    id: `unit-${cleanSlug}`,
    title: `${unitName || "Unit"} (${zipEntries.length} files)`,
    unit: unitName || "Course Unit",
    file_name: zipName
  });

  return {
    error: null,
    count: zipEntries.length,
    failedCount: failedFiles.length
  };
}

export async function listAnnouncements({ limit = null } = {}) {
  if (supabase) {
    const res = await withOfflineFallback("announcements", () =>
      supabase.rpc("portal_list_announcements")
    );
    if (res.error) return { data: null, error: res.error };
    const rows = res.data || [];
    return { data: limit ? rows.slice(0, limit) : rows, error: null, offline: Boolean(res.offline) };
  }
  const data = limit ? demoState.announcements.slice(0, limit) : [...demoState.announcements];
  return { data, error: null };
}

export async function listAssignments({ limit = null } = {}) {
  if (supabase) {
    const res = await withOfflineFallback("assignments", async () => {
      const { data, error } = await supabase.rpc("portal_list_assignments");
      if (error) return { data: null, error };
      const rows = data || [];
      const enriched = await Promise.all(
        rows.map(async (item) => {
          if (!item.file_path) return item;
          const { data: signed } = await supabase.storage
            .from("materials")
            .createSignedUrl(item.file_path, 3600);
          return { ...item, signed_url: signed?.signedUrl || null };
        })
      );
      return { data: enriched, error: null };
    });
    if (res.error) return { data: null, error: res.error };
    const rows = res.data || [];
    return { data: limit ? rows.slice(0, limit) : rows, error: null, offline: Boolean(res.offline) };
  }
  let rows = [...demoState.assignments].sort((a, b) =>
    `${a.due_date}${a.due_time || ""}`.localeCompare(`${b.due_date}${b.due_time || ""}`)
  );
  if (limit) rows = rows.slice(0, limit);
  return { data: rows, error: null };
}

export async function createAssignment(meta, file = null) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  const preparedFile = file ? await compressImageFile(file) : null;

  if (supabase) {
    let path = null;
    let fileName = null;
    if (preparedFile) {
      const safeName = preparedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      path = `assignments/${crypto.randomUUID()}-${safeName}`;
      fileName = preparedFile.name;
      const { error: uploadError } = await supabase.storage.from("materials").upload(path, preparedFile);
      if (uploadError) return { error: uploadError };
    }

    const { error } = await supabase.rpc("admin_create_assignment", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_title: meta.title.trim(),
      p_unit: (meta.unit || "").trim(),
      p_lecturer: (meta.lecturer || "").trim(),
      p_due_date: meta.due_date,
      p_due_time: meta.due_time || null,
      p_instructions: (meta.instructions || "").trim(),
      p_file_path: path,
      p_file_name: fileName
    });
    if (error && path) {
      await supabase.storage.from("materials").remove([path]);
    }
    if (!error) {
      sendAdminPushBroadcast(admin, {
        title: `New assignment posted: ${meta.title.trim()}`,
        body: `${(meta.unit || "").trim() ? `${meta.unit.trim()} · ` : ""}Due ${meta.due_date}${meta.due_time ? ` at ${meta.due_time}` : ""}`,
        to: "/assignments",
        tag: "dsa-assignment-new"
      });
    }
    return { error };
  }

  const blobUrl = preparedFile ? URL.createObjectURL(preparedFile) : null;
  demoState.assignments.unshift({
    id: `demo-asg-${Date.now()}`,
    title: meta.title.trim(),
    unit: (meta.unit || "").trim(),
    lecturer: (meta.lecturer || "").trim(),
    due_date: meta.due_date,
    due_time: meta.due_time || null,
    instructions: (meta.instructions || "").trim(),
    file_path: blobUrl,
    file_name: preparedFile ? preparedFile.name : null,
    signed_url: blobUrl,
    created_at: new Date().toISOString()
  });
  return { error: null };
}

export async function removeAssignment(item) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    const { error } = await supabase.rpc("admin_delete_assignment", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: item.id
    });
    if (error) return { error };
    if (item.file_path) {
      await supabase.storage.from("materials").remove([item.file_path]);
    }
    return { error: null };
  }
  demoState.assignments = demoState.assignments.filter((a) => a.id !== item.id);
  return { error: null };
}

export async function updateAssignment(existingItem, meta, newFile = null) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  if (!existingItem?.id) return { error: { message: "Missing assignment ID." } };
  const preparedFile = newFile ? await compressImageFile(newFile) : null;

  if (supabase) {
    let nextPath = null;
    let nextName = null;
    if (preparedFile) {
      const safeName = preparedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      nextPath = `assignments/${crypto.randomUUID()}-${safeName}`;
      nextName = preparedFile.name;
      const { error: uploadError } = await supabase.storage.from("materials").upload(nextPath, preparedFile);
      if (uploadError) return { error: uploadError };
    }

    const { error } = await supabase.rpc("admin_update_assignment", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: existingItem.id,
      p_title: meta.title.trim(),
      p_unit: (meta.unit || "").trim(),
      p_lecturer: (meta.lecturer || "").trim(),
      p_due_date: meta.due_date,
      p_due_time: meta.due_time || null,
      p_instructions: (meta.instructions || "").trim(),
      p_file_path: nextPath,
      p_file_name: nextName
    });
    if (error) {
      if (nextPath) await supabase.storage.from("materials").remove([nextPath]);
      return { error };
    }
    if (nextPath && existingItem.file_path && existingItem.file_path !== nextPath) {
      await supabase.storage.from("materials").remove([existingItem.file_path]);
    }
    return { error: null };
  }

  const nextBlob = preparedFile ? URL.createObjectURL(preparedFile) : null;
  demoState.assignments = demoState.assignments.map((a) =>
    a.id === existingItem.id
      ? {
          ...a,
          title: meta.title.trim(),
          unit: (meta.unit || "").trim(),
          lecturer: (meta.lecturer || "").trim(),
          due_date: meta.due_date,
          due_time: meta.due_time || null,
          instructions: (meta.instructions || "").trim(),
          file_path: nextBlob || a.file_path,
          file_name: preparedFile ? preparedFile.name : a.file_name,
          signed_url: nextBlob || a.signed_url
        }
      : a
  );
  return { error: null };
}

export async function downloadAssignmentFile(item, profile = null) {
  if (!item?.file_path) return { error: null };
  return downloadMaterialItem(item, profile);
}

export async function createAnnouncement(notice) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    const res = await supabase.rpc("admin_create_announcement", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_title: notice.title.trim(),
      p_body: notice.body.trim()
    });
    if (!res.error) {
      sendAdminPushBroadcast(admin, {
        title: `Notice: ${notice.title.trim()}`,
        body: notice.body.trim().slice(0, 140),
        to: "/announcements",
        tag: "dsa-notice-new"
      });
    }
    return res;
  }
  demoState.announcements.unshift({
    id: `demo-ann-${Date.now()}`,
    title: notice.title.trim(),
    body: notice.body.trim(),
    created_at: new Date().toISOString()
  });
  return { error: null };
}

export async function removeAnnouncement(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_announcement", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  demoState.announcements = demoState.announcements.filter((a) => a.id !== id);
  return { error: null };
}

export async function updateAnnouncement(id, notice) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  if (!id) return { error: { message: "Missing announcement ID." } };

  if (supabase) {
    return supabase.rpc("admin_update_announcement", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id,
      p_title: notice.title.trim(),
      p_body: notice.body.trim()
    });
  }
  demoState.announcements = demoState.announcements.map((a) =>
    a.id === id
      ? {
          ...a,
          title: notice.title.trim(),
          body: notice.body.trim()
        }
      : a
  );
  return { error: null };
}

export async function listExamAnnouncements({ limit = null } = {}) {
  if (supabase) {
    const res = await withOfflineFallback("exam_announcements", () =>
      supabase.rpc("portal_list_exam_announcements")
    );
    if (res.error) return { data: null, error: res.error };
    const rows = res.data || [];
    return { data: limit ? rows.slice(0, limit) : rows, error: null, offline: Boolean(res.offline) };
  }
  const rows = [...(demoState.exam_announcements || [])].sort((a, b) =>
    `${a.exam_date}${a.start_time || ""}`.localeCompare(`${b.exam_date}${b.start_time || ""}`)
  );
  return { data: limit ? rows.slice(0, limit) : rows, error: null };
}

export async function createExamAnnouncement(entry) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  const cleanType = String(entry.exam_type || "CAT").toUpperCase() === "EXAM" ? "EXAM" : "CAT";
  if (supabase) {
    const res = await supabase.rpc("admin_create_exam_announcement", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_exam_type: cleanType,
      p_unit: (entry.unit || "").trim(),
      p_title: entry.title.trim(),
      p_exam_date: entry.exam_date,
      p_start_time: entry.start_time,
      p_venue: (entry.venue || "").trim(),
      p_notes: (entry.notes || "").trim()
    });
    if (!res.error) {
      sendAdminPushBroadcast(admin, {
        title: `New ${cleanType} announcement: ${entry.title.trim()}`,
        body: `${(entry.unit || "").trim() ? `${entry.unit.trim()} · ` : ""}${entry.exam_date} at ${String(entry.start_time || "").slice(0, 5)} · ${entry.venue?.trim() || "Venue TBA"}`,
        to: "/exams",
        tag: "dsa-exam-new"
      });
    }
    return res;
  }

  demoState.exam_announcements.unshift({
    id: `demo-exam-${Date.now()}`,
    exam_type: cleanType,
    unit: (entry.unit || "").trim(),
    title: entry.title.trim(),
    exam_date: entry.exam_date,
    start_time: entry.start_time,
    venue: (entry.venue || "").trim(),
    notes: (entry.notes || "").trim(),
    created_at: new Date().toISOString()
  });
  return { error: null };
}

export async function removeExamAnnouncement(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_exam_announcement", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  demoState.exam_announcements = (demoState.exam_announcements || []).filter((e) => e.id !== id);
  return { error: null };
}

export async function updateExamAnnouncement(id, entry) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  if (!id) return { error: { message: "Missing exam announcement ID." } };

  const cleanType = String(entry.exam_type || "CAT").toUpperCase() === "EXAM" ? "EXAM" : "CAT";
  if (supabase) {
    return supabase.rpc("admin_update_exam_announcement", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id,
      p_exam_type: cleanType,
      p_unit: (entry.unit || "").trim(),
      p_title: entry.title.trim(),
      p_exam_date: entry.exam_date,
      p_start_time: entry.start_time,
      p_venue: (entry.venue || "").trim(),
      p_notes: (entry.notes || "").trim()
    });
  }
  demoState.exam_announcements = (demoState.exam_announcements || []).map((ex) =>
    ex.id === id
      ? {
          ...ex,
          exam_type: cleanType,
          unit: (entry.unit || "").trim(),
          title: entry.title.trim(),
          exam_date: entry.exam_date,
          start_time: entry.start_time,
          venue: (entry.venue || "").trim(),
          notes: (entry.notes || "").trim()
        }
      : ex
  );
  return { error: null };
}

export async function listApprovedStudents() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: [], error: authError };

  if (supabase) {
    return supabase.rpc("admin_list_approved_students", {
      p_email: admin.email,
      p_admission: admin.admission_number
    });
  }
  return { data: [...demoState.approved_students], error: null };
}

export async function insertApprovedStudents(entries) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_insert_approved_students", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_entries: entries
    });
  }
  for (const entry of entries) {
    const entryEmail = normalizeEmail(entry.email);
    const entryAdm = normalizeAdmissionNumber(entry.admission_number);
    const dup = demoState.approved_students.some(
      (s) =>
        (entryEmail && normalizeEmail(s.email) === entryEmail) ||
        normalizeAdmissionNumber(s.admission_number) === entryAdm
    );
    if (dup) {
      return { error: { message: `Duplicate email or admission number: ${entry.admission_number}` } };
    }
  }
  entries.forEach((entry, idx) => {
    demoState.approved_students.push({
      id: `demo-stu-${Date.now()}-${idx}`,
      email: entry.email || "",
      full_name: (entry.full_name || "").trim(),
      admission_number: normalizeAdmissionNumber(entry.admission_number),
      role: isAdminIdentity(entry.email, entry.admission_number) ? "admin" : "student"
    });
  });
  return { error: null };
}

export async function deleteApprovedStudent(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_approved_student", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  const target = demoState.approved_students.find((s) => s.id === id);
  if (target && isAdminIdentity(target.email, target.admission_number)) {
    return { error: { message: "The designated portal admin cannot be removed." } };
  }
  demoState.approved_students = demoState.approved_students.filter((s) => s.id !== id);
  return { error: null };
}

export async function listUsageLogs() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: [], error: authError };

  if (supabase) {
    return supabase.rpc("admin_list_usage_logs", {
      p_email: admin.email,
      p_admission: admin.admission_number
    });
  }
  return { data: [...demoState.usage_logs], error: null };
}

export async function clearUsageLogs(ids = []) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    const { error } = await supabase.rpc("admin_clear_usage_logs", {
      p_email: admin.email,
      p_admission: admin.admission_number
    });
    if (!error) return { error: null };

    // Fallback when Postgres safe-update blocks DELETE without a WHERE clause.
    let targetIds = Array.isArray(ids) && ids.length > 0 ? ids : [];
    if (targetIds.length === 0) {
      const { data: rows } = await supabase.rpc("admin_list_usage_logs", {
        p_email: admin.email,
        p_admission: admin.admission_number
      });
      targetIds = (rows || []).map((r) => r.id).filter(Boolean);
    }
    if (targetIds.length === 0) {
      return { error };
    }

    const chunkSize = 25;
    for (let i = 0; i < targetIds.length; i += chunkSize) {
      const batch = targetIds.slice(i, i + chunkSize);
      const results = await Promise.all(
        batch.map((id) =>
          supabase.rpc("admin_delete_usage_log", {
            p_email: admin.email,
            p_admission: admin.admission_number,
            p_id: id
          })
        )
      );
      const failed = results.find((r) => r.error);
      if (failed) return { error: failed.error };
    }
    return { error: null };
  }
  demoState.usage_logs = [];
  return { error: null };
}

export async function deleteUsageLog(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_usage_log", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  demoState.usage_logs = demoState.usage_logs.filter((u) => u.id !== id);
  return { error: null };
}

const MY_REVIEWS_CACHE_KEY = "dsa_local_my_reviews_v1";

function readLocalMyReviews(admission) {
  if (typeof window === "undefined" || !admission) return [];
  try {
    const raw = window.localStorage?.getItem(MY_REVIEWS_CACHE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list)
      ? list.filter((r) => normalizeAdmissionNumber(r.admission_number) === admission)
      : [];
  } catch {
    return [];
  }
}

function saveLocalMyReview(review) {
  if (typeof window === "undefined" || !review) return;
  try {
    const raw = window.localStorage?.getItem(MY_REVIEWS_CACHE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [review, ...(Array.isArray(list) ? list : [])].slice(0, 60);
    window.localStorage?.setItem(MY_REVIEWS_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors.
  }
}

export async function submitStudentReview({ category, subject, message }, profile) {
  const admission = normalizeAdmissionNumber(profile?.admission_number);
  if (!isValidDataScienceAdmission(admission)) {
    return { error: { message: "Sign in with a valid admission number first." } };
  }
  if (!String(subject || "").trim() || !String(message || "").trim()) {
    return { error: { message: "Subject and message are required." } };
  }

  const cleanCategory = (category || "Review").trim();
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();

  if (supabase) {
    const res = await supabase.rpc("submit_student_review", {
      p_admission: admission,
      p_category: cleanCategory,
      p_subject: cleanSubject,
      p_message: cleanMessage
    });
    if (!res.error) {
      saveLocalMyReview({
        id: `local-rev-${Date.now()}`,
        admission_number: admission,
        category: cleanCategory,
        subject: cleanSubject,
        message: cleanMessage,
        status: "new",
        created_at: new Date().toISOString()
      });
    }
    return res;
  }

  demoState.student_reviews.unshift({
    id: `demo-rev-${Date.now()}`,
    admission_number: admission,
    category: cleanCategory,
    subject: cleanSubject,
    message: cleanMessage,
    status: "new",
    created_at: new Date().toISOString()
  });
  return { error: null };
}

export async function listMyReviews(admissionNumber) {
  const admission = normalizeAdmissionNumber(admissionNumber);
  if (!isValidDataScienceAdmission(admission)) {
    return { data: [], error: null };
  }

  if (supabase) {
    const res = await withOfflineFallback(`my_reviews_${admission}`, async () => {
      const { data, error } = await supabase.rpc("portal_list_my_reviews", {
        p_admission: admission
      });
      if (error) return { data: null, error };
      return { data: data || [], error: null };
    });

    if (!res.error && Array.isArray(res.data)) {
      return res;
    }

    // Fallback when portal_list_my_reviews SQL hasn't been executed yet.
    const localRows = readLocalMyReviews(admission);
    return { data: localRows, error: null, localFallback: true };
  }

  const rows = demoState.student_reviews.filter(
    (r) => normalizeAdmissionNumber(r.admission_number) === admission
  );
  return { data: rows, error: null };
}

export async function listStudentReviews() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: [], error: authError };

  if (supabase) {
    return supabase.rpc("admin_list_reviews", {
      p_email: admin.email,
      p_admission: admin.admission_number
    });
  }
  return { data: [...demoState.student_reviews], error: null };
}

export async function markStudentReviewStatus(id, status) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_mark_review_status", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id,
      p_status: status
    });
  }
  demoState.student_reviews = demoState.student_reviews.map((r) =>
    r.id === id ? { ...r, status } : r
  );
  return { error: null };
}

export async function deleteStudentReview(id) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };

  if (supabase) {
    return supabase.rpc("admin_delete_review", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: id
    });
  }
  demoState.student_reviews = demoState.student_reviews.filter((r) => r.id !== id);
  return { error: null };
}

function detectTimelineMediaType(file) {
  if (!file) return "none";
  const mime = String(file.type || "").toLowerCase();
  const name = String(file.name || "").toLowerCase();
  if (mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name)) return "image";
  if (mime.startsWith("video/") || /\.(mp4|webm|mov|m4v|ogg)$/i.test(name)) return "video";
  if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|opus)$/i.test(name)) return "audio";
  if (/\.(pdf|docx?|pptx?|xlsx?|csv|txt|md|json|ipynb|py|sql|r|zip)$/i.test(name)) return "document";
  return "other";
}

function normalizeHttpLink(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { url: null, error: null };
  const candidate = /^[a-z]+:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { url: null, error: { message: "Links must use http:// or https://." } };
    }
    return { url: parsed.href, error: null };
  } catch {
    return { url: null, error: { message: "Enter a valid link URL (e.g. https://example.com)." } };
  }
}

export async function listTimelinePosts({ limit = null } = {}) {
  if (supabase) {
    const res = await withOfflineFallback("timeline_posts", async () => {
      const { data, error } = await supabase.rpc("portal_list_timeline_posts");
      if (error) return { data: null, error };
      const rows = data || [];
      const enriched = await Promise.all(
        rows.map(async (item) => {
          if (!item.media_path) return item;
          const { data: signed } = await supabase.storage
            .from("materials")
            .createSignedUrl(item.media_path, 3600);
          return { ...item, signed_url: signed?.signedUrl || null };
        })
      );
      return { data: enriched, error: null };
    });
    if (res.error) return { data: null, error: res.error };
    const rows = res.data || [];
    return { data: limit ? rows.slice(0, limit) : rows, error: null, offline: Boolean(res.offline) };
  }
  const rows = [...(demoState.timeline_posts || [])];
  return { data: limit ? rows.slice(0, limit) : rows, error: null };
}

export async function createTimelinePost({ body = "", link_url = "" }, mediaFile = null, profile = null) {
  const cleanAdmission = normalizeAdmissionNumber(profile?.admission_number);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return { error: { message: "Sign in with a valid admission number first." } };
  }
  const cleanFirstName = normalizeFirstName(profile?.first_name);
  const cleanBody = String(body || "").trim();
  const { url: cleanLink, error: linkErr } = normalizeHttpLink(link_url);
  if (linkErr) return { error: linkErr };

  if (!cleanBody && !cleanLink && !mediaFile) {
    return { error: { message: "Write text, paste a link, or attach a photo/media file first." } };
  }

  const preparedMedia =
    mediaFile && detectTimelineMediaType(mediaFile) === "image"
      ? await compressImageFile(mediaFile, { maxWidth: 1400, maxHeight: 1400, quality: 0.82 })
      : mediaFile;
  const mediaType = detectTimelineMediaType(preparedMedia);

  if (supabase) {
    let mediaPath = null;
    let mediaName = null;
    if (preparedMedia) {
      const safeName = preparedMedia.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      mediaPath = `timeline/${crypto.randomUUID()}-${safeName}`;
      mediaName = preparedMedia.name;
      const { error: uploadError } = await supabase.storage
        .from("materials")
        .upload(mediaPath, preparedMedia);
      if (uploadError) return { error: uploadError };
    }

    const { error } = await supabase.rpc("create_timeline_post", {
      p_admission: cleanAdmission,
      p_first_name: cleanFirstName,
      p_body: cleanBody,
      p_link_url: cleanLink,
      p_media_path: mediaPath,
      p_media_name: mediaName,
      p_media_type: mediaType
    });
    if (error && mediaPath) {
      await supabase.storage.from("materials").remove([mediaPath]);
    }
    if (!error) {
      try {
        supabase.functions.invoke("send-push", {
          body: {
            action: "timeline-notify",
            admission_number: cleanAdmission
          }
        }).catch(() => {});
      } catch {
        // Optional when Edge Function is unreachable.
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
      }
    }
    return { error };
  }

  const blobUrl = preparedMedia ? URL.createObjectURL(preparedMedia) : null;
  demoState.timeline_posts.unshift({
    id: `demo-tl-${Date.now()}`,
    author_name: cleanFirstName,
    author_admission: cleanAdmission,
    body: cleanBody,
    link_url: cleanLink,
    media_path: blobUrl,
    media_name: preparedMedia ? preparedMedia.name : null,
    media_type: mediaType,
    signed_url: blobUrl,
    blobUrl,
    created_at: new Date().toISOString()
  });
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
  }
  return { error: null };
}

export async function removeTimelinePost(post) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  if (!post?.id) return { error: { message: "Missing timeline post ID." } };

  if (supabase) {
    const { error } = await supabase.rpc("admin_delete_timeline_post", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_id: post.id
    });
    if (error) return { error };
    if (post.media_path) {
      await supabase.storage.from("materials").remove([post.media_path]);
    }
    return { error: null };
  }
  demoState.timeline_posts = (demoState.timeline_posts || []).filter((p) => p.id !== post.id);
  return { error: null };
}

const FESTIVE_SETTINGS_KEY = "dsa_portal_festive_settings_v1";
const FESTIVE_SETTING_DB_KEY = "festive_holiday";
const festiveListeners = new Set();

function normalizeFestiveSettings(raw) {
  return {
    enabled: raw?.enabled !== undefined ? Boolean(raw.enabled) : DEFAULT_FESTIVE_SETTINGS.enabled,
    holidayKey: String(raw?.holidayKey || DEFAULT_FESTIVE_SETTINGS.holidayKey),
    popupsEnabled:
      raw?.popupsEnabled !== undefined
        ? Boolean(raw.popupsEnabled)
        : DEFAULT_FESTIVE_SETTINGS.popupsEnabled
  };
}

function readCachedFestiveSettings() {
  if (typeof window === "undefined") return { ...DEFAULT_FESTIVE_SETTINGS };
  try {
    const raw = window.localStorage?.getItem(FESTIVE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_FESTIVE_SETTINGS };
    return normalizeFestiveSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_FESTIVE_SETTINGS };
  }
}

function writeCachedFestiveSettings(settings) {
  const clean = normalizeFestiveSettings(settings);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(FESTIVE_SETTINGS_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage errors.
    }
  }
  festiveListeners.forEach((fn) => fn(clean));
  return clean;
}

export function getCachedFestiveSettings() {
  return readCachedFestiveSettings();
}

export function subscribeFestiveSettings(listener) {
  festiveListeners.add(listener);
  listener(readCachedFestiveSettings());
  return () => festiveListeners.delete(listener);
}

export async function fetchFestiveSettings() {
  if (supabase) {
    try {
      const { data, error } = await supabase.rpc("portal_get_setting", {
        p_key: FESTIVE_SETTING_DB_KEY
      });
      if (!error && data && typeof data === "object") {
        const clean = writeCachedFestiveSettings(data);
        return { data: clean, error: null };
      }
    } catch {
      // Fall back cleanly to cached local settings if SQL migration isn't run yet.
    }
  }
  return { data: readCachedFestiveSettings(), error: null };
}

export async function updateFestiveSettings(nextSettings) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: null, error: authError };

  const clean = writeCachedFestiveSettings(nextSettings);

  if (supabase) {
    const { data, error } = await supabase.rpc("admin_set_setting", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_key: FESTIVE_SETTING_DB_KEY,
      p_value: clean
    });
    if (error) {
      const msg = String(error.message || "");
      const missingRpc =
        error.code === "PGRST202" ||
        error.code === "42883" ||
        /portal_settings|admin_set_setting/i.test(msg);
      if (missingRpc) {
        return {
          data: clean,
          localOnly: true,
          error: null
        };
      }
      return { data: clean, error };
    }
    return { data: writeCachedFestiveSettings(data || clean), error: null };
  }

  return { data: clean, error: null };
}

const DEMO_PROFILE_PHOTOS_KEY = "dsa_demo_profile_photos_v1";
const MAX_RAW_PROFILE_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB raw before 320x320 compression
const MAX_COMPRESSED_PROFILE_BYTES = 2 * 1024 * 1024; // 2 MB after compression

function readLocalProfilePhotosMap() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage?.getItem(DEMO_PROFILE_PHOTOS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalProfilePhotosMap(map) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(DEMO_PROFILE_PHOTOS_KEY, JSON.stringify(map || {}));
  } catch {
    // Ignore storage quota errors.
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

export async function getMyProfilePhoto(admissionNumber) {
  const cleanAdmission = normalizeAdmissionNumber(admissionNumber);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return { data: null, error: null };
  }

  if (supabase) {
    if (isDeviceOffline()) {
      const snap = loadOfflineSnapshot(`profile_photo_${cleanAdmission}`);
      if (snap) {
        if (snap.status === "active" && snap.photo_path) {
          const cached = await readOfflineCachedDocument({
            id: `avatar-${cleanAdmission}`,
            file_path: snap.photo_path
          });
          if (cached?.url) snap.signed_url = cached.url;
        }
        return { data: snap, error: null, offline: true };
      }
    }

    try {
      const { data, error } = await supabase.rpc("portal_get_my_profile_photo", {
        p_admission: cleanAdmission
      });
      if (!error) {
        const row = Array.isArray(data) ? data[0] || null : data || null;
        if (row?.status === "active" && row?.photo_path) {
          const { data: signed } = await supabase.storage
            .from("materials")
            .createSignedUrl(row.photo_path, 3600);
          if (signed?.signedUrl) {
            row.signed_url = signed.signedUrl;
            cacheOfflineDocument(
              { id: `avatar-${cleanAdmission}`, file_path: row.photo_path, file_name: "avatar.jpg" },
              signed.signedUrl
            );
          }
        }
        if (row) saveOfflineSnapshot(`profile_photo_${cleanAdmission}`, row);
        return { data: row, error: null };
      }
      if (isLikelyNetworkError(error)) {
        const snap = loadOfflineSnapshot(`profile_photo_${cleanAdmission}`);
        if (snap) return { data: snap, error: null, offline: true };
      }
    } catch {
      const snap = loadOfflineSnapshot(`profile_photo_${cleanAdmission}`);
      if (snap) return { data: snap, error: null, offline: true };
    }
  }

  const localMap = readLocalProfilePhotosMap();
  const entry =
    demoState.student_profile_photos.find((p) => p.admission_number === cleanAdmission) ||
    localMap[cleanAdmission] ||
    null;
  return { data: entry, error: null };
}

export async function uploadMyProfilePhoto(file, profile) {
  const cleanAdmission = normalizeAdmissionNumber(profile?.admission_number);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return { error: { message: "Sign in with a valid Data Science admission number first." } };
  }
  if (!file) {
    return { error: { message: "Choose an image file first." } };
  }
  const isImg =
    String(file.type || "").toLowerCase().startsWith("image/") || isImageFileName(file.name);
  if (!isImg) {
    return { error: { message: "Only image files (JPG, PNG, WEBP, GIF) are allowed for profile photos." } };
  }
  if (file.size > MAX_RAW_PROFILE_IMAGE_BYTES) {
    return { error: { message: "Selected image is too large (max 20 MB)." } };
  }

  // Resize & compress into a compact 320x320 square avatar (~15-40 KB) so it fits the dashboard cleanly.
  const compressedFile = await compressProfileAvatar(file, { size: 320, quality: 0.84 });
  if (compressedFile.size > MAX_COMPRESSED_PROFILE_BYTES) {
    return { error: { message: "Compressed profile photo must be 2 MB or smaller." } };
  }

  const fullName =
    String(profile?.full_name || "").trim() ||
    findSeededStudent(cleanAdmission)?.full_name ||
    String(profile?.first_name || "").trim();

  if (supabase) {
    const safeAdm = cleanAdmission.replace(/[^a-zA-Z0-9_-]/g, "_");
    const safeName = compressedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `profile-photos/${safeAdm}-${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabase.storage.from("materials").upload(path, compressedFile);
    if (uploadError) return { error: uploadError };

    const { data: oldPath, error: rpcError } = await supabase.rpc("upsert_my_profile_photo", {
      p_admission: cleanAdmission,
      p_full_name: fullName,
      p_photo_path: path
    });

    if (rpcError) {
      await supabase.storage.from("materials").remove([path]);
      const msg = String(rpcError.message || "");
      const missingRpc =
        rpcError.code === "PGRST202" ||
        rpcError.code === "42883" ||
        /student_profile_photos|upsert_my_profile_photo/i.test(msg);
      if (!missingRpc) return { error: rpcError };
    } else {
      if (oldPath && oldPath !== path) {
        await supabase.storage.from("materials").remove([oldPath]);
      }
      const { data: signed } = await supabase.storage
        .from("materials")
        .createSignedUrl(path, 3600);
      const nextRow = {
        admission_number: cleanAdmission,
        full_name: fullName,
        photo_path: path,
        signed_url: signed?.signedUrl || null,
        status: "active",
        rejection_reason: null,
        rejected_at: null,
        updated_at: new Date().toISOString()
      };
      saveOfflineSnapshot(`profile_photo_${cleanAdmission}`, nextRow);
      if (signed?.signedUrl) {
        cacheOfflineDocument(
          { id: `avatar-${cleanAdmission}`, file_path: path, file_name: compressedFile.name },
          signed.signedUrl
        );
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
      }
      return {
        data: nextRow,
        compressionInfo: { originalBytes: file.size, compressedBytes: compressedFile.size },
        error: null
      };
    }
  }

  try {
    const dataUrl = await fileToDataUrl(compressedFile);
    const nextRow = {
      admission_number: cleanAdmission,
      full_name: fullName,
      photo_path: `local/${cleanAdmission}`,
      signed_url: dataUrl,
      status: "active",
      rejection_reason: null,
      rejected_at: null,
      updated_at: new Date().toISOString()
    };
    demoState.student_profile_photos = [
      nextRow,
      ...demoState.student_profile_photos.filter((p) => p.admission_number !== cleanAdmission)
    ];
    const map = readLocalProfilePhotosMap();
    map[cleanAdmission] = nextRow;
    writeLocalProfilePhotosMap(map);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
    }
    return {
      data: nextRow,
      compressionInfo: { originalBytes: file.size, compressedBytes: compressedFile.size },
      error: null
    };
  } catch (err) {
    return { error: { message: err?.message || "Could not save profile photo." } };
  }
}

export async function listAllProfilePhotos() {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { data: [], error: authError };

  if (supabase) {
    const { data, error } = await supabase.rpc("admin_list_profile_photos", {
      p_email: admin.email,
      p_admission: admin.admission_number
    });
    if (!error) {
      const rows = data || [];
      const enriched = await Promise.all(
        rows.map(async (item) => {
          if (!item.photo_path) return item;
          const { data: signed } = await supabase.storage
            .from("materials")
            .createSignedUrl(item.photo_path, 3600);
          return { ...item, signed_url: signed?.signedUrl || null };
        })
      );
      return { data: enriched, error: null };
    }
    const msg = String(error.message || "");
    const missingRpc =
      error.code === "PGRST202" ||
      error.code === "42883" ||
      /student_profile_photos|admin_list_profile_photos/i.test(msg);
    if (!missingRpc) return { data: [], error };
  }

  const map = readLocalProfilePhotosMap();
  const merged = [...Object.values(map)];
  for (const item of demoState.student_profile_photos) {
    if (!merged.some((x) => x.admission_number === item.admission_number)) {
      merged.push(item);
    }
  }
  return {
    data: merged.filter((p) => p.status === "active" && (p.signed_url || p.photo_path)),
    error: null
  };
}

export async function rejectStudentProfilePhoto(
  photoRecord,
  reason = "Improper or irrelevant profile photo — please upload a clear personal photo."
) {
  const { admin, error: authError } = requireAdminProfile();
  if (authError) return { error: authError };
  const studentAdm = normalizeAdmissionNumber(photoRecord?.admission_number);
  if (!studentAdm) return { error: { message: "Missing student admission number." } };

  const cleanReason =
    String(reason || "").trim() ||
    "Improper or irrelevant profile photo — please upload a clear personal photo.";

  if (supabase) {
    const { data: oldPath, error } = await supabase.rpc("admin_reject_profile_photo", {
      p_email: admin.email,
      p_admission: admin.admission_number,
      p_student_admission: studentAdm,
      p_reason: cleanReason
    });
    if (!error) {
      const toRemove = oldPath || photoRecord?.photo_path;
      if (toRemove) {
        await supabase.storage.from("materials").remove([toRemove]);
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
      }
      return { error: null };
    }
    const msg = String(error.message || "");
    const missingRpc =
      error.code === "PGRST202" ||
      error.code === "42883" ||
      /student_profile_photos|admin_reject_profile_photo/i.test(msg);
    if (!missingRpc) return { error };
  }

  const rejectedRow = {
    admission_number: studentAdm,
    full_name: photoRecord?.full_name || "",
    photo_path: null,
    signed_url: null,
    status: "rejected",
    rejection_reason: cleanReason,
    rejected_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  demoState.student_profile_photos = [
    rejectedRow,
    ...demoState.student_profile_photos.filter((p) => p.admission_number !== studentAdm)
  ];
  const map = readLocalProfilePhotosMap();
  map[studentAdm] = rejectedRow;
  writeLocalProfilePhotosMap(map);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
  }
  return { error: null };
}

const LOCAL_STUDENT_ACCOUNTS_KEY = "dsa_student_accounts_v1";

function readLocalAccountsMap() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage?.getItem(LOCAL_STUDENT_ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalAccountsMap(map) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.setItem(LOCAL_STUDENT_ACCOUNTS_KEY, JSON.stringify(map || {}));
  } catch {
    // Ignore storage quota errors.
  }
}

function buildDefaultStudentAccount(admissionNumber, profile = null) {
  const cleanAdmission = normalizeAdmissionNumber(admissionNumber);
  const seeded = findSeededStudent(cleanAdmission);
  const fullName =
    String(profile?.full_name || "").trim() ||
    seeded?.full_name ||
    String(profile?.first_name || "").trim();
  const defaultEmail = isAdminAdmission(cleanAdmission)
    ? ADMIN_EMAIL
    : normalizeEmail(profile?.email || "");
  return {
    admission_number: cleanAdmission,
    full_name: fullName,
    email: defaultEmail,
    phone_number: "",
    location: "",
    year_of_study: "",
    campus_group: "BSc Data Science & Analytics",
    emergency_contact: "",
    bio: "",
    updated_at: null
  };
}

export async function getStudentAccount(admissionNumber, profile = null) {
  const cleanAdmission = normalizeAdmissionNumber(admissionNumber);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return { data: null, error: null };
  }
  const fallback = buildDefaultStudentAccount(cleanAdmission, profile);

  if (supabase) {
    if (isDeviceOffline()) {
      const snap = loadOfflineSnapshot(`student_account_${cleanAdmission}`);
      return { data: snap ? { ...fallback, ...snap } : fallback, error: null, offline: true };
    }
    try {
      const { data, error } = await supabase.rpc("portal_get_student_account", {
        p_admission: cleanAdmission
      });
      if (!error) {
        const row = Array.isArray(data) ? data[0] || null : data || null;
        if (row) {
          const merged = { ...fallback, ...row };
          saveOfflineSnapshot(`student_account_${cleanAdmission}`, merged);
          return { data: merged, error: null };
        }
        const localSaved = readLocalAccountsMap()[cleanAdmission];
        return { data: localSaved ? { ...fallback, ...localSaved } : fallback, error: null };
      }
      if (isLikelyNetworkError(error)) {
        const snap = loadOfflineSnapshot(`student_account_${cleanAdmission}`);
        return { data: snap ? { ...fallback, ...snap } : fallback, error: null, offline: true };
      }
    } catch {
      const snap = loadOfflineSnapshot(`student_account_${cleanAdmission}`);
      if (snap) return { data: { ...fallback, ...snap }, error: null, offline: true };
    }
  }

  const localMap = readLocalAccountsMap();
  const saved = localMap[cleanAdmission];
  return { data: saved ? { ...fallback, ...saved } : fallback, error: null };
}

export async function saveStudentAccount(details, profile = null) {
  const cleanAdmission = normalizeAdmissionNumber(profile?.admission_number || details?.admission_number);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return { error: { message: "Sign in with a valid Data Science admission number first." } };
  }

  const base = buildDefaultStudentAccount(cleanAdmission, profile);
  const payload = {
    admission_number: cleanAdmission,
    full_name: base.full_name,
    email: String(details?.email ?? base.email).trim(),
    phone_number: String(details?.phone_number || "").trim(),
    location: String(details?.location || "").trim(),
    year_of_study: String(details?.year_of_study || "").trim(),
    campus_group: String(details?.campus_group || "BSc Data Science & Analytics").trim(),
    emergency_contact: String(details?.emergency_contact || "").trim(),
    bio: String(details?.bio || "").trim(),
    updated_at: new Date().toISOString()
  };

  if (supabase) {
    const { data, error } = await supabase.rpc("upsert_student_account", {
      p_admission: cleanAdmission,
      p_full_name: payload.full_name,
      p_email: payload.email,
      p_phone_number: payload.phone_number,
      p_location: payload.location,
      p_year_of_study: payload.year_of_study,
      p_campus_group: payload.campus_group,
      p_emergency_contact: payload.emergency_contact,
      p_bio: payload.bio
    });

    if (!error) {
      const row = Array.isArray(data) ? data[0] || payload : data || payload;
      const merged = { ...payload, ...row };
      saveOfflineSnapshot(`student_account_${cleanAdmission}`, merged);
      const map = readLocalAccountsMap();
      map[cleanAdmission] = merged;
      writeLocalAccountsMap(map);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
      }
      return { data: merged, error: null };
    }

    const msg = String(error.message || "");
    const missingRpc =
      error.code === "PGRST202" ||
      error.code === "42883" ||
      /student_accounts|upsert_student_account/i.test(msg);
    if (!missingRpc) {
      return { data: null, error };
    }
  }

  saveOfflineSnapshot(`student_account_${cleanAdmission}`, payload);
  const map = readLocalAccountsMap();
  map[cleanAdmission] = payload;
  writeLocalAccountsMap(map);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dsa-portal-refresh"));
  }
  return { data: payload, localOnly: Boolean(supabase), error: null };
}

export async function listMyExperienceLogs(admissionNumber) {
  const cleanAdmission = normalizeAdmissionNumber(admissionNumber);
  if (!isValidDataScienceAdmission(cleanAdmission)) {
    return { data: [], error: null };
  }

  const localEvents = getStudentExperienceLog(cleanAdmission);
  let remoteEvents = [];

  if (supabase && !isDeviceOffline()) {
    try {
      const { data, error } = await supabase.rpc("portal_list_my_usage_logs", {
        p_admission: cleanAdmission
      });
      if (!error && Array.isArray(data)) {
        remoteEvents = data;
        saveOfflineSnapshot(`my_usage_logs_${cleanAdmission}`, data);
      }
    } catch {
      // Fall back cleanly when offline or before SQL migration.
    }
  } else if (supabase) {
    const cached = loadOfflineSnapshot(`my_usage_logs_${cleanAdmission}`);
    if (Array.isArray(cached)) remoteEvents = cached;
  } else {
    remoteEvents = demoState.usage_logs.filter(
      (u) => normalizeAdmissionNumber(u.admission_number) === cleanAdmission
    );
  }

  // Merge remote logs + local experience events and avoid double-counting identical events within 2 minutes
  const merged = [...localEvents];
  for (const r of remoteEvents) {
    const rTime = new Date(r.created_at).getTime();
    const dup = localEvents.some(
      (l) =>
        l.event_type === r.event_type &&
        Math.abs(new Date(l.created_at).getTime() - rTime) < 120000
    );
    if (!dup) merged.push(r);
  }

  merged.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return { data: merged, error: null };
}
