const LANG_STORAGE_KEY = "dsa_portal_language_v1";
const A11Y_STORAGE_KEY = "dsa_portal_a11y_v1";

const langListeners = new Set();
const a11yListeners = new Set();

const TRANSLATIONS = {
  en: {
    navHome: "Home",
    navTimetable: "Timetable",
    navStudyHub: "Study Hub",
    navAssignments: "Assignments",
    navExams: "CATs & Exams",
    navMaterials: "Materials",
    navTimeline: "Timeline",
    navNotices: "Notices",
    navFeedback: "Write to Admin",
    navProfile: "Profile",
    navAdmin: "Admin",
    signOut: "Sign out",
    quickAccess: "Quick access",
    recommendedTitle: "Recommended Study Resources",
    recommendedSub: "Smart suggestions matched to your upcoming exams, assignments, and units.",
    studyHubEyebrow: "LEARNING ANALYTICS & SMART PLANNER",
    studyHubTitle: "Study Hub & Academic Support",
    readAloud: "Read aloud",
    stopReading: "Stop reading",
    clashDetected: "Timetable / Exam Overlap Detected"
  },
  sw: {
    navHome: "Nyumbani",
    navTimetable: "Ratiba",
    navStudyHub: "Kituo cha Masomo",
    navAssignments: "Kazi za Darasa",
    navExams: "Mitihani & CATs",
    navMaterials: "Nyenzo",
    navTimeline: "Matukio",
    navNotices: "Matangazo",
    navFeedback: "Andikia Admin",
    navProfile: "Wasifu",
    navAdmin: "Admin",
    signOut: "Ondoka",
    quickAccess: "Njia ya haraka",
    recommendedTitle: "Nyenzo Zinazopendekezwa",
    recommendedSub: "Mapendekezo mahiri kulingana na mitihani, kazi na masomo yako yajayo.",
    studyHubEyebrow: "UCHAMBUZI WA MASOMO & MPANGILIO",
    studyHubTitle: "Kituo cha Masomo na Msaada",
    readAloud: "Soma kwa sauti",
    stopReading: "Simamisha",
    clashDetected: "Mwingiliano wa Ratiba Umegunduliwa"
  }
};

export function getLanguage() {
  if (typeof window === "undefined") return "en";
  try {
    return window.localStorage?.getItem(LANG_STORAGE_KEY) === "sw" ? "sw" : "en";
  } catch {
    return "en";
  }
}

export function setLanguage(nextLang) {
  const resolved = nextLang === "sw" ? "sw" : "en";
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(LANG_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage errors.
    }
    document.documentElement?.setAttribute("lang", resolved);
  }
  langListeners.forEach((fn) => fn(resolved));
  return resolved;
}

export function toggleLanguage() {
  return setLanguage(getLanguage() === "sw" ? "en" : "sw");
}

export function subscribeLanguage(fn) {
  langListeners.add(fn);
  fn(getLanguage());
  return () => langListeners.delete(fn);
}

export function t(key, lang = getLanguage()) {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}

function applyA11yToDom(enabled) {
  if (typeof document === "undefined") return;
  if (enabled) {
    document.documentElement.setAttribute("data-a11y", "high");
  } else {
    document.documentElement.removeAttribute("data-a11y");
  }
}

export function getAccessibleMode() {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage?.getItem(A11Y_STORAGE_KEY) === "high";
  } catch {
    return false;
  }
}

export function setAccessibleMode(enabled) {
  const next = Boolean(enabled);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(A11Y_STORAGE_KEY, next ? "high" : "normal");
    } catch {
      // Ignore storage errors.
    }
  }
  applyA11yToDom(next);
  a11yListeners.forEach((fn) => fn(next));
  return next;
}

export function toggleAccessibleMode() {
  return setAccessibleMode(!getAccessibleMode());
}

export function subscribeAccessibleMode(fn) {
  a11yListeners.add(fn);
  const current = getAccessibleMode();
  applyA11yToDom(current);
  fn(current);
  return () => a11yListeners.delete(fn);
}

export function speakText(text) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  const clean = String(text || "").trim();
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = getLanguage() === "sw" ? "sw-KE" : "en-US";
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore errors.
  }
}
