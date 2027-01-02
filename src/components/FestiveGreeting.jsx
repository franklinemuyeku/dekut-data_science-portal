import { useEffect, useMemo, useState } from "react";
import {
  fetchFestiveSettings,
  getCachedFestiveSettings,
  subscribeFestiveSettings
} from "../services/portalApi";
import {
  HOLIDAY_THEMES,
  getUserFestiveEnabled,
  resolveActiveHoliday,
  setUserFestiveEnabled,
  subscribeUserFestiveEnabled
} from "../utils/holidays";

const LIGHT_BULBS = Array.from({ length: 16 }, (_, i) => i);

const TREE_ORNAMENTS = [
  { cx: 50, cy: 36, r: 3.1, tone: 0, delay: "0s" },
  { cx: 41, cy: 48, r: 3.2, tone: 1, delay: "0.3s" },
  { cx: 59, cy: 49, r: 3.2, tone: 2, delay: "0.6s" },
  { cx: 34, cy: 65, r: 3.4, tone: 3, delay: "0.9s" },
  { cx: 48, cy: 62, r: 3.5, tone: 0, delay: "0.45s" },
  { cx: 65, cy: 66, r: 3.4, tone: 1, delay: "1.1s" },
  { cx: 28, cy: 84, r: 3.7, tone: 2, delay: "0.2s" },
  { cx: 43, cy: 81, r: 3.6, tone: 1, delay: "0.75s" },
  { cx: 57, cy: 85, r: 3.6, tone: 3, delay: "0.5s" },
  { cx: 72, cy: 83, r: 3.7, tone: 0, delay: "0.95s" }
];

const FIREWORK_BURSTS = [
  { left: "12%", top: "24%", delay: "0.2s", color: "gold" },
  { left: "86%", top: "22%", delay: "2.2s", color: "emerald" }
];

const CHRISTMAS_STARS = [
  { left: "4%", top: "16%", size: "0.9rem", delay: "0.2s", duration: "4.1s", symbol: "★", tone: "gold" },
  { left: "11%", top: "42%", size: "0.75rem", delay: "2.7s", duration: "5.3s", symbol: "✦", tone: "ice" },
  { left: "15%", top: "72%", size: "0.85rem", delay: "1.3s", duration: "3.8s", symbol: "✶", tone: "gold" },
  { left: "22%", top: "24%", size: "0.7rem", delay: "3.9s", duration: "4.7s", symbol: "✧", tone: "emerald" },
  { left: "29%", top: "58%", size: "0.95rem", delay: "0.8s", duration: "5.6s", symbol: "★", tone: "gold" },
  { left: "34%", top: "85%", size: "0.75rem", delay: "2.1s", duration: "4.3s", symbol: "✦", tone: "red" },
  { left: "42%", top: "19%", size: "0.8rem", delay: "4.5s", duration: "3.9s", symbol: "✶", tone: "ice" },
  { left: "47%", top: "48%", size: "0.7rem", delay: "1.9s", duration: "5.1s", symbol: "★", tone: "gold" },
  { left: "54%", top: "78%", size: "0.88rem", delay: "3.4s", duration: "4.4s", symbol: "✦", tone: "gold" },
  { left: "61%", top: "30%", size: "0.75rem", delay: "0.5s", duration: "4.9s", symbol: "✧", tone: "emerald" },
  { left: "66%", top: "63%", size: "0.92rem", delay: "2.9s", duration: "3.7s", symbol: "★", tone: "gold" },
  { left: "73%", top: "18%", size: "0.78rem", delay: "4.1s", duration: "5.4s", symbol: "✶", tone: "red" },
  { left: "77%", top: "46%", size: "0.84rem", delay: "1.1s", duration: "4.2s", symbol: "✦", tone: "gold" },
  { left: "83%", top: "82%", size: "0.72rem", delay: "3.6s", duration: "4.8s", symbol: "✧", tone: "ice" },
  { left: "89%", top: "28%", size: "0.94rem", delay: "0.7s", duration: "3.6s", symbol: "★", tone: "gold" },
  { left: "93%", top: "54%", size: "0.78rem", delay: "2.4s", duration: "5.2s", symbol: "✶", tone: "emerald" }
];

