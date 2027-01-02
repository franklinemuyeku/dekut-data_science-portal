import { useCallback, useState } from "react";
import { listAnnouncements } from "../services/portalApi";
import { speakText, stopSpeaking } from "../utils/i18n";
import { usePortalRefresh } from "../utils/usePortalRefresh";

export default function Announcements() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const loadNotices = useCallback(() => {
    listAnnouncements().then(({ data, error }) => {
      setItems(data || []);
      if (error) setErrorMsg(error.message);
      setLoading(false);
    });
  }, []);

  usePortalRefresh(loadNotices);

  return (
    <main className="page">
      <header className="page-head page-head-row">
        <div>
          <p className="eyebrow">CLASS CHANGES & UPDATES</p>
          <h1>Announcements</h1>
          <p className="muted">
            Class schedule changes, room updates, cancellations, and important notices from your portal administrator.
          </p>
        </div>
        <button
          type="button"
          className="button button-outline small"
          onClick={stopSpeaking}
          title="Stop text-to-speech playback"
        >
          🔇 Stop Audio
        </button>
      </header>
      {errorMsg && <p className="error">{errorMsg}</p>}
      <div className="announcement-list">
        {items.map((a) => (
          <article className="panel" key={a.id}>
            <div className="panel-title">
              <p className="eyebrow" style={{ marginBottom: 0 }}>
                {new Date(a.created_at).toLocaleString()}
              </p>
              <button
                type="button"
                className="button button-outline small"
                onClick={() => speakText(`${a.title}. ${a.body}`)}
              >
                🔊 Read aloud
              </button>
            </div>
            <h2>{a.title}</h2>
            <p className="announcement-body">{a.body}</p>
          </article>
        ))}
        {loading && (
          <section className="panel">
            <p className="muted">Loading announcements…</p>
          </section>
        )}
        {!loading && !errorMsg && items.length === 0 && (
          <section className="panel">
            <p className="muted">There are no announcements yet.</p>
          </section>
        )}
      </div>
    </main>
  );
}
