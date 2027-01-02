const APP_CACHE = "dsa-portal-shell-v7";
const STATE_CACHE = "dsa-portal-reminder-state-v1";
const OFFLINE_DOC_CACHE = "dsa-portal-offline-docs-v1";
const STATE_KEY = "/__dsa_sw_state__.json";

const CORE_ASSETS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/pwa-badge-96x96.png",
  "/pwa-192x192.png",
  "/pwa-512x512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  const keepCaches = new Set([APP_CACHE, STATE_CACHE, OFFLINE_DOC_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !keepCaches.has(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/__dsa_sw_state__")) return;
  if (url.pathname.startsWith("/downloads/")) return;
  if (url.pathname === "/version.json") {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(new Request(request.url, { cache: "no-cache", credentials: "same-origin" }))
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put("/", copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match("/").then((r) => r || caches.match("/index.html")))
    );
    return;
  }

  // Immutable hashed Vite assets (/assets/*): serve from cache immediately, otherwise fetch & cache.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(APP_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

async function readSwState() {
  try {
    const cache = await caches.open(STATE_CACHE);
    const res = await cache.match(STATE_KEY);
    if (!res) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function writeSwState(state) {
  try {
    const cache = await caches.open(STATE_CACHE);
    await cache.put(
      STATE_KEY,
      new Response(JSON.stringify(state), {
        headers: { "Content-Type": "application/json" }
      })
    );
  } catch {
    // Ignore cache write failures.
  }
}

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getWeekdayName(date = new Date()) {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][date.getDay()];
}

function lessonSignature(lesson) {
  return [
    lesson.title || "",
    lesson.day_of_week || "",
    String(lesson.start_time || "").slice(0, 5),
    String(lesson.end_time || "").slice(0, 5),
    lesson.venue || "",
    lesson.lecturer || ""
  ].join("|");
}

async function fetchRpc(url, anonKey, rpcName) {
  const res = await fetch(`${url}/rest/v1/rpc/${rpcName}`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      "Content-Type": "application/json"
    },
    body: "{}"
  });
  if (!res.ok) return null;
  return await res.json();
}

async function notifyFromSw({ title, body, tag, to = "/dashboard", renotify = false }) {
  if (!self.registration || self.Notification?.permission !== "granted") return;
  await self.registration.showNotification(title, {
    body,
    icon: "/pwa-192x192.png",
    badge: "/pwa-badge-96x96.png",
    vibrate: [200, 100, 200],
    tag,
    renotify: Boolean(renotify),
    data: { to }
  });
}

