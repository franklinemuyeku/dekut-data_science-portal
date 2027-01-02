import { WEEKDAYS, getAssignmentStatus, getExamStatus, getLocalDateString } from "./validation";

const STUDY_PLAN_KEY_PREFIX = "dsa_study_plan_v1_";
const QUIZ_STATS_KEY_PREFIX = "dsa_quiz_stats_v1_";
const DISMISSED_RECS_KEY = "dsa_dismissed_recs_v1";
const BOT_FLAG_LOG_KEY = "dsa_bot_answer_flags_v1";

function toMinutes(timeStr) {
  if (!timeStr) return null;
  const [h, m] = String(timeStr).slice(0, 5).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

/**
 * 4.3 Clash Detection: flags overlapping weekly classes on the same day,
 * or overlapping CATs/Exams on the same date (within a 2-hour exam window).
 */
export function detectScheduleClashes(lessons = [], examAnnouncements = []) {
  const lessonClashes = [];
  for (const day of WEEKDAYS) {
    const daySlots = lessons
      .filter((l) => l.day_of_week === day)
      .map((l) => ({
        ...l,
        startM: toMinutes(l.start_time),
        endM: toMinutes(l.end_time)
      }))
      .filter((l) => l.startM !== null && l.endM !== null)
      .sort((a, b) => a.startM - b.startM);

    for (let i = 0; i < daySlots.length; i += 1) {
      for (let j = i + 1; j < daySlots.length; j += 1) {
        const a = daySlots[i];
        const b = daySlots[j];
        if (b.startM < a.endM) {
          lessonClashes.push({
            id: `clash-les-${a.id}-${b.id}`,
            kind: "Timetable",
            day,
            summary: `${a.title} (${String(a.start_time).slice(0, 5)}–${String(a.end_time).slice(0, 5)}) overlaps with ${b.title} (${String(b.start_time).slice(0, 5)}–${String(b.end_time).slice(0, 5)})`
          });
        }
      }
    }
  }

  const examClashes = [];
  const validExams = examAnnouncements
    .map((ex) => ({ ...ex, startM: toMinutes(ex.start_time) }))
    .filter((ex) => ex.exam_date && ex.startM !== null)
    .sort((a, b) => `${a.exam_date}${a.start_time}`.localeCompare(`${b.exam_date}${b.start_time}`));

  for (let i = 0; i < validExams.length; i += 1) {
    for (let j = i + 1; j < validExams.length; j += 1) {
      const a = validExams[i];
      const b = validExams[j];
      if (a.exam_date !== b.exam_date) continue;
      // Default 2-hour exam/CAT window clash check
      if (Math.abs(a.startM - b.startM) < 120) {
        examClashes.push({
          id: `clash-ex-${a.id}-${b.id}`,
          kind: "CAT / Exam",
          day: a.exam_date,
          summary: `[${a.exam_type}] ${a.title} (${String(a.start_time).slice(0, 5)}) is within 2 hours of [${b.exam_type}] ${b.title} (${String(b.start_time).slice(0, 5)}) on ${a.exam_date}`
        });
      }
    }
  }

  return {
    lessonClashes,
    examClashes,
    allClashes: [...lessonClashes, ...examClashes]
  };
}

function readJsonList(key) {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage?.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getDismissedRecommendationIds() {
  return new Set(readJsonList(DISMISSED_RECS_KEY));
}

export function dismissRecommendation(materialId) {
  if (typeof window === "undefined" || !materialId) return [];
  const next = Array.from(new Set([...readJsonList(DISMISSED_RECS_KEY), materialId]));
  try {
    window.localStorage?.setItem(DISMISSED_RECS_KEY, JSON.stringify(next));
  } catch {
    // Ignore errors.
  }
  return next;
}

export function restoreRecommendations() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage?.removeItem(DISMISSED_RECS_KEY);
  } catch {
    // Ignore errors.
  }
}

