import {
  ADMIN_ADMISSION,
  ADMIN_EMAIL,
  WEEKDAYS,
  getAssignmentStatus,
  getLessonStatus,
  getScheduleBriefing
} from "./validation.js";

const STOP_WORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "to", "of", "in",
  "on", "at", "for", "from", "by", "with", "about", "what", "which", "who",
  "when", "where", "why", "how", "can", "could", "do", "does", "did", "we",
  "i", "me", "my", "you", "your", "our", "us", "they", "it", "this", "that",
  "there", "any", "all", "have", "has", "had", "will", "would", "should",
  "please", "tell", "show", "find", "give", "get", "know", "explain", "portal",
  "system", "dekut"
]);

function tokenize(text) {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9/\-\s]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function scoreTextMatch(tokens, haystack) {
  if (!tokens.length) return 0;
  const lower = String(haystack ?? "").toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (lower.includes(token)) {
      score += token.length >= 4 ? 2 : 1;
    }
  }
  return score;
}

const PORTAL_HOWTO_KB = [
  {
    keywords: ["view", "preview", "read before", "open document", "before downloading"],
    reply:
      "You can view documents before downloading them: go to Materials (or Assignments), pick a unit, and click the View button next to any file. PDFs, images, text/code/CSV/JSON/IPYNB files, and Office files open right inside the preview window.",
    actions: [{ label: "Open Materials", to: "/materials" }]
  },
  {
    keywords: ["materials list", "catalog", "all materials pdf", "grouped by unit", "directory"],
    reply:
      "To download a full list of all course materials grouped by unit name, open Materials and click 'Download Materials List (PDF)' in the top-right corner.",
    actions: [{ label: "Open Materials", to: "/materials" }]
  },
  {
    keywords: ["timetable pdf", "download timetable", "export timetable"],
    reply:
      "You can download the Monday–Friday weekly schedule as a formatted PDF by opening Timetable and clicking 'Download Timetable (PDF)'.",
    actions: [{ label: "Open Timetable", to: "/timetable" }]
  },
  {
    keywords: ["admin", "contact", "feedback", "report", "complaint", "request", "frankline", "rep"],
    reply:
      `The portal administrator is Frankline (${ADMIN_ADMISSION}, ${ADMIN_EMAIL}). To send feedback, report a room/time change, or request an update, use the Write to Admin page.`,
    actions: [{ label: "Write to Admin", to: "/feedback" }]
  },
  {
    keywords: ["admission", "login", "sign in", "c041", "format", "account"],
    reply:
      "Students sign in using their First Name and Data Science admission number in the format C041-01-XXXX/YYYY (any intake year, e.g. C041-01-0123/2026).",
    actions: []
  }
];

