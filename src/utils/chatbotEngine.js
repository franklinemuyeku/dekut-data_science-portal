import {
  ADMIN_ADMISSION,
  ADMIN_EMAIL,
  WEEKDAYS,
  getAssignmentStatus,
  getExamStatus,
  getLessonStatus,
  getScheduleBriefing
} from "./validation.js";
import { detectScheduleClashes, generateRevisionQuiz } from "./ecosystemInsights.js";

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
    patterns: [
      /\b(developer|creator|author|programmer|coder|architect|maker|owner|maintainer)\b/,
      /\bwho\s+(developed|built|created|made|designed|coded|wrote|programmed|owns|runs|manages)\b/
    ],
    keywords: ["developer", "developed", "built", "created", "maker", "creator", "frankline", "muyeku"],
    reply:
      `This Data Science and Analytics Portal was developed and is administered by Frankline Muyeku (${ADMIN_ADMISSION}, ${ADMIN_EMAIL}) for DeKUT Data Science students. You can reach out with feedback or requests using the Write to Admin page.`,
    actions: [{ label: "Write to Admin", to: "/feedback" }]
  },
  {
    patterns: [
      /\babout\s+(this|the)\s+(system|portal|site|app|website|platform)\b/,
      /\bwhat\s+is\s+(this|the)\s+(system|portal|site|app|website|platform)\b/,
      /\bhow\s+(does|was)\s+(this|the)\s+(system|portal|site|app)\b/,
      /\b(tech\s*stack|technologies\s+used|built\s+with)\b/
    ],
    keywords: ["about system", "about portal", "tech stack", "technologies", "how portal works"],
    reply:
      "The Data Science and Analytics Portal is a DeKUT student hub built with React, Vite, and Supabase. It lets students track live and upcoming classes, export weekly timetables and material lists as PDFs, preview documents before downloading, view assignments and announcements, and chat with this assistant.",
    actions: [{ label: "Open Dashboard", to: "/" }]
  },
  {
    patterns: [/\b(preview|read before|open document|before downloading|view button)\b/],
    keywords: ["view", "preview", "read before", "open document", "before downloading"],
    reply:
      "You can view documents before downloading them: go to Materials (or Assignments), pick a unit, and click the View button next to any file. PDFs, images, text/code/CSV/JSON/IPYNB files, and Office files open right inside the preview window.",
    actions: [{ label: "Open Materials", to: "/materials" }]
  },
  {
    patterns: [/\b(materials list|catalog|all materials pdf|grouped by unit|directory)\b/],
    keywords: ["materials list", "catalog", "all materials pdf", "grouped by unit", "directory"],
    reply:
      "To download a full list of all course materials grouped by unit name, open Materials and click 'Download Materials List (PDF)' in the top-right corner.",
    actions: [{ label: "Open Materials", to: "/materials" }]
  },
  {
    patterns: [/\b(timetable pdf|download timetable|export timetable)\b/],
    keywords: ["timetable pdf", "download timetable", "export timetable"],
    reply:
      "You can download the Monday–Friday weekly schedule as a formatted PDF by opening Timetable and clicking 'Download Timetable (PDF)'.",
    actions: [{ label: "Open Timetable", to: "/timetable" }]
  },
  {
    patterns: [/\b(who is (the )?admin|contact admin|write to admin|send feedback)\b/],
    keywords: ["admin", "contact", "feedback", "report", "complaint", "request", "frankline", "rep"],
    reply:
      `The portal administrator is Frankline Muyeku (${ADMIN_ADMISSION}, ${ADMIN_EMAIL}). To send feedback, report a room/time change, or request an update, use the Write to Admin page.`,
    actions: [{ label: "Write to Admin", to: "/feedback" }]
  },
  {
    patterns: [/\b(how to login|how to sign in|admission format|admission number format)\b/],
    keywords: ["admission", "login", "sign in", "c041", "format", "account"],
    reply:
      "Students sign in using either their first or second name (matched against the official DeKUT Data Science student list) and their admission number in the format C041-01-XXXX/YYYY.",
    actions: []
  },
  {
    patterns: [/\b(timeline|group post|share photo|share media|share link|class timeline)\b/],
    keywords: ["timeline", "share photo", "share link", "group timeline", "post"],
    reply:
      "You can share notes, study links, photos, videos, and files on the Class Timeline (accessible on the Dashboard or the Timeline tab). Only the portal admin can delete posted items.",
    actions: [{ label: "Open Timeline", to: "/timeline" }]
  },
  {
    patterns: [/\b(zip|download all|bundle|whole unit)\b/],
    keywords: ["zip", "download all", "bundle", "whole unit"],
    reply:
      "To download all materials for an entire unit at once, open Materials and click 'Download All (ZIP)' on any unit card or inside the unit view.",
    actions: [{ label: "Open Materials", to: "/materials" }]
  },
  {
    patterns: [/\b(apk|android app|install app|download app|dark mode|theme)\b/],
    keywords: ["apk", "android", "install app", "dark mode", "theme"],
    reply:
      "You can switch between Light and Dark mode using the theme toggle at the top navigation bar, or install the portal / download the Android APK from the Download APK page.",
    actions: [{ label: "Open APK Download", to: "/download" }]
  }
];

