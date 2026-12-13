import { useCallback, useState } from "react";
import { listAnnouncements } from "../services/portalApi";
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
      <header className="page-head">
        <p className="eyebrow">CLASS CHANGES & UPDATES</p>
        <h1>Announcements</h1>
        <p className="muted">
          Class schedule changes, room updates, cancellations, and important notices from your portal administrator.
        </p>
      </header>
      {errorMsg && <p className="error">{errorMsg}</p>}
      <div className="announcement-list">
        {items.map((a) => (
          <article className="panel" key={a.id}>
            <p className="eyebrow">{new Date(a.created_at).toLocaleString()}</p>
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
