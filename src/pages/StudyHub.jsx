import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import {
  downloadMaterialItem,
  listAssignments,
  listExamAnnouncements,
  listLessons,
  listMaterials
} from "../services/portalApi";
import {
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
import { usePortalRefresh } from "../utils/usePortalRefresh";
import { WEEKDAYS } from "../utils/validation";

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

export default function StudyHub({ profile }) {
  const [lessons, setLessons] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [examNotices, setExamNotices] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState(null);

  const admission = profile?.admission_number || "student";
  const [studyPlan, setStudyPlan] = useState(() => getStudyPlan(admission));
  const [newDay, setNewDay] = useState("Monday");
  const [newTime, setNewTime] = useState("18:00 – 19:30");
  const [newTopic, setNewTopic] = useState("");
  const [recVersion, setRecVersion] = useState(0);

  // Interactive Practice Quiz state
  const [quizTopic, setQuizTopic] = useState("all");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const loadData = useCallback(() => {
    Promise.all([
      listLessons(),
      listAssignments(),
      listExamAnnouncements(),
      listMaterials()
    ]).then(([lesRes, asgRes, exRes, matRes]) => {
      setLessons(lesRes.data || []);
      setAssignments(asgRes.data || []);
      setExamNotices(exRes.data || []);
      setMaterials(matRes.data || []);
      setLoading(false);
    });
  }, []);

  usePortalRefresh(loadData);

  useEffect(() => {
    setStudyPlan(getStudyPlan(admission));
  }, [admission]);

  const now = new Date();
  const analytics = useMemo(
    () =>
      buildStudentAnalytics(
        {
          admissionNumber: admission,
          assignments,
          examAnnouncements: examNotices,
          materials,
          studyPlan
        },
        now
      ),
    [admission, assignments, examNotices, materials, studyPlan]
  );

  const clashes = useMemo(
    () => detectScheduleClashes(lessons, examNotices),
    [lessons, examNotices]
  );

  const recommendations = useMemo(
    () =>
      buildSmartRecommendations(
        { materials, assignments, examAnnouncements: examNotices },
        now,
        5
      ),
    [materials, assignments, examNotices, recVersion]
  );

  const quizQuestions = useMemo(() => generateRevisionQuiz(quizTopic), [quizTopic]);

  function updatePlan(next) {
    setStudyPlan(next);
    saveStudyPlan(admission, next);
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
    const generated = generateSmartRevisionSlots(lessons, examNotices, assignments, now);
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
    recordQuizResult(admission, correct, quizQuestions.length);
    setQuizSubmitted(true);
  }

  const quizScore = quizSubmitted
    ? quizQuestions.filter((q) => selectedAnswers[q.id] === q.answerIndex).length
    : 0;

  return (
    <main className="page">
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">LEARNING ANALYTICS &amp; ACADEMIC SUPPORT</p>
          <h1>Study Hub &amp; Smart Revision Planner</h1>
          <p className="muted">
            Supportive learning progress insights, clash detection, weekly revision planner, practice quizzes, and smart resource picks.
          </p>
        </div>
        <Link className="button button-outline small" to="/exams">
          View DS 1.1 Exam Dates →
        </Link>
      </header>

      {/* 4.2 Student Learning Analytics Overview */}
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
          <span>Schedule Overlaps</span>
          <strong>{clashes.allClashes.length}</strong>
        </div>
      </div>

      {/* Explainable supportive recommendations (never automated failure labels) */}
      <section className="panel dashboard-block" style={{ marginBottom: "18px" }}>
        <div className="panel-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: "4px" }}>
              EARLY ACADEMIC SUPPORT
            </p>
            <h2>Supportive Study Insights</h2>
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
              <span className={`status-badge ${nudge.tone}`}>Advisory</span>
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
        {/* 4.3 Weekly Study & Exam Revision Planner */}
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Weekly Study &amp; Revision Planner</h2>
              <small className="muted">
                Allocates revision slots around your classes and upcoming exam deadlines.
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
                No study blocks yet. Click <strong>⚡ Auto-Suggest Slots</strong> to build a revision schedule from your timetable and exams!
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

        {/* 4.1 Free Interactive Revision Quiz Generator */}
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Practice Revision Quiz</h2>
              <small className="muted">
                Self-check questions with explanations (verify exact details with lecturer PDFs).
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

      {/* 4.4 Smart Resource Recommendations */}
      <section className="panel table-panel" style={{ marginTop: "18px" }}>
        <div className="panel-title">
          <div>
            <h2>Smart Learning Resource Picks</h2>
            <small className="muted">
              Matched to your upcoming DS 1.1 exams and active assignments.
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

      <DocumentPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={(item) => downloadMaterialItem(item, profile)}
      />
    </main>
  );
}
