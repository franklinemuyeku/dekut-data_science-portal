const UPDATING_SESSION_KEY = "dsa_portal_updating_from_v1";
const MIN_AUTO_CHECK_GAP_MS = 25 * 1000;
const AUTO_CHECK_INTERVAL_MS = 3 * 60 * 1000;

export const CURRENT_APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? String(__APP_VERSION__) : "dev";

export const CURRENT_APP_BUILT_AT =
  typeof __APP_BUILT_AT__ !== "undefined" ? String(__APP_BUILT_AT__) : "";

const listeners = new Set();

let updaterState = {
  currentVersion: CURRENT_APP_VERSION,
  currentBuiltAt: CURRENT_APP_BUILT_AT,
  latestVersion: null,
  latestBuiltAt: null,
  releaseNotes: "",
  swWaiting: false,
  updateAvailable: false,
  popupOpen: false,
  checking: false,
  lastCheckedAt: null,
  checkMessage: "",
  applying: false,
  applyStatus: "",
  applyError: "",
  justUpdatedTo: null,
  staleAfterReload: false,
  dismissedVersion: null
};

let initialized = false;
let checkPromise = null;
let lastCheckStartedAt = 0;

function emit() {
  const snapshot = { ...updaterState };
  listeners.forEach((fn) => fn(snapshot));
}

function patchState(partial) {
  updaterState = { ...updaterState, ...partial };
  emit();
}

export function getAppUpdateState() {
  return { ...updaterState };
}

export function subscribeAppUpdate(listener) {
  listeners.add(listener);
  listener(getAppUpdateState());
  return () => listeners.delete(listener);
}

export function dismissUpdatePopup() {
  const dismissedKey = updaterState.latestVersion || (updaterState.swWaiting ? "sw-waiting" : null);
  patchState({
    popupOpen: false,
    dismissedVersion: dismissedKey,
    applyError: ""
  });
}

export function reopenUpdatePopup() {
  patchState({
    popupOpen: true,
    applyError: ""
  });
}

export function clearJustUpdatedBanner() {
  patchState({ justUpdatedTo: null });
}

function cleanUpdateUrlParam() {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has("_dsa_update")) {
      url.searchParams.delete("_dsa_update");
      const nextUrl = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, "", nextUrl || "/");
    }
  } catch {
    // Ignore history cleanup errors.
  }
}

function checkPostReloadOutcome() {
  if (typeof window === "undefined") return;
  try {
    const raw = window.sessionStorage.getItem(UPDATING_SESSION_KEY);
    if (!raw) return;
    window.sessionStorage.removeItem(UPDATING_SESSION_KEY);
    const parsed = JSON.parse(raw);
    const prevVersion = parsed?.fromVersion || "";
    const targetVersion = parsed?.targetVersion || "";

    if (prevVersion && CURRENT_APP_VERSION !== prevVersion) {
      patchState({
        justUpdatedTo: CURRENT_APP_VERSION,
        staleAfterReload: false,
        updateAvailable: false,
        popupOpen: false
      });
    } else if (targetVersion && CURRENT_APP_VERSION !== targetVersion) {
      patchState({
        latestVersion: targetVersion,
        updateAvailable: true,
        popupOpen: true,
        staleAfterReload: true,
        applyError:
          "Your browser or phone app kept an older cached page after reloading. Close the app completely and reopen it, or refresh twice if needed."
      });
    } else {
      patchState({
        justUpdatedTo: CURRENT_APP_VERSION
      });
    }
  } catch {
    // Ignore sessionStorage read errors.
  }
}

async function inspectServiceWorkerWaiting() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return false;
  }
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    await reg.update().catch(() => {});
    return Boolean(reg.waiting);
  } catch {
    return false;
  }
}