function GlowingChristmasTree({ size = "corner", withGifts = true }) {
  return (
    <svg
      className={`festive-tree-svg is-${size}`}
      viewBox="0 0 100 132"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="50" cy="68" rx="44" ry="48" className="tree-aura" />

      <g className="tree-star-group">
        <circle cx="50" cy="14" r="11" className="tree-star-halo" />
        <line x1="35" y1="14" x2="65" y2="14" className="tree-star-flare" />
        <line x1="50" y1="1" x2="50" y2="27" className="tree-star-flare" />
        <path
          d="M50 3L52.8 9.6L60 10.2L54.5 14.9L56.2 22L50 18.2L43.8 22L45.5 14.9L40 10.2L47.2 9.6L50 3Z"
          fill="#fde047"
          stroke="#fef9c3"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </g>

      <path
        d="M50 18L30 46H40L22 70H34L14 98H86L66 70H78L60 46H70L50 18Z"
        fill="#15803d"
        stroke="#4ade80"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M50 20L35 45H44L28 69H39L21 96H50V20Z"
        fill="#16a34a"
        opacity="0.55"
      />

      <path
        d="M36 42Q50 50 64 42"
        stroke="#fde047"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="2 3"
        opacity="0.9"
      />
      <path
        d="M27 65Q50 76 73 65"
        stroke="#fef08a"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="2.5 3.5"
        opacity="0.92"
      />
      <path
        d="M19 90Q50 102 81 90"
        stroke="#fde047"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="3 3.5"
        opacity="0.92"
      />

      {TREE_ORNAMENTS.map((orn, idx) => (
        <circle
          key={idx}
          cx={orn.cx}
          cy={orn.cy}
          r={orn.r}
          className={`tree-ornament tone-${orn.tone}`}
          style={{ animationDelay: orn.delay }}
        />
      ))}

      <rect x="44" y="98" width="12" height="15" rx="2" fill="#78350f" stroke="#d97706" strokeWidth="1" />

      {withGifts && (
        <g>
          <ellipse cx="50" cy="121" rx="44" ry="8" className="tree-snow-base" />
          <rect x="22" y="102" width="16" height="14" rx="2" fill="#dc2626" stroke="#fecaca" strokeWidth="1" />
          <rect x="28.5" y="102" width="3" height="14" fill="#fde047" />
          <rect x="22" y="107.5" width="16" height="3" fill="#fde047" />

          <rect x="62" y="104" width="17" height="12" rx="2" fill="#eab308" stroke="#fef9c3" strokeWidth="1" />
          <rect x="69" y="104" width="3" height="12" fill="#15803d" />
          <rect x="62" y="108.5" width="17" height="3" fill="#15803d" />
        </g>
      )}
    </svg>
  );
}

function buildParticles(holiday) {
  const symbols = holiday.particleSymbols || ["✦", "✨"];
  const count = holiday.particleCount || 56;
  return Array.from({ length: count }, (_, i) => {
    const symbol = symbols[i % symbols.length];
    return {
      left: `${((i * 17 + (i % 5) * 3) % 104) - 2}%`,
      delay: `${-(((i * 0.73) % 9.2).toFixed(2))}s`,
      duration: `${(4.8 + (i % 7) * 0.65).toFixed(2)}s`,
      size: `${(0.72 + (i % 6) * 0.1).toFixed(2)}rem`,
      symbol,
      gold: symbol === "✦" || symbol === "✨" || i % 7 === 0
    };
  });
}

function buildShootingStars(count = 16) {
  return Array.from({ length: count }, (_, i) => ({
    left: `${(i * 19 + 3) % 94}%`,
    top: `${2 + ((i * 13) % 54)}%`,
    delay: `${-(((i * 0.61) % 5.2).toFixed(2))}s`,
    duration: `${(3.6 + (i % 5) * 0.55).toFixed(2)}s`
  }));
}

