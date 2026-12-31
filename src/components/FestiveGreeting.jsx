const SNOWFLAKES = [
  { left: "2%", delay: "0s", duration: "10.5s", size: "1rem", symbol: "❄", gold: false },
  { left: "5%", delay: "3.2s", duration: "12.8s", size: "0.78rem", symbol: "❅", gold: false },
  { left: "9%", delay: "1.4s", duration: "11.5s", size: "0.88rem", symbol: "✦", gold: true },
  { left: "12%", delay: "4.6s", duration: "13.5s", size: "1.05rem", symbol: "❄", gold: false },
  { left: "16%", delay: "2.4s", duration: "10.2s", size: "0.85rem", symbol: "✦", gold: true },
  { left: "19%", delay: "0.5s", duration: "14s", size: "0.95rem", symbol: "❆", gold: false },
  { left: "23%", delay: "5.1s", duration: "11.8s", size: "0.8rem", symbol: "✨", gold: true },
  { left: "26%", delay: "1.1s", duration: "12.2s", size: "1.08rem", symbol: "❄", gold: false },
  { left: "30%", delay: "3.9s", duration: "9.8s", size: "0.82rem", symbol: "❅", gold: false },
  { left: "34%", delay: "2.1s", duration: "13.2s", size: "0.84rem", symbol: "✦", gold: true },
  { left: "37%", delay: "3.8s", duration: "14.4s", size: "0.92rem", symbol: "❄", gold: false },
  { left: "41%", delay: "0.9s", duration: "10.6s", size: "0.76rem", symbol: "❆", gold: false },
  { left: "44%", delay: "4.9s", duration: "12.6s", size: "0.86rem", symbol: "✨", gold: true },
  { left: "48%", delay: "0.6s", duration: "11.5s", size: "0.96rem", symbol: "❄", gold: false },
  { left: "52%", delay: "2.8s", duration: "13.8s", size: "0.78rem", symbol: "❅", gold: false },
  { left: "55%", delay: "1.7s", duration: "10.4s", size: "0.88rem", symbol: "✦", gold: true },
  { left: "59%", delay: "3.1s", duration: "12.5s", size: "1.04rem", symbol: "❄", gold: false },
  { left: "63%", delay: "5.4s", duration: "11.2s", size: "0.8rem", symbol: "❆", gold: false },
  { left: "67%", delay: "0.3s", duration: "13.4s", size: "0.82rem", symbol: "✨", gold: true },
  { left: "70%", delay: "1.9s", duration: "13.5s", size: "0.94rem", symbol: "❄", gold: false },
  { left: "74%", delay: "4.4s", duration: "10.8s", size: "0.78rem", symbol: "❅", gold: false },
  { left: "78%", delay: "2.6s", duration: "12.4s", size: "0.86rem", symbol: "✦", gold: true },
  { left: "81%", delay: "4.2s", duration: "11.8s", size: "1.02rem", symbol: "❄", gold: false },
  { left: "85%", delay: "0.8s", duration: "14.2s", size: "0.84rem", symbol: "❆", gold: false },
  { left: "88%", delay: "3.5s", duration: "11.4s", size: "0.82rem", symbol: "✨", gold: true },
  { left: "91%", delay: "1.5s", duration: "12.8s", size: "0.96rem", symbol: "❄", gold: false },
  { left: "95%", delay: "4.8s", duration: "10.9s", size: "0.8rem", symbol: "❅", gold: false },
  { left: "98%", delay: "2.2s", duration: "13.1s", size: "0.86rem", symbol: "✦", gold: true }
];

const SHOOTING_STARS = [
  { left: "6%", top: "7%", delay: "0.4s", duration: "6.5s" },
  { left: "22%", top: "14%", delay: "3.1s", duration: "7.8s" },
  { left: "38%", top: "5%", delay: "1.6s", duration: "7.2s" },
  { left: "52%", top: "11%", delay: "4.9s", duration: "6.8s" },
  { left: "68%", top: "6%", delay: "2.3s", duration: "7.5s" },
  { left: "80%", top: "16%", delay: "5.7s", duration: "8.2s" },
  { left: "90%", top: "8%", delay: "0.9s", duration: "7s" }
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
  { left: "93%", top: "54%", size: "0.78rem", delay: "2.4s", duration: "5.2s", symbol: "✶", tone: "emerald" },
  { left: "96%", top: "36%", size: "0.82rem", delay: "4.8s", duration: "4.5s", symbol: "✦", tone: "gold" },
  { left: "8%", top: "88%", size: "0.8rem", delay: "1.6s", duration: "4.6s", symbol: "★", tone: "gold" }
];