const GENERAL_KB = [
  {
    patterns: [
      /\b(marketable|worth it|good career|good course|job market|in demand|high paying|salary|salaries|pay well)\b/,
      /\b(future of data science|jobs in data science|opportunities in data science)\b/
    ],
    keywords: ["marketable", "demand", "career", "jobs", "salary", "pay", "opportunities", "kenya", "worth"],
    reply:
      "Yes — Data Science is highly marketable both in Kenya and globally:\n• High demand sectors: banking & fintech (e.g., mobile money & credit scoring), telecoms, e-commerce, healthcare, logistics, government, and NGOs.\n• Common roles: Data Analyst, Data Scientist, Machine Learning Engineer, Business Intelligence (BI) Developer, and Data Engineer.\n• What sets graduates apart: strong Python, SQL, and Statistics foundations, real-world projects on GitHub, clear data storytelling, and internships/industrial attachment.",
    actions: []
  },
  {
    patterns: [
      /\bwhat\s+is\s+data\s+science\b/,
      /\bwhat\s+(do|does)\s+(a\s+)?data\s+scientist(s)?\s+do\b/,
      /\bexplain\s+data\s+science\b/
    ],
    keywords: ["what is data science", "data scientist", "field"],
    reply:
      "Data Science combines Statistics, Computer Science, and domain knowledge to extract useful insights and predictions from data. A data scientist collects and cleans messy datasets, explores patterns, builds statistical or machine learning models, and communicates findings to guide real-world decisions.",
    actions: []
  },
  {
    patterns: [
      /\b(career paths|what jobs|roles in data science|become a data scientist|roadmap|how to start|get started)\b/
    ],
    keywords: ["roadmap", "career", "roles", "analyst", "engineer", "become", "start"],
    reply:
      "A practical roadmap into Data Science roles:\n1. Core math & stats: probability, descriptive stats, hypothesis testing, linear algebra.\n2. Coding & databases: Python (NumPy, pandas) and SQL.\n3. Visualization: Matplotlib, Seaborn, Power BI, or Tableau.\n4. Machine Learning: scikit-learn, model evaluation, feature engineering.\n5. Portfolio: publish 3–5 end-to-end projects on GitHub and practice explaining business impact.",
    actions: []
  },
  {
    patterns: [
      /\b(data science vs|difference between data science|analytics vs|machine learning vs|software engineering vs|computer science vs)\b/
    ],
    keywords: ["difference", "vs", "analytics", "software engineering", "computer science"],
    reply:
      "How related tech paths compare:\n• Data Analytics: focuses on cleaning historical data, dashboards, KPIs, and answering what happened and why.\n• Data Science: adds predictive modeling, experimentation, and machine learning.\n• Data Engineering: builds data pipelines, warehouses, and reliable storage infrastructure.\n• Software Engineering: builds user-facing applications, APIs, and production software systems.",
    actions: []
  },
  {
    patterns: [
      /\b(will ai replace|ai take|future of ai|artificial intelligence|what is ai|what is deep learning|neural network|llm|chatgpt|big data)\b/,
      /\bwhat\s+is\s+machine\s+learning\b/
    ],
    keywords: ["ai", "artificial intelligence", "deep learning", "neural", "replace", "big data", "llm"],
    reply:
      "AI and Machine Learning are transforming tech, not eliminating Data Scientists:\n• Machine Learning teaches computers to learn patterns from data without hard-coded rules.\n• Deep Learning uses multi-layer neural networks for images, speech, and text (including LLMs).\n• AI tools speed up coding, but organizations still need human data scientists to frame problems, verify data quality, interpret models responsibly, and align results with business goals.",
    actions: []
  },
  {
    patterns: [
      /\b(skills needed|tools needed|what should i learn|programming languages|best language|python or r|r vs python)\b/
    ],
    keywords: ["skills", "tools", "languages", "python or r", "r vs python"],
    reply:
      "Top skills and tools for Data Science students:\n• Languages: Python (most widely used in industry & ML) and SQL (essential for querying databases), plus R for statistical computing.\n• Tools: Jupyter Notebooks, Git/GitHub, Excel, Power BI/Tableau, and scikit-learn.\n• Soft skills: problem framing, critical thinking, and presenting insights clearly.",
    actions: []
  },
  {
    patterns: [
      /\b(portfolio|attachment|internship|cv|resume|kaggle|github projects)\b/
    ],
    keywords: ["portfolio", "attachment", "internship", "cv", "resume", "kaggle", "projects"],
    reply:
      "Tips for industrial attachment, internships, and projects:\n• Pick datasets around local or real problems (finance, agriculture, health, transport) rather than only textbook iris/titanic datasets.\n• Put clean READMEs, charts, and conclusions on GitHub.\n• Highlight measurable outcomes on your CV (e.g., 'Built a churn model with 84% F1-score using Python and SQL').",
    actions: []
  },
  {
    patterns: [
      /\b(study tips|how to pass|how to excel|exam tips|cat preparation|tips for students)\b/
    ],
    keywords: ["study tips", "pass", "excel", "exam tips", "advice"],
    reply:
      "Smart study habits for Data Science:\n• Code along with lecture notes—type and test formulas in Python/SQL rather than only reading slides.\n• Review past CATs and assignments early using the Assignments and Materials tabs.\n• Form a small discussion group and explain concepts out loud; teaching a topic reveals any gaps fast.",
    actions: [
      { label: "Open Materials", to: "/materials" },
      { label: "Open Assignments", to: "/assignments" }
    ]
  },
  {
    patterns: [/\b(about dekut|what is dekut|where is dekut|dedan kimathi university)\b/],
    keywords: ["dekut", "dedan kimathi", "nyeri", "university"],
    reply:
      "Dedan Kimathi University of Technology (DeKUT) is a public technological university located in Nyeri, Kenya, known for strong programs in engineering, computing, and Data Science.",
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

function matchKnowledgeBase(lower, entries, minScore = 2) {
  let best = null;
  let bestScore = 0;

  for (const entry of entries) {
    let score = 0;
    if (Array.isArray(entry.patterns)) {
      for (const rx of entry.patterns) {
        if (rx.test(lower)) score += 6;
      }
    }
    if (Array.isArray(entry.keywords)) {
      for (const kw of entry.keywords) {
        if (kw.includes(" ")) {
          if (lower.includes(kw)) score += 4;
        } else if (kw.length <= 4) {
          const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          if (new RegExp(`\\b${escaped}\\b`, "i").test(lower)) score += 2;
        } else if (lower.includes(kw)) {
          score += 2;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  return best && bestScore >= minScore ? { entry: best, score: bestScore } : null;
}

function trySimpleMath(query) {
  const cleaned = query
    .toLowerCase()
    .replace(/^(what is|calculate|compute|solve|evaluate)\s+/i, "")
    .replace(/[=?]/g, "")
    .trim();
  if (!/^\d+(?:\.\d+)?(?:\s*[+\-*/]\s*\d+(?:\.\d+)?)+$/.test(cleaned)) {
    return null;
  }
  try {
    const tokens = cleaned.match(/\d+(?:\.\d+)?|[+\-*/]/g);
    if (!tokens || tokens.length < 3) return null;
    // Evaluate * and / first
    const pass1 = [Number(tokens[0])];
    for (let i = 1; i < tokens.length; i += 2) {
      const op = tokens[i];
      const rhs = Number(tokens[i + 1]);
      if (op === "*") {
        pass1[pass1.length - 1] *= rhs;
      } else if (op === "/") {
        if (rhs === 0) return "Division by zero is undefined.";
        pass1[pass1.length - 1] /= rhs;
      } else {
        pass1.push(op, rhs);
      }
    }
    let result = pass1[0];
    for (let i = 1; i < pass1.length; i += 2) {
      result = pass1[i] === "+" ? result + pass1[i + 1] : result - pass1[i + 1];
    }
    const formatted = Number.isInteger(result) ? result : Number(result.toFixed(6));
    return `${cleaned} = ${formatted}`;
  } catch {
    return null;
  }
}

export function answerStudentQuestion(rawQuery, context = {}, profile = null, now = new Date()) {
  const raw = String(rawQuery ?? "").trim();
  const firstName = profile?.first_name ? ` ${profile.first_name}` : "";

  if (!raw) {
    return {
      text: `Hi${firstName}! Ask me about assignments, course materials, today's lessons, announcements, or any general Data Science or portal question.`,
      actions: []
    };
  }

  const greetingPrefix =
    /^(hi+|hello+|hey+|heyy+|yo+|sup+|mambo|vipi|habari|sasa|niaje|greetings|good\s+(?:morning|afternoon|evening|day))\b/i;
  const afterGreeting = raw
    .replace(greetingPrefix, "")
    .replace(/^[\s,!?.:-]+/, "")
    .replace(/^(there|bot|assistant|dsa|friend|bro|buddy)\b[\s,!?.:-]*/i, "")
    .trim();

  // 1. Standalone greetings & conversational small talk
  if (greetingPrefix.test(raw) && !afterGreeting) {
    return {
      text: `Hello${firstName}! How are you doing today? You can ask me about your classes, assignments, course materials, who built this portal, or general Data Science questions (like career marketability, Python, SQL, or ML).`,
      actions: []
    };
  }

  const query = afterGreeting || raw;
  const lower = query.toLowerCase();

  if (/^(how\s+(are\s+you|r\s+u|is\s+it\s+going)|uko\s+aje|what'?s\s+up|whats\s+up)\b/.test(lower)) {
    return {
      text: `I'm doing great${firstName}, thanks for asking! How can I help you today—classes, assignments, materials, or general Data Science questions?`,
      actions: []
    };
  }

  if (/\b(who\s+are\s+you|what\s+are\s+you|what\s+is\s+your\s+name|your\s+name|are\s+you\s+(a\s+)?(bot|robot|ai|human))\b/.test(lower)) {
    return {
      text: `I'm the DSA Help Bot—the built-in assistant for the DeKUT Data Science and Analytics Portal. I can look up your timetable, assignments, materials, and notices, as well as answer general portal and Data Science questions.`,
      actions: []
    };
  }

  if (/^(who\s+am\s+i|my\s+(profile|details|admission|account))\b/.test(lower)) {
    if (profile?.admission_number) {
      const displayName = profile.full_name || profile.first_name || "Student";
      return {
        text: `You are signed in as ${displayName} (${profile.admission_number}) with ${profile.role || "student"} access.`,
        actions: []
      };
    }
  }

  if (/^(bye+|goodbye|see\s+you|see\s+ya|later|kwaheri|good\s*night)\b/.test(lower)) {
    return {
      text: `Goodbye${firstName}! Best of luck with your Data Science studies—feel free to ask anytime you return.`,
      actions: []
    };
  }

  if (/^(thanks|thank\s+you|thx|ty|asante|appreciate|helpful)\b/.test(lower)) {
    return {
      text: `You're welcome${firstName}! Let me know anytime you need help with classes, materials, or general questions.`,
      actions: []
    };
  }

  if (/^(ok|okay|alright|cool|awesome|great|nice|noted|sure)\b[.!?]*$/.test(lower)) {
    return {
      text: `Awesome${firstName}! Let me know if there's anything else you'd like to ask.`,
      actions: []
    };
  }

  if (/^(help|what can you do|menu|options)\b/.test(lower) || lower.includes("what can you do")) {
    return {
      text:
        "Here is what I can answer:\n" +
        "• CATs & Exams: assessment dates, start times, venues, and instructions.\n" +
        "• General Notices: latest announcements, class changes, and alerts.\n" +
        "• Assignments & Materials: upcoming deadlines, course units, notes, slides, and datasets.\n" +
        "• Timetable & Classes: what's happening now, next class, or any weekday's lessons.\n" +
        "• Portal & System Info: who developed the portal, how to preview files, export PDFs, or contact admin.\n" +
        "• General & Career Q&A: Data Science marketability, career paths, skills, AI/ML concepts, Python, SQL, and Stats.",
      actions: []
    };
  }

  if (/\b(what\s+(day|date)\s+is\s+(it|today)|today'?s\s+date|what\s+time\s+is\s+it|current\s+time)\b/.test(lower)) {
    const dateStr = now.toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric"
    });
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return {
      text: `Today is ${dateStr}, and the current time is ${timeStr}.`,
      actions: []
    };
  }

  const mathAnswer = trySimpleMath(query);
  if (mathAnswer) {
    return { text: mathAnswer, actions: [] };
  }

  const lessons = context.lessons || [];
  const units = context.units || [];
  const materials = context.materials || [];
  const assignments = context.assignments || [];
  const announcements = context.announcements || [];
  const examAnnouncements = context.examAnnouncements || [];
  const timelinePosts = context.timelinePosts || [];
  const tokens = tokenize(query);

  // 2. Check portal how-to & system/developer KB first
  const howToHit = matchKnowledgeBase(lower, PORTAL_HOWTO_KB, 2);
  if (howToHit) {
    return {
      text: howToHit.entry.reply,
      actions: howToHit.entry.actions || []
    };
  }

  // Check strong general/career matches early unless the user is explicitly asking about portal items
  const explicitPortalNoun =
    /(\b(assignment|assignments|cat|cats|exam|exams|sit-in|sitting|assessment|assessments|midterm|finals?|deadline|due|material|materials|note|notes|slide|slides|unit|units|lesson|lessons|class|classes|timetable|schedule|venue|room|lecturer|announcement|announcements|notice|notices|memo|news)\b|cat\s*&?\s*exam|catsexam)/i.test(
      lower
    );
  if (!explicitPortalNoun) {
    const earlyGeneral = matchKnowledgeBase(lower, [...GENERAL_KB, ...STUDY_KB], 4);
    if (earlyGeneral) {
      return {
        text: earlyGeneral.entry.reply,
        actions: earlyGeneral.entry.actions || []
      };
    }
  }

  // 2d. Class Timeline recent posts intent
  if (
    /\b(timeline|recent\s+posts?|latest\s+posts?|what'?s\s+on\s+timeline)\b/.test(lower) &&
    !/\bhow\b/.test(lower)
  ) {
    if (timelinePosts.length === 0) {
      return {
        text: "There are no Class Timeline posts yet. Open the Class Timeline to share notes, links, photos, or files!",
        actions: [{ label: "Open Timeline", to: "/timeline" }]
      };
    }
    const latest = timelinePosts.slice(0, 4).map((p) => {
      const preview = String(p.body || "").trim().slice(0, 80);
      const extraTag = p.media_name ? ` [${p.media_name}]` : p.link_url ? ` [Link]` : "";
      return `• ${p.author_name || "Member"}: ${preview || "Shared media"}${extraTag}`;
    });
    return {
      text: `Latest Class Timeline activity (${timelinePosts.length}):\n${latest.join("\n")}\n\nSource: Group Class Timeline`,
      actions: [{ label: "Open Timeline", to: "/timeline" }]
    };
  }

  // 2e. Practice Revision Quiz intent (4.1 Academic Assistant Quiz Support)
  if (/\b(quiz|practice\s+questions?|revision\s+questions?|test\s+me|flashcards?|study\s+plan|study\s+hub|analytics)\b/.test(lower)) {
    const topicTokens = tokens.filter(
      (t) => !["quiz", "practice", "questions", "question", "revision", "test", "study", "plan", "hub", "analytics"].includes(t)
    );
    const quiz = generateRevisionQuiz(topicTokens.join(" "));
    const sample = quiz.slice(0, 2);
    const formatted = sample
      .map(
        (q, i) =>
          `Q${i + 1} [${q.unit}]: ${q.question}\n` +
          q.options.map((opt, idx) => `  ${String.fromCharCode(65 + idx)}) ${opt}`).join("\n") +
          `\n  Answer: ${String.fromCharCode(65 + q.answerIndex)} — ${q.explanation}`
      )
      .join("\n\n");
    return {
      text: `Here is a quick revision quiz from your Data Science units:\n\n${formatted}\n\nNote: Verify definitions with your lecturer's uploaded PDFs on Materials.`,
      actions: [
        { label: "Open Interactive Study Hub & Quiz", to: "/study-hub" },
        { label: "Open Materials", to: "/materials" }
      ]
    };
  }

  // 2f. Timetable / Exam clash check intent
  if (/\b(clash|overlap|conflict)\b/.test(lower)) {
    const { allClashes } = detectScheduleClashes(lessons, examAnnouncements);
    if (allClashes.length === 0) {
      return {
        text: "Good news — no overlapping timetable slots or exam clashes were found in the current schedule.",
        actions: [{ label: "Open Timetable", to: "/timetable" }]
      };
    }
    return {
      text: `Detected ${allClashes.length} schedule overlap${allClashes.length === 1 ? "" : "s"}:\n${allClashes
        .slice(0, 4)
        .map((c) => `• [${c.kind} · ${c.day}] ${c.summary}`)
        .join("\n")}`,
      actions: [{ label: "Open Study Hub", to: "/study-hub" }]
    };
  }

  // 2b. CATs & Exams special announcements intent
  const asksExams =
    /(\b(cat|cats|exam|exams|sit-in|sitting|assessment|assessments|midterm|finals?)\b|cat\s*&?\s*exam|catsexam)/i.test(
      lower
    );
  if (asksExams && !/\b(assignment|homework|submission|submit)\b/.test(lower)) {
    if (examAnnouncements.length === 0) {
      return {
        text: "No special CAT or Exam announcements have been posted by the admin yet.",
        actions: [{ label: "Open CATs & Exams", to: "/exams" }]
      };
    }

    const wantsOnlyCats =
      /\bcats?\b/.test(lower) &&
      !/\bexams?\b/.test(lower) &&
      !/catsexam|cat\s*&?\s*exam/i.test(lower);
    const wantsOnlyExams =
      /\bexams?\b/.test(lower) &&
      !/\bcats?\b/.test(lower) &&
      !/catsexam|cat\s*&?\s*exam/i.test(lower);

    let filteredExams = examAnnouncements;
    if (wantsOnlyCats) {
      const onlyCats = examAnnouncements.filter(
        (ex) => String(ex.exam_type || "CAT").toUpperCase() === "CAT"
      );
      if (onlyCats.length > 0) filteredExams = onlyCats;
    } else if (wantsOnlyExams) {
      const onlyExams = examAnnouncements.filter(
        (ex) => String(ex.exam_type || "").toUpperCase() === "EXAM"
      );
      if (onlyExams.length > 0) filteredExams = onlyExams;
    }

    const searchTokens = tokens.filter(
      (t) => !["cat", "cats", "exam", "exams", "catsexams", "catsexam", "assessment", "assessments", "upcoming", "schedule", "sit-in", "sitting", "about"].includes(t)
    );
    if (searchTokens.length > 0) {
      const scored = filteredExams
        .map((ex) => ({
          item: ex,
          score: scoreTextMatch(
            searchTokens,
            `${ex.exam_type || ""} ${ex.title} ${ex.unit || ""} ${ex.venue || ""} ${ex.notes || ""}`
          )
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      if (scored.length > 0) filteredExams = scored.map((x) => x.item);
    }

    const lines = filteredExams.slice(0, 5).map((ex) => {
      const st = getExamStatus(ex, now);
      const startStr = String(ex.start_time || "").slice(0, 5);
      const unitTag = ex.unit ? `${ex.unit} · ` : "";
      const venueTag = ex.venue ? ` · ${ex.venue}` : "";
      const noteTag = ex.notes ? `\n  Note: ${ex.notes}` : "";
      return `• [${ex.exam_type || "CAT"}] ${ex.title} — ${unitTag}${ex.exam_date} at ${startStr}${venueTag} (${st.label})${noteTag}`;
    });
    const extra = filteredExams.length > 5 ? `\n(+ ${filteredExams.length - 5} more on CATs & Exams page)` : "";
    return {
      text: `CATs & Exams schedule (${filteredExams.length}):\n${lines.join("\n")}${extra}`,
      actions: [{ label: "Open CATs & Exams", to: "/exams" }]
    };
  }

  // 2c. General Notices & Announcements intent (checked BEFORE timetable so "notices today" or "class change notice" isn't hijacked)
  const asksAnnouncements = /\b(announcement|announcements|notice|notices|news|memo|circular|update|updates|cancel|cancelled|reschedule)\b/.test(
    lower
  );
  if (asksAnnouncements) {
    if (announcements.length === 0) {
      return {
        text: "There are no general announcements or class change notices posted yet.",
        actions: [{ label: "View Notices", to: "/announcements" }]
      };
    }

    const searchTokens = tokens.filter(
      (t) =>
        ![
          "announcement",
          "announcements",
          "notice",
          "notices",
          "general",
          "latest",
          "recent",
          "new",
          "today",
          "now",
          "update",
          "updates",
          "news",
          "class",
          "change",
          "changes"
        ].includes(t)
    );
    let matches = announcements;
    if (searchTokens.length > 0) {
      const scored = announcements
        .map((a) => ({
          item: a,
          score: scoreTextMatch(searchTokens, `${a.title} ${a.body}`)
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
      if (scored.length > 0) matches = scored.map((x) => x.item);
    }

    const shown = matches.slice(0, 4).map(
      (a) => `• ${a.title} (${new Date(a.created_at).toLocaleDateString()}): ${a.body}`
    );
    const extra = matches.length > 4 ? `\n(+ ${matches.length - 4} more on Notices page)` : "";
    return {
      text: `General notices & announcements (${matches.length}):\n${shown.join("\n")}${extra}`,
      actions: [{ label: "View All Notices", to: "/announcements" }]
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
  const asksMaterials = /\b(material|materials|note|notes|slide|slides|pdf|file|files|dataset|datasets|notebook|notebooks|unit|units|folder|download)\b/.test(lower);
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

  // 7. General & Data Science study KB (careers, marketability, Python, SQL, ML, Statistics, Git)
  const generalOrStudyHit = matchKnowledgeBase(lower, [...GENERAL_KB, ...STUDY_KB], 2);
  if (generalOrStudyHit) {
    return {
      text: generalOrStudyHit.entry.reply,
      actions: generalOrStudyHit.entry.actions || []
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
        text: `Here is what I found in your portal sources:\n\n${snippets.join("\n\n")}\n\nSource: Official DeKUT DSA Portal records (verify exact instructions inside each item).`,
        actions
      };
    }
  }

  // 9. Transparent uncertainty warning & fallback (4.1 Responsible AI Safeguard)
  return {
    text:
      `⚠️ Note: I could not find a verified match inside your uploaded course materials or portal records for that question${firstName}.\n\n` +
      "Try asking about:\n" +
      "• CATs & Exams (dates, times, venues, invigilators)\n" +
      "• Practice revision quizzes ('quiz me' or 'revision questions')\n" +
      "• Timetable clashes, next class, or weekly schedule\n" +
      "• Course materials, units, or assignment deadlines\n" +
      "• Data Science concepts (Python, SQL, ML, Statistics)\n\n" +
      "Please verify critical exam/academic details with your lecturer or on Write to Admin.",
    actions: [
      { label: "Open Study Hub", to: "/study-hub" },
      { label: "Write to Admin", to: "/feedback" }
    ]
  };
}
