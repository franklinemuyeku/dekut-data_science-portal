import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DocumentPreviewModal from "./DocumentPreviewModal";
import { usePortalRefresh } from "../utils/usePortalRefresh";
import {
  createTimelinePost,
  downloadMaterialItem,
  listTimelinePosts,
  removeTimelinePost
} from "../services/portalApi";
import { isAdminAdmission } from "../utils/validation";

function renderBodyWithLinks(text) {
  const str = String(text || "");
  if (!str) return null;
  const parts = str.split(/(https?:\/\/[^\s]+)/gi);
  return parts.map((part, idx) => {
    if (/^https?:\/\//i.test(part)) {
      return (
        <a key={idx} href={part} target="_blank" rel="noreferrer">
          {part}
        </a>
      );
    }
    return part;
  });
}

function getInitials(name, admission) {
  const clean = String(name || "").trim();
  if (clean) return clean.slice(0, 2).toUpperCase();
  const adm = String(admission || "").trim();
  return adm ? adm.slice(-4) : "DS";
}

export default function TimelineBlock({
  profile,
  limit = null,
  showHeaderLink = false,
  filterType = "ALL"
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [status, setStatus] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);

  const isAdmin = Boolean(
    profile?.role === "admin" && isAdminAdmission(profile?.admission_number)
  );

  const loadPosts = useCallback(async () => {
    const { data, error } = await listTimelinePosts({ limit });
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setPosts(data || []);
    }
    setLoading(false);
  }, [limit]);

  usePortalRefresh(loadPosts);

  const visiblePosts = useMemo(() => {
    if (filterType === "ALL") return posts;
    if (filterType === "MEDIA") {
      return posts.filter((p) => p.media_type === "image" || p.media_type === "video" || p.media_type === "audio");
    }
    if (filterType === "LINKS") {
      return posts.filter((p) => Boolean(p.link_url) || /https?:\/\//i.test(p.body || ""));
    }
    if (filterType === "FILES") {
      return posts.filter((p) => Boolean(p.media_path) && p.media_type !== "image" && p.media_type !== "video" && p.media_type !== "audio");
    }
    return posts;
  }, [posts, filterType]);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);
    setBusy(true);
    const { error } = await createTimelinePost({ body, link_url: linkUrl }, mediaFile, profile);
    setBusy(false);

    if (error) {
      setStatus({ type: "error", text: error.message });
      return;
    }

    setBody("");
    setLinkUrl("");
    setMediaFile(null);
    e.target.reset();
    setStatus({ type: "success", text: "Shared to Group Timeline." });
    await loadPosts();
  }

  async function handleDelete(post) {
    if (!isAdmin) return;
    if (!confirm("Delete this timeline post?")) return;
    setDeletingId(post.id);
    setStatus(null);
    const { error } = await removeTimelinePost(post);
    setDeletingId("");
    if (error) {
      setStatus({ type: "error", text: error.message });
    } else {
      setStatus({ type: "success", text: "Timeline post deleted." });
      await loadPosts();
    }
  }

  async function handleDownloadMedia(post) {
    setStatus(null);
    const { error } = await downloadMaterialItem(
      {
        id: post.id,
        title: post.media_name || "Timeline Media",
        file_path: post.media_path,
        file_name: post.media_name || "shared-file",
        blobUrl: post.blobUrl
      },
      profile
    );
    if (error) setStatus({ type: "error", text: error.message });
  }

  return (
    <section
      className="panel table-panel dashboard-block exam-special-panel"
      aria-label="Class Timeline"
    >
      <div className="panel-title">
        <div>
          <p className="eyebrow" style={{ marginBottom: "4px" }}>
            GROUP TIMELINE &amp; MEDIA SHARE
          </p>
          <h2>Class Timeline</h2>
        </div>
        {showHeaderLink ? (
          <Link className="status-badge soon" to="/timeline">
            Full timeline →
          </Link>
        ) : (
          <span className="status-badge soon">
            {visiblePosts.length} {visiblePosts.length === 1 ? "Post" : "Posts"}
          </span>
        )}
      </div>

      <form className="timeline-composer" onSubmit={handleSubmit}>
        <label>Share an update, note, or question with the class</label>
        <textarea
          rows="2"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write something to the Data Science group or paste a study note..."
        />
        <div className="two-inputs">
          <div>
            <label>Share a link (optional)</label>
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://colab.research.google.com/..."
            />
          </div>
          <div>
            <label>Attach photo, video, audio, or file (optional)</label>
            <input
              type="file"
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md,.json,.ipynb,.py,.sql,.r,.zip"
              onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>
        <div className="timeline-composer-foot">
          <small className="muted">
            {mediaFile
              ? `Attached: ${mediaFile.name}`
              : "Members can post text, links, photos & media. Only the admin can delete posts."}
          </small>
          <button type="submit" className="button small" disabled={busy}>
            {busy ? "Posting…" : "Post to Timeline"}
          </button>
        </div>
      </form>

      {status && (
        <p className={status.type} style={{ marginTop: "10px" }}>
          {status.text}
        </p>
      )}

      <div className="timeline-feed">
        {loading ? (
          <p className="muted">Loading class timeline…</p>
        ) : visiblePosts.length === 0 ? (
          <p className="muted">
            No timeline posts yet. Be the first to share a note, photo, link, or file!
          </p>
        ) : (
          visiblePosts.map((post) => {
            const mediaSrc = post.signed_url || post.blobUrl || null;
            const previewTarget = post.media_path
              ? {
                  id: post.id,
                  title: post.media_name || "Shared media",
                  file_path: post.media_path,
                  file_name: post.media_name || "shared-file",
                  blobUrl: post.blobUrl
                }
              : null;

            return (
              <article className="timeline-post" key={post.id}>
                <div className="timeline-post-head">
                  <div className="timeline-author">
                    <span className="date-chip exam-date-chip timeline-avatar">
                      {getInitials(post.author_name, post.author_admission)}
                    </span>
                    <div>
                      <b>{post.author_name || "Member"}</b>
                      <small className="muted">
                        {post.author_admission} ·{" "}
                        {new Date(post.created_at).toLocaleString()}
                      </small>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      className="text-button"
                      disabled={deletingId === post.id}
                      onClick={() => handleDelete(post)}
                    >
                      {deletingId === post.id ? "Deleting…" : "Delete post"}
                    </button>
                  )}
                </div>

                {post.body && (
                  <p className="timeline-body">{renderBodyWithLinks(post.body)}</p>
                )}

                {post.link_url && (
                  <a
                    className="timeline-link-card"
                    href={post.link_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>🔗 {post.link_url}</span>
                    <small>Open ↗</small>
                  </a>
                )}

                {post.media_path && (
                  <div className="timeline-media-box">
                    {post.media_type === "image" && mediaSrc && (
                      <img
                        src={mediaSrc}
                        alt={post.media_name || "Shared photo"}
                        className="timeline-media-img"
                        onClick={() => setPreviewItem(previewTarget)}
                      />
                    )}
                    {post.media_type === "video" && mediaSrc && (
                      <video controls className="timeline-media-video" src={mediaSrc} />
                    )}
                    {post.media_type === "audio" && mediaSrc && (
                      <audio controls className="timeline-media-audio" src={mediaSrc} />
                    )}
                    <div className="timeline-media-bar">
                      <small className="muted">
                        <strong>{post.media_name || "Shared attachment"}</strong>
                      </small>
                      <div className="material-actions">
                        <button
                          type="button"
                          className="button button-outline small"
                          onClick={() => setPreviewItem(previewTarget)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="button small"
                          onClick={() => handleDownloadMedia(post)}
                        >
                          Download
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      <DocumentPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={async (item) => {
          await downloadMaterialItem(item, profile);
        }}
      />
    </section>
  );
}
