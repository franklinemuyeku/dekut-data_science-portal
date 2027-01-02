import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMyProfilePhoto,
  listAnnouncements,
  listAssignments,
  listExamAnnouncements,
  listLessons,
  listMaterials,
  listTimelinePosts,
  uploadMyProfilePhoto
} from "../services/portalApi";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import { CAMPUS_PHOTOS } from "../utils/campusPhotos";
import { findSeededStudent } from "../utils/studentRoster";
import TimelineBlock from "../components/TimelineBlock";
import {
  getAssignmentStatus,
  getExamStatus,
  getLessonStatus,
  getScheduleBriefing
} from "../utils/validation";

function getTimeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard({ profile }) {
  const [allLessons, setAllLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [allAssignmentsCount, setAllAssignmentsCount] = useState(0);
  const [notices, setNotices] = useState([]);
  const [examNotices, setExamNotices] = useState([]);
  const [materialsCount, setMaterialsCount] = useState(0);
  const [timelineCount, setTimelineCount] = useState(0);
  const [photoRecord, setPhotoRecord] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState(null);
  const photoInputRef = useRef(null);
  const [heroIndex, setHeroIndex] = useState(() => Math.floor(Math.random() * CAMPUS_PHOTOS.length));
  const [now, setNow] = useState(() => new Date());

  const loadDashboard = useCallback(() => {
    listLessons().then(({ data }) => setAllLessons(data || []));
    listAssignments().then(({ data }) => {
      const list = data || [];
      setAllAssignmentsCount(
        list.filter((a) => getAssignmentStatus(a, new Date()).label !== "Past due").length
      );
      setAssignments(list.slice(0, 3));
    });
    listAnnouncements({ limit: 3 }).then(({ data }) => setNotices(data || []));
    listExamAnnouncements().then(({ data }) => setExamNotices(data || []));
    listMaterials().then(({ data }) => setMaterialsCount((data || []).length));
    listTimelinePosts().then(({ data }) => setTimelineCount((data || []).length));
    if (profile?.admission_number) {
      getMyProfilePhoto(profile.admission_number).then(({ data }) => setPhotoRecord(data || null));
    }
  }, [profile?.admission_number]);

  usePortalRefresh(loadDashboard);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    const photoTimer = setInterval(
      () => setHeroIndex((prev) => (prev + 1) % CAMPUS_PHOTOS.length),
      16000
    );
    return () => {
      clearInterval(timer);
      clearInterval(photoTimer);
    };
  }, []);

  const briefing = useMemo(() => getScheduleBriefing(allLessons, now), [allLessons, now]);
  const {
    todayName,
    isWeekend,
    rolledOverToNextDay,
    nextSchoolDay,
    reminderDay,
    reminderLessons,
    featuredLesson,
    featuredMode
  } = briefing;

  const featuredStatus = featuredLesson ? getLessonStatus(featuredLesson, now) : null;
  const heroPhoto = CAMPUS_PHOTOS[heroIndex] || CAMPUS_PHOTOS[0];
  const timeGreeting = getTimeGreeting(now);
  const formattedClock = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const formattedDate = now.toLocaleDateString("en", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  const upcomingExamsCount = useMemo(
    () => examNotices.filter((ex) => getExamStatus(ex, now).label !== "Completed").length,
    [examNotices, now]
  );
  const fullStudentName =
    String(profile?.full_name || "").trim() ||
    findSeededStudent(profile?.admission_number)?.full_name ||
    profile?.first_name ||
    profile?.admission_number ||
    "Student";
  const avatarInitials = fullStudentName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("") || "DS";
  const activePhotoUrl =
    photoRecord?.status === "active" && photoRecord?.signed_url ? photoRecord.signed_url : null;

  async function handlePhotoSelected(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoMsg(null);
    setPhotoBusy(true);
    const { data, compressionInfo, error } = await uploadMyProfilePhoto(file, profile);
    setPhotoBusy(false);
    if (error) {
      setPhotoMsg({ type: "error", text: error.message });
    } else {
      setPhotoRecord(data);
      const sizeNote =
        compressionInfo && compressionInfo.compressedBytes < compressionInfo.originalBytes
          ? ` (compressed from ${Math.round(compressionInfo.originalBytes / 1024)} KB to ${Math.max(1, Math.round(compressionInfo.compressedBytes / 1024))} KB)`
          : "";
      setPhotoMsg({
        type: "success",
        text: `Profile photo updated & fitted to dashboard${sizeNote}!`
      });
    }
  }

  function renderFeaturedLine() {
    if (!featuredLesson) {
      return `No weekly classes scheduled yet. Review notices and assignment deadlines below.`;
    }
    const timeRange = `${featuredLesson.start_time?.slice(0, 5)}–${featuredLesson.end_time?.slice(0, 5)}`;
    const details = `${featuredLesson.title}${featuredLesson.lecturer ? ` · ${featuredLesson.lecturer}` : ""} (${timeRange} · ${featuredLesson.venue || "Venue TBA"})`;

    if (featuredMode === "in_progress") {
      return `In progress now: ${details}`;
    }
    if (featuredMode === "upcoming_today") {
      return `Next up today: ${details}`;
    }
    const isTomorrow = !isWeekend && featuredLesson.day_of_week === nextSchoolDay;
    const dayLabel = isTomorrow
      ? `Tomorrow · ${featuredLesson.day_of_week}`
      : featuredLesson.day_of_week;
    return `Next up (${dayLabel}): ${details}`;
  }

  function getReminderHeading() {
    if (isWeekend) return "Monday's planned lessons";
    if (rolledOverToNextDay) {
      return reminderDay === "Monday"
        ? "Next Monday's planned lessons"
        : `Tomorrow (${reminderDay})'s planned lessons`;
    }
    return `Today (${reminderDay}) planned lessons`;
  }

  return (
    <main className="page">
      <section
        className="welcome"
        style={{
          backgroundImage: `linear-gradient(115deg, rgba(13, 46, 25, 0.72), rgba(20, 83, 45, 0.44) 60%, rgba(20, 83, 45, 0.24)), url(${heroPhoto.src})`
        }}
      >
        <div className="welcome-avatar-col">
          <div className="welcome-avatar-frame" title={fullStudentName}>
            {activePhotoUrl ? (
              <img src={activePhotoUrl} alt={`${fullStudentName} profile`} className="welcome-avatar-img" />
            ) : (
              <span className="welcome-avatar-fallback">{avatarInitials}</span>
            )}
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handlePhotoSelected}
          />
          <button
            type="button"
            className="welcome-avatar-btn"
            disabled={photoBusy}
            onClick={() => photoInputRef.current?.click()}
          >
            {photoBusy ? "Uploading…" : activePhotoUrl ? "Change Photo" : "Upload Photo"}
          </button>
          <Link className="welcome-profile-link" to="/profile">
            Profile &amp; Study Hub →
          </Link>
        </div>

        <div className="welcome-content">
          <div className="welcome-meta-row">
            <p className="eyebrow light" style={{ marginBottom: 0 }}>
              {isWeekend
                ? `${todayName.toUpperCase()} · MONDAY SCHEDULE PREVIEW`
                : rolledOverToNextDay
                  ? `${todayName.toUpperCase()} CLASSES DONE · ${reminderDay.toUpperCase()} PREVIEW`
                  : `${todayName.toUpperCase()} · DAILY BRIEFING`}
              {profile?.admission_number ? ` · ${profile.admission_number}` : ""}
            </p>
            <span className="welcome-clock-pill" title={heroPhoto.title}>
              {formattedDate} · {formattedClock}
            </span>
          </div>
          <h1>
            {timeGreeting}, {fullStudentName}
          </h1>
          <p>{renderFeaturedLine()}</p>
          <div className="welcome-badges">
            {featuredStatus && (
              <span className={`status-badge ${featuredStatus.tone} on-dark`}>
                {featuredStatus.label}
              </span>
            )}
            <span className="welcome-pulse-chip">
              {allAssignmentsCount} {allAssignmentsCount === 1 ? "assignment" : "assignments"} active
              {" · "}
              {upcomingExamsCount} upcoming CATs/Exams
              {" · "}
              {materialsCount} {materialsCount === 1 ? "material" : "materials"}
            </span>
          </div>
          {photoMsg && (
            <p className="welcome-photo-feedback">
              {photoMsg.type === "error" ? `⚠ ${photoMsg.text}` : `✓ ${photoMsg.text}`}
            </p>
          )}
          {photoRecord?.status === "rejected" && (
            <div className="welcome-photo-rejected" role="alert">
              <strong>⚠ Profile photo removed by Admin:</strong>{" "}
              {photoRecord.rejection_reason || "Improper or irrelevant photo. Please upload a clear personal photo."}
            </div>
          )}
        </div>
        <div className="welcome-day-box" aria-hidden="true">
          <span>{reminderDay.slice(0, 3).toUpperCase()}</span>
          <strong>{reminderLessons.length}</strong>
          <small>{reminderLessons.length === 1 ? "Class" : "Classes"}</small>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <p className="eyebrow">WORKSPACE</p>
          <h2>Quick access</h2>
        </div>
      </div>

      <div className="quick-grid">
        <Link className="quick-card" to="/timetable">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </span>
          <b>Timetable</b>
          <small>Mon–Fri schedule &amp; PDF export</small>
        </Link>
        <Link className="quick-card" to="/study-hub">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20V10" />
              <path d="M18 20V4" />
              <path d="M6 20v-4" />
            </svg>
          </span>
          <b>Study Hub &amp; Quiz</b>
          <small>Analytics, revision planner &amp; quizzes</small>
        </Link>
        <Link className="quick-card" to="/assignments">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="9" y1="15" x2="15" y2="15" />
            </svg>
          </span>
          <b>Assignments ({allAssignmentsCount})</b>
          <small>Deadlines, photos &amp; PDF sheets</small>
        </Link>
        <Link className="quick-card" to="/exams">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
          </span>
          <b>CATs &amp; Exams ({upcomingExamsCount})</b>
          <small>Assessment dates, times &amp; venues</small>
        </Link>
        <Link className="quick-card" to="/materials">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          <b>Materials ({materialsCount})</b>
          <small>Unit folders, previews &amp; ZIPs</small>
        </Link>
        <Link className="quick-card" to="/timeline">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12h16" />
              <circle cx="7" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="17" cy="12" r="2" />
            </svg>
          </span>
          <b>Class Timeline ({timelineCount})</b>
          <small>Notes, study links &amp; media share</small>
        </Link>
        <Link className="quick-card" to="/profile">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
          <b>My Account</b>
          <small>Profile pic, phone &amp; hostel info</small>
        </Link>
        <Link className="quick-card" to="/feedback">
          <span className="quick-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          <b>Write to Admin</b>
          <small>Reviews &amp; schedule updates</small>
        </Link>
      </div>

      <div className="content-grid">
        <section className="panel dashboard-block exam-special-panel">
          <div className="panel-title">
            <div>
              <p className="eyebrow" style={{ marginBottom: "4px" }}>
                DAILY TIMETABLE BRIEFING
              </p>
              <h2>{getReminderHeading()}</h2>
            </div>
            <Link className="status-badge soon" to="/timetable">
              Full week →
            </Link>
          </div>
          {reminderLessons.length ? (
            reminderLessons.map((x) => {
              const lessonState = getLessonStatus(x, now);
              return (
                <article className="list-row" key={x.id}>
                  <div className="date-chip exam-date-chip">
                    {x.day_of_week?.slice(0, 3).toUpperCase()}
                  </div>
                  <div className="grow">
                    <b>{x.title}</b>
                    <small>
                      {x.start_time?.slice(0, 5)} – {x.end_time?.slice(0, 5)}
                      {x.lecturer ? ` · ${x.lecturer}` : ""} ·{" "}
                      {x.venue || "Venue to be confirmed"}
                    </small>
                  </div>
                  <span className={`status-badge ${lessonState.tone}`}>{lessonState.label}</span>
                </article>
              );
            })
          ) : (
            <p className="muted">No default classes scheduled for {reminderDay}.</p>
          )}
        </section>

        <section className="panel dashboard-block exam-special-panel">
          <div className="panel-title">
            <div>
              <p className="eyebrow" style={{ marginBottom: "4px" }}>
                PORTAL ANNOUNCEMENTS
              </p>
              <h2>Class changes &amp; notices</h2>
            </div>
            <Link className="status-badge soon" to="/announcements">
              View all →
            </Link>
          </div>
          {notices.length ? (
            notices.map((n) => (
              <article className="list-row" key={n.id}>
                <div className="date-chip exam-date-chip">
                  {new Date(n.created_at).toLocaleDateString("en", {
                    day: "2-digit",
                    month: "short"
                  })}
                </div>
                <div className="grow">
                  <b>{n.title}</b>
                  <p className="exam-notes">{n.body}</p>
                </div>
              </article>
            ))
          ) : (
            <p className="muted">No class changes or announcements yet.</p>
          )}
        </section>
      </div>

      <section
        className="panel table-panel dashboard-block exam-special-panel"
        aria-label="CATs and Exams Announcements"
      >
        <div className="panel-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: "4px" }}>
              SPECIAL ASSESSMENT BRIEFING
            </p>
            <h2>CATs &amp; Exams Announcements</h2>
          </div>
          <Link className="status-badge soon" to="/exams">
            View all ({examNotices.length}) →
          </Link>
        </div>
        {examNotices.length ? (
          examNotices.map((ex) => {
            const examStatus = getExamStatus(ex, now);
            const isExam = String(ex.exam_type || "CAT").toUpperCase() === "EXAM";
            return (
              <article className="list-row exam-row" key={ex.id}>
                <div className="date-chip exam-date-chip">
                  {new Date(`${ex.exam_date}T00:00:00`).toLocaleDateString("en", {
                    day: "2-digit",
                    month: "short"
                  })}
                </div>
                <div className="grow">
                  <div className="exam-title-line">
                    <span className={`exam-type-pill ${isExam ? "exam" : "cat"}`}>
                      {isExam ? "EXAM" : "CAT"}
                    </span>
                    <b>{ex.title}</b>
                  </div>
                  <small>
                    {ex.unit ? `${ex.unit} · ` : ""}
                    Starts {String(ex.start_time || "").slice(0, 5)} ·{" "}
                    {ex.venue || "Venue TBA"}
                  </small>
                  {ex.notes && <p className="exam-notes">{ex.notes}</p>}
                </div>
                <span className={`status-badge ${examStatus.tone}`}>{examStatus.label}</span>
              </article>
            );
          })
        ) : (
          <p className="muted">
            No CAT or Exam announcements have been posted by the admin yet.
          </p>
        )}
      </section>

      <section className="panel table-panel dashboard-block exam-special-panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: "4px" }}>
              COURSEWORK DEADLINES
            </p>
            <h2>Assignment reminders</h2>
          </div>
          <Link className="status-badge soon" to="/assignments">
            View all →
          </Link>
        </div>
        {assignments.length ? (
          assignments.map((a) => {
            const st = getAssignmentStatus(a, now);
            return (
              <article className="list-row" key={a.id}>
                <div className="date-chip exam-date-chip">
                  {new Date(`${a.due_date}T00:00:00`).toLocaleDateString("en", {
                    day: "2-digit",
                    month: "short"
                  })}
                </div>
                <div className="grow">
                  <b>{a.title}</b>
                  <small>
                    {a.unit || "General"}
                    {a.lecturer ? ` · ${a.lecturer}` : ""}
                    {a.due_time ? ` · Due ${a.due_time.slice(0, 5)}` : ""}
                    {a.file_name ? ` · Attachment: ${a.file_name}` : ""}
                  </small>
                </div>
                <span className={`status-badge ${st.tone}`}>{st.label}</span>
              </article>
            );
          })
        ) : (
          <p className="muted">No assignment reminders posted yet.</p>
        )}
      </section>

      <TimelineBlock profile={profile} limit={5} showHeaderLink />
    </main>
  );
}