function tokenizeSimple(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * 4.4 Smart Learning Resource Recommendations with explainable reasons & dismiss control.
 */
export function buildSmartRecommendations(
  { materials = [], assignments = [], examAnnouncements = [] },
  now = new Date(),
  limit = 6
) {
  const dismissed = getDismissedRecommendationIds();
  const upcomingExams = examAnnouncements.filter(
    (ex) => getExamStatus(ex, now).label !== "Completed"
  );
  const activeAssignments = assignments.filter(
    (a) => getAssignmentStatus(a, now).label !== "Past due"
  );

  const scored = [];
  for (const m of materials) {
    if (!m?.id || dismissed.has(m.id)) continue;
    const matHaystack = `${m.title || ""} ${m.unit || ""} ${m.description || ""} ${m.file_name || ""}`.toLowerCase();
    let score = 1;
    const reasons = [];

    for (const ex of upcomingExams) {
      const exTokens = tokenizeSimple(`${ex.unit || ""} ${ex.title || ""}`);
      if (exTokens.some((tok) => matHaystack.includes(tok))) {
        score += 5;
        reasons.push(`Exam prep: ${ex.unit || ex.title} (${ex.exam_date})`);
        break;
      }
    }

    for (const asg of activeAssignments) {
      const asgTokens = tokenizeSimple(`${asg.unit || ""} ${asg.title || ""}`);
      if (asgTokens.some((tok) => matHaystack.includes(tok))) {
        score += 4;
        reasons.push(`Supports active coursework: ${asg.title}`);
        break;
      }
    }

    const ageDays = Math.max(
      0,
      Math.round((now.getTime() - new Date(m.created_at || now).getTime()) / 86400000)
    );
    if (ageDays <= 14) {
      score += 2;
      if (reasons.length === 0) reasons.push("Recently uploaded unit resource");
    }

    if (reasons.length === 0) {
      reasons.push(`Study library resource for ${m.unit || "General Data Science"}`);
    }

    scored.push({
      material: m,
      score,
      reason: reasons[0]
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

/**
 * 4.3 Student Study Plan persistence + auto-generated revision slots around classes & exams.
 */
export function getStudyPlan(admissionNumber) {
  const key = `${STUDY_PLAN_KEY_PREFIX}${String(admissionNumber || "guest").toUpperCase()}`;
  return readJsonList(key);
}

export function saveStudyPlan(admissionNumber, items) {
  const key = `${STUDY_PLAN_KEY_PREFIX}${String(admissionNumber || "guest").toUpperCase()}`;
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(key, JSON.stringify(items || []));
    } catch {
      // Ignore storage errors.
    }
  }
  return items || [];
}

export function generateSmartRevisionSlots(
  lessons = [],
  examAnnouncements = [],
  assignments = [],
  now = new Date()
) {
  const suggestions = [];
  const upcomingExams = examAnnouncements
    .filter((ex) => getExamStatus(ex, now).label !== "Completed")
    .slice(0, 5);

  const busyByDay = new Map(WEEKDAYS.map((d) => [d, new Set()]));
  for (const l of lessons) {
    const startH = Number(String(l.start_time || "08").slice(0, 2));
    if (busyByDay.has(l.day_of_week)) {
      busyByDay.get(l.day_of_week).add(startH);
    }
  }

  const candidateHours = [8, 10, 14, 16, 19];
  upcomingExams.forEach((ex, idx) => {
    const day = WEEKDAYS[idx % WEEKDAYS.length];
    const busySet = busyByDay.get(day) || new Set();
    const freeHour = candidateHours.find((h) => !busySet.has(h)) || 19;
    const pad = (h) => `${String(h).padStart(2, "0")}:00`;
    suggestions.push({
      id: `plan-exam-${ex.id}-${idx}`,
      day,
      timeSlot: `${pad(freeHour)} – ${pad(freeHour + 1)}`,
      topic: `Revise ${ex.unit || ex.title}`,
      targetDate: ex.exam_date,
      source: "Auto-suggested before exam",
      done: false
    });
  });

  assignments
    .filter((a) => getAssignmentStatus(a, now).label !== "Past due")
    .slice(0, 2)
    .forEach((a, idx) => {
      suggestions.push({
        id: `plan-asg-${a.id}-${idx}`,
        day: WEEKDAYS[(idx + 2) % WEEKDAYS.length],
        timeSlot: "17:00 – 18:30",
        topic: `Complete assignment: ${a.title}`,
        targetDate: a.due_date,
        source: "Auto-suggested coursework block",
        done: false
      });
    });

  return suggestions;
}

/**
 * 4.1 Free Practice Quiz Bank grounded in DS 1.1 & Data Science Core Units
 */
const QUIZ_BANK = [
  {
    id: "q-cit1100-1",
    unit: "CIT 1100 · Intro to Data Science",
    question: "Which stage comes first in a typical Data Science project workflow?",
    options: [
      "Deploying a deep neural network",
      "Defining the problem and collecting/understanding the data",
      "Choosing chart colors before cleaning data",
      "Deleting half the rows randomly"
    ],
    answerIndex: 1,
    explanation: "Every reliable Data Science pipeline starts by clarifying the question/objective and gathering + exploring the raw data."
  },
  {
    id: "q-cit1101-1",
    unit: "CIT 1101 · Intro to Programming",
    question: "In Python, which data structure stores key-value pairs for fast lookup?",
    options: ["tuple", "dict (dictionary)", "list", "string"],
    answerIndex: 1,
    explanation: "A Python dictionary (`dict`) maps unique keys to values with O(1) average lookup time."
  },
  {
    id: "q-sma1108-1",
    unit: "SMA 1108 · Algebra",
    question: "For two matrices A (2×3) and B (3×4), what is the dimension of the product A·B?",
    options: ["3×3", "2×4", "4×2", "Multiplication is undefined"],
    answerIndex: 1,
    explanation: "An (m×n) matrix times an (n×p) matrix produces an (m×p) matrix — here 2×4."
  },
  {
    id: "q-sma1105-1",
    unit: "SMA 1105 · Discrete Mathematics",
    question: "What is the contrapositive of the implication 'If it rains (P), then the ground is wet (Q)'?",
    options: [
      "If Q, then P",
      "If not P, then not Q",
      "If not Q (ground is not wet), then not P (it did not rain)",
      "P and not Q"
    ],
    answerIndex: 2,
    explanation: "The contrapositive of P → Q is ¬Q → ¬P, which is always logically equivalent to the original statement."
  },
  {
    id: "q-cit3204-1",
    unit: "CIT 3204 · Computer Architecture",
    question: "Which CPU register holds the memory address of the next instruction to be fetched?",
    options: [
      "Accumulator (AC)",
      "Program Counter (PC)",
      "Status Flag Register",
      "Stack Data Buffer"
    ],
    answerIndex: 1,
    explanation: "The Program Counter (PC) tracks the address of the next instruction in the fetch-decode-execute cycle."
  },
  {
    id: "q-igs1104-1",
    unit: "IGS 1104 · Philosophy & Critical Thinking",
    question: "Attacking a speaker's personal character instead of addressing their argument is which fallacy?",
    options: ["Strawman", "Ad Hominem", "False Dilemma", "Circular Reasoning"],
    answerIndex: 1,
    explanation: "An Ad Hominem fallacy targets the person making the argument rather than evaluating the evidence or logic."
  },
  {
    id: "q-ds-stats-1",
    unit: "Statistics & Evaluation",
    question: "When a dataset has extreme high-income outliers, which measure of center is most robust?",
    options: ["Arithmetic Mean", "Median", "Range", "Maximum"],
    answerIndex: 1,
    explanation: "The Median depends only on middle rank order, so extreme outliers do not distort it the way they pull the Mean."
  }
];

export function generateRevisionQuiz(topicFilter = "ALL") {
  const lower = String(topicFilter || "ALL").toLowerCase();
  if (lower === "all" || !lower.trim()) {
    return [...QUIZ_BANK];
  }
  const filtered = QUIZ_BANK.filter(
    (q) =>
      q.unit.toLowerCase().includes(lower) ||
      q.question.toLowerCase().includes(lower)
  );
  return filtered.length > 0 ? filtered : [...QUIZ_BANK];
}

export function getQuizStats(admissionNumber) {
  const key = `${QUIZ_STATS_KEY_PREFIX}${String(admissionNumber || "guest").toUpperCase()}`;
  if (typeof window === "undefined") return { attempts: 0, correct: 0 };
  try {
    const raw = window.localStorage?.getItem(key);
    return raw ? JSON.parse(raw) : { attempts: 0, correct: 0 };
  } catch {
    return { attempts: 0, correct: 0 };
  }
}

export function recordQuizResult(admissionNumber, correctCount, totalCount) {
  const key = `${QUIZ_STATS_KEY_PREFIX}${String(admissionNumber || "guest").toUpperCase()}`;
  const prev = getQuizStats(admissionNumber);
  const next = {
    attempts: (prev.attempts || 0) + totalCount,
    correct: (prev.correct || 0) + correctCount,
    lastScore: `${correctCount}/${totalCount}`,
    updatedAt: new Date().toISOString()
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(key, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }
  return next;
}

/**
 * Flagging assistant answer accuracy for Section 8 pilot tracking (free local log + optional feedback).
 */
export function flagBotAnswer(questionText, botAnswerText) {
  const flags = readJsonList(BOT_FLAG_LOG_KEY);
  const next = [
    {
      id: `flag-${Date.now()}`,
      question: String(questionText || "").slice(0, 200),
      answer: String(botAnswerText || "").slice(0, 280),
      flaggedAt: new Date().toISOString()
    },
    ...flags
  ].slice(0, 50);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(BOT_FLAG_LOG_KEY, JSON.stringify(next));
    } catch {
      // Ignore errors.
    }
  }
  return next.length;
}

/**
 * 4.2 Explainable Student Learning Analytics & Supportive Nudges
 */
export function buildStudentAnalytics({
  admissionNumber,
  assignments = [],
  examAnnouncements = [],
  materials = [],
  studyPlan = []
}, now = new Date()) {
  const upcomingExams = examAnnouncements.filter(
    (ex) => getExamStatus(ex, now).label !== "Completed"
  );
  const activeAssignments = assignments.filter(
    (a) => getAssignmentStatus(a, now).label !== "Past due"
  );
  const dueSoonAssignments = activeAssignments.filter((a) => {
    const lbl = getAssignmentStatus(a, now).label;
    return lbl === "Due today" || lbl === "Due tomorrow" || lbl.startsWith("Due in");
  });
  const quizStats = getQuizStats(admissionNumber);
  const completedTasks = studyPlan.filter((t) => t.done).length;

  const nudges = [];
  if (upcomingExams.length > 0) {
    const nextEx = upcomingExams[0];
    nudges.push({
      tone: "soon",
      title: `Next exam focus: ${nextEx.unit || nextEx.title}`,
      detail: `Scheduled for ${nextEx.exam_date} at ${String(nextEx.start_time || "").slice(0, 5)} (${nextEx.venue || "Venue TBA"}). Use the Practice Quiz & Materials recommendations to revise.`
    });
  }
  if (dueSoonAssignments.length > 0) {
    nudges.push({
      tone: "live",
      title: `${dueSoonAssignments.length} coursework deadline${dueSoonAssignments.length === 1 ? "" : "s"} approaching`,
      detail: `Check ${dueSoonAssignments[0].title} (${getAssignmentStatus(dueSoonAssignments[0], now).label}) so you submit comfortably ahead of time.`
    });
  }
  if (studyPlan.length === 0) {
    nudges.push({
      tone: "upcoming",
      title: "Build your personal revision week",
      detail: "Click 'Auto-Suggest Exam Study Slots' below to map free hours between your classes and exams."
    });
  } else if (completedTasks < studyPlan.length) {
    nudges.push({
      tone: "upcoming",
      title: `${studyPlan.length - completedTasks} study block${studyPlan.length - completedTasks === 1 ? "" : "s"} remaining in your plan`,
      detail: "Check off each study block as you finish to track your revision consistency."
    });
  }

  return {
    upcomingExamCount: upcomingExams.length,
    activeAssignmentCount: activeAssignments.length,
    materialCount: materials.length,
    completedStudyCount: completedTasks,
    totalStudyCount: studyPlan.length,
    quizStats,
    nudges
  };
}

/**
 * 4.5 Administrative Insights & Review Theme Clustering (Aggregated, Privacy-Conscious)
 */
export function buildAdminInsights({
  usageLogs = [],
  materials = [],
  assignments = [],
  examAnnouncements = [],
  lessons = [],
  reviews = [],
  approvedStudentCount = 0
}) {
  const uniqueAdmissions = new Set(
    usageLogs.map((u) => String(u.admission_number || "").toUpperCase()).filter(Boolean)
  );
  const downloadLogs = usageLogs.filter((u) => u.event_type === "material_download");
  const loginLogs = usageLogs.filter(
    (u) => u.event_type === "login" || u.event_type === "app_open"
  );

  // Top downloaded items
  const dlCounts = new Map();
  for (const log of downloadLogs) {
    const key = String(log.details || "Unknown file").trim();
    dlCounts.set(key, (dlCounts.get(key) || 0) + 1);
  }
  const topDownloads = Array.from(dlCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, count }));

  // Cluster recurring themes from Student Reviews
  const THEME_RULES = [
    { label: "Timetable / Venue Changes", regex: /\b(timetable|venue|room|rc\d+|schedule|time|clash|reschedule|cancel)\b/i },
    { label: "Course Materials & Files", regex: /\b(material|notes|slides|pdf|download|upload|link|unit)\b/i },
    { label: "CATs, Exams & Assignments", regex: /\b(cat|exam|assignment|deadline|due|submission|quiz)\b/i },
    { label: "Portal Features & App Bugs", regex: /\b(app|apk|login|notification|alert|error|bug|portal|dark|photo)\b/i }
  ];

  const themeCounts = new Map(THEME_RULES.map((r) => [r.label, 0]));
  themeCounts.set("General Feedback & Appreciation", 0);

  for (const rev of reviews) {
    const text = `${rev.category || ""} ${rev.subject || ""} ${rev.message || ""}`;
    let matched = false;
    for (const rule of THEME_RULES) {
      if (rule.regex.test(text)) {
        themeCounts.set(rule.label, (themeCounts.get(rule.label) || 0) + 1);
        matched = true;
      }
    }
    if (!matched) {
      themeCounts.set(
        "General Feedback & Appreciation",
        (themeCounts.get("General Feedback & Appreciation") || 0) + 1
      );
    }
  }

  const feedbackThemes = Array.from(themeCounts.entries())
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([theme, count]) => ({ theme, count }));

  const clashes = detectScheduleClashes(lessons, examAnnouncements);
  const openReviewCount = reviews.filter((r) => r.status !== "reviewed").length;
  const adoptionRate =
    approvedStudentCount > 0
      ? Math.round((uniqueAdmissions.size / approvedStudentCount) * 100)
      : 0;

  return {
    activeUsersCount: uniqueAdmissions.size,
    adoptionRate,
    totalLogins: loginLogs.length,
    totalDownloads: downloadLogs.length,
    totalMaterials: materials.length,
    totalAssignments: assignments.length,
    openReviewCount,
    topDownloads,
    feedbackThemes,
    clashes
  };
}

export function getLocalTodayLabel() {
  return getLocalDateString(new Date());
}
