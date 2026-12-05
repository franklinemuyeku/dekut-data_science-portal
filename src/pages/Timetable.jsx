import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listAnnouncements, listLessons } from "../services/portalApi";
import { downloadTimetablePdf } from "../utils/timetablePdf";
import {
  WEEKDAYS,
  getLessonStatus,
  getTargetTimetableDay
} from "../utils/validation";

export default function Timetable() {
  const [lessons, setLessons] = useState([]);
  const [latestNotice, setLatestNotice] = useState(null);
  const { day: targetDay, isWeekend, todayName } = getTargetTimetableDay();
  const [filter, setFilter] = useState(targetDay);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    Promise.all([listLessons(), listAnnouncements({ limit: 1 })]).then(
      ([lessonsRes, noticesRes]) => {
        setLessons(lessonsRes.data || []);
        setLatestNotice((noticesRes.data || [])[0] || null);
        if (lessonsRes.error) setErrorMsg(lessonsRes.error.message);
        setLoading(false);
      }
    );
  }, []);

  const targetDayLessons = useMemo(
    () => lessons.filter((l) => l.day_of_week === targetDay),
    [lessons, targetDay]
  );

  const visible = useMemo(() => {
    if (filter === "ALL") return lessons;
    return lessons.filter((l) => l.day_of_week === filter);
  }, [lessons, filter]);

  return (
    <main className="page">
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">DEFAULT WEEKLY TIMETABLE (MONDAY – FRIDAY)</p>
          <h1>Lesson timetable</h1>
          <p className="muted">
            Default weekly class schedule, lecturers, venues, and automatic daily reminders.
          </p>
        </div>
        <button
          type="button"
          className="button small"
          disabled={loading}
          onClick={() => downloadTimetablePdf(lessons)}
        >
          Download Timetable (PDF)
        </button>
      </header>

      <section className="day-reminder-banner">
        <div>
          <h2>
            {isWeekend
              ? `It's ${todayName} — Next Monday's planned classes (${targetDayLessons.length})`
              : `It's ${todayName} — Today's planned classes (${targetDayLessons.length})`}
          </h2>
          <p>
            {targetDayLessons.length > 0
              ? targetDayLessons
                  .map(
                    (l) =>
                      `${l.start_time?.slice(0, 5)} ${l.title}${l.lecturer ? ` (${l.lecturer})` : ""}`
                  )
                  .join(" · ")
              : `No default classes scheduled for ${targetDay}.`}
          </p>
        </div>
        {latestNotice && (
          <Link className="button button-outline small" to="/announcements">
            Class changes / Notices →
          </Link>
        )}
      </section>

      {latestNotice && (
        <p className="muted" style={{ marginTop: "-6px", marginBottom: "14px" }}>
          Latest notice: <strong>{latestNotice.title}</strong> — {latestNotice.body}
        </p>
      )}

      <div className="pill-tabs">
        <button
          type="button"
          className={`pill ${filter === "ALL" ? "active" : ""}`}
          onClick={() => setFilter("ALL")}
        >
          All week ({lessons.length})
        </button>
        {WEEKDAYS.map((day) => {
          const count = lessons.filter((l) => l.day_of_week === day).length;
          return (
            <button
              key={day}
              type="button"
              className={`pill ${filter === day ? "active" : ""}`}
              onClick={() => setFilter(day)}
            >
              {day === targetDay && !isWeekend ? `Today · ${day}` : day} ({count})
            </button>
          );
        })}
      </div>

      <section className="panel table-panel">
        {errorMsg && <p className="error">{errorMsg}</p>}
        {loading ? (
          <p>Loading timetable…</p>
        ) : visible.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Status</th>
                  <th>Lesson / Unit</th>
                  <th>Lecturer</th>
                  <th>Time</th>
                  <th>Venue</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((l) => {
                  const st = getLessonStatus(l);
                  return (
                    <tr key={l.id}>
                      <td>
                        <strong>{l.day_of_week || "—"}</strong>
                      </td>
                      <td>
                        <span className={`status-badge ${st.tone}`}>{st.label}</span>
                      </td>
                      <td>
                        <b>{l.title}</b>
                      </td>
                      <td>{l.lecturer || "TBA"}</td>
                      <td>
                        {l.start_time?.slice(0, 5)}–{l.end_time?.slice(0, 5)}
                      </td>
                      <td>{l.venue || "TBA"}</td>
                      <td>{l.description || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">
            {filter === "ALL"
              ? "No weekly classes have been added yet."
              : `No default classes scheduled for ${filter}.`}
          </p>
        )}
      </section>
    </main>
  );
}
