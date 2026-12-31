const SNOWFLAKES = [
  { left: "3%", delay: "0s", duration: "10.5s", size: "0.95rem", symbol: "❄", gold: false },
  { left: "8%", delay: "2.4s", duration: "13.5s", size: "0.8rem", symbol: "✦", gold: true },
  { left: "13%", delay: "1.1s", duration: "12s", size: "1rem", symbol: "❄", gold: false },
  { left: "18%", delay: "4.2s", duration: "14.5s", size: "0.82rem", symbol: "❅", gold: false },
  { left: "23%", delay: "0.6s", duration: "11.8s", size: "0.78rem", symbol: "✨", gold: true },
  { left: "28%", delay: "3.1s", duration: "11s", size: "1.05rem", symbol: "❄", gold: false },
  { left: "34%", delay: "5.3s", duration: "14s", size: "0.85rem", symbol: "❆", gold: false },
  { left: "39%", delay: "1.9s", duration: "12.5s", size: "0.75rem", symbol: "✦", gold: true },
  { left: "44%", delay: "3.8s", duration: "13.2s", size: "0.98rem", symbol: "❄", gold: false },
  { left: "50%", delay: "0.2s", duration: "11.5s", size: "0.82rem", symbol: "❅", gold: false },
  { left: "56%", delay: "2.7s", duration: "13.8s", size: "0.85rem", symbol: "✨", gold: true },
  { left: "61%", delay: "4.9s", duration: "12.4s", size: "0.95rem", symbol: "❄", gold: false },
  { left: "66%", delay: "1.4s", duration: "15s", size: "0.8rem", symbol: "❆", gold: false },
  { left: "72%", delay: "3.5s", duration: "11.6s", size: "0.78rem", symbol: "✦", gold: true },
  { left: "77%", delay: "0.9s", duration: "13.4s", size: "1rem", symbol: "❄", gold: false },
  { left: "82%", delay: "4.7s", duration: "12.8s", size: "0.88rem", symbol: "❅", gold: false },
  { left: "87%", delay: "1.5s", duration: "11.2s", size: "0.82rem", symbol: "✨", gold: true },
  { left: "92%", delay: "3.9s", duration: "14.2s", size: "0.96rem", symbol: "❄", gold: false },
  { left: "96%", delay: "2.1s", duration: "12.6s", size: "0.76rem", symbol: "✦", gold: true }
];

const FIREWORK_BURSTS = [
  { left: "10%", top: "24%", delay: "0s", color: "gold" },
  { left: "88%", top: "20%", delay: "1.4s", color: "emerald" },
  { left: "16%", top: "68%", delay: "2.6s", color: "crimson" },
  { left: "84%", top: "58%", delay: "0.8s", color: "gold" }
];

const LIGHT_BULBS = Array.from({ length: 24 }, (_, i) => i);
const HANGING_ORNAMENTS = [
  { icon: "🎄", tone: "green" },
  { icon: "★", tone: "gold" },
  { icon: "🎁", tone: "red" },
  { icon: "❄", tone: "ice" },
  { icon: "🔔", tone: "gold" },
  { icon: "✨", tone: "gold" },
  { icon: "🎄", tone: "green" },
  { icon: "★", tone: "gold" }
];

const TREE_ORNAMENTS = [
  { cx: 50, cy: 36, r: 3.1, tone: 0, delay: "0s" },
  { cx: 41, cy: 48, r: 3.2, tone: 1, delay: "0.25s" },
  { cx: 59, cy: 49, r: 3.2, tone: 2, delay: "0.5s" },
  { cx: 34, cy: 65, r: 3.4, tone: 3, delay: "0.75s" },
  { cx: 48, cy: 62, r: 3.5, tone: 0, delay: "0.35s" },
  { cx: 65, cy: 66, r: 3.4, tone: 1, delay: "0.9s" },
  { cx: 28, cy: 84, r: 3.7, tone: 2, delay: "0.15s" },
  { cx: 43, cy: 81, r: 3.6, tone: 1, delay: "0.65s" },
  { cx: 57, cy: 85, r: 3.6, tone: 3, delay: "0.4s" },
  { cx: 72, cy: 83, r: 3.7, tone: 0, delay: "0.8s" },
  { cx: 37, cy: 96, r: 3.5, tone: 0, delay: "0.55s" },
  { cx: 63, cy: 96, r: 3.5, tone: 2, delay: "0.2s" }
];

function GlowingChristmasTree({ size = "corner", withGifts = true }) {
  return (
    <svg
      className={`festive-tree-svg is-${size}`}
      viewBox="0 0 100 128"
      fill="none"
      aria-hidden="true"
    >
      {/* Warm tree glow aura */}
      <ellipse cx="50" cy="68" rx="38" ry="44" className="tree-aura" />

      {/* Top glowing golden star */}
      <g className="tree-star-group">
        <circle cx="50" cy="14" r="10" className="tree-star-halo" />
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

      {/* Gift boxes under the tree */}
      {withGifts && (
        <g>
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
      {/* Drifting snowfall, stars & celebratory bursts everywhere */}
      <div className="festive-snow-layer" aria-hidden="true">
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

      {/* Main Christmas & New Year celebratory banner with glowing trees & lights */}
      <section
        className="festive-banner"
        role="region"
        aria-label="Christmas and New Year greeting"
      >
        <div className="festive-lights" aria-hidden="true">
          {LIGHT_BULBS.map((idx) => (
            <span
              key={idx}
              className={`festive-bulb bulb-${idx % 4}`}
              style={{ animationDelay: `${(idx % 4) * 0.28}s` }}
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
              style={{ animationDelay: `${idx * 0.22}s` }}
            >
              {item.icon}
            </span>
          ))}
        </div>
      </section>
    </>
  );
}
