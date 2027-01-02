import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import {
  downloadMaterialItem,
  getMyProfilePhoto,
  getStudentAccount,
  listAssignments,
  listExamAnnouncements,
  listLessons,
  listMaterials,
  listMyExperienceLogs,
  listMyReviews,
  saveStudentAccount,
  uploadMyProfilePhoto
} from "../services/portalApi";
import {
  analyzeStudentExperience,
  buildSmartRecommendations,
  buildStudentAnalytics,
  detectScheduleClashes,
  dismissRecommendation,
  generateRevisionQuiz,
  generateSmartRevisionSlots,
  getStudyPlan,
  recordQuizResult,
  restoreRecommendations,
  saveStudyPlan
} from "../utils/ecosystemInsights";
import { speakText } from "../utils/i18n";
import {
  checkForAppUpdate,
  getAppUpdateState,
  reopenUpdatePopup,
  subscribeAppUpdate
} from "../utils/appUpdater";
import { findSeededStudent } from "../utils/studentRoster";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import { WEEKDAYS, extractAdmissionYear, isAdminAdmission } from "../utils/validation";

const EMPTY_ACCOUNT = {
  email: "",
  phone_number: "",
  location: "",
  year_of_study: "",
  campus_group: "BSc Data Science & Analytics",
  emergency_contact: "",
  bio: ""
};

const QUIZ_TOPICS = [
  { id: "all", label: "All Units" },
  { id: "CIT 1100", label: "CIT 1100 · Data Science" },
  { id: "CIT 1101", label: "CIT 1101 · Programming" },
  { id: "SMA 1108", label: "SMA 1108 · Algebra" },
  { id: "SMA 1105", label: "SMA 1105 · Discrete Maths" },
  { id: "CIT 3204", label: "CIT 3204 · Architecture" },
  { id: "IGS 1104", label: "IGS 1104 · Philosophy" },
  { id: "Statistics", label: "Statistics" }
];

