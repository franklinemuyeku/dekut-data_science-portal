import { useCallback, useEffect, useMemo, useState } from "react";
import DocumentPreviewModal from "../components/DocumentPreviewModal";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import { downloadAssignmentFile, listAssignments } from "../services/portalApi";
import { getAssignmentStatus, isImageFileName } from "../utils/validation";

export default function Assignments({ profile }) {
  const [items, setItems] = useState([]);
  const [filterMode, setFilterMode] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [previewItem, setPreviewItem] = useState(null);
  const [now, setNow] = useState(() => new Date());

  const loadAssignments = useCallback(() => {
    listAssignments().then(({ data, error }) => {
      setItems(data || []);
      if (error) setErrorMsg(error.message);
      setLoading(false);
    });
  }, []);

  usePortalRefresh(loadAssignments);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  const counts = useMemo(() => {
    let active = 0;
    let past = 0;
    for (const a of items) {
      if (getAssignmentStatus(a, now).label === "Past due") past += 1;
      else active += 1;
    }
    return { all: items.length, active, past };
  }, [items, now]);

  const visibleItems = useMemo(() => {
    if (filterMode === "ACTIVE") {
      return items.filter((a) => getAssignmentStatus(a, now).label !== "Past due");
    }
    if (filterMode === "PAST") {
      return items.filter((a) => getAssignmentStatus(a, now).label === "Past due");
    }
    return items;
  }, [items, filterMode, now]);

  async function handleDownload(item) {
    setErrorMsg("");
    const { error } = await downloadAssignmentFile(item, profile);
    if (error) setErrorMsg(error.message);
  }

  return (
    <main className="page">
      <header className="page-head">
        <p className="eyebrow">COURSEWORK REMINDERS</p>
        <h1>Assignments</h1>
        <p className="muted">
          Track upcoming deadlines, assignment instructions, photos, and PDFs posted by the admin.
        </p>
      </header>

      {errorMsg && <p className="error">{errorMsg}</p>}

      {!loading && items.length > 0 && (
        <div className="pill-tabs" style={{ marginBottom: "18px" }}>
          <button
            type="button"
            className={`pill ${filterMode === "ALL" ? "active" : ""}`}
            onClick={() => setFilterMode("ALL")}
          >
            All ({counts.all})
          </button>
          <button
            type="button"
            className={`pill ${filterMode === "ACTIVE" ? "active" : ""}`}
            onClick={() => setFilterMode("ACTIVE")}
          >
            Upcoming &amp; Due ({counts.active})
          </button>
          <button
            type="button"
            className={`pill ${filterMode === "PAST" ? "active" : ""}`}
            onClick={() => setFilterMode("PAST")}
          >
            Past Due ({counts.past})
          </button>
        </div>
      )}

      <div className="assignment-list">
        {visibleItems.map((a) => {
          const status = getAssignmentStatus(a, now);
          const hasPhoto = Boolean(a.file_name && isImageFileName(a.file_name) && a.signed_url);
          return (
            <article className="panel" key={a.id}>
              <div className="assignment-card-head">
                <div>
                  <p className="eyebrow">
                    {a.unit || "DATA SCIENCE"}
                    {a.lecturer ? ` · ${a.lecturer}` : ""}
                  </p>
                  <h2>{a.title}</h2>
                  <p className="assignment-meta">
                    Due{" "}
                    <strong>
                      {new Date(`${a.due_date}T00:00:00`).toLocaleDateString("en", {
                        weekday: "short",
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                      })}
                    </strong>
                    {a.due_time ? ` at ${a.due_time.slice(0, 5)}` : ""}
                  </p>
                </div>
                <span className={`status-badge ${status.tone}`}>{status.label}</span>
              </div>

              {a.instructions && (
                <p className="announcement-body" style={{ marginTop: "12px" }}>
                  {a.instructions}
                </p>
              )}

              {hasPhoto && (
                <div className="assignment-photo-wrap">
                  <img
                    className="assignment-photo"
                    src={a.signed_url}
                    alt={a.title}
                  />
                </div>
              )}

              {a.file_path && (
                <div className="assignment-actions">
                  <button
                    type="button"
                    className="button button-outline small"
                    onClick={() => setPreviewItem(a)}
                  >
                    View {hasPhoto ? "photo" : "document"}
                  </button>
                  <button
                    type="button"
                    className="button small"
                    onClick={() => handleDownload(a)}
                  >
                    {hasPhoto
                      ? `Download photo (${a.file_name})`
                      : `Download ${a.file_name || "PDF"}`}
                  </button>
                </div>
              )}
            </article>
          );
        })}

        {loading && (
          <section className="panel">
            <p className="muted">Loading assignments…</p>
          </section>
        )}

        {!loading && !errorMsg && visibleItems.length === 0 && (
          <section className="panel">
            <p className="muted">
              {items.length === 0
                ? "No assignments have been posted yet."
                : "No assignments match this filter."}
            </p>
          </section>
        )}
      </div>

      <DocumentPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={handleDownload}
      />
    </main>
  );
}
