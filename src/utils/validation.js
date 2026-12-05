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

export function isImageFileName(fileName) {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(fileName || ""));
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
