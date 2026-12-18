export const SCHOOL_EMAIL_DOMAIN = "students.dkut.ac.ke";
export const SCHOOL_EMAIL_REGEX = /^[a-z0-9._%+-]+@students\.dkut\.ac\.ke$/;
export const ADMISSION_NUMBER_REGEX = /^C041-01-\d{4}\/\d{4}$/;

export const ADMIN_EMAIL = "frankline.muyeku26@students.dkut.ac.ke";
export const ADMIN_ADMISSION = "C041-01-3658/2026";

export const SCHOOL_EMAIL_EXAMPLE = "firstname.lastname@students.dkut.ac.ke";
export const ADMISSION_NUMBER_EXAMPLE = "C041-01-0123/2026";

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function normalizeAdmissionNumber(value) {
  return String(value ?? "").trim().toUpperCase();
}

function capitalizeWord(word) {
  const clean = String(word || "").trim();
  if (!clean) return "";
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

export function normalizeEnteredName(value) {
  const raw = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!raw) return "";
  return raw
    .split(" ")
    .map(capitalizeWord)
    .filter(Boolean)
    .join(" ");
}

export function normalizeFirstName(value) {
  const normalized = normalizeEnteredName(value);
  return normalized;
}

export function extractMatchableNameTokens(value) {
  const parts = String(value ?? "")
    .trim()
    .toLowerCase()
    .split(/[\s.,;]+/)
    .filter(Boolean);

  const tokens = [];
  for (const part of parts) {
    const stripped = part.replace(/['’`\-]/g, "").replace(/[^a-z]/g, "");
    if (stripped.length >= 2) {
      tokens.push(stripped);
    }
  }
  return tokens;
}

export function isValidEnteredName(value) {
  const raw = String(value ?? "").trim().replace(/\s+/g, " ");
  if (!raw) return false;
  if (!/^[A-Za-z][A-Za-z\s'’.-]{1,79}$/.test(raw)) return false;
  return extractMatchableNameTokens(raw).length > 0;
}

export function isValidFirstName(value) {
  return isValidEnteredName(value);
}

export function validateEnteredName(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Enter your first or second name.";
  if (!isValidEnteredName(raw)) {
    return "Name must contain at least 2 letters (no numbers or symbols).";
  }
  return "";
}

export function validateFirstName(value) {
  return validateEnteredName(value);
}

export function doesNameMatchStudentRecord(enteredName, fullName) {
  const enteredTokens = extractMatchableNameTokens(enteredName);
  const recordTokens = extractMatchableNameTokens(fullName);
  if (enteredTokens.length === 0 || recordTokens.length === 0) return false;
  const recordSet = new Set(recordTokens);
  return enteredTokens.every((token) => recordSet.has(token));
}

export function isValidSchoolEmail(value) {
  return SCHOOL_EMAIL_REGEX.test(normalizeEmail(value));
}

export function isValidDataScienceAdmission(value) {
  return ADMISSION_NUMBER_REGEX.test(normalizeAdmissionNumber(value));
}

export function isAdminAdmission(admission) {
  return normalizeAdmissionNumber(admission) === ADMIN_ADMISSION;
}

export function isAdminIdentity(emailOrAdmission, maybeAdmission) {
  if (maybeAdmission === undefined) {
    return isAdminAdmission(emailOrAdmission);
  }
  const cleanEmail = normalizeEmail(emailOrAdmission);
  return isAdminAdmission(maybeAdmission) && (!cleanEmail || cleanEmail === ADMIN_EMAIL);
}

export function extractAdmissionYear(value) {
  const normalized = normalizeAdmissionNumber(value);
  if (!isValidDataScienceAdmission(normalized)) return null;
  return normalized.split("/")[1] || null;
}

export function validateSchoolEmail(value) {
  const email = normalizeEmail(value);
  if (!email) return "Enter your school email address.";
  if (!isValidSchoolEmail(email)) {
    return `Use your official @${SCHOOL_EMAIL_DOMAIN} school email (e.g. ${SCHOOL_EMAIL_EXAMPLE}).`;
  }
  return "";
}

export function validateAdmissionNumber(value) {
  const admission = normalizeAdmissionNumber(value);
  if (!admission) return "Enter your Data Science admission number.";
  if (!isValidDataScienceAdmission(admission)) {
    return `Admission number must follow the Data Science format C041-01-XXXX/YYYY for any year (e.g. ${ADMISSION_NUMBER_EXAMPLE}).`;
  }
  return "";
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const ALL_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

export function getTodayWeekdayName(date = new Date()) {
  return ALL_WEEKDAYS[date.getDay()];
}

export function getTargetTimetableDay(date = new Date()) {
  const today = getTodayWeekdayName(date);
  if (WEEKDAYS.includes(today)) {
    return { day: today, isWeekend: false, todayName: today };
  }
  return { day: "Monday", isWeekend: true, todayName: today };
}

export function getNextSchoolDay(dayName) {
  const idx = WEEKDAYS.indexOf(dayName);
  if (idx === -1 || idx === WEEKDAYS.length - 1) return "Monday";
  return WEEKDAYS[idx + 1];
}

function getOrderedNextDays(fromDayName) {
  const startIdx = WEEKDAYS.indexOf(fromDayName);
  if (startIdx === -1) return [...WEEKDAYS];
  const ordered = [];
  for (let offset = 1; offset <= WEEKDAYS.length; offset += 1) {
    ordered.push(WEEKDAYS[(startIdx + offset) % WEEKDAYS.length]);
  }
  return ordered;
}

function sortDayLessons(lessons = []) {
  return [...lessons].sort((a, b) =>
    String(a.start_time || "").localeCompare(String(b.start_time || ""))
  );
}

function parseTodayTime(dateStr, timeStr) {
  if (!timeStr) return null;
  const d = new Date(`${dateStr}T${String(timeStr).slice(0, 5)}:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getScheduleBriefing(allLessons = [], now = new Date()) {
  const todayName = getTodayWeekdayName(now);
  const isWeekend = !WEEKDAYS.includes(todayName);
  const todayDateStr = getLocalDateString(now);

  const byDay = new Map(WEEKDAYS.map((d) => [d, []]));
  for (const lesson of allLessons) {
    if (byDay.has(lesson.day_of_week)) {
      byDay.get(lesson.day_of_week).push(lesson);
    }
  }
  for (const day of WEEKDAYS) {
    byDay.set(day, sortDayLessons(byDay.get(day)));
  }

  const todayLessons = isWeekend ? [] : byDay.get(todayName) || [];
  let inProgressLesson = null;
  const upcomingToday = [];

  for (const lesson of todayLessons) {
    const start = parseTodayTime(todayDateStr, lesson.start_time);
    const end = parseTodayTime(todayDateStr, lesson.end_time);
    if (!start || !end) continue;
    if (now >= start && now <= end) {
      if (!inProgressLesson) inProgressLesson = lesson;
    } else if (now < start) {
      upcomingToday.push(lesson);
    }
  }

  const allTodayDone =
    !isWeekend &&
    todayLessons.length > 0 &&
    !inProgressLesson &&
    upcomingToday.length === 0;

  const nextSchoolDay = isWeekend ? "Monday" : getNextSchoolDay(todayName);
  const reminderDay = isWeekend
    ? "Monday"
    : allTodayDone
      ? nextSchoolDay
      : todayName;
  const reminderLessons = byDay.get(reminderDay) || [];

  let featuredLesson = null;
  let featuredMode = "none";

  if (inProgressLesson) {
    featuredLesson = inProgressLesson;
    featuredMode = "in_progress";
  } else if (upcomingToday.length > 0) {
    featuredLesson = upcomingToday[0];
    featuredMode = "upcoming_today";
  } else {
    const searchDays = isWeekend ? WEEKDAYS : getOrderedNextDays(todayName);
    for (const day of searchDays) {
      const dayList = byDay.get(day) || [];
      if (dayList.length > 0) {
        featuredLesson = dayList[0];
        featuredMode = "upcoming_next_day";
        break;
      }
    }
  }

  return {
    todayName,
    isWeekend,
    rolledOverToNextDay: allTodayDone,
    nextSchoolDay,
    reminderDay,
    reminderLessons,
    featuredLesson,
    featuredMode
  };
}

export function isImageFileName(fileName) {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(fileName || ""));
}

export function getFileKind(fileName) {
  const lower = String(fileName || "").toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(lower)) return "image";
  if (/\.pdf$/i.test(lower)) return "pdf";
  if (/\.(txt|md|csv|json|sql|py|r|ipynb|log|xml|yaml|yml|js|jsx|ts|html|css)$/i.test(lower)) {
    return "text";
  }
  if (/\.(docx?|pptx?|xlsx?)$/i.test(lower)) return "office";
  return "other";
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLessonStatus(lesson, now = new Date()) {
  if (!lesson?.start_time || !lesson?.end_time) {
    return { label: "Scheduled", tone: "neutral" };
  }

  const todayName = getTodayWeekdayName(now);
  const lessonDay = lesson.day_of_week || null;

  if (lessonDay && lessonDay !== todayName) {
    const isTomorrow = WEEKDAYS.includes(todayName) && lessonDay === getNextSchoolDay(todayName);
    if (isTomorrow) {
      return {
        label: `Tomorrow · ${String(lesson.start_time).slice(0, 5)}`,
        tone: "soon"
      };
    }
    return { label: `Every ${lessonDay}`, tone: "upcoming" };
  }

  const dateStr = lessonDay ? getLocalDateString(now) : lesson.lesson_date;
  if (!dateStr) {
    return { label: "Scheduled", tone: "neutral" };
  }

  const start = new Date(`${dateStr}T${lesson.start_time.slice(0, 5)}:00`);
  const end = new Date(`${dateStr}T${lesson.end_time.slice(0, 5)}:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { label: "Scheduled", tone: "neutral" };
  }

  if (now >= start && now <= end) {
    return { label: "Happening now", tone: "live" };
  }
  if (now > end) {
    return { label: lessonDay ? "Done today" : "Completed", tone: "past" };
  }

  const diffMins = Math.round((start.getTime() - now.getTime()) / 60000);
  if (diffMins <= 60) {
    return { label: `Starts in ${Math.max(1, diffMins)}m`, tone: "soon" };
  }
  if (dateStr === getLocalDateString(now)) {
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return {
      label: mins ? `Today · in ${hours}h ${mins}m` : `Today · in ${hours}h`,
      tone: "soon"
    };
  }
  return { label: "Upcoming", tone: "upcoming" };
}

export function getAssignmentStatus(assignment, now = new Date()) {
  if (!assignment?.due_date) {
    return { label: "Assigned", tone: "neutral" };
  }
  const timePart = assignment.due_time ? assignment.due_time.slice(0, 5) : "23:59";
  const due = new Date(`${assignment.due_date}T${timePart}:00`);
  if (Number.isNaN(due.getTime())) {
    return { label: "Assigned", tone: "neutral" };
  }

  const todayStr = getLocalDateString(now);
  if (now > due) {
    return { label: "Past due", tone: "past" };
  }
  if (assignment.due_date === todayStr) {
    return { label: "Due today", tone: "live" };
  }

  const startOfToday = new Date(`${todayStr}T00:00:00`);
  const startOfDue = new Date(`${assignment.due_date}T00:00:00`);
  const diffDays = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000);
  if (diffDays === 1) {
    return { label: "Due tomorrow", tone: "soon" };
  }
  if (diffDays <= 7) {
    return { label: `Due in ${diffDays} days`, tone: "soon" };
  }
  return { label: "Upcoming", tone: "upcoming" };
}

export function getExamStatus(exam, now = new Date()) {
  if (!exam?.exam_date || !exam?.start_time) {
    return { label: "Scheduled", tone: "upcoming" };
  }
  const timePart = String(exam.start_time).slice(0, 5);
  const start = new Date(`${exam.exam_date}T${timePart}:00`);
  if (Number.isNaN(start.getTime())) {
    return { label: "Scheduled", tone: "upcoming" };
  }

  const diffMins = Math.round((start.getTime() - now.getTime()) / 60000);
  if (diffMins < -120) {
    return { label: "Completed", tone: "past" };
  }
  if (diffMins <= 0) {
    return { label: "In progress", tone: "live" };
  }
  if (diffMins <= 60) {
    return { label: `Starts in ${Math.max(1, diffMins)}m`, tone: "live" };
  }

  const todayStr = getLocalDateString(now);
  if (exam.exam_date === todayStr) {
    return { label: `Today · ${timePart}`, tone: "live" };
  }

  const startOfToday = new Date(`${todayStr}T00:00:00`);
  const startOfExam = new Date(`${exam.exam_date}T00:00:00`);
  const diffDays = Math.round((startOfExam.getTime() - startOfToday.getTime()) / 86400000);
  if (diffDays === 1) {
    return { label: `Tomorrow · ${timePart}`, tone: "soon" };
  }
  if (diffDays <= 7) {
    return { label: `In ${diffDays} days`, tone: "soon" };
  }
  return { label: "Scheduled", tone: "upcoming" };
}
