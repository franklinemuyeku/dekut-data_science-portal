import { useState } from "react";
import { submitStudentReview } from "../services/portalApi";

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
        text: "Your message has been sent to the portal administrator."
      });
      setSubject("");
      setMessage("");
    }
  }

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">STUDENT VOICE</p>
        <h1>Write to Admin</h1>
        <p className="muted">
          Send portal reviews, report timetable changes, or request updates directly to the administrator.
        </p>
      </header>

      <section className="panel" style={{ maxWidth: "700px" }}>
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
    </main>
  );
}
