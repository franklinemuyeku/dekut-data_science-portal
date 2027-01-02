import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function createBuildStamp() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const hh = String(now.getUTCHours()).padStart(2, "0");
  const mm = String(now.getUTCMinutes()).padStart(2, "0");
  const ss = String(now.getUTCSeconds()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6);
  return {
    version: `1.0.0+${y}${m}${d}-${hh}${mm}${ss}-${rand}`,
    builtAt: now.toISOString()
  };
}

const BUILD_INFO = createBuildStamp();

function portalVersionPlugin(info) {
  const payload = JSON.stringify(
    {
      version: info.version,
      builtAt: info.builtAt,
      notes: "Latest Data Science & Analytics Portal improvements, fixes, and security updates."
    },
    null,
    2
  );

  return {
    name: "dsa-portal-version-manifest",
    configureServer(server) {
      server.middlewares.use("/version.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store, max-age=0");
        res.end(payload);
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: payload
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), portalVersionPlugin(BUILD_INFO)],
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_INFO.version),
    __APP_BUILT_AT__: JSON.stringify(BUILD_INFO.builtAt)
  }
});
