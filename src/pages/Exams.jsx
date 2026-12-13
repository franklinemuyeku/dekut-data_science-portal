import { useCallback, useEffect, useMemo, useState } from "react";
import { listExamAnnouncements } from "../services/portalApi";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import { getExamStatus } from "../utils/validation";

export default function Exams() {
  const [items, setItems] = useState([]);
  const [filterType, setFilterType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [now, setNow] = useState(() => new Date());

  const loadExams = useCallback(() => {
    listExamAnnouncements().then(({ data, error }) => {
      setItems(data || []);
      if (error) setErrorMsg(error.message);
      setLoading(false);
    });
  }, []);

  usePortalRefresh(loadExams);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const visibleItems = useMemo(() => {
    if (filterType === "ALL") return items;
    return items.filter(
      (ex) => String(ex.exam_type || "CAT").toUpperCase() === filterType
    );
  }, [items, filterType]);

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">SPECIAL ASSESSMENT BRIEFING</p>
        <h1>CATs &amp; Exams Announcements</h1>
        <p className="muted">
          Official dates, start times, venues, and instructions for upcoming CATs and Exams posted by the admin.
        </p>
      </header>

      {errorMsg && <p className="error">{errorMsg}</p>}

      <div className="pill-tabs" style={{ marginBottom: "18px" }}>
        {[
          { key: "ALL", label: `All (${items.length})` },
          {
            key: "CAT",
            label: `CATs (${items.filter((x) => String(x.exam_type || "CAT").toUpperCase() === "CAT").length})`
          },
          {
            key: "EXAM",
            label: `Exams (${items.filter((x) => String(x.exam_type || "").toUpperCase() === "EXAM").length})`
          }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`pill ${filterType === tab.key ? "active" : ""}`}
            onClick={() => setFilterType(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <section className="panel dashboard-block table-panel">
        <div className="panel-title">
          <div>
            <p className="eyebrow" style={{ marginBottom: "4px" }}>
              ASSESSMENT TIMELINE
            </p>
            <h2>Scheduled CATs &amp; Exams</h2>
          </div>
          <span className="status-badge soon">
            {visibleItems.length} {visibleItems.length === 1 ? "Schedule" : "Schedules"}
          </span>
        </div>

        {loading ? (
          <p className="muted">Loading CAT &amp; Exam announcements…</p>
        ) : visibleItems.length === 0 ? (
          <p className="muted">
            {filterType === "ALL"
              ? "No CAT or Exam announcements have been posted by the admin yet."
              : `No ${filterType} announcements posted yet.`}
          </p>
        ) : (
          visibleItems.map((ex) => {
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
        )}
      </section>
    </main>
  );
}
