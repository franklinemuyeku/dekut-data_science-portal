const THEME_STORAGE_KEY = "dsa_portal_theme";
const listeners = new Set();

function applyThemeToDom(theme) {
  if (typeof document === "undefined") return;
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", resolved === "dark" ? "#0b1a10" : "#14532d");
  }
}

export function getTheme() {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore storage read failures.
  }
  return document.documentElement?.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

export function setTheme(nextTheme) {
  const resolved = nextTheme === "dark" ? "dark" : "light";
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage write failures.
    }
  }
  applyThemeToDom(resolved);
  listeners.forEach((fn) => fn(resolved));
  return resolved;
}

export function toggleTheme() {
  return setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function initTheme() {
  applyThemeToDom(getTheme());
}

export function subscribeTheme(fn) {
  listeners.add(fn);
  fn(getTheme());
  return () => listeners.delete(fn);
}