const STUDY_KB = [
  {
    keywords: ["overfitting", "underfitting", "bias", "variance"],
    reply:
      "In Machine Learning:\n• Overfitting happens when a model memorizes training noise (high training accuracy, poor test accuracy). Fix it with more data, regularization (L1/L2), simpler models, or cross-validation.\n• Underfitting happens when a model is too simple to capture the pattern (poor accuracy on both train and test sets). Fix it with better features or a more expressive model.",
    actions: []
  },
  {
    keywords: ["supervised", "unsupervised", "regression", "classification", "clustering"],
    reply:
      "• Supervised learning uses labeled data: Regression predicts continuous numbers (e.g. house prices), while Classification predicts categories (e.g. spam vs not spam).\n• Unsupervised learning finds hidden structure in unlabeled data, such as Clustering (K-Means) or Dimensionality Reduction (PCA).",
    actions: []
  },
  {
    keywords: ["cross validation", "cross-validation", "k-fold", "train test", "train/test"],
    reply:
      "Train/test split sets aside unseen test data (commonly 80/20) to evaluate generalization. K-fold cross-validation splits training data into K folds, training K times so every fold acts as validation once—giving a more reliable performance estimate.",
    actions: []
  },
  {
    keywords: ["precision", "recall", "f1", "accuracy", "confusion matrix", "roc", "auc"],
    reply:
      "Classification metrics:\n• Accuracy = correct predictions / total.\n• Precision = TP / (TP + FP) — how many predicted positives are truly positive.\n• Recall = TP / (TP + FN) — how many actual positives were caught.\n• F1-score is the harmonic mean of precision and recall; ROC-AUC measures ranking ability across thresholds.",
    actions: []
  },
  {
    keywords: ["p-value", "pvalue", "hypothesis", "null hypothesis", "significance", "t-test", "anova"],
    reply:
      "In hypothesis testing, the p-value is the probability of observing data at least as extreme as your sample assuming the null hypothesis (H0) is true. If p <= alpha (commonly 0.05), you reject H0 as statistically significant.",
    actions: []
  },
  {
    keywords: ["mean", "median", "mode", "variance", "standard deviation", "correlation"],
    reply:
      "• Mean is the arithmetic average (sensitive to outliers); Median is the middle value (robust to outliers).\n• Variance & Standard Deviation measure data spread around the mean.\n• Correlation (r from -1 to +1) measures linear relationship strength—remember correlation does not imply causation!",
    actions: []
  },
  {
    keywords: ["pandas", "numpy", "scikit", "sklearn", "matplotlib", "seaborn", "python"],
    reply:
      "Core Python Data Science stack:\n• NumPy: fast numerical arrays & linear algebra.\n• pandas: DataFrames for cleaning, filtering, grouping (.groupby()), and merging CSV/Excel/SQL data.\n• scikit-learn: ML pipelines, preprocessing, regression, classification, and metrics.\n• Matplotlib / Seaborn: charts and statistical plots.",
    actions: []
  },
  {
    keywords: ["sql", "join", "inner join", "left join", "group by", "window function", "select"],
    reply:
      "Key SQL concepts:\n• SELECT ... FROM ... WHERE filters rows; GROUP BY + COUNT/SUM/AVG aggregates groups (HAVING filters groups).\n• INNER JOIN keeps matching rows in both tables; LEFT JOIN keeps all left rows plus matches.\n• Window functions (ROW_NUMBER(), RANK(), SUM() OVER (PARTITION BY ...)) compute across related rows without collapsing them.",
    actions: []
  },
  {
    keywords: ["git", "github", "commit", "push", "branch", "pull"],
    reply:
      "Basic Git workflow:\n• git status — inspect changed files\n• git add . — stage changes\n• git commit -m \"message\" — save a snapshot\n• git push origin main — upload commits to GitHub.",
    actions: []
  }
];

function formatAssignmentLine(a, now) {
  const st = getAssignmentStatus(a, now);
  const dueTime = a.due_time ? ` at ${String(a.due_time).slice(0, 5)}` : "";
  const unitTag = a.unit ? `[${a.unit}] ` : "";
  const attachment = a.file_name ? ` (File: ${a.file_name})` : "";
  return `• ${unitTag}${a.title} — Due ${a.due_date}${dueTime} · ${st.label}${attachment}`;
}

function formatMaterialLine(m) {
  const unitName = m.unit?.trim() || "General";
  const desc = m.description ? ` — ${m.description}` : "";
  return `• [${unitName}] ${m.title} (${m.file_name})${desc}`;
}

function formatLessonLine(l) {
  const timeRange = `${String(l.start_time || "").slice(0, 5)}–${String(l.end_time || "").slice(0, 5)}`;
  const lecturer = l.lecturer ? ` · ${l.lecturer}` : "";
  const venue = l.venue ? ` · ${l.venue}` : "";
  return `• ${l.day_of_week} ${timeRange}: ${l.title}${lecturer}${venue}`;
}