async function runBackgroundReminderSync() {
  const state = await readSwState();
  if (!state || !state.enabled || !state.supabaseUrl || !state.supabaseAnonKey) return;
  if (self.Notification?.permission !== "granted") return;

  const [lessons, assignments, materials, announcements, examAnnouncements, timelinePosts] =
    await Promise.all([
      fetchRpc(state.supabaseUrl, state.supabaseAnonKey, "portal_list_lessons"),
      fetchRpc(state.supabaseUrl, state.supabaseAnonKey, "portal_list_assignments"),
      fetchRpc(state.supabaseUrl, state.supabaseAnonKey, "portal_list_materials"),
      fetchRpc(state.supabaseUrl, state.supabaseAnonKey, "portal_list_announcements"),
      fetchRpc(state.supabaseUrl, state.supabaseAnonKey, "portal_list_exam_announcements"),
      fetchRpc(state.supabaseUrl, state.supabaseAnonKey, "portal_list_timeline_posts")
    ]);

  const now = new Date();
  const todayStr = getLocalDateString(now);
  const todayName = getWeekdayName(now);
  const sent = state.sent || {};
  const cutoff = Date.now() - 3 * 24 * 60 * 60 * 1000;
  for (const [k, ts] of Object.entries(sent)) {
    if (ts < cutoff) delete sent[k];
  }

  async function sendOnce(key, payload) {
    if (sent[key]) return;
    sent[key] = Date.now();
    await notifyFromSw(payload);
  }

  if (Array.isArray(lessons)) {
    for (const lesson of lessons) {
      if (lesson.day_of_week !== todayName || !lesson.start_time) continue;
      const start = new Date(`${todayStr}T${String(lesson.start_time).slice(0, 5)}:00`);
      const minsLeft = Math.round((start.getTime() - now.getTime()) / 60000);
      if (minsLeft >= 1 && minsLeft <= 20) {
        await sendOnce(`lesson-soon-${todayStr}-${lesson.id}`, {
          title: `Class starting in ${minsLeft} min: ${lesson.title}`,
          body: `${String(lesson.start_time).slice(0, 5)}–${String(lesson.end_time || "").slice(0, 5)} · ${lesson.venue || "Check timetable"}`,
          tag: `lesson-${lesson.id}`,
          to: "/timetable"
        });
      }
    }

    if (state.lessonSignatures && typeof state.lessonSignatures === "object") {
      for (const lesson of lessons) {
        const prevSig = state.lessonSignatures[lesson.id];
        const nextSig = lessonSignature(lesson);
        if (!prevSig) {
          await sendOnce(`lesson-add-${lesson.id}-${nextSig}`, {
            title: `Timetable change: New class added`,
            body: `${lesson.title} · ${lesson.day_of_week} ${String(lesson.start_time || "").slice(0, 5)} (${lesson.venue || "Venue TBA"})`,
            tag: `lesson-change-${lesson.id}`,
            to: "/timetable"
          });
        } else if (prevSig !== nextSig) {
          await sendOnce(`lesson-edit-${lesson.id}-${nextSig}`, {
            title: `Timetable updated: ${lesson.title}`,
            body: `${lesson.day_of_week} ${String(lesson.start_time || "").slice(0, 5)}–${String(lesson.end_time || "").slice(0, 5)} · ${lesson.venue || "Venue TBA"}`,
            tag: `lesson-change-${lesson.id}`,
            to: "/timetable"
          });
        }
      }
    }

    const nextSigs = {};
    for (const lesson of lessons) nextSigs[lesson.id] = lessonSignature(lesson);
    state.lessonSignatures = nextSigs;
  }

  if (Array.isArray(assignments)) {
    const startOfToday = new Date(`${todayStr}T00:00:00`);
    for (const a of assignments) {
      if (a.due_date) {
        const timePart = a.due_time ? String(a.due_time).slice(0, 5) : "23:59";
        const due = new Date(`${a.due_date}T${timePart}:00`);
        if (now <= due) {
          if (a.due_date === todayStr) {
            await sendOnce(`asg-today-${todayStr}-${a.id}`, {
              title: `Assignment due today: ${a.title}`,
              body: `${a.unit ? `${a.unit} · ` : ""}Due at ${timePart}`,
              tag: `asg-due-${a.id}`,
              to: "/assignments"
            });
          } else {
            const startOfDue = new Date(`${a.due_date}T00:00:00`);
            const diffDays = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86400000);
            if (diffDays === 1) {
              await sendOnce(`asg-tmrw-${todayStr}-${a.id}`, {
                title: `Assignment due tomorrow: ${a.title}`,
                body: `${a.unit ? `${a.unit} · ` : ""}Due ${a.due_date}${a.due_time ? ` at ${timePart}` : ""}`,
                tag: `asg-due-${a.id}`,
                to: "/assignments"
              });
            }
          }
        }
      }

      if (Array.isArray(state.assignmentIds) && !state.assignmentIds.includes(a.id)) {
        await sendOnce(`asg-new-${a.id}`, {
          title: `New assignment posted: ${a.title}`,
          body: `${a.unit ? `${a.unit} · ` : ""}Due ${a.due_date || "soon"}`,
          tag: `asg-new-${a.id}`,
          to: "/assignments"
        });
      }
    }
    state.assignmentIds = assignments.map((a) => a.id);
  }

  if (Array.isArray(materials)) {
    if (Array.isArray(state.materialIds)) {
      for (const m of materials) {
        if (!state.materialIds.includes(m.id)) {
          await sendOnce(`mat-new-${m.id}`, {
            title: `New material uploaded: ${m.title}`,
            body: `[${m.unit || "General"}] ${m.file_name} — tap to view or download`,
            tag: `mat-new-${m.id}`,
            to: "/materials"
          });
        }
      }
    }
    state.materialIds = materials.map((m) => m.id);
  }

  if (Array.isArray(announcements)) {
    if (Array.isArray(state.announcementIds)) {
      for (const notice of announcements) {
        if (!state.announcementIds.includes(notice.id)) {
          await sendOnce(`notice-new-${notice.id}`, {
            title: `Notice: ${notice.title}`,
            body: String(notice.body || "").slice(0, 140),
            tag: `notice-${notice.id}`,
            to: "/announcements"
          });
        }
      }
    }
    state.announcementIds = announcements.map((n) => n.id);
  }

  if (Array.isArray(examAnnouncements)) {
    const startOfToday = new Date(`${todayStr}T00:00:00`);
    for (const ex of examAnnouncements) {
      if (ex.exam_date && ex.start_time) {
        const exType = String(ex.exam_type || "CAT").toUpperCase() === "EXAM" ? "EXAM" : "CAT";
        const startStr = String(ex.start_time).slice(0, 5);
        const start = new Date(`${ex.exam_date}T${startStr}:00`);
        const minsUntil = Math.round((start.getTime() - now.getTime()) / 60000);
        if (minsUntil >= 1 && minsUntil <= 45) {
          await sendOnce(`exam-soon-${ex.exam_date}-${ex.id}`, {
            title: `${exType} starting in ${minsUntil} min: ${ex.title}`,
            body: `Starts at ${startStr} · ${ex.venue || "Check CATs & Exams"} — arrive early to be on time.`,
            tag: `exam-soon-${ex.id}`,
            to: "/exams"
          });
        } else if (minsUntil > 45 && minsUntil <= 180) {
          await sendOnce(`exam-early-${ex.exam_date}-${ex.id}`, {
            title: `${exType} today at ${startStr}: ${ex.title}`,
            body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.venue || "Venue TBA"}`,
            tag: `exam-early-${ex.id}`,
            to: "/exams"
          });
        } else {
          const startOfExam = new Date(`${ex.exam_date}T00:00:00`);
          const diffDays = Math.round((startOfExam.getTime() - startOfToday.getTime()) / 86400000);
          if (diffDays === 1) {
            await sendOnce(`exam-tmrw-${todayStr}-${ex.id}`, {
              title: `Tomorrow ${exType}: ${ex.title}`,
              body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.exam_date} at ${startStr} · ${ex.venue || "Venue TBA"}`,
              tag: `exam-tmrw-${ex.id}`,
              to: "/exams"
            });
          }
        }
      }
      if (Array.isArray(state.examAnnouncementIds) && !state.examAnnouncementIds.includes(ex.id)) {
        const exType = String(ex.exam_type || "CAT").toUpperCase();
        await sendOnce(`new-exam-${ex.id}`, {
          title: `New ${exType} announcement: ${ex.title}`,
          body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.exam_date} at ${String(ex.start_time || "").slice(0, 5)} · ${ex.venue || "Venue TBA"}`,
          tag: `new-exam-${ex.id}`,
          to: "/exams"
        });
      }
    }
    state.examAnnouncementIds = examAnnouncements.map((ex) => ex.id);
  }

  if (Array.isArray(timelinePosts)) {
    if (Array.isArray(state.timelinePostIds)) {
      for (const post of timelinePosts) {
        if (!state.timelinePostIds.includes(post.id)) {
          const author = post.author_name || post.author_admission || "Member";
          const preview =
            String(post.body || "").trim().slice(0, 120) ||
            (post.media_name
              ? `Shared media: ${post.media_name}`
              : post.link_url || "Shared an update on Class Timeline");
          await sendOnce(`new-tl-${post.id}`, {
            title: `New Timeline post by ${author}`,
            body: preview,
            tag: `tl-post-${post.id}`,
            to: "/timeline"
          });
        }
      }
    }
    state.timelinePostIds = timelinePosts.map((p) => p.id);
  }

  state.sent = sent;
  await writeSwState(state);
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === "dsa-portal-reminders") {
    event.waitUntil(runBackgroundReminderSync());
  }
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: "DSA Portal Update", body: event.data.text() };
  }
  event.waitUntil(
    notifyFromSw({
      title: payload.title || "DSA Portal Update",
      body: payload.body || "Tap to open the portal.",
      tag: payload.tag || "dsa-push",
      to: payload.to || "/dashboard",
      renotify: Boolean(payload.renotify)
    })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      const state = await readSwState();
      if (!state?.enabled || !state?.supabaseUrl || !state?.supabaseAnonKey) return;
      const appServerKey = event.oldSubscription?.options?.applicationServerKey;
      if (!appServerKey || !self.registration?.pushManager) return;
      const nextSub = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey
      });
      const json = nextSub.toJSON();
      if (!json?.endpoint || !json?.keys?.p256dh || !json?.keys?.auth) return;
      await fetch(`${state.supabaseUrl}/rest/v1/rpc/save_push_subscription`, {
        method: "POST",
        headers: {
          apikey: state.supabaseAnonKey,
          Authorization: `Bearer ${state.supabaseAnonKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          p_endpoint: json.endpoint,
          p_p256dh: json.keys.p256dh,
          p_auth: json.keys.auth,
          p_admission: "",
          p_first_name: "",
          p_user_agent: "service-worker-refresh"
        })
      });
    })().catch(() => {})
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }
  if (data.type === "CLEAR_SHELL_CACHE") {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith("dsa-portal-shell-")).map((k) => caches.delete(k)))
        )
    );
    return;
  }
  if (data.type === "APPLY_PORTAL_UPDATE") {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith("dsa-portal-shell-")).map((k) => caches.delete(k)))
        )
        .then(() => self.skipWaiting())
        .then(() => self.clients.claim())
        .then(() =>
          self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
            clients.forEach((client) => client.postMessage({ type: "PORTAL_SW_UPDATED" }));
          })
        )
    );
    return;
  }
  if (data.type === "SYNC_PORTAL_REMINDER_STATE" && data.state) {
    event.waitUntil(writeSwState(data.state));
    return;
  }
  if (data.type === "CHECK_REMINDERS") {
    event.waitUntil(runBackgroundReminderSync());
    return;
  }
  if (data.type === "SHOW_NOTIFICATION" && data.payload) {
    event.waitUntil(notifyFromSw(data.payload));
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetRoute = event.notification.data?.to || "/dashboard";
  const targetUrl = new URL(targetRoute, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          client.focus();
          client.postMessage({ type: "PORTAL_NAVIGATE", to: targetRoute });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
