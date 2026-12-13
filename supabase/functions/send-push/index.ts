import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const ADMIN_EMAIL = "frankline.muyeku26@students.dkut.ac.ke";
const ADMIN_ADMISSION = "C041-01-3658/2026";
const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
  });
}

function isDesignatedAdmin(email, admission) {
  const cleanAdm = String(admission ?? "").trim().toUpperCase();
  const cleanEmail = String(email ?? "").trim().toLowerCase();
  return cleanAdm === ADMIN_ADMISSION && (!cleanEmail || cleanEmail === ADMIN_EMAIL);
}

function getEatNow(baseNow = new Date()) {
  const eat = new Date(baseNow.getTime() + EAT_OFFSET_MS);
  const year = eat.getUTCFullYear();
  const month = String(eat.getUTCMonth() + 1).padStart(2, "0");
  const day = String(eat.getUTCDate()).padStart(2, "0");
  const hours = eat.getUTCHours();
  const minutes = eat.getUTCMinutes();
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return {
    dateStr: `${year}-${month}-${day}`,
    weekday: weekdays[eat.getUTCDay()],
    minutesOfDay: hours * 60 + minutes,
    epochMs: eat.getTime()
  };
}

function parseHhMmToMinutes(hhmm) {
  const parts = String(hhmm || "").slice(0, 5).split(":");
  if (parts.length !== 2) return null;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function diffDaysYmd(targetYmd, todayYmd) {
  const t1 = Date.parse(`${targetYmd}T00:00:00Z`);
  const t2 = Date.parse(`${todayYmd}T00:00:00Z`);
  if (Number.isNaN(t1) || Number.isNaN(t2)) return null;
  return Math.round((t1 - t2) / 86400000);
}

async function loadSubscribers(supabase) {
  const { data: subs, error } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth");
  if (!error) return subs || [];

  const rpcRes = await supabase.rpc("admin_list_push_subscriptions", {
    p_email: ADMIN_EMAIL,
    p_admission: ADMIN_ADMISSION
  });
  if (rpcRes.error) throw error;
  return rpcRes.data || [];
}

async function deleteExpiredSubscribers(supabase, expiredIds) {
  if (!expiredIds.length) return;
  const { error } = await supabase.from("push_subscriptions").delete().in("id", expiredIds);
  if (error) {
    await supabase.rpc("admin_delete_push_subscriptions", {
      p_email: ADMIN_EMAIL,
      p_admission: ADMIN_ADMISSION,
      p_ids: expiredIds
    });
  }
}

async function sendToAllSubscribers(supabase, payload) {
  const subs = await loadSubscribers(supabase);
  if (subs.length === 0) return { sent: 0, failed: 0, totalSubscribers: 0, removed: 0, errors: [] };

  const bodyStr = JSON.stringify({
    title: payload.title,
    body: payload.body,
    to: payload.to || "/dashboard",
    tag: payload.tag || "dsa-push",
    renotify: Boolean(payload.renotify)
  });

  let sent = 0;
  let failed = 0;
  const expiredIds = [];
  const errors = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth }
          },
          bodyStr,
          { TTL: 3600 }
        );
        sent += 1;
      } catch (err) {
        failed += 1;
        const statusCode = err?.statusCode;
        const msg = String(err?.body || err?.message || "");
        const isVapidMismatch =
          statusCode === 401 ||
          statusCode === 403 ||
          /vapid|correspond/i.test(msg);
        if (statusCode === 404 || statusCode === 410 || isVapidMismatch) {
          expiredIds.push(sub.id);
        } else if (errors.length < 3) {
          errors.push(msg || `HTTP ${statusCode || "error"}`);
        }
      }
    })
  );

  await deleteExpiredSubscribers(supabase, expiredIds);

  return { sent, failed, totalSubscribers: subs.length, removed: expiredIds.length, errors };
}