const FIREWORK_BURSTS = [
  { left: "12%", top: "24%", delay: "0.2s", color: "gold" },
  { left: "86%", top: "22%", delay: "2.2s", color: "emerald" }
];

const LIGHT_BULBS = Array.from({ length: 16 }, (_, i) => i);
const HANGING_ORNAMENTS = [
  { icon: "🎄", tone: "green" },
  { icon: "★", tone: "gold" },
  { icon: "🎁", tone: "red" },
  { icon: "❄", tone: "ice" },
  { icon: "🔔", tone: "gold" },
  { icon: "✨", tone: "gold" }
];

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

function GlowingChristmasTree({ size = "corner", withGifts = true }) {
  return (
    <svg
      className={`festive-tree-svg is-${size}`}
      viewBox="0 0 100 132"
      fill="none"
      aria-hidden="true"
    >
      {/* Pre-baked soft warm radial glow (zero CPU blur filter) */}
      <ellipse cx="50" cy="68" rx="44" ry="48" className="tree-aura" />

      {/* Top glowing golden star + flare */}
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

      {/* Pine tiers */}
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

      {/* Golden tinsel garlands */}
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

      {/* Twinkling tree lights & baubles */}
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

      {/* Trunk */}
      <rect x="44" y="98" width="12" height="15" rx="2" fill="#78350f" stroke="#d97706" strokeWidth="1" />

      {/* Gift boxes & glowing floor snowdrift under corner trees */}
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

export default function FestiveGreeting({ profile }) {
  const newYear = new Date().getFullYear() + 1;
  const studentName = String(profile?.full_name || profile?.first_name || "").trim();

  return (
    <>
      {/* Zero-blur GPU radial aurora, warm bokeh orbs & vignette */}
      <div className="festive-cinema-backdrop" aria-hidden="true" />

      {/* Lightweight GPU-composited snowfall, shooting stars & fireworks */}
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

        {SHOOTING_STARS.map((star, idx) => (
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

        {SNOWFLAKES.map((flake, idx) => (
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

        {FIREWORK_BURSTS.map((burst, idx) => (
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

      {/* Glowing corner Christmas trees visible across every page */}
      <div className="festive-corner-trees" aria-hidden="true">
        <div className="festive-corner-tree left">
          <GlowingChristmasTree size="corner" withGifts />
        </div>
        <div className="festive-corner-tree right">
          <GlowingChristmasTree size="corner" withGifts />
        </div>
      </div>

      {/* Main Christmas & New Year celebratory banner with glowing trees, lens flare & lights */}
      <section
        className="festive-banner"
        role="region"
        aria-label="Christmas and New Year greeting"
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
          <div className="festive-banner-tree" aria-hidden="true">
            <GlowingChristmasTree size="banner" withGifts={false} />
          </div>

          <div className="festive-copy">
            <strong>
              🎄 Merry Christmas &amp; Happy New Year {newYear}
              {studentName ? `, ${studentName}` : ""}! 🎆✨
            </strong>
            <span>
              Wishing every member of the DeKUT Data Science &amp; Analytics course joy, warmth, and brilliance in {newYear}.
            </span>
          </div>

          <div className="festive-right-cluster" aria-hidden="true">
            <span className="festive-year-pill">★ SEASON&apos;S GREETINGS {newYear} ★</span>
            <div className="festive-banner-tree">
              <GlowingChristmasTree size="banner" withGifts={false} />
            </div>
          </div>
        </div>

        <div className="festive-garland-bar" aria-hidden="true">
          {HANGING_ORNAMENTS.map((item, idx) => (
            <span
              key={idx}
              className={`festive-hanging-ornament tone-${item.tone}`}
              style={{ animationDelay: `${idx * 0.28}s` }}
            >
              {item.icon}
            </span>
          ))}
        </div>
      </section>
    </>
  );
}