export function answerStudentQuestion(rawQuery, context = {}, profile = null, now = new Date()) {
  const query = String(rawQuery ?? "").trim();
  const lower = query.toLowerCase();
  const firstName = profile?.first_name ? ` ${profile.first_name}` : "";

  if (!query) {
    return {
      text: `Hi${firstName}! Ask me about assignments, course materials, today's lessons, announcements, or general Data Science topics.`,
      actions: []
    };
  }

  // 1. Greetings & gratitude
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|greetings|sasa|niaje)\b/.test(lower)) {
    return {
      text: `Hello${firstName}! I can help you check upcoming assignments, search for course units and lecture materials, find your next class, read announcements, or explain Data Science concepts. What would you like to check?`,
      actions: []
    };
  }
  if (/^(thanks|thank you|asante|appreciate|cool|awesome|great)\b/.test(lower)) {
    return {
      text: `You're welcome${firstName}! Let me know anytime you need help finding materials, assignments, or class times.`,
      actions: []
    };
  }
  if (/^(help|what can you do|menu|options)\b/.test(lower) || lower.includes("what can you do")) {
    return {
      text:
        "Here is what I can answer:\n" +
        "• Assignments: deadlines, due today/soon, instructions, and attachments.\n" +
        "• Course Materials & Units: find notes/slides/datasets by unit or topic.\n" +
        "• Timetable & Classes: what's happening now, next class, or any weekday's lessons.\n" +
        "• Announcements: recent class changes and notices.\n" +
        "• General Help: portal usage (previewing files, PDF exports) and Data Science study concepts (Python, SQL, ML, Stats).",
      actions: []
    };
  }

  const lessons = context.lessons || [];
  const units = context.units || [];
  const materials = context.materials || [];
  const assignments = context.assignments || [];
  const announcements = context.announcements || [];
  const tokens = tokenize(query);

  // 2. Check portal how-to KB first (previewing files, PDF exports, admin contact, login format)
  let bestHowTo = null;
  let bestHowToScore = 0;
  for (const entry of PORTAL_HOWTO_KB) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) score += kw.includes(" ") ? 4 : 2;
    }
    if (score > bestHowToScore) {
      bestHowToScore = score;
      bestHowTo = entry;
    }
  }
  if (bestHowTo && bestHowToScore >= 2) {
    return {
      text: bestHowTo.reply,
      actions: bestHowTo.actions || []
    };
  }

  // 3. Assignments intent
  const asksAssignments = /\b(assignment|assignments|homework|cat|cats|deadline|deadlines|due|submit|submission|coursework|task)\b/.test(lower);
  if (asksAssignments) {
    if (assignments.length === 0) {
      return {
        text: "There are no assignments posted in the portal right now.",
        actions: [{ label: "Open Assignments", to: "/assignments" }]
      };
    }

    const searchTokens = tokens.filter(
      (t) => !["assignment", "assignments", "homework", "deadline", "deadlines", "due", "upcoming", "coursework"].includes(t)
    );
    let matches = assignments;
    if (searchTokens.length > 0) {
      const scored = assignments
        .map((a) => ({
          item: a,
          score: scoreTextMatch(
            searchTokens,
            `${a.title} ${a.unit || ""} ${a.lecturer || ""} ${a.instructions || ""} ${a.file_name || ""}`
          )
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      if (scored.length > 0) matches = scored.map((x) => x.item);
    }

    if (/\b(today|soon|upcoming|next|active|pending)\b/.test(lower)) {
      const active = matches.filter((a) => getAssignmentStatus(a, now).label !== "Past due");
      if (active.length > 0) matches = active;
    }

    const shown = matches.slice(0, 5);
    const lines = shown.map((a) => formatAssignmentLine(a, now));
    const extra = matches.length > 5 ? `\n(+ ${matches.length - 5} more on the Assignments page)` : "";
    return {
      text: `Found ${matches.length} assignment${matches.length === 1 ? "" : "s"}:\n${lines.join("\n")}${extra}`,
      actions: [{ label: "Open Assignments", to: "/assignments" }]
    };
  }

  // 4. Materials & Course Units intent
  const asksMaterials = /\b(material|materials|note|notes|slide|slides|pdf|file|files|dataset|datasets|notebook|notebooks|unit|units|folder|download|study)\b/.test(lower);
  if (asksMaterials) {
    if (/\b(list|all|what|which)\b.*\b(unit|units|course|courses)\b/.test(lower) && units.length > 0) {
      const unitLines = units.map((u) => {
        const count = materials.filter(
          (m) => m.unit_id === u.id || (m.unit || "").trim().toLowerCase() === u.name.trim().toLowerCase()
        ).length;
        return `• ${u.code ? `${u.code} · ` : ""}${u.name} (${count} file${count === 1 ? "" : "s"})`;
      });
      return {
        text: `Course units in the portal (${units.length}):\n${unitLines.join("\n")}\n\nOpen Materials and pick a unit to view or download its files.`,
        actions: [{ label: "Open Materials", to: "/materials" }]
      };
    }

    if (materials.length === 0) {
      return {
        text: "No course materials have been uploaded to the portal yet.",
        actions: [{ label: "Open Materials", to: "/materials" }]
      };
    }

    const searchTokens = tokens.filter(
      (t) => !["material", "materials", "note", "notes", "slide", "slides", "file", "files", "unit", "units", "download", "study", "uploaded"].includes(t)
    );
    let matches = materials;
    if (searchTokens.length > 0) {
      const scored = materials
        .map((m) => ({
          item: m,
          score: scoreTextMatch(
            searchTokens,
            `${m.title} ${m.unit || ""} ${m.description || ""} ${m.file_name || ""}`
          )
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      if (scored.length > 0) {
        matches = scored.map((x) => x.item);
      } else {
        return {
          text: `I couldn't find any uploaded materials matching "${searchTokens.join(" ")}". You can browse by unit on the Materials page or download the full PDF list grouped by unit.`,
          actions: [{ label: "Open Materials", to: "/materials" }]
        };
      }
    }

    const shown = matches.slice(0, 5);
    const lines = shown.map(formatMaterialLine);
    const extra = matches.length > 5 ? `\n(+ ${matches.length - 5} more in Materials)` : "";
    return {
      text: `Found ${matches.length} matching material${matches.length === 1 ? "" : "s"}:\n${lines.join("\n")}${extra}\n\nTip: Click View to preview a file before downloading.`,
      actions: [{ label: "Open Materials", to: "/materials" }]
    };
  }

  // 5. Timetable & Lesson schedule intent
  const matchedWeekday = WEEKDAYS.find((d) => lower.includes(d.toLowerCase()));
  const asksLessons =
    Boolean(matchedWeekday) ||
    /\b(lesson|lessons|class|classes|timetable|schedule|venue|room|lecturer|next|tomorrow|today|happening|now)\b/.test(lower);

  if (asksLessons) {
    if (lessons.length === 0) {
      return {
        text: "No weekly classes have been added to the timetable yet.",
        actions: [{ label: "Open Timetable", to: "/timetable" }]
      };
    }

    const briefing = getScheduleBriefing(lessons, now);

    if (matchedWeekday) {
      const dayLessons = lessons.filter((l) => l.day_of_week === matchedWeekday);
      if (dayLessons.length === 0) {
        return {
          text: `There are no default classes scheduled on ${matchedWeekday}.`,
          actions: [{ label: "Open Timetable", to: "/timetable" }]
        };
      }
      return {
        text: `${matchedWeekday} classes (${dayLessons.length}):\n${dayLessons.map(formatLessonLine).join("\n")}`,
        actions: [{ label: "Open Timetable", to: "/timetable" }]
      };
    }

    if (/\b(tomorrow|following day|next day)\b/.test(lower)) {
      const targetDay = briefing.nextSchoolDay;
      const dayLessons = lessons.filter((l) => l.day_of_week === targetDay);
      if (dayLessons.length === 0) {
        return {
          text: `No classes are scheduled for ${targetDay}.`,
          actions: [{ label: "Open Timetable", to: "/timetable" }]
        };
      }
      return {
        text: `Classes for ${targetDay} (${dayLessons.length}):\n${dayLessons.map(formatLessonLine).join("\n")}`,
        actions: [{ label: "Open Timetable", to: "/timetable" }]
      };
    }

    if (/\b(next|now|current|in progress|happening|today)\b/.test(lower) && briefing.featuredLesson) {
      const fl = briefing.featuredLesson;
      const st = getLessonStatus(fl, now);
      const prefix =
        briefing.featuredMode === "in_progress"
          ? "Class in progress right now"
          : briefing.featuredMode === "upcoming_today"
            ? "Next class today"
            : `Next upcoming class (${fl.day_of_week})`;
      return {
        text: `${prefix} [${st.label}]:\n${formatLessonLine(fl)}`,
        actions: [{ label: "Open Timetable", to: "/timetable" }]
      };
    }

    const searchTokens = tokens.filter(
      (t) => !["lesson", "lessons", "class", "classes", "timetable", "schedule", "venue", "room", "lecturer"].includes(t)
    );
    if (searchTokens.length > 0) {
      const matched = lessons.filter(
        (l) => scoreTextMatch(searchTokens, `${l.title} ${l.lecturer || ""} ${l.venue || ""} ${l.description || ""}`) > 0
      );
      if (matched.length > 0) {
        return {
          text: `Matching timetable classes:\n${matched.slice(0, 5).map(formatLessonLine).join("\n")}`,
          actions: [{ label: "Open Timetable", to: "/timetable" }]
        };
      }
    }

    return {
      text: `Upcoming / ${briefing.reminderDay} planned classes (${briefing.reminderLessons.length}):\n${
        briefing.reminderLessons.length
          ? briefing.reminderLessons.map(formatLessonLine).join("\n")
          : `No classes scheduled for ${briefing.reminderDay}.`
      }`,
      actions: [{ label: "Open Timetable", to: "/timetable" }]
    };
  }

  // 6. Announcements intent
  if (/\b(announcement|announcements|notice|notices|update|updates|cancel|cancelled|reschedule)\b/.test(lower)) {
    if (announcements.length === 0) {
      return {
        text: "There are no announcements or class change notices posted yet.",
        actions: [{ label: "View Notices", to: "/announcements" }]
      };
    }
    const latest = announcements.slice(0, 3).map(
      (a) => `• ${a.title} (${new Date(a.created_at).toLocaleDateString()}): ${a.body}`
    );
    return {
      text: `Latest announcements:\n${latest.join("\n")}`,
      actions: [{ label: "View All Notices", to: "/announcements" }]
    };
  }

  // 7. General Data Science study KB (Python, SQL, ML, Statistics, Git)
  let bestStudy = null;
  let bestStudyScore = 0;
  for (const entry of STUDY_KB) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) score += kw.includes(" ") ? 4 : 2;
    }
    if (score > bestStudyScore) {
      bestStudyScore = score;
      bestStudy = entry;
    }
  }
  if (bestStudy && bestStudyScore >= 2) {
    return {
      text: bestStudy.reply,
      actions: bestStudy.actions || []
    };
  }

  // 8. Cross-portal keyword search across materials, assignments, lessons, notices
  if (tokens.length > 0) {
    const matHits = materials
      .map((m) => ({ m, s: scoreTextMatch(tokens, `${m.title} ${m.unit || ""} ${m.description || ""} ${m.file_name || ""}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s);
    const asgHits = assignments
      .map((a) => ({ a, s: scoreTextMatch(tokens, `${a.title} ${a.unit || ""} ${a.lecturer || ""} ${a.instructions || ""}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s);
    const lesHits = lessons
      .map((l) => ({ l, s: scoreTextMatch(tokens, `${l.title} ${l.lecturer || ""} ${l.venue || ""}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s);

    const snippets = [];
    const actions = [];
    if (asgHits.length > 0) {
      snippets.push(`Assignments:\n${asgHits.slice(0, 2).map((x) => formatAssignmentLine(x.a, now)).join("\n")}`);
      actions.push({ label: "Open Assignments", to: "/assignments" });
    }
    if (matHits.length > 0) {
      snippets.push(`Materials:\n${matHits.slice(0, 2).map((x) => formatMaterialLine(x.m)).join("\n")}`);
      actions.push({ label: "Open Materials", to: "/materials" });
    }
    if (lesHits.length > 0) {
      snippets.push(`Classes:\n${lesHits.slice(0, 2).map((x) => formatLessonLine(x.l)).join("\n")}`);
      actions.push({ label: "Open Timetable", to: "/timetable" });
    }
    if (snippets.length > 0) {
      return {
        text: `Here is what I found in the portal:\n\n${snippets.join("\n\n")}`,
        actions
      };
    }
  }

  // 9. Polite fallback
  return {
    text:
      `I couldn't find an exact match for that${firstName}. Try asking about:\n` +
      "• Upcoming assignments or deadlines\n" +
      "• Course materials, notes, or units\n" +
      "• Next class or weekly timetable\n" +
      "• Data Science concepts (Python, SQL, ML, Statistics)\n\n" +
      "If you need direct help from the admin, you can send a message on Write to Admin.",
    actions: [{ label: "Write to Admin", to: "/feedback" }]
  };
}