export async function checkForAppUpdate({ manual = false } = {}) {
  if (typeof window === "undefined") return getAppUpdateState();
  const now = Date.now();
  if (!manual && now - lastCheckStartedAt < MIN_AUTO_CHECK_GAP_MS && !checkPromise) {
    return getAppUpdateState();
  }
  if (checkPromise) return checkPromise;

  lastCheckStartedAt = now;
  patchState({
    checking: true,
    ...(manual ? { checkMessage: "", applyError: "" } : {})
  });

  checkPromise = (async () => {
    let remoteVersion = null;
    let remoteBuiltAt = null;
    let remoteNotes = "";
    let fetchFailed = false;

    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        method: "GET",
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache"
        }
      });
      const contentType = (res.headers.get("content-type") || "").toLowerCase();
      if (res.ok && contentType.includes("application/json")) {
        const json = await res.json();
        if (json?.version && typeof json.version === "string") {
          remoteVersion = json.version.trim();
          remoteBuiltAt = json.builtAt || null;
          remoteNotes = json.notes || "";
        }
      } else if (!res.ok) {
        fetchFailed = true;
      }
    } catch {
      fetchFailed = true;
    }

    const swWaiting = await inspectServiceWorkerWaiting();
    const versionChanged = Boolean(remoteVersion && remoteVersion !== CURRENT_APP_VERSION);
    const hasUpdate = versionChanged || swWaiting;
    const candidateKey = remoteVersion || (swWaiting ? "sw-waiting" : null);
    const shouldAutoOpen =
      hasUpdate && (manual || (candidateKey && updaterState.dismissedVersion !== candidateKey));

    let checkMessage = "";
    if (manual) {
      if (hasUpdate) {
        checkMessage = `New update found (${remoteVersion || "Service Worker ready"}).`;
      } else if (fetchFailed || !navigator.onLine) {
        checkMessage = "Could not reach the server right now (offline or network unavailable).";
      } else {
        checkMessage = `You are on the latest version (${CURRENT_APP_VERSION}).`;
      }
    }

    patchState({
      checking: false,
      lastCheckedAt: new Date().toISOString(),
      latestVersion: remoteVersion || updaterState.latestVersion,
      latestBuiltAt: remoteBuiltAt || updaterState.latestBuiltAt,
      releaseNotes: remoteNotes || updaterState.releaseNotes,
      swWaiting,
      updateAvailable: hasUpdate,
      popupOpen: shouldAutoOpen ? true : updaterState.popupOpen,
      checkMessage
    });

    return getAppUpdateState();
  })();

  try {
    return await checkPromise;
  } finally {
    checkPromise = null;
  }
}

export async function applyAppUpdate() {
  if (typeof window === "undefined") return;
  if (!navigator.onLine) {
    patchState({
      applyError:
        "You are currently offline. Turn on Wi-Fi or mobile data first, then tap Update Now."
    });
    return;
  }

  patchState({
    applying: true,
    applyError: "",
    applyStatus: "Step 1 of 3: Clearing old cached portal files…"
  });

  try {
    if ("caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("dsa-portal-shell-"))
          .map((k) => window.caches.delete(k))
      );
    }

    patchState({
      applyStatus: "Step 2 of 3: Activating latest app engine…"
    });

    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        reg.active?.postMessage({ type: "APPLY_PORTAL_UPDATE" });
        if (reg.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
          reg.waiting.postMessage({ type: "APPLY_PORTAL_UPDATE" });
        }
        await reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 400));

    patchState({
      applyStatus: "Step 3 of 3: Loading updated Data Science Portal…"
    });

    try {
      window.sessionStorage.setItem(
        UPDATING_SESSION_KEY,
        JSON.stringify({
          fromVersion: CURRENT_APP_VERSION,
          targetVersion: updaterState.latestVersion || "",
          startedAt: Date.now()
        })
      );
    } catch {
      // Ignore sessionStorage errors.
    }

    const url = new URL(window.location.href);
    url.searchParams.set("_dsa_update", String(Date.now()));
    window.location.replace(url.toString());
  } catch (err) {
    patchState({
      applying: false,
      applyStatus: "",
      applyError:
        err?.message ||
        "Could not complete automatic reload. Please close and reopen the app to finish updating."
    });
  }
}

export function initAppUpdater() {
  if (typeof window === "undefined" || initialized) return () => {};
  initialized = true;

  cleanUpdateUrlParam();
  checkPostReloadOutcome();

  const onVisible = () => {
    if (document.visibilityState === "visible") {
      checkForAppUpdate({ manual: false });
    }
  };
  const onFocusOrOnline = () => {
    checkForAppUpdate({ manual: false });
  };

  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("focus", onFocusOrOnline);
  window.addEventListener("online", onFocusOrOnline);

  let swRegRef = null;
  const onUpdateFound = () => {
    const installing = swRegRef?.installing;
    if (!installing) return;
    installing.addEventListener("statechange", () => {
      if (installing.state === "installed" && navigator.serviceWorker.controller) {
        patchState({
          swWaiting: true,
          updateAvailable: true,
          popupOpen: true
        });
      }
    });
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) return;
      swRegRef = reg;
      if (reg.waiting) {
        patchState({
          swWaiting: true,
          updateAvailable: true,
          popupOpen: updaterState.dismissedVersion !== (updaterState.latestVersion || "sw-waiting")
        });
      }
      reg.addEventListener("updatefound", onUpdateFound);
    });
  }

  // Initial check shortly after mount so page renders smoothly first
  const initialTimer = setTimeout(() => {
    checkForAppUpdate({ manual: false });
  }, 1500);

  const pollTimer = setInterval(() => {
    if (document.visibilityState === "visible") {
      checkForAppUpdate({ manual: false });
    }
  }, AUTO_CHECK_INTERVAL_MS);

  return () => {
    clearTimeout(initialTimer);
    clearInterval(pollTimer);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("focus", onFocusOrOnline);
    window.removeEventListener("online", onFocusOrOnline);
    if (swRegRef) {
      swRegRef.removeEventListener("updatefound", onUpdateFound);
    }
  };
}