export default function FestiveGreeting({ profile }) {
  const [settings, setSettings] = useState(() => getCachedFestiveSettings());
  const [userEnabled, setUserEnabled] = useState(() => getUserFestiveEnabled());
  const [jokeIndex, setJokeIndex] = useState(0);
  const [popupDismissed, setPopupDismissed] = useState(false);

  useEffect(() => {
    const unsubAdmin = subscribeFestiveSettings(setSettings);
    const unsubUser = subscribeUserFestiveEnabled(setUserEnabled);
    fetchFestiveSettings();
    const onRefresh = () => fetchFestiveSettings();
    window.addEventListener("dsa-portal-refresh", onRefresh);
    return () => {
      unsubAdmin();
      unsubUser();
      window.removeEventListener("dsa-portal-refresh", onRefresh);
    };
  }, []);

  const now = new Date();
  const displayYear =
    now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();

  const holiday = useMemo(() => {
    if (!settings?.enabled) return null;
    const resolved = resolveActiveHoliday(settings, now);
    if (!resolved) return null;
    return resolved;
  }, [settings]);

  // Reset dismissal when holiday changes
  useEffect(() => {
    setJokeIndex(0);
    setPopupDismissed(false);
  }, [holiday?.id, settings?.popupsEnabled]);

  const particles = useMemo(
    () => (holiday ? buildParticles(holiday) : []),
    [holiday]
  );
  const shootingStars = useMemo(
    () =>
      holiday?.showShootingStars
        ? buildShootingStars(holiday.shootingStarCount || 16)
        : [],
    [holiday]
  );

  if (!settings?.enabled || !userEnabled || !holiday) {
    return null;
  }

  const studentName = String(profile?.full_name || profile?.first_name || "").trim();
  const nameInsert = studentName ? `, ${studentName}` : "";

  const titleText = holiday.titleTemplate
    .replace(/\{year\}/g, String(displayYear))
    .replace(/\{name\}/g, nameInsert);

  const subtitleText = holiday.subtitleTemplate.replace(/\{year\}/g, String(displayYear));
  const badgeText = holiday.badgeText.replace(/\{year\}/g, String(displayYear));

  const popups = holiday.popups || [];
  const activeJoke =
    popups.length > 0
      ? popups[jokeIndex % popups.length].replace(/\{year\}/g, String(displayYear))
      : "";

  return (
    <>
      {/* Zero-blur GPU radial aurora, soft bokeh & vignette tailored to the holiday */}
      <div
        className={`festive-cinema-backdrop ${holiday.themeClass || ""}`}
        aria-hidden="true"
      />

      {/* Lightweight GPU-composited snowfall / hearts / confetti, stars & shooting stars */}
      <div className="festive-snow-layer" aria-hidden="true">
        {CHRISTMAS_STARS.map((star, idx) => (
          <span
            key={`twinkle-${idx}`}
            className={`festive-twinkle-star tone-${star.tone}`}
            style={{
              left: star.left,
              top: star.top,
              fontSize: star.size,
              animationDelay: star.delay,
              animationDuration: star.duration
            }}
          >
            {star.symbol}
          </span>
        ))}

        {shootingStars.map((star, idx) => (
          <span
            key={`comet-${idx}`}
            className="festive-shooting-star"
            style={{
              left: star.left,
              top: star.top,
              animationDelay: star.delay,
              animationDuration: star.duration
            }}
          />
        ))}

        {particles.map((flake, idx) => (
          <span
            key={idx}
            className={`festive-flake ${flake.gold ? "gold" : ""}`}
            style={{
              left: flake.left,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
              fontSize: flake.size
            }}
          >
            {flake.symbol}
          </span>
        ))}

        {holiday.showFireworks &&
          FIREWORK_BURSTS.map((burst, idx) => (
            <span
              key={`burst-${idx}`}
              className={`festive-firework tone-${burst.color}`}
              style={{
                left: burst.left,
                top: burst.top,
                animationDelay: burst.delay
              }}
            />
          ))}
      </div>

      {/* Corner festive visuals (glowing Christmas trees or holiday emblems) */}
      <div className="festive-corner-trees" aria-hidden="true">
        {holiday.showTrees ? (
          <>
            <div className="festive-corner-tree left">
              <GlowingChristmasTree size="corner" withGifts />
            </div>
            <div className="festive-corner-tree right">
              <GlowingChristmasTree size="corner" withGifts />
            </div>
          </>
        ) : (
          <>
            <div className="festive-corner-badge left">{holiday.emoji}</div>
            <div className="festive-corner-badge right">{holiday.emoji}</div>
          </>
        )}
      </div>

      {/* Main Holiday Celebratory Banner */}
      <section
        className={`festive-banner ${holiday.themeClass || ""}`}
        role="region"
        aria-label={`${holiday.label} greeting`}
      >
        <div className="festive-banner-flare" aria-hidden="true" />
        <div className="festive-lights" aria-hidden="true">
          {LIGHT_BULBS.map((idx) => (
            <span
              key={idx}
              className={`festive-bulb bulb-${idx % 4}`}
              style={{ animationDelay: `${(idx % 4) * 0.35}s` }}
            />
          ))}
        </div>

        <div className="festive-banner-inner">
          {holiday.showTrees ? (
            <div className="festive-banner-tree" aria-hidden="true">
              <GlowingChristmasTree size="banner" withGifts={false} />
            </div>
          ) : (
            <span className="festive-emblem-emoji" aria-hidden="true">
              {holiday.emoji}
            </span>
          )}

          <div className="festive-copy">
            <strong>{titleText}</strong>
            <span>{subtitleText}</span>
          </div>

          <div className="festive-right-cluster">
            <button
              type="button"
              className="festive-year-pill"
              onClick={() => {
                setPopupDismissed(false);
                setJokeIndex((prev) => prev + 1);
              }}
              title="Tap for a fun holiday pop-up message"
            >
              {badgeText}
            </button>
            <button
              type="button"
              className="festive-hide-btn"
              onClick={() => setUserFestiveEnabled(false)}
              title="Switch off festive & holiday visuals"
              aria-label="Switch off festive visuals"
            >
              Hide visuals ✕
            </button>
            {holiday.showTrees ? (
              <div className="festive-banner-tree" aria-hidden="true">
                <GlowingChristmasTree size="banner" withGifts={false} />
              </div>
            ) : (
              <span className="festive-emblem-emoji" aria-hidden="true">
                {holiday.emoji}
              </span>
            )}
          </div>
        </div>

        <div className="festive-garland-bar" aria-hidden="true">
          {(holiday.garlandIcons || HOLIDAY_THEMES.christmas_new_year.garlandIcons).map(
            (icon, idx) => (
              <span
                key={idx}
                className="festive-hanging-ornament"
                style={{ animationDelay: `${idx * 0.28}s` }}
              >
                {icon}
              </span>
            )
          )}
        </div>
      </section>

      {/* Playful holiday joke / witty pop-up message card */}
      {settings.popupsEnabled && activeJoke && !popupDismissed && (
        <aside
          className={`festive-joke-popup ${holiday.themeClass || ""}`}
          role="status"
          aria-live="polite"
        >
          <div className="festive-joke-head">
            <span>
              {holiday.emoji} {holiday.label} Note
            </span>
            <button
              type="button"
              className="festive-joke-close"
              onClick={() => setPopupDismissed(true)}
              aria-label="Close holiday message"
            >
              ✕
            </button>
          </div>
          <p className="festive-joke-text">{activeJoke}</p>
          {popups.length > 1 && (
            <div className="festive-joke-foot">
              <button
                type="button"
                className="festive-joke-next"
                onClick={() => setJokeIndex((prev) => (prev + 1) % popups.length)}
              >
                Another one 😂 ({(jokeIndex % popups.length) + 1}/{popups.length})
              </button>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
