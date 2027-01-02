import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  listAnnouncements,
  listAssignments,
  listExamAnnouncements,
  listLessons,
  listMaterials,
  listTimelinePosts,
  listUnits
} from "../services/portalApi";
import { answerStudentQuestion } from "../utils/chatbotEngine";
import { flagBotAnswer } from "../utils/ecosystemInsights";
import { speakText, stopSpeaking } from "../utils/i18n";

const QUICK_PROMPTS = [
  "Any upcoming CATs & Exams?",
  "Quiz me for revision",
  "Check timetable clashes",
  "What is my next class?",
  "Any upcoming assignments?",
  "List course units"
];

export default function PortalChatbot({ profile }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loadingData, setLoadingData] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [flaggedIds, setFlaggedIds] = useState(() => new Set());
  const [portalContext, setPortalContext] = useState({
    lessons: [],
    units: [],
    materials: [],
    assignments: [],
    announcements: [],
    examAnnouncements: [],
    timelinePosts: []
  });
  const displayName = String(profile?.full_name || profile?.first_name || "").trim();
  const [messages, setMessages] = useState(() => [
    {
      id: "bot-welcome",
      sender: "bot",
      text: `Hello${displayName ? ` ${displayName}` : ""}! Ask me about CATs & Exams, general notices, assignments, course materials, Class Timeline, class times, or Data Science topics.`,
      actions: []
    }
  ]);

  const listRef = useRef(null);
  const timersRef = useRef([]);
  const navigate = useNavigate();

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => {
      clearTimeout(id);
      clearInterval(id);
    });
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const refreshContext = useCallback(async () => {
    setLoadingData(true);
    const [lessonsRes, unitsRes, materialsRes, assignmentsRes, noticesRes, examRes, timelineRes] =
      await Promise.all([
        listLessons(),
        listUnits(),
        listMaterials(),
        listAssignments(),
        listAnnouncements(),
        listExamAnnouncements(),
        listTimelinePosts({ limit: 10 })
      ]);
    const nextCtx = {
      lessons: lessonsRes.data || [],
      units: unitsRes.data || [],
      materials: materialsRes.data || [],
      assignments: assignmentsRes.data || [],
      announcements: noticesRes.data || [],
      examAnnouncements: examRes.data || [],
      timelinePosts: timelineRes.data || []
    };
    setPortalContext(nextCtx);
    setLoadingData(false);
    return nextCtx;
  }, []);

  useEffect(() => {
    if (open) {
      refreshContext();
    }
  }, [open, refreshContext]);

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, isThinking, open]);

  function revealBotAnswer(answer, questionAsked = "") {
    const fullText = answer.text || "";
    const actions = answer.actions || [];
    const botId = `bot-${Date.now()}`;
    const stepSize = Math.max(2, Math.ceil(fullText.length / 26));
    let cursor = 0;

    setMessages((prev) => [
      ...prev,
      { id: botId, sender: "bot", text: "", actions: [], streaming: true, questionAsked }
    ]);

    const intervalId = setInterval(() => {
      cursor = Math.min(fullText.length, cursor + stepSize);
      const done = cursor >= fullText.length;

      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                text: fullText.slice(0, cursor),
                actions: done ? actions : [],
                streaming: !done
              }
            : m
        )
      );

      if (done) {
        clearInterval(intervalId);
      }
    }, 22);
    timersRef.current.push(intervalId);
  }

  async function askQuestion(questionText) {
    const clean = String(questionText ?? "").trim();
    if (!clean || isThinking) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: clean
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsThinking(true);

    let ctx = portalContext;
    const totalItems =
      ctx.lessons.length +
      ctx.units.length +
      ctx.materials.length +
      ctx.assignments.length +
      ctx.announcements.length +
      ctx.examAnnouncements.length;
    if (totalItems === 0 && !loadingData) {
      ctx = await refreshContext();
    }

    const answer = answerStudentQuestion(clean, ctx, profile, new Date());

    const thinkTimeout = setTimeout(() => {
      setIsThinking(false);
      revealBotAnswer(answer, clean);
    }, 650);
    timersRef.current.push(thinkTimeout);
  }

  function handleVoiceInput() {
    if (typeof window === "undefined") return;
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) {
      setInput((prev) => prev || "Voice input is not supported in this browser.");
      return;
    }
    const recognition = new Rec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || "";
      if (transcript) setInput(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  }

  function handleFlagAnswer(msg) {
    if (!msg || flaggedIds.has(msg.id)) return;
    flagBotAnswer(msg.questionAsked || "Chat question", msg.text);
    setFlaggedIds((prev) => new Set([...prev, msg.id]));
  }

  function handleSubmit(e) {
    e.preventDefault();
    askQuestion(input);
  }

  return (
    <div className="chatbot-root">
      {open && (
        <section className="chatbot-panel" aria-label="DSA Portal Assistant">
          <header className="chatbot-head">
            <div>
              <p className="eyebrow light" style={{ marginBottom: "2px" }}>
                PORTAL ASSISTANT
              </p>
              <strong>DSA Help Bot</strong>
            </div>
            <div className="chatbot-head-actions">
              <button
                type="button"
                className="chatbot-icon-btn"
                onClick={refreshContext}
                disabled={loadingData}
                title="Refresh portal data"
              >
                {loadingData ? "…" : "↻"}
              </button>
              <button
                type="button"
                className="chatbot-icon-btn"
                onClick={() => {
                  stopSpeaking();
                  setOpen(false);
                }}
                aria-label="Close chat"
              >
                ✕
              </button>
            </div>
          </header>

          <div className="chatbot-messages" ref={listRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`chatbot-msg ${msg.sender}`}>
                <div className="chatbot-bubble">
                  {msg.text}
                  {msg.streaming && <span className="chatbot-caret" aria-hidden="true" />}
                </div>
                {msg.sender === "bot" && !msg.streaming && (
                  <div className="chatbot-msg-tools">
                    <button
                      type="button"
                      className="chatbot-mini-tool"
                      onClick={() => speakText(msg.text)}
                      title="Read this answer aloud"
                    >
                      🔊 Read
                    </button>
                    {msg.id !== "bot-welcome" && (
                      <button
                        type="button"
                        className="chatbot-mini-tool"
                        disabled={flaggedIds.has(msg.id)}
                        onClick={() => handleFlagAnswer(msg)}
                        title="Flag inaccurate or unhelpful answer"
                      >
                        {flaggedIds.has(msg.id) ? "✓ Flagged" : "🚩 Flag"}
                      </button>
                    )}
                  </div>
                )}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="chatbot-actions">
                    {msg.actions.map((act) => (
                      <button
                        key={`${msg.id}-${act.to}-${act.label}`}
                        type="button"
                        className="chatbot-action-btn"
                        onClick={() => {
                          navigate(act.to);
                          setOpen(false);
                        }}
                      >
                        {act.label} →
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isThinking && (
              <div className="chatbot-msg bot">
                <div className="chatbot-bubble chatbot-thinking" aria-live="polite">
                  <span className="thinking-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className="thinking-label">Thinking…</span>
                </div>
              </div>
            )}
          </div>

          <div className="chatbot-chips">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="chatbot-chip"
                disabled={isThinking}
                onClick={() => askQuestion(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form className="chatbot-form" onSubmit={handleSubmit}>
            <button
              type="button"
              className={`button button-outline small ${listening ? "alert-btn active" : ""}`}
              onClick={handleVoiceInput}
              disabled={isThinking}
              title="Ask using microphone (voice input)"
              aria-label="Voice input"
            >
              {listening ? "🎙️…" : "🎤"}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isThinking ? "Wait a moment…" : "Ask about assignments, quizzes, or DS…"}
              aria-label="Ask a question"
              disabled={isThinking}
            />
            <button type="submit" className="button small" disabled={!input.trim() || isThinking}>
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`chatbot-fab ${open ? "is-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? "Close DSA Assistant" : "Open DSA Assistant"}
      >
        <span className="chatbot-fab-icon" aria-hidden="true">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </span>
        <span className="chatbot-fab-text">
          <strong>{open ? "Close Chat" : "Ask DSA Bot"}</strong>
          {!open && <small>Questions & Help</small>}
        </span>
      </button>
    </div>
  );
}
