import { useEffect, useState } from "react";
import { getMaterialPreviewUrl } from "../services/portalApi";
import { getFileKind } from "../utils/validation";

export default function DocumentPreviewModal({ item, onClose, onDownload }) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDemoText, setIsDemoText] = useState(false);
  const [textContent, setTextContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!item) return undefined;
    let cancelled = false;
    let createdObjectUrl = "";

    async function loadPreview() {
      setLoading(true);
      setErrorMsg("");
      setTextContent("");
      setPreviewUrl("");
      setIsDemoText(false);

      const res = await getMaterialPreviewUrl(item);
      if (cancelled) {
        if (res.isDemoText && res.url) URL.revokeObjectURL(res.url);
        return;
      }
      if (res.error || !res.url) {
        setErrorMsg(res.error?.message || "Unable to load preview.");
        setLoading(false);
        return;
      }

      if (res.isDemoText || res.isObjectUrl) createdObjectUrl = res.url;
      setPreviewUrl(res.url);
      setIsDemoText(Boolean(res.isDemoText));

      const kind = res.isDemoText ? "text" : getFileKind(item.file_name);
      if (kind === "text") {
        if (res.isDemoText) {
          setTextContent(res.demoText || "");
        } else {
          try {
            const response = await fetch(res.url);
            if (!response.ok) throw new Error("Failed to load file contents.");
            const rawText = await response.text();
            if (!cancelled) {
              setTextContent(rawText.slice(0, 120000));
            }
          } catch (err) {
            if (!cancelled) setErrorMsg(err.message || "Could not read text preview.");
          }
        }
      }
      if (!cancelled) setLoading(false);
    }

    loadPreview();
    return () => {
      cancelled = true;
      if (createdObjectUrl) URL.revokeObjectURL(createdObjectUrl);
    };
  }, [item]);

  useEffect(() => {
    if (!item) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const fileName = item.file_name || item.title || "document";
  const kind = isDemoText ? "text" : getFileKind(fileName);
  const canOfficeEmbed = kind === "office" && /^https?:\/\//i.test(previewUrl);

  return (
    <div
      className="doc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview: ${item.title || fileName}`}
      onClick={onClose}
    >
      <div className="doc-modal" onClick={(e) => e.stopPropagation()}>
        <header className="doc-modal-head">
          <div className="doc-modal-title">
            <p className="eyebrow" style={{ marginBottom: "2px" }}>
              {item.unit || "DOCUMENT PREVIEW"}
            </p>
            <h2>{item.title || fileName}</h2>
          </div>
          <button type="button" className="button button-outline small" onClick={onClose}>
            Close
          </button>
        </header>

        <div className="doc-modal-body">
          {loading ? (
            <p className="muted" style={{ padding: "24px", textAlign: "center" }}>
              Loading document preview…
            </p>
          ) : errorMsg ? (
            <div className="doc-preview-fallback">
              <p className="error">{errorMsg}</p>
              <button type="button" className="button small" onClick={() => onDownload(item)}>
                Download file instead
              </button>
            </div>
          ) : kind === "pdf" ? (
            <iframe
              className="doc-preview-frame"
              src={previewUrl}
              title={item.title || fileName}
            />
          ) : kind === "image" ? (
            <div className="doc-preview-img-wrap">
              <img className="doc-preview-img" src={previewUrl} alt={item.title || fileName} />
            </div>
          ) : kind === "text" ? (
            <pre className="doc-preview-text">{textContent || "Empty file."}</pre>
          ) : canOfficeEmbed ? (
            <div className="doc-preview-office-wrap">
              <iframe
                className="doc-preview-frame"
                src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewUrl)}`}
                title={item.title || fileName}
              />
              <small className="muted doc-preview-hint">
                If your browser blocks embedded Office previews, click Open in new tab or Download below.
              </small>
            </div>
          ) : (
            <div className="doc-preview-fallback">
              <h3>Preview not supported for this file format</h3>
              <p className="muted">
                File: <code>{fileName}</code>. Download the file to open it on your device.
              </p>
              <button type="button" className="button" onClick={() => onDownload(item)}>
                Download {fileName}
              </button>
            </div>
          )}
        </div>

        <footer className="doc-modal-foot">
          <small className="muted grow">{fileName}</small>
          <div className="topbar-actions">
            {previewUrl && !isDemoText && (
              <a
                className="button button-outline small"
                href={previewUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open in new tab
              </a>
            )}
            <button type="button" className="button small" onClick={() => onDownload(item)}>
              Download
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