export default function Profile({ profile, initialSection = "all" }) {
  const [sectionTab, setSectionTab] = useState(initialSection);
  const [account, setAccount] = useState(EMPTY_ACCOUNT);
  const [photoRecord, setPhotoRecord] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [examNotices, setExamNotices] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [experienceEvents, setExperienceEvents] = useState([]);
  const [myReviewsCount, setMyReviewsCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [photoStatus, setPhotoStatus] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [appUpdateState, setAppUpdateState] = useState(() => getAppUpdateState());
  const photoInputRef = useRef(null);

  useEffect(() => subscribeAppUpdate(setAppUpdateState), []);

  const cleanAdmission = String(profile?.admission_number || "").trim().toUpperCase();
  const fullStudentName =
    String(profile?.full_name || "").trim() ||
    findSeededStudent(cleanAdmission)?.full_name ||
    profile?.first_name ||
    cleanAdmission ||
    "Student";
  const intakeYear = extractAdmissionYear(cleanAdmission);
  const isMainAdmin = profile?.role === "admin" && isAdminAdmission(cleanAdmission);
  const initials =
    fullStudentName
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "DS";
  const activePhotoUrl =
    photoRecord?.status === "active" && photoRecord?.signed_url ? photoRecord.signed_url : null;

  // Study Hub state
  const [studyPlan, setStudyPlan] = useState(() => getStudyPlan(cleanAdmission || "student"));
  const [newDay, setNewDay] = useState("Monday");
  const [newTime, setNewTime] = useState("18:00 – 19:30");
  const [newTopic, setNewTopic] = useState("");
  const [recVersion, setRecVersion] = useState(0);
  const [quizTopic, setQuizTopic] = useState("all");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    setSectionTab(initialSection);
  }, [initialSection]);

  useEffect(() => {
    setStudyPlan(getStudyPlan(cleanAdmission || "student"));
  }, [cleanAdmission]);

  const loadAllStudentData = useCallback(async () => {
    const [
      acctRes,
      photoRes,
      lesRes,
      asgRes,
      exRes,
      matRes,
      expRes,
      revRes
    ] = await Promise.all([
      cleanAdmission ? getStudentAccount(cleanAdmission, profile) : Promise.resolve({ data: null }),
      cleanAdmission ? getMyProfilePhoto(cleanAdmission) : Promise.resolve({ data: null }),
      listLessons(),
      listAssignments(),
      listExamAnnouncements(),
      listMaterials(),
      cleanAdmission ? listMyExperienceLogs(cleanAdmission) : Promise.resolve({ data: [] }),
      cleanAdmission ? listMyReviews(cleanAdmission) : Promise.resolve({ data: [] })
    ]);

    if (acctRes?.data) {
      setAccount({
        email: acctRes.data.email || "",
        phone_number: acctRes.data.phone_number || "",
        location: acctRes.data.location || "",
        year_of_study: acctRes.data.year_of_study || "",
        campus_group: acctRes.data.campus_group || "BSc Data Science & Analytics",
        emergency_contact: acctRes.data.emergency_contact || "",
        bio: acctRes.data.bio || "",
        updated_at: acctRes.data.updated_at || null
      });
    }
    setPhotoRecord(photoRes?.data || null);
    setLessons(lesRes?.data || []);
    setAssignments(asgRes?.data || []);
    setExamNotices(exRes?.data || []);
    setMaterials(matRes?.data || []);
    setExperienceEvents(expRes?.data || []);
    setMyReviewsCount((revRes?.data || []).length);
    setLoading(false);
  }, [cleanAdmission, profile]);

  usePortalRefresh(loadAllStudentData);

  useEffect(() => {
    loadAllStudentData();
  }, [loadAllStudentData]);

  const now = new Date();

  const experience = useMemo(
    () =>
      analyzeStudentExperience(
        experienceEvents,
        { materials, examAnnouncements: examNotices },
        now
      ),
    [experienceEvents, materials, examNotices]
  );

  const analytics = useMemo(
    () =>
      buildStudentAnalytics(
        {
          admissionNumber: cleanAdmission || "student",
          assignments,
          examAnnouncements: examNotices,
          materials,
          studyPlan,
          experience
        },
        now
      ),
    [cleanAdmission, assignments, examNotices, materials, studyPlan, experience]
  );

  const clashes = useMemo(
    () => detectScheduleClashes(lessons, examNotices),
    [lessons, examNotices]
  );

  const recommendations = useMemo(
    () =>
      buildSmartRecommendations(
        { materials, assignments, examAnnouncements: examNotices, experience },
        now,
        5
      ),
    [materials, assignments, examNotices, experience, recVersion]
  );

  const quizQuestions = useMemo(() => generateRevisionQuiz(quizTopic), [quizTopic]);

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoStatus(null);
    setPhotoBusy(true);
    const { data, compressionInfo, error } = await uploadMyProfilePhoto(file, profile);
    setPhotoBusy(false);
    if (error) {
      setPhotoStatus({ type: "error", text: error.message });
    } else {
      setPhotoRecord(data);
      const sizeNote =
        compressionInfo && compressionInfo.compressedBytes < compressionInfo.originalBytes
          ? ` (compressed to ${Math.max(1, Math.round(compressionInfo.compressedBytes / 1024))} KB)`
          : "";
      setPhotoStatus({
        type: "success",
        text: `Profile photo updated & synced to your dashboard${sizeNote}!`
      });
    }
  }

  async function handleSaveAccount(e) {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    const { data, localOnly, error } = await saveStudentAccount(account, profile);
    setSaving(false);
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      if (data) setAccount((prev) => ({ ...prev, ...data }));
      setStatus({
        type: "success",
        text: localOnly
          ? "Personal account details saved on this device. Run the short SQL update in Supabase to sync across all devices."
          : "Your personal account details have been saved!"
      });
    }
  }

  function updatePlan(next) {
    setStudyPlan(next);
    saveStudyPlan(cleanAdmission || "student", next);
  }

  function handleAddPlanSlot(e) {
    e.preventDefault();
    if (!newTopic.trim()) return;
    const next = [
      {
        id: `plan-${Date.now()}`,
        day: newDay,
        timeSlot: newTime.trim() || "Evening",
        topic: newTopic.trim(),
        source: "Personal plan",
        done: false
      },
      ...studyPlan
    ];
    updatePlan(next);
    setNewTopic("");
  }

  function handleAutoSuggestSlots() {
    const generated = generateSmartRevisionSlots(
      lessons,
      examNotices,
      assignments,
      now,
      experience
    );
    const existingTopics = new Set(studyPlan.map((t) => t.topic.toLowerCase()));
    const fresh = generated.filter((g) => !existingTopics.has(g.topic.toLowerCase()));
    if (fresh.length === 0) return;
    updatePlan([...fresh, ...studyPlan]);
  }

  function handleSubmitQuiz() {
    let correct = 0;
    for (const q of quizQuestions) {
      if (selectedAnswers[q.id] === q.answerIndex) correct += 1;
    }
    recordQuizResult(cleanAdmission || "student", correct, quizQuestions.length);
    setQuizSubmitted(true);
  }

  const quizScore = quizSubmitted
    ? quizQuestions.filter((q) => selectedAnswers[q.id] === q.answerIndex).length
    : 0;

  const showStudySection = sectionTab === "all" || sectionTab === "study";
  const showPersonalSection = sectionTab === "all" || sectionTab === "personal";

  return (
    <main className="page">
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">STUDENT ACCOUNT &amp; ADAPTIVE STUDY HUB</p>
          <h1>My Profile &amp; Study Hub</h1>
          <p className="muted">
            Everything about your DeKUT Data Science profile, personal details, adaptive study insights learned from your logins, app opens &amp; downloads, revision planner, and quizzes.
          </p>
        </div>
        <Link className="button button-outline small" to="/dashboard">
          ← Back to Dashboard
        </Link>
      </header>

      {/* Hero Profile Identity + Adaptive Experience Snapshot */}
      <section className="panel profile-hero-card">
        <div className="profile-hero-left">
          <div className="profile-avatar-lg">
            {activePhotoUrl ? (
              <img src={activePhotoUrl} alt={fullStudentName} className="welcome-avatar-img" />
            ) : (
              <span className="welcome-avatar-fallback" style={{ fontSize: "1.9rem" }}>
                {initials}
              </span>
            )}
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handlePhotoUpload}
          />
          <button
            type="button"
            className="button small"
            disabled={photoBusy}
            onClick={() => photoInputRef.current?.click()}
          >
            {photoBusy ? "Uploading…" : activePhotoUrl ? "Change Profile Photo" : "Upload Profile Photo"}
          </button>
        </div>

        <div className="profile-hero-details">
          <div className="profile-badge-row">
            <span className="status-badge live">
              {isMainAdmin ? "PORTAL ADMIN" : "DATA SCIENCE STUDENT"}
            </span>
            {intakeYear && <span className="status-badge soon">Intake {intakeYear}</span>}
            {experience.totalEvents > 0 && (
              <span className="status-badge upcoming">
                Habit: {experience.peakHourLabel}
              </span>
            )}
          </div>
          <h2>{fullStudentName}</h2>
          <p className="profile-adm-line">
            Admission No: <strong>{cleanAdmission || "—"}</strong>
            {account.year_of_study ? ` · ${account.year_of_study}` : ""}
          </p>

          <div className="profile-summary-grid">
            <div>
              <small>Phone Number</small>
              <b>{account.phone_number || "Not added yet"}</b>
            </div>
            <div>
              <small>Hostel / Location</small>
              <b>{account.location || "Not added yet"}</b>
            </div>
            <div>
              <small>Portal &amp; App Activity</small>
              <b>
                {experience.loginCount} login(s) · {experience.appOpenCount} app open(s)
              </b>
            </div>
            <div>
              <small>Materials Downloaded</small>
              <b>
                {experience.downloadCount} file(s) · {experience.activeDaysCount} active day(s)
              </b>
            </div>
          </div>

          {photoStatus && (
            <p className={photoStatus.type} style={{ marginTop: "10px", marginBottom: 0 }}>
              {photoStatus.text}
            </p>
          )}
          {photoRecord?.status === "rejected" && (
            <p className="error" style={{ marginTop: "10px", marginBottom: 0 }}>
              <strong>Profile photo removed by Admin:</strong>{" "}
              {photoRecord.rejection_reason || "Deemed irrelevant — please upload a clear personal photo."}
            </p>
          )}
        </div>
      </section>

      {/* Unified Section Switcher */}
      <div className="pill-tabs" style={{ marginTop: "16px", marginBottom: "18px" }}>
        <button
          type="button"
          className={`pill ${sectionTab === "all" ? "active" : ""}`}
          onClick={() => setSectionTab("all")}
        >
          ✨ Everything About Me
        </button>
        <button
          type="button"
          className={`pill ${sectionTab === "study" ? "active" : ""}`}
          onClick={() => setSectionTab("study")}
        >
          📚 Adaptive Study Hub &amp; Quiz
        </button>
        <button
          type="button"
          className={`pill ${sectionTab === "personal" ? "active" : ""}`}
          onClick={() => setSectionTab("personal")}
        >
          👤 Personal Info &amp; Bio
        </button>
      </div>

      {showStudySection && (
        <>
          {/* Learned Analytics KPI Row */}
          <div className="stats-row">
            <div className="stat-card">
              <span>Upcoming Exams / CATs</span>
              <strong>{analytics.upcomingExamCount}</strong>
            </div>
            <div className="stat-card">
              <span>Active Assignments</span>
              <strong>{analytics.activeAssignmentCount}</strong>
            </div>
            <div className="stat-card">
              <span>Study Blocks Done</span>
              <strong>
                {analytics.completedStudyCount}/{analytics.totalStudyCount}
              </strong>
            </div>
            <div className="stat-card">
              <span>Quiz Accuracy</span>
              <strong>
                {analytics.quizStats.attempts > 0
                  ? `${Math.round((analytics.quizStats.correct / analytics.quizStats.attempts) * 100)}%`
                  : "—"}
              </strong>
            </div>
            <div className="stat-card">
              <span>Materials Downloaded</span>
              <strong>{experience.downloadCount}</strong>
            </div>
          </div>

          {/* Adaptive Insights learned from logins, app opens & downloads */}
          <section className="panel dashboard-block" style={{ marginBottom: "18px" }}>
            <div className="panel-title">
              <div>
                <p className="eyebrow" style={{ marginBottom: "4px" }}>
                  ADAPTIVE STUDY ENGINE · LEARNED FROM YOUR ACTIVITY
                </p>
                <h2>Personalized Study Insights</h2>
              </div>
              <button
                type="button"
                className="button button-outline small"
                onClick={() =>
                  speakText(analytics.nudges.map((n) => `${n.title}. ${n.detail}`).join(" "))
                }
              >
                🔊 Read insights
              </button>
            </div>
            <div className="manage-list">
              {analytics.nudges.map((nudge, idx) => (
                <div className="manage-row" key={idx}>
                  <div>
                    <b>{nudge.title}</b>
                    <small>{nudge.detail}</small>
                  </div>
                  <span className={`status-badge ${nudge.tone}`}>Learned</span>
                </div>
              ))}
            </div>
          </section>

          {clashes.allClashes.length > 0 && (
            <section className="clash-alert-box" role="alert">
              <div>
                <strong>⚠ Detected Timetable / Exam Overlaps ({clashes.allClashes.length}):</strong>
                <ul style={{ margin: "6px 0 0 18px", padding: 0 }}>
                  {clashes.allClashes.map((c) => (
                    <li key={c.id}>
                      <strong>[{c.kind} · {c.day}]</strong> {c.summary}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}

          <div className="content-grid">
            {/* Adaptive Revision Planner */}
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Adaptive Weekly Revision Planner</h2>
                  <small className="muted">
                    Schedules revision at your learned{" "}
                    <strong>{experience.peakHourLabel}</strong> window and prioritizes exam units you haven&apos;t downloaded yet.
                  </small>
                </div>
                <button
                  type="button"
                  className="button button-outline small"
                  disabled={loading}
                  onClick={handleAutoSuggestSlots}
                >
                  ⚡ Auto-Suggest Slots
                </button>
              </div>

              <form onSubmit={handleAddPlanSlot} style={{ marginTop: "10px" }}>
                <div className="two-inputs">
                  <div>
                    <label>Day</label>
                    <select value={newDay} onChange={(e) => setNewDay(e.target.value)}>
                      {WEEKDAYS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label>Time slot</label>
                    <input
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      placeholder="e.g. 18:00 – 19:30"
                    />
                  </div>
                </div>
                <label>Topic / Unit to revise</label>
                <div className="topbar-actions" style={{ gap: "8px", marginTop: "4px" }}>
                  <input
                    value={newTopic}
                    onChange={(e) => setNewTopic(e.target.value)}
                    placeholder="e.g. Revise CIT 1101 Loops & Functions"
                    style={{ flex: 1, margin: 0 }}
                  />
                  <button type="submit" className="button small">
                    Add
                  </button>
                </div>
              </form>

              <div className="manage-list" style={{ marginTop: "14px" }}>
                {studyPlan.length === 0 ? (
                  <p className="muted">
                    No study blocks yet. Click <strong>⚡ Auto-Suggest Slots</strong> to build a revision schedule from your habits and exams!
                  </p>
                ) : (
                  studyPlan.map((item) => (
                    <div className="manage-row" key={item.id}>
                      <label className="study-plan-check">
                        <input
                          type="checkbox"
                          checked={Boolean(item.done)}
                          onChange={() =>
                            updatePlan(
                              studyPlan.map((p) =>
                                p.id === item.id ? { ...p, done: !p.done } : p
                              )
                            )
                          }
                        />
                        <span className={item.done ? "is-done" : ""}>
                          <b>
                            {item.day} · {item.timeSlot}
                          </b>{" "}
                          — {item.topic}
                          {item.targetDate ? ` (Exam/Due: ${item.targetDate})` : ""}
                          {item.source ? ` · ${item.source}` : ""}
                        </span>
                      </label>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() =>
                          updatePlan(studyPlan.filter((p) => p.id !== item.id))
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Practice Revision Quiz */}
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Practice Revision Quiz</h2>
                  <small className="muted">
                    Self-check questions with explanations grounded in Data Science units.
                  </small>
                </div>
              </div>

              <label style={{ marginTop: "6px" }}>Filter by unit / subject</label>
              <select
                value={quizTopic}
                onChange={(e) => {
                  setQuizTopic(e.target.value);
                  setSelectedAnswers({});
                  setQuizSubmitted(false);
                }}
              >
                {QUIZ_TOPICS.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {tp.label}
                  </option>
                ))}
              </select>

              <div className="manage-list" style={{ marginTop: "12px" }}>
                {quizQuestions.map((q, idx) => {
                  const chosen = selectedAnswers[q.id];
                  return (
                    <article className="quiz-card" key={q.id}>
                      <p className="eyebrow" style={{ marginBottom: "4px" }}>
                        {q.unit}
                      </p>
                      <b>
                        {idx + 1}. {q.question}
                      </b>
                      <div className="quiz-options">
                        {q.options.map((opt, optIdx) => {
                          const isPicked = chosen === optIdx;
                          const isRight = quizSubmitted && optIdx === q.answerIndex;
                          const isWrongPicked =
                            quizSubmitted && isPicked && optIdx !== q.answerIndex;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={quizSubmitted}
                              className={`quiz-option ${isPicked ? "picked" : ""} ${isRight ? "right" : ""} ${isWrongPicked ? "wrong" : ""}`}
                              onClick={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                            >
                              {String.fromCharCode(65 + optIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && (
                        <small className="quiz-explanation">{q.explanation}</small>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="topbar-actions" style={{ marginTop: "14px", justifyContent: "flex-start" }}>
                {!quizSubmitted ? (
                  <button
                    type="button"
                    className="button small"
                    onClick={handleSubmitQuiz}
                  >
                    Check Answers ({Object.keys(selectedAnswers).length}/{quizQuestions.length})
                  </button>
                ) : (
                  <>
                    <span className="status-badge live">
                      Score: {quizScore}/{quizQuestions.length}
                    </span>
                    <button
                      type="button"
                      className="button button-outline small"
                      onClick={() => {
                        setSelectedAnswers({});
                        setQuizSubmitted(false);
                      }}
                    >
                      Retry Quiz
                    </button>
                  </>
                )}
              </div>
            </section>
          </div>

          {/* Smart Resource Picks + Learned Recent Experience */}
          <div className="content-grid" style={{ marginTop: "18px" }}>
            <section className="panel table-panel">
              <div className="panel-title">
                <div>
                  <h2>Smart Resource Picks for You</h2>
                  <small className="muted">
                    Prioritizes undownloaded materials needed for upcoming exams over files you already downloaded.
                  </small>
                </div>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => {
                    restoreRecommendations();
                    setRecVersion((v) => v + 1);
                  }}
                >
                  Reset dismissed
                </button>
              </div>
              {recommendations.length === 0 ? (
                <p className="muted">No materials uploaded yet or all suggestions dismissed.</p>
              ) : (
                <div className="manage-list">
                  {recommendations.map(({ material: m, reason }) => (
                    <article className="material-row" key={m.id}>
                      <div className="grow">
                        <b>{m.title}</b>
                        <small>
                          <strong>Why recommended:</strong> {reason}
                        </small>
                      </div>
                      <div className="material-actions">
                        <button
                          type="button"
                          className="button button-outline small"
                          onClick={() => setPreviewItem(m)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="button small"
                          onClick={() => downloadMaterialItem(m, profile)}
                        >
                          Download
                        </button>
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => {
                            dismissRecommendation(m.id);
                            setRecVersion((v) => v + 1);
                          }}
                        >
                          Dismiss
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="panel table-panel">
              <div className="panel-title">
                <div>
                  <h2>Recent Learning Activity ({experienceEvents.length})</h2>
                  <small className="muted">
                    Logins, installed app opens, previews, and downloads used to tailor your Study Hub.
                  </small>
                </div>
                <Link className="status-badge soon" to="/feedback">
                  Reviews ({myReviewsCount}) →
                </Link>
              </div>
              {experienceEvents.length === 0 ? (
                <p className="muted">
                  Your learning pattern will start building automatically as you log in, open the app, and download notes.
                </p>
              ) : (
                <div className="manage-list">
                  {experienceEvents.slice(0, 6).map((ev, idx) => (
                    <div className="manage-row" key={ev.id || idx}>
                      <div>
                        <b>
                          {ev.event_type === "material_download"
                            ? "📥 Downloaded material"
                            : ev.event_type === "material_preview"
                              ? "👁 Previewed material"
                              : ev.event_type === "app_open"
                                ? "📱 Opened installed app"
                                : "🔑 Signed into portal"}
                        </b>
                        <small>
                          {ev.details || ev.unit || "Activity"} ·{" "}
                          {new Date(ev.created_at).toLocaleString()}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {showPersonalSection && (
        <div className="content-grid" style={{ marginTop: "18px" }}>
          <section className="panel">
            <h2>Edit Personal Information</h2>
            <p className="muted" style={{ marginTop: "-6px", marginBottom: "14px", fontSize: "0.86rem" }}>
              Your name and admission number are linked from the official class list. Add or update your personal details below anytime.
            </p>
            {loading ? (
              <p className="muted">Loading your account details…</p>
            ) : (
              <form onSubmit={handleSaveAccount}>
                <div className="two-inputs">
                  <div>
                    <label>Phone number</label>
                    <input
                      type="tel"
                      value={account.phone_number}
                      onChange={(e) => setAccount({ ...account, phone_number: e.target.value })}
                      placeholder="e.g. +254 712 345 678"
                    />
                  </div>
                  <div>
                    <label>Email address (optional)</label>
                    <input
                      type="email"
                      value={account.email}
                      onChange={(e) => setAccount({ ...account, email: e.target.value })}
                      placeholder="e.g. name@students.dkut.ac.ke"
                    />
                  </div>
                </div>

                <div className="two-inputs">
                  <div>
                    <label>Location / Hostel / Residence</label>
                    <input
                      type="text"
                      value={account.location}
                      onChange={(e) => setAccount({ ...account, location: e.target.value })}
                      placeholder="e.g. DeKUT Hostels, Bomas, Skuta, Nyeri Town"
                    />
                  </div>
                  <div>
                    <label>Year of study / Class group</label>
                    <input
                      type="text"
                      value={account.year_of_study}
                      onChange={(e) => setAccount({ ...account, year_of_study: e.target.value })}
                      placeholder="e.g. DS 1.1 / Year 1 Sem 1"
                    />
                  </div>
                </div>

                <div className="two-inputs">
                  <div>
                    <label>Course / Cohort</label>
                    <input
                      type="text"
                      value={account.campus_group}
                      onChange={(e) => setAccount({ ...account, campus_group: e.target.value })}
                      placeholder="BSc Data Science & Analytics"
                    />
                  </div>
                  <div>
                    <label>Emergency / Next-of-kin contact (optional)</label>
                    <input
                      type="text"
                      value={account.emergency_contact}
                      onChange={(e) => setAccount({ ...account, emergency_contact: e.target.value })}
                      placeholder="e.g. Guardian +254 7XX XXX XXX"
                    />
                  </div>
                </div>

                <label>Bio / Study interests / Notes about yourself</label>
                <textarea
                  rows="3"
                  value={account.bio}
                  onChange={(e) => setAccount({ ...account, bio: e.target.value })}
                  placeholder="e.g. Passionate about Python, Machine Learning & Basketball. Available for group study!"
                />

                <button type="submit" className="button" disabled={saving}>
                  {saving ? "Saving…" : "Save Personal Details"}
                </button>
                {account.updated_at && (
                  <small className="muted" style={{ display: "block", marginTop: "8px" }}>
                    Last updated: {new Date(account.updated_at).toLocaleString()}
                  </small>
                )}
                {status && <p className={status.type}>{status.text}</p>}
              </form>
            )}
          </section>

          <section className="panel dashboard-block">
            <h2>Account Overview</h2>
            <div className="manage-list">
              <div className="manage-row">
                <div>
                  <b>Registered Full Name</b>
                  <small>{fullStudentName}</small>
                </div>
                <span className="status-badge upcoming">Verified</span>
              </div>
              <div className="manage-row">
                <div>
                  <b>Admission Number</b>
                  <small>{cleanAdmission}</small>
                </div>
                <span className="status-badge upcoming">DS Student</span>
              </div>
              <div className="manage-row">
                <div>
                  <b>Profile Picture</b>
                  <small>
                    {activePhotoUrl
                      ? "Active — visible on your dashboard"
                      : photoRecord?.status === "rejected"
                        ? "Removed by Admin — please re-upload"
                        : "No photo uploaded yet"}
                  </small>
                </div>
                <span className={`status-badge ${activePhotoUrl ? "live" : "soon"}`}>
                  {activePhotoUrl ? "Uploaded" : "Pending"}
                </span>
              </div>
              <div className="manage-row">
                <div>
                  <b>Personal Bio</b>
                  <small>{account.bio || "Add a short bio or your study interests on the left."}</small>
                </div>
              </div>
              {account.emergency_contact && (
                <div className="manage-row">
                  <div>
                    <b>Emergency Contact</b>
                    <small>{account.emergency_contact}</small>
                  </div>
                </div>
              )}
              <div className="manage-row">
                <div>
                  <b>Portal App Version</b>
                  <small>
                    Running <code>{appUpdateState.currentVersion}</code>
                    {appUpdateState.checkMessage ? ` · ${appUpdateState.checkMessage}` : ""}
                  </small>
                </div>
                {appUpdateState.updateAvailable ? (
                  <button
                    type="button"
                    className="button small"
                    onClick={reopenUpdatePopup}
                  >
                    Update Available
                  </button>
                ) : (
                  <button
                    type="button"
                    className="button button-outline small"
                    disabled={appUpdateState.checking}
                    onClick={() => checkForAppUpdate({ manual: true })}
                  >
                    {appUpdateState.checking ? "Checking…" : "Check for Updates"}
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      <DocumentPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={(item) => downloadMaterialItem(item, profile)}
      />
    </main>
  );
}
