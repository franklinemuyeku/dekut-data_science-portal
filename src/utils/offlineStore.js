const OFFLINE_PREFIX = "dsa_offline_cache_v1_";
const LAST_SYNC_KEY = "dsa_offline_last_synced_v1";
const DOC_CACHE_NAME = "dsa-portal-offline-docs-v1";
const MAX_OFFLINE_DOC_BYTES = 18 * 1024 * 1024; // 18 MB per file guard

const listeners = new Set();

function readBrowserOnline() {
  if (typeof navigator === "undefined" || typeof navigator.onLine !== "boolean") {
    return true;
  }
  return navigator.onLine;
}

function readLastSync() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage?.getItem(LAST_SYNC_KEY) || null;
  } catch {
    return null;
  }
}

let state = {
  isOnline: readBrowserOnline(),
  usingCachedData: !readBrowserOnline(),
  lastSyncedAt: readLastSync()
};

function emit() {
  const snapshot = { ...state };
  listeners.forEach((fn) => fn(snapshot));
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    state = { ...state, isOnline: true, usingCachedData: false };
    emit();
  });
  window.addEventListener("offline", () => {
    state = { ...state, isOnline: false, usingCachedData: true };
    emit();
  });
}

export function getOfflineState() {
  return { ...state };
}

export function subscribeOfflineState(fn) {
  listeners.add(fn);
  fn(getOfflineState());
  return () => listeners.delete(fn);
}

export function isDeviceOffline() {
  return !readBrowserOnline();
}

export function markLiveSyncSuccess() {
  const nowIso = new Date().toISOString();
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(LAST_SYNC_KEY, nowIso);
    } catch {
      // Ignore quota errors.
    }
  }
  state = {
    isOnline: readBrowserOnline(),
    usingCachedData: false,
    lastSyncedAt: nowIso
  };
  emit();
}

export function markOfflineFallbackUsed() {
  state = {
    ...state,
    isOnline: readBrowserOnline(),
    usingCachedData: true
  };
  emit();
}

export function saveOfflineSnapshot(key, data) {
  if (typeof window === "undefined" || !key) return;
  try {
    window.localStorage?.setItem(
      `${OFFLINE_PREFIX}${key}`,
      JSON.stringify({ savedAt: new Date().toISOString(), data })
    );
  } catch {
    // Ignore storage quota errors gracefully.
  }
}

export function loadOfflineSnapshot(key) {
  if (typeof window === "undefined" || !key) return null;
  try {
    const raw = window.localStorage?.getItem(`${OFFLINE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.data ?? null;
  } catch {
    return null;
  }
}

function getDocCacheRequestKey(item) {
  const rawKey = String(item?.file_path || item?.id || "").trim();
  if (!rawKey) return null;
  const encoded = encodeURIComponent(rawKey);
  return `https://dsa-offline-doc.local/${encoded}`;
}

export async function cacheOfflineDocument(item, signedUrl) {
  if (typeof window === "undefined" || !("caches" in window) || !signedUrl) return false;
  const cacheKey = getDocCacheRequestKey(item);
  if (!cacheKey) return false;

  try {
    const res = await fetch(signedUrl);
    if (!res.ok) return false;
    const lenHeader = Number(res.headers.get("content-length") || 0);
    if (lenHeader > MAX_OFFLINE_DOC_BYTES) return false;

    const blob = await res.blob();
    if (blob.size > MAX_OFFLINE_DOC_BYTES) return false;

    const cache = await window.caches.open(DOC_CACHE_NAME);
    const headers = new Headers({
      "Content-Type": blob.type || "application/octet-stream",
      "X-DSA-Filename": encodeURIComponent(item?.file_name || "document")
    });
    await cache.put(cacheKey, new Response(blob, { headers }));
    return true;
  } catch {
    return false;
  }
}

export async function readOfflineCachedDocument(item) {
  if (typeof window === "undefined" || !("caches" in window)) return null;
  const cacheKey = getDocCacheRequestKey(item);
  if (!cacheKey) return null;

  try {
    const cache = await window.caches.open(DOC_CACHE_NAME);
    const match = await cache.match(cacheKey);
    if (!match) return null;
    const blob = await match.blob();
    const url = URL.createObjectURL(blob);
    return { url, blob };
  } catch {
    return null;
  }
}

export function isLikelyNetworkError(err) {
  if (!readBrowserOnline()) return true;
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network request failed") ||
    msg.includes("load failed") ||
    msg.includes("fetch") ||
    msg.includes("offline")
  );
}