async function sendScheduledPushOnce(supabase, dedupeKey, payload) {
  const { data: claimed, error: rpcError } = await supabase.rpc("push_try_claim_scheduled", {
    p_key: dedupeKey
  });
  if (!rpcError) {
    if (!claimed) return false;
    await sendToAllSubscribers(supabase, payload);
    return true;
  }

  const { error } = await supabase
    .from("push_sent_log")
    .insert({ dedupe_key: dedupeKey });
  if (error) {
    return false;
  }
  await sendToAllSubscribers(supabase, payload);
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || `mailto:${ADMIN_EMAIL}`;

    if (!supabaseUrl || !serviceKey || !vapidPublic || !vapidPrivate) {
      return jsonResponse(
        { error: "Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, VAPID_PUBLIC_KEY, or VAPID_PRIVATE_KEY secrets." },
        500
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
    const supabase = createClient(supabaseUrl, serviceKey);

    const body = await req.json().catch(() => ({}));
    const action = body.action || "check-scheduled";

    if (action === "broadcast") {
      if (!isDesignatedAdmin(body.email, body.admission_number)) {
        return jsonResponse({ error: "Administrator privileges required." }, 403);
      }
      if (!body.title) {
        return jsonResponse({ error: "Notification title is required." }, 400);
      }
      const res = await sendToAllSubscribers(supabase, body);
      return jsonResponse({ ok: true, ...res });
    }

    if (action === "timeline-notify") {
      const cleanAdm = String(body.admission_number ?? "").trim().toUpperCase();
      if (!/^C041-01-[0-9]{4}\/[0-9]{4}$/.test(cleanAdm)) {
        return jsonResponse({ error: "Valid student admission number required." }, 403);
      }
      const { data: recentPosts, error: postsErr } = await supabase.rpc("portal_list_timeline_posts");
      if (postsErr) {
        return jsonResponse({ error: postsErr.message }, 500);
      }
      const cutoffMs = Date.now() - 5 * 60 * 1000;
      const latestMatch = (recentPosts || []).find(
        (p) =>
          String(p.author_admission || "").toUpperCase() === cleanAdm &&
          new Date(p.created_at).getTime() >= cutoffMs
      );
      if (!latestMatch) {
        return jsonResponse({ ok: true, dispatched: 0, reason: "no_recent_post" });
      }

      const authorLabel = latestMatch.author_name
        ? `${latestMatch.author_name} (${cleanAdm})`
        : cleanAdm;
      const previewBody =
        String(latestMatch.body || "").trim().slice(0, 130) ||
        (latestMatch.media_name
          ? `Shared media: ${latestMatch.media_name}`
          : latestMatch.link_url || "Shared an update on Class Timeline");

      const sent = await sendScheduledPushOnce(supabase, `push-tl-${latestMatch.id}`, {
        title: `New Timeline post by ${authorLabel}`,
        body: previewBody,
        tag: `tl-post-${latestMatch.id}`,
        to: "/timeline",
        renotify: true
      });
      return jsonResponse({ ok: true, dispatched: sent ? 1 : 0, postId: latestMatch.id });
    }

    // Scheduled check (called every 5-10 minutes via Supabase pg_cron or Cron trigger)
    const cronSecret = Deno.env.get("CRON_SECRET");
    if (cronSecret && req.headers.get("x-cron-secret") !== cronSecret && !isDesignatedAdmin(body.email, body.admission_number)) {
      return jsonResponse({ error: "Unauthorized scheduled push trigger." }, 401);
    }

    const eat = getEatNow();
    const [lessonsRes, examsRes, assignmentsRes] = await Promise.all([
      supabase.rpc("portal_list_lessons"),
      supabase.rpc("portal_list_exam_announcements"),
      supabase.rpc("portal_list_assignments")
    ]);

    let dispatched = 0;

    // 1. Lessons starting in 1-20 minutes (Kenya EAT UTC+3)
    for (const lesson of lessonsRes.data || []) {
      if (lesson.day_of_week !== eat.weekday) continue;
      const startMin = parseHhMmToMinutes(lesson.start_time);
      if (startMin === null) continue;
      const minsLeft = startMin - eat.minutesOfDay;
      if (minsLeft >= 1 && minsLeft <= 20) {
        const sent = await sendScheduledPushOnce(supabase, `push-lesson-${eat.dateStr}-${lesson.id}`, {
          title: `Lesson in ${minsLeft} min: ${lesson.title}`,
          body: `${String(lesson.start_time).slice(0, 5)}–${String(lesson.end_time || "").slice(0, 5)} · ${lesson.venue || "Check timetable"}`,
          tag: `lesson-soon-${lesson.id}`,
          to: "/timetable",
          renotify: true
        });
        if (sent) dispatched += 1;
      }
    }

    // 2. Early CATs & Exams alerts (tomorrow, 46-180 min ahead, and 1-45 min urgent)
    for (const ex of examsRes.data || []) {
      if (!ex.exam_date || !ex.start_time) continue;
      const exType = String(ex.exam_type || "CAT").toUpperCase() === "EXAM" ? "EXAM" : "CAT";
      const startStr = String(ex.start_time).slice(0, 5);
      const dayDiff = diffDaysYmd(ex.exam_date, eat.dateStr);
      if (dayDiff === 1) {
        const sent = await sendScheduledPushOnce(supabase, `push-exam-tmrw-${eat.dateStr}-${ex.id}`, {
          title: `Tomorrow ${exType}: ${ex.title}`,
          body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.exam_date} at ${startStr} · ${ex.venue || "Venue TBA"}`,
          tag: `exam-tmrw-${ex.id}`,
          to: "/exams"
        });
        if (sent) dispatched += 1;
      } else if (dayDiff === 0) {
        const startMin = parseHhMmToMinutes(startStr);
        if (startMin === null) continue;
        const minsLeft = startMin - eat.minutesOfDay;
        if (minsLeft >= 1 && minsLeft <= 45) {
          const sent = await sendScheduledPushOnce(supabase, `push-exam-soon-${eat.dateStr}-${ex.id}`, {
            title: `${exType} starting in ${minsLeft} min: ${ex.title}`,
            body: `Starts at ${startStr} · ${ex.venue || "Check CATs & Exams"} — head to the room early!`,
            tag: `exam-soon-${ex.id}`,
            to: "/exams",
            renotify: true
          });
          if (sent) dispatched += 1;
        } else if (minsLeft > 45 && minsLeft <= 180) {
          const sent = await sendScheduledPushOnce(supabase, `push-exam-early-${eat.dateStr}-${ex.id}`, {
            title: `${exType} today at ${startStr}: ${ex.title}`,
            body: `${ex.unit ? `${ex.unit} · ` : ""}${ex.venue || "Venue TBA"} — arrive early ahead of check-in.`,
            tag: `exam-early-${ex.id}`,
            to: "/exams"
          });
          if (sent) dispatched += 1;
        }
      }
    }

    // 3. Assignment due alerts
    for (const a of assignmentsRes.data || []) {
      if (!a.due_date) continue;
      const dayDiff = diffDaysYmd(a.due_date, eat.dateStr);
      const dueStr = a.due_time ? String(a.due_time).slice(0, 5) : "23:59";
      if (dayDiff === 1) {
        const sent = await sendScheduledPushOnce(supabase, `push-asg-tmrw-${eat.dateStr}-${a.id}`, {
          title: `Assignment due tomorrow: ${a.title}`,
          body: `${a.unit ? `${a.unit} · ` : ""}Due ${a.due_date}${a.due_time ? ` at ${dueStr}` : ""}`,
          tag: `asg-due-${a.id}`,
          to: "/assignments"
        });
        if (sent) dispatched += 1;
      } else if (dayDiff === 0) {
        const dueMin = parseHhMmToMinutes(dueStr);
        const minsLeft = dueMin !== null ? dueMin - eat.minutesOfDay : 999;
        if (a.due_time && minsLeft > 0 && minsLeft <= 120) {
          const sent = await sendScheduledPushOnce(supabase, `push-asg-2h-${eat.dateStr}-${a.id}`, {
            title: `Assignment due very soon: ${a.title}`,
            body: `${a.unit ? `${a.unit} · ` : ""}Due today at ${dueStr}`,
            tag: `asg-due-${a.id}`,
            to: "/assignments",
            renotify: true
          });
          if (sent) dispatched += 1;
        } else if (minsLeft > 0) {
          const sent = await sendScheduledPushOnce(supabase, `push-asg-today-${eat.dateStr}-${a.id}`, {
            title: `Assignment due today: ${a.title}`,
            body: `${a.unit ? `${a.unit} · ` : ""}Due at ${dueStr}`,
            tag: `asg-due-${a.id}`,
            to: "/assignments"
          });
          if (sent) dispatched += 1;
        }
      }
    }

    // Clean up dedupe keys older than 7 days
    const oldIso = new Date(Date.now() - 7 * 86400000).toISOString();
    await supabase.from("push_sent_log").delete().lt("sent_at", oldIso);

    return jsonResponse({ ok: true, dispatched, checkedAtEat: eat.dateStr });
  } catch (err) {
    return jsonResponse({ error: err?.message || String(err) }, 500);
  }
});
