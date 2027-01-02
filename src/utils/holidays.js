export const DEFAULT_FESTIVE_SETTINGS = {
  enabled: true,
  holidayKey: "new_year",
  popupsEnabled: true
};

// Approximate Easter Sunday dates (month is 0-indexed)
function getEasterDate(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

export function detectAutoHolidayKey(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate();

  if (month === 12 && day >= 18) return "christmas_new_year";
  if (month === 1 && day <= 7) return "new_year";
  if (month === 2 && day >= 10 && day <= 16) return "valentines";

  const easter = getEasterDate(year);
  const diffDaysFromEaster = Math.round(
    (new Date(year, now.getMonth(), day).getTime() - easter.getTime()) / 86400000
  );
  if (diffDaysFromEaster >= -3 && diffDaysFromEaster <= 2) return "easter";

  if (month === 5 && day >= 1 && day <= 2) return "labour_day";
  if ((month === 5 && day >= 30) || (month === 6 && day <= 3)) return "madaraka";
  if (month === 10 && day >= 18 && day <= 22) return "mashujaa";
  if (month === 12 && day >= 10 && day <= 14) return "jamhuri";
  if (month === 10 && day >= 28) return "halloween";

  return "none";
}

export const HOLIDAY_THEMES = {
  christmas_new_year: {
    id: "christmas_new_year",
    label: "Christmas & New Year",
    dateHint: "Dec 25 – Jan 1",
    emoji: "🎄",
    themeClass: "holiday-christmas",
    showTrees: true,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "★ MERRY CHRISTMAS & HAPPY NEW YEAR ★",
    titleTemplate: "🎄 Merry Christmas & Happy New Year {year}{name}!",
    subtitleTemplate:
      "Wishing every member of the DeKUT Data Science & Analytics course joy, warmth, and brilliance in {year}.",
    particleSymbols: ["❄", "❅", "❆", "✦", "•"],
    particleCount: 72,
    shootingStarCount: 20,
    garlandIcons: ["🎄", "★", "🎁", "❄", "🔔", "✨"],
    popups: [
      "🎄 Santa checked your Data Science code… you almost got `NaN` gifts until you dropped the nulls!",
      "🎅 Dear syllabus, please go easy on us — it's Christmas season!",
      "✨ Wishing you clean datasets, festive joy, and zero Merge Conflicts this Christmas!",
      "🎁 Plot twist: the best Christmas gift is realizing the assignment deadline got extended!"
    ]
  },
  new_year: {
    id: "new_year",
    label: "Happy New Year (Fresh Start)",
    dateHint: "Jan 1 – Jan 7",
    emoji: "🎆",
    themeClass: "holiday-newyear",
    showTrees: false,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "🎆 HAPPY NEW YEAR {year} · FRESH START ✨",
    titleTemplate: "🎆 Happy New Year {year}{name} — New Beginnings!",
    subtitleTemplate:
      "Cheers to cleaner code, sharper models, top grades, and big breakthroughs for our DeKUT Data Science family in {year}.",
    particleSymbols: ["✨", "✦", "★", "🎊", "•"],
    particleCount: 64,
    shootingStarCount: 22,
    garlandIcons: ["🎆", "✨", "🎉", "★", "🚀", "💛"],
    popups: [
      "🍗 Christmas is over! Put the chapo, nyama choma, and pilau aside — Jan 11 exams are loading!",
      "📚 Official alert: December food coma has expired. Grab your books — CIT 1101 & Algebra won't revise themselves!",
      "☕ Put down the leftover Christmas cake and pick up a pen — books before vibes until Jan 22!",
      "🎆 From 'Pass the second plate' in December to 'Pass these 7 exams' in January — lock in, DS 1.1!",
      "🚀 {year} Resolution #1: Food aside, books open — Discrete Maths & Data Science await!",
      "🥳 Wishing you a year where every exam paper feels as light as Christmas snacks were!"
    ]
  },
  valentines: {
    id: "valentines",
    label: "Valentine's Day",
    dateHint: "Feb 14",
    emoji: "💘",
    themeClass: "holiday-valentines",
    showTrees: false,
    showFireworks: false,
    showShootingStars: true,
    badgeText: "💘 HAPPY VALENTINE'S DAY · DEKUT DSA LOVE 💖",
    titleTemplate: "💘 Happy Valentine's Day{name}!",
    subtitleTemplate:
      "Sending love, good vibes, and zero broken pipelines to every member of the DeKUT Data Science class.",
    particleSymbols: ["❤️", "💖", "💘", "🌹", "✨"],
    particleCount: 64,
    shootingStarCount: 14,
    garlandIcons: ["❤️", "🌹", "💘", "💖", "🍫", "✨"],
    popups: [
      "💘 It's okay you don't have anybody, but at least you have me!",
      "🌹 Roses are red, violets are blue, someone might ghost you, but your DSA Portal stays true!",
      "💖 Single? Taken? Either way, let's pass these Data Science units first!",
      "🍫 Forget flowers — nothing beats Python running with zero errors on the first try!",
      "💌 Sending virtual hugs to everyone whose only Valentine today is a lecture PDF!"
    ]
  },
  easter: {
    id: "easter",
    label: "Easter Celebration",
    dateHint: "Good Friday – Easter Mon",
    emoji: "🐣",
    themeClass: "holiday-easter",
    showTrees: false,
    showFireworks: false,
    showShootingStars: true,
    badgeText: "🐣 HAPPY EASTER · JOY & RENEWAL 🌷",
    titleTemplate: "🐣 Happy Easter{name}!",
    subtitleTemplate:
      "Wishing the DeKUT Data Science family a peaceful, joyful, and refreshing Easter weekend.",
    particleSymbols: ["🥚", "🐣", "🌷", "✨", "✿"],
    particleCount: 56,
    shootingStarCount: 12,
    garlandIcons: ["🐣", "🥚", "🌷", "🐇", "🌼", "✨"],
    popups: [
      "🥚 Happy Easter! May your grades rise even higher than our assignment count!",
      "🐰 Searching for Easter eggs? Great warm-up for finding hidden bugs in your Python script!",
      "🌷 Enjoy the long weekend! Eat well, rest well, and don't dream about regression formulas!",
      "🐣 Hope your Easter basket has more sweets than your unit folder has PDFs!"
    ]
  },
  labour_day: {
    id: "labour_day",
    label: "Labour Day (Kenya)",
    dateHint: "May 1",
    emoji: "🛠️",
    themeClass: "holiday-kenya",
    showTrees: false,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "🇰🇪 HAPPY LABOUR DAY · KENYA 🛠️",
    titleTemplate: "🛠️ Happy Labour Day{name}!",
    subtitleTemplate:
      "Celebrating hard work, dedication, and every late-night study effort by DeKUT Data Science students.",
    particleSymbols: ["🇰🇪", "⭐", "✨", "🛠️", "•"],
    particleCount: 56,
    shootingStarCount: 14,
    garlandIcons: ["🇰🇪", "🛠️", "⭐", "☕", "💚", "✨"],
    popups: [
      "🛠️ Happy Labour Day! Even your hardworking Data Science laptop deserves a rest today!",
      "☕ Take a real break today — Pandas and SQL will still be waiting tomorrow!",
      "🇰🇪 Big salute to every student grinding quietly in the library and labs!"
    ]
  },
  madaraka: {
    id: "madaraka",
    label: "Madaraka Day (Kenya)",
    dateHint: "June 1",
    emoji: "🇰🇪",
    themeClass: "holiday-kenya",
    showTrees: false,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "🇰🇪 HAPPY MADARAKA DAY · PROUDLY KENYAN 🦁",
    titleTemplate: "🇰🇪 Happy Madaraka Day{name}!",
    subtitleTemplate:
      "Celebrating Kenya's self-rule with pride, unity, and excellence across the DeKUT Data Science cohort.",
    particleSymbols: ["🇰🇪", "★", "✨", "🎆", "•"],
    particleCount: 64,
    shootingStarCount: 18,
    garlandIcons: ["🇰🇪", "🦁", "⭐", "🖤", "❤️", "💚"],
    popups: [
      "🇰🇪 Happy Madaraka Day! Celebrating Kenya's self-rule — now let's gain self-rule over procrastination!",
      "🦁 Proudly Kenyan, proudly DeKUT! Have an awesome Madaraka Day celebration!",
      "🎉 No lectures, just good vibes and Kenyan pride today — enjoy Madaraka Day!"
    ]
  },
  eid: {
    id: "eid",
    label: "Eid Mubarak",
    dateHint: "Eid al-Fitr / Eid al-Adha",
    emoji: "🌙",
    themeClass: "holiday-eid",
    showTrees: false,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "🌙 EID MUBARAK · PEACE & BLESSINGS ✨",
    titleTemplate: "🌙 Eid Mubarak{name}!",
    subtitleTemplate:
      "Wishing all our friends and classmates a blessed, joyous, and peaceful Eid celebration.",
    particleSymbols: ["🌙", "✨", "⭐", "✦", "•"],
    particleCount: 62,
    shootingStarCount: 18,
    garlandIcons: ["🌙", "🕌", "✨", "⭐", "💚", "💛"],
    popups: [
      "🌙 Eid Mubarak! May your joy be overflowing and don't forget to save us some pilau!",
      "✨ Wishing you light, laughter, and zero academic stress this Eid!",
      "⭐ Eid Mubarak to the whole Data Science family — peace and blessings!"
    ]
  },
  mashujaa: {
    id: "mashujaa",
    label: "Mashujaa Day (Kenya)",
    dateHint: "October 20",
    emoji: "🦁",
    themeClass: "holiday-kenya",
    showTrees: false,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "🇰🇪 HAPPY MASHUJAA DAY · OUR HEROES 🦁",
    titleTemplate: "🦁 Happy Mashujaa Day{name}!",
    subtitleTemplate:
      "Honoring Kenya's heroes and every Data Science hero pushing through semester projects and CATs!",
    particleSymbols: ["🇰🇪", "🦁", "⭐", "✨", "•"],
    particleCount: 64,
    shootingStarCount: 18,
    garlandIcons: ["🦁", "🇰🇪", "🛡️", "⭐", "❤️", "💚"],
    popups: [
      "🦁 Happy Mashujaa Day! Shout-out to the real Mashujaa: classmates who share clear lecture notes!",
      "🇰🇪 Today we honor Kenya's heroes — and everyone surviving 8:00 AM math classes!",
      "🛡️ You don't need a cape to be a Shujaa — finishing that tough assignment counts too!"
    ]
  },
  jamhuri: {
    id: "jamhuri",
    label: "Jamhuri Day (Kenya)",
    dateHint: "December 12",
    emoji: "🎆",
    themeClass: "holiday-kenya",
    showTrees: false,
    showFireworks: true,
    showShootingStars: true,
    badgeText: "🇰🇪 HAPPY JAMHURI DAY · FREEDOM & PRIDE 🎆",
    titleTemplate: "🇰🇪 Happy Jamhuri Day{name}!",
    subtitleTemplate:
      "Celebrating Kenya's Republic Day with pride, energy, and unity across Dedan Kimathi University.",
    particleSymbols: ["🇰🇪", "🎆", "⭐", "✨", "•"],
    particleCount: 68,
    shootingStarCount: 20,
    garlandIcons: ["🇰🇪", "🎆", "🦁", "🖤", "❤️", "💚"],
    popups: [
      "🇰🇪 Happy Jamhuri Day! Enjoy that sweet taste of freedom — right until the next CAT timetable drops!",
      "🎆 Raising the black, red, green, and white high! Happy Jamhuri Day DeKUT!",
      "✨ Celebrate well today — champions rest before conquering finals!"
    ]
  },
  halloween: {
    id: "halloween",
    label: "Spooky / Fun Week",
    dateHint: "October 31",
    emoji: "🎃",
    themeClass: "holiday-spooky",
    showTrees: false,
    showFireworks: false,
    showShootingStars: true,
    badgeText: "🎃 SPOOKY SEASON · DATA HORRORS 👻",
    titleTemplate: "🎃 Happy Spooky Week{name}!",
    subtitleTemplate:
      "May your code be bug-free and your datasets never haunted by missing values.",
    particleSymbols: ["🎃", "👻", "✦", "🦇", "•"],
    particleCount: 54,
    shootingStarCount: 16,
    garlandIcons: ["🎃", "👻", "🦇", "✨", "🕸️", "⭐"],
    popups: [
      "👻 Scariest horror story in Data Science: turning in a notebook after forgetting to save!",
      "🎃 Beware of spooky `KeyError` ghosts hiding in your JSON files!",
      "🦇 What's scarier than a haunted house? Seeing 'Pop Quiz' on the announcements board!"
    ]
  },
  back_to_books: {
    id: "back_to_books",
    label: "Back to Books (Exam Season)",
    dateHint: "Jan Exam Prep",
    emoji: "📚",
    themeClass: "holiday-newyear",
    showTrees: false,
    showFireworks: false,
    showShootingStars: true,
    badgeText: "📚 CHRISTMAS IS OVER · HIT THE BOOKS 🎯",
    titleTemplate: "📚 Christmas Is Over{name} — Exam Season Mode!",
    subtitleTemplate:
      "Put the festive food aside, open those units, and smash the Jan {year} DS 1.1 End of Semester Exams!",
    particleSymbols: ["📚", "✏️", "☕", "✦", "•"],
    particleCount: 48,
    shootingStarCount: 12,
    garlandIcons: ["📚", "✏️", "☕", "🧠", "⭐", "🎯"],
    popups: [
      "🍗 Christmas is over! Chapo, pilau, and soda aside — your books are calling your name!",
      "📖 Stomach is still full from December, now let's fill our heads before Jan 11 exams!",
      "⏰ Reminder: Santa is back at the North Pole, only Dr. Wandeto & Dr. Maina are checking papers now!",
      "☕ Trade the festive fork for a revision pen — 7 DS 1.1 exams are around the corner!"
    ]
  }
};

export const HOLIDAY_SELECT_OPTIONS = [
  { id: "new_year", label: "🎆 Happy New Year (Fresh Start — Jan)" },
  { id: "back_to_books", label: "📚 Back to Books (Christmas Is Over / Exam Mode)" },
  { id: "valentines", label: "💘 Valentine's Day (Feb 14)" },
  { id: "easter", label: "🐣 Easter & Good Friday" },
  { id: "labour_day", label: "🛠️ Labour Day — Kenya (May 1)" },
  { id: "madaraka", label: "🇰🇪 Madaraka Day — Kenya (June 1)" },
  { id: "eid", label: "🌙 Eid Mubarak (Eid al-Fitr / Adha)" },
  { id: "mashujaa", label: "🦁 Mashujaa Day — Kenya (Oct 20)" },
  { id: "halloween", label: "🎃 Spooky / Fun Week (Oct 31)" },
  { id: "jamhuri", label: "🇰🇪 Jamhuri Day — Kenya (Dec 12)" },
  { id: "christmas_new_year", label: "🎄 Christmas & New Year (Dec 25 – Jan 1)" },
  { id: "auto", label: "📅 Auto by Calendar Date (Kenya Holidays)" }
];

export function resolveActiveHoliday(settings, now = new Date()) {
  const safe = {
    ...DEFAULT_FESTIVE_SETTINGS,
    ...(settings || {})
  };
  if (!safe.enabled) return null;

  let key = safe.holidayKey || "new_year";
  if (key === "auto") {
    key = detectAutoHolidayKey(now);
  }
  if (!key || key === "none") return null;
  return HOLIDAY_THEMES[key] || HOLIDAY_THEMES.new_year;
}

const USER_FESTIVE_KEY = "dsa_user_festive_visuals_v1";
const userFestiveListeners = new Set();

export function getUserFestiveEnabled() {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage?.getItem(USER_FESTIVE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setUserFestiveEnabled(enabled) {
  const next = Boolean(enabled);
  if (typeof window !== "undefined") {
    try {
      window.localStorage?.setItem(USER_FESTIVE_KEY, next ? "on" : "off");
    } catch {
      // Ignore storage errors.
    }
  }
  userFestiveListeners.forEach((fn) => fn(next));
  return next;
}

export function toggleUserFestiveEnabled() {
  return setUserFestiveEnabled(!getUserFestiveEnabled());
}

export function subscribeUserFestiveEnabled(fn) {
  userFestiveListeners.add(fn);
  fn(getUserFestiveEnabled());
  return () => userFestiveListeners.delete(fn);
}
