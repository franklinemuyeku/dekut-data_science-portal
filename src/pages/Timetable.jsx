import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listAnnouncements, listExamAnnouncements, listLessons } from "../services/portalApi";
import { detectScheduleClashes } from "../utils/ecosystemInsights";
import { downloadTimetablePdf } from "../utils/timetablePdf";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import {
  WEEKDAYS,
  getLessonStatus,
  getScheduleBriefing
} from "../utils/validation";

export default function Timetable() {
  const [lessons, setLessons] = useState([]);
  const [examNotices, setExamNotices] = useState([]);
  const [latestNotice, setLatestNotice] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadTimetable = useCallback(() => {
    Promise.all([
      listLessons(),
      listAnnouncements({ limit: 1 }),
      listExamAnnouncements()
    ]).then(([lessonsRes, noticesRes, examRes]) => {
      setLessons(lessonsRes.data || []);
      setLatestNotice((noticesRes.data || [])[0] || null);
      setExamNotices(examRes.data || []);
      if (lessonsRes.error) setErrorMsg(lessonsRes.error.message);
      setLoading(false);
    });
  }, []);

  usePortalRefresh(loadTimetable);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const briefing = useMemo(() => getScheduleBriefing(lessons, now), [lessons, now]);
  const clashes = useMemo(
    () => detectScheduleClashes(lessons, examNotices),
    [lessons, examNotices]
  );
  const { todayName, isWeekend, rolledOverToNextDay, reminderDay, reminderLessons } = briefing;
  const activeFilter = selectedFilter ?? reminderDay;

  const visible = useMemo(() => {
    if (activeFilter === "ALL") return lessons;
    return lessons.filter((l) => l.day_of_week === activeFilter);
  }, [lessons, activeFilter]);

  function getBannerHeading() {
    if (isWeekend) {
      return `It's ${todayName} — Next Monday's planned classes (${reminderLessons.length})`;
    }
    if (rolledOverToNextDay) {
      const nextLabel = reminderDay === "Monday" ? "Monday" : `Tomorrow (${reminderDay})`;
      return `${todayName}'s classes have ended — ${nextLabel}'s planned classes (${reminderLessons.length})`;
    }
    return `It's ${todayName} — Today's planned classes (${reminderLessons.length})`;
  }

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
          <h2>{getBannerHeading()}</h2>
          <p>
            {reminderLessons.length > 0
              ? reminderLessons
                  .map(
                    (l) =>
                      `${l.start_time?.slice(0, 5)} ${l.title}${l.lecturer ? ` (${l.lecturer})` : ""}`
                  )
                  .join(" · ")
              : `No default classes scheduled for ${reminderDay}.`}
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

      {clashes.allClashes.length > 0 && (
        <section className="clash-alert-box" role="alert">
          <div>
            <strong>⚠ Schedule Overlap Detected ({clashes.allClashes.length}):</strong>{" "}
            {clashes.allClashes[0].kind} ({clashes.allClashes[0].day}) —{" "}
            {clashes.allClashes[0].summary}
          </div>
          <Link className="button button-outline small" to="/study-hub">
            Plan Study Slots →
          </Link>
        </section>
      )}

      <div className="pill-tabs">
        <button
          type="button"
          className={`pill ${activeFilter === "ALL" ? "active" : ""}`}
          onClick={() => setSelectedFilter("ALL")}
        >
          All week ({lessons.length})
        </button>
        {WEEKDAYS.map((day) => {
          const count = lessons.filter((l) => l.day_of_week === day).length;
          let label = day;
          if (!isWeekend && day === todayName && !rolledOverToNextDay) {
            label = `Today · ${day}`;
          } else if (rolledOverToNextDay && day === reminderDay) {
            label = day === "Monday" ? "Next · Monday" : `Tomorrow · ${day}`;
          }
          return (
            <button
              key={day}
              type="button"
              className={`pill ${activeFilter === day ? "active" : ""}`}
              onClick={() => setSelectedFilter(day)}
            >
              {label} ({count})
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
                  const st = getLessonStatus(l, now);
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
            {activeFilter === "ALL"
              ? "No weekly classes have been added yet."
              : `No default classes scheduled for ${activeFilter}.`}
          </p>
        )}
      </section>
    </main>
  );
}
