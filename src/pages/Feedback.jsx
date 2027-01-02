import { useCallback, useState } from "react";
import { listMyReviews, submitStudentReview } from "../services/portalApi";
import { usePortalRefresh } from "../utils/usePortalRefresh";

const CATEGORIES = [
  "Review",
  "Timetable Change",
  "Assignment / Material",
  "Other"
];

export default function Feedback({ profile }) {
  const [category, setCategory] = useState("Review");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [myReviews, setMyReviews] = useState([]);
  const [loadingQueue, setLoadingQueue] = useState(true);

  const loadQueue = useCallback(async () => {
    if (!profile?.admission_number) {
      setLoadingQueue(false);
      return;
    }
    const { data } = await listMyReviews(profile.admission_number);
    setMyReviews(data || []);
    setLoadingQueue(false);
  }, [profile?.admission_number]);

  usePortalRefresh(loadQueue);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    if (!subject.trim() || !message.trim()) {
      return setStatus({ type: "error", text: "Please fill in both subject and message." });
    }

    setBusy(true);
    const { error } = await submitStudentReview({ category, subject, message }, profile);
    setBusy(false);

    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({
        type: "success",
        text: "Your review has been submitted and is now in queue awaiting the administrator's review."
      });
      setSubject("");
      setMessage("");
      await loadQueue();
    }
  }

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">STUDENT VOICE &amp; REVIEW QUEUE</p>
        <h1>Write to Admin</h1>
        <p className="muted">
          Send portal reviews, report timetable changes, or request updates directly to the administrator and track your review status below.
        </p>
      </header>

      <div className="content-grid">
        <section className="panel">
          <h2>Send a review or change request</h2>
          <form onSubmit={handleSubmit}>
            <label>Sending as</label>
            <input value={profile?.admission_number || ""} disabled />

            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <label>Subject</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Change of Monday SMA 1108 RC13 venue / Portal feedback"
            />

            <label>Message</label>
            <textarea
              required
              rows="5"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your review or describe the timetable/class change..."
            />

            <button className="button" disabled={busy}>
              {busy ? "Sending…" : "Send to Admin"}
            </button>
          </form>
          {status && <p className={status.type}>{status.text}</p>}
        </section>

        <section className="panel dashboard-block">
          <div className="panel-title">
            <div>
              <p className="eyebrow" style={{ marginBottom: "4px" }}>
                STATUS TRACKER
              </p>
              <h2>My Review Queue ({myReviews.length})</h2>
            </div>
            <button
              type="button"
              className="button button-outline small"
              onClick={loadQueue}
            >
              Refresh
            </button>
          </div>

          {loadingQueue ? (
            <p className="muted">Checking your review queue…</p>
          ) : myReviews.length === 0 ? (
            <p className="muted">
              You haven&apos;t sent any reviews yet. Once you submit one, it will appear here as <strong>In Queue</strong> until the admin marks it <strong>Reviewed &amp; Worked On</strong>.
            </p>
          ) : (
            <div className="manage-list">
              {myReviews.map((r) => {
                const isReviewed = r.status === "reviewed";
                return (
                  <article
                    key={r.id}
                    className={`review-queue-item ${isReviewed ? "is-reviewed" : "is-queued"}`}
                  >
                    <div className="review-queue-head">
                      <b>
                        [{r.category}] {r.subject}
                      </b>
                      <span className={`status-badge ${isReviewed ? "live" : "soon"}`}>
                        {isReviewed ? "✓ Reviewed & Worked On" : "⏳ In Queue"}
                      </span>
                    </div>
                    <small className="muted">
                      Sent {new Date(r.created_at).toLocaleString()}
                    </small>
                    <p className="review-queue-msg">{r.message}</p>
                    <p className={`review-queue-note ${isReviewed ? "ok" : ""}`}>
                      {isReviewed
                        ? "Alert: Your review has been marked reviewed and is being worked on by the portal administrator."
                        : "Status: In queue — waiting for the portal administrator to review."}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
