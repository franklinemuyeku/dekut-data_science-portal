import { useEffect, useState } from "react";
import {
  applyAppUpdate,
  clearJustUpdatedBanner,
  dismissUpdatePopup,
  getAppUpdateState,
  initAppUpdater,
  reopenUpdatePopup,
  subscribeAppUpdate
} from "../utils/appUpdater";

export default function UpdatePromptModal() {
  const [state, setState] = useState(() => getAppUpdateState());

  useEffect(() => {
    const cleanupUpdater = initAppUpdater();
    const unsub = subscribeAppUpdate(setState);
    return () => {
      unsub();
      cleanupUpdater();
    };
  }, []);

  useEffect(() => {
    if (!state.justUpdatedTo) return undefined;
    const timer = setTimeout(() => {
      clearJustUpdatedBanner();
    }, 9000);
    return () => clearTimeout(timer);
  }, [state.justUpdatedTo]);

  return (
    <>
      {state.justUpdatedTo && (
        <div className="update-success-toast" role="status" aria-live="polite">
          <span>
            <strong>Updated!</strong> You are now running the latest portal version (
            <code>{state.justUpdatedTo}</code>).
          </span>
          <button
            type="button"
            className="link-button"
            onClick={clearJustUpdatedBanner}
          >
            Dismiss
          </button>
        </div>
      )}

      {state.updateAvailable && !state.popupOpen && (
        <button
          type="button"
          className="update-floating-pill"
          onClick={reopenUpdatePopup}
          title="New portal update available — tap to view steps and update"
        >
          <span className="update-pill-dot" aria-hidden="true" />
          <span>New Update Ready</span>
        </button>
      )}

      {state.popupOpen && state.updateAvailable && (
        <div
          className="doc-modal-backdrop update-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="portal-update-title"
        >
          <div className="update-modal">
            <div className="update-modal-head">
              <div>
                <span className="update-badge">NEW UPDATE AVAILABLE</span>
                <h2 id="portal-update-title">Portal Updates Ready</h2>
              </div>
              {!state.applying && (
                <button
                  type="button"
                  className="button button-outline small"
                  onClick={dismissUpdatePopup}
                  aria-label="Close update notice for now"
                >
                  Later
                </button>
              )}
            </div>

            <div className="update-modal-body">
              <p className="update-lead">
                There are new updates available for the{" "}
                <strong>Data Science &amp; Analytics Portal</strong>. Please follow these steps to update:
              </p>

              <ol className="update-steps-list">
                <li>
                  <strong>Tap &ldquo;Update Now &amp; Reload&rdquo; below</strong> — old cached app
                  shell files are cleared automatically and the newest version loads right away.
                </li>
                <li>
                  <strong>Your data stays safe</strong> — your login session, personal details, and
                  offline downloaded documents will not be erased.
                </li>
                <li>
                  <strong>Installed phone app / APK tip:</strong> if you still see an older screen
                  after reloading, close the app completely and reopen it.
                </li>
              </ol>

              <div className="update-version-box">
                <div>
                  <small className="muted">Current version</small>
                  <code>{state.currentVersion}</code>
                </div>
                <span className="update-arrow" aria-hidden="true">→</span>
                <div>
                  <small className="muted">Latest version</small>
                  <code>{state.latestVersion || "Ready"}</code>
                </div>
              </div>

              {state.latestBuiltAt && (
                <small className="muted" style={{ display: "block", marginTop: "6px" }}>
                  Published: {new Date(state.latestBuiltAt).toLocaleString()}
                </small>
              )}

              {state.applying && state.applyStatus && (
                <div className="update-progress-box" role="status" aria-live="polite">
                  {state.applyStatus}
                </div>
              )}

              {state.applyError && (
                <div className="update-error-box" role="alert">
                  {state.applyError}
                </div>
              )}
            </div>

            <div className="update-modal-foot">
              <button
                type="button"
                className="button"
                disabled={state.applying}
                onClick={applyAppUpdate}
              >
                {state.applying ? "Updating Portal…" : "Update Now & Reload"}
              </button>
              <button
                type="button"
                className="button button-outline"
                disabled={state.applying}
                onClick={dismissUpdatePopup}
              >
                Remind Me Later
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
