/**
 * Muhurtham finder: the good days for an occasion, by the usual Panchangam rules.
 *
 * Every rule has a first choice and a second choice. The first choice is the
 * classical one (Muhurta Chintamani and the handbooks that follow it). The
 * second choice also has what Telugu Panchangams print for weddings and new
 * homes. The lagna and the birth charts are not looked at; the pandit does that,
 * and so a printed list has fewer days than this one.
 */
import { Astronomy, NAKSHATRA_ARC, addDays, localToUtc, positions, utcToLocal, weekdayOf } from "./core.js";
import { observancesBetween } from "./calendar.js";
import { ANGLE, durmuhurthamOf, karanaOf, lunarMonthAt, piecesOf, rahuOf, sunDay, varjyamOf, whenAngle, yamagandamOf } from "./panchangam.js";

const MINUTE = 60e3;
const DAY = 864e5;
const MUHURTA = 48 * MINUTE;
export const MAX_DAYS = 180;

/* ---------- the rules ---------- */

const STARS = `ashwini bharani krittika rohini mrigashira ardra punarvasu pushya ashlesha magha pubba uttara hasta chitra swati vishakha
  anuradha jyeshtha mula purvashadha uttarashadha shravana dhanishta shatabhisha purvabhadra uttarabhadra revati`.split(/\s+/);
const stars = (...lists) => lists.map((names) => names.split(" ").map((n) => STARS.indexOf(n)));

/** Stars used for most happy occasions: the fixed, gentle, quick and moving ones. */
const HAPPY = "ashwini rohini mrigashira punarvasu pushya uttara hasta chitra swati anuradha uttarashadha shravana dhanishta shatabhisha uttarabhadra revati";

/**
 * Tithis are numbered 1 to 30: 1 to 15 in the bright half, 16 to 30 in the dark
 * half. The 4th, 9th and 14th of both halves and Amavasya are in no list.
 */
const NEW_WORK = [[2, 3, 5, 7, 10, 11, 13, 17, 18, 20], [12, 16, 22, 25, 26]];
const newWorkAnd = (...more) => [NEW_WORK[0], [...NEW_WORK[1], ...more]];

/** Lunar months, Chaitra 0. Adhika months and the dark half of Bhadrapada (for those who have passed away) are never used. */
const [CHAITRA, VAISHAKHA, JYESHTHA, ASHADHA, SHRAVANA, BHADRAPADA, ASHVAYUJA, KARTHIKA, MARGASHIRA, PUSHYA, MAGHA, PHALGUNA] = Array(12).keys();

/**
 * stars, tithis, days (Sunday 0), months: [first choice, second choice]. Any day or month will do where the list is missing.
 * hours: when in the day it is held (see HOURS).
 * sun: rashis of the Sun in which [it is not done, families differ].
 * navaratri: "no" when it waits for Vijaya Dashami, after the nine nights.
 * moudhyam: "no" when it is not done while Guru or Shukra is hidden by the Sun, "ask" when families differ.
 * karthari: the same for the Karthari weeks in May.
 * festivals: days that need no other muhurtham.
 */
const RULES = {
  marriage: {
    stars: stars("rohini mrigashira magha uttara hasta swati anuradha mula uttarashadha uttarabhadra revati", "ashwini chitra shravana dhanishta"),
    // Quarters that are left out: the first of Magha and Mula, the last of Revati.
    quarters: { 9: 1, 18: 1, 26: 4 },
    tithis: newWorkAnd(6, 15, 21), days: [[1, 3, 4, 5], [0, 6]], months: [[VAISHAKHA, JYESHTHA, MAGHA, PHALGUNA], [CHAITRA, SHRAVANA, ASHVAYUJA, KARTHIKA, MARGASHIRA]],
    sun: [[8, 11]], moudhyam: "no", hours: "any",
  },
  gruhapravesam: {
    stars: stars("rohini mrigashira uttara chitra anuradha uttarashadha uttarabhadra revati", "ashwini pushya hasta swati shravana dhanishta shatabhisha"),
    tithis: newWorkAnd(6, 15), days: [[1, 3, 4, 5], [0, 6]], months: [[VAISHAKHA, JYESHTHA, MAGHA, PHALGUNA], [SHRAVANA, ASHVAYUJA, KARTHIKA, MARGASHIRA]],
    sun: [[8], [11]], navaratri: "no", moudhyam: "no", karthari: "ask", hours: "dawn",
  },
  namakaranam: { stars: stars(HAPPY), tithis: NEW_WORK, days: [[1, 3, 4, 5], [0]], hours: "day" },
  // Ekadashi is a fasting day, so the first rice is not given on it.
  annaprasana: { stars: stars(HAPPY), tithis: [[2, 3, 5, 7, 10, 13, 17, 18, 20], [15, 22, 25]], days: [[1, 3, 4, 5]], hours: "forenoon" },
  aksharabhyasam: {
    stars: stars("ashwini ardra punarvasu pushya hasta chitra swati anuradha shravana revati"),
    tithis: [[2, 3, 5, 10, 11, 12], [6, 7, 13, 17, 18, 20]], days: [[3, 4, 5], [0, 1]], months: [[CHAITRA, VAISHAKHA, JYESHTHA, MAGHA, PHALGUNA]],
    moudhyam: "no", hours: "forenoon", festivals: ["vasanta-panchami", "vijaya-dashami"],
  },
  upanayanam: {
    stars: stars("ashwini rohini mrigashira punarvasu pushya uttara hasta chitra swati anuradha uttarashadha shravana revati", "ardra ashlesha pubba mula purvashadha dhanishta shatabhisha purvabhadra uttarabhadra"),
    tithis: [[2, 3, 5, 10, 11, 12], [7, 13, 17, 18, 20]], days: [[1, 3, 4, 5], [0]], months: [[CHAITRA, VAISHAKHA, JYESHTHA, MAGHA, PHALGUNA]],
    moudhyam: "no", hours: "forenoon",
  },
  business: {
    stars: stars("ashwini rohini mrigashira pushya uttara hasta chitra anuradha uttarashadha uttarabhadra revati"),
    tithis: NEW_WORK, days: [[1, 3, 4, 5], [0, 6]], months: [[CHAITRA, VAISHAKHA, JYESHTHA, SHRAVANA, ASHVAYUJA, KARTHIKA, MARGASHIRA, MAGHA, PHALGUNA], [ASHADHA, BHADRAPADA, PUSHYA]],
    moudhyam: "ask", hours: "day", festivals: ["ugadi", "akshaya-tritiya", "vijaya-dashami"],
  },
  vehicle: {
    stars: stars("ashwini rohini mrigashira punarvasu pushya hasta chitra swati anuradha shravana dhanishta shatabhisha revati"),
    tithis: NEW_WORK, days: [[1, 3, 4, 5], [0]], months: [[CHAITRA, VAISHAKHA, JYESHTHA, SHRAVANA, ASHVAYUJA, KARTHIKA, MARGASHIRA, MAGHA, PHALGUNA], [ASHADHA, BHADRAPADA, PUSHYA]],
    moudhyam: "ask", hours: "day", festivals: ["ugadi", "akshaya-tritiya", "vijaya-dashami"],
  },
  "bhoomi-puja": {
    stars: stars("rohini mrigashira pushya uttara hasta chitra swati anuradha uttarashadha dhanishta shatabhisha uttarabhadra revati"),
    tithis: NEW_WORK, days: [[1, 3, 4, 5], [6]], months: [[VAISHAKHA, SHRAVANA, KARTHIKA, MARGASHIRA, PHALGUNA], [MAGHA]],
    // Not while the Sun is in a dual rashi: Mithuna, Kanya, Dhanu, Meena.
    sun: [[2, 5, 8, 11]], moudhyam: "no", karthari: "no", hours: "day",
  },
  travel: {
    stars: stars("ashwini mrigashira punarvasu pushya hasta anuradha shravana dhanishta revati", "rohini uttara swati uttarashadha shatabhisha uttarabhadra"),
    tithis: [[2, 3, 5, 7, 10, 11, 13, 17, 18, 20, 22, 25, 26], [16]], days: [[1, 3, 4, 5], [0]], hours: "day",
  },
  puja: { stars: stars(HAPPY), tithis: [[2, 3, 5, 7, 10, 11, 12, 13, 15, 17, 18, 20], [1, 6, 8, 16, 22, 25, 26, 27]], hours: "day" },
};

/** The occasions, in the order a form should list them. */
export const EVENTS = Object.keys(RULES);
/** The lunar months of an occasion, [first choice, second choice], Chaitra 0. */
export const monthsFor = (event) => { const [first = [], second = []] = RULES[event].months ?? [Array.from(Array(12).keys())]; return [first, second]; };

const HOURS = {
  /** Weddings are held at any hour. The hours belong to the calendar date, so "2:10 am" is the early morning of that date. */
  any: (day, midnight, nextMidnight) => [midnight, nextMidnight],
  /** From two muhurtas before sunrise. Many families enter a new home before the Sun is up. */
  dawn: (day) => [day.sunrise - 2 * MUHURTA, day.sunset],
  day: (day) => [day.sunrise, day.sunset],
  forenoon: (day) => [day.sunrise, (day.sunrise + day.sunset) / 2],
};

/** Yogas and how many of their 60 ghatis are left out from the start: Vyatipata and Vaidhriti fully, Parigha by half, five others for a while. */
const YOGA_OUT = { 0: 3, 5: 6, 8: 5, 9: 6, 12: 9, 14: 9, 16: 60, 18: 30, 26: 60 };

/** Karthari: the Sun from the third quarter of Bharani to the first of Rohini (4 to 28 May). Digging and building stop. */
const KARTHARI = [20, 43 + 1 / 3];

/** Tarabalam: counted from the birth star in nines. The 3rd, 5th and 7th are left out, the 1st is second choice. */
const TARA = [1, 2, 0, 2, 0, 2, 0, 2, 2];

/** Chandrabalam: the Moon counted from the birth rashi. The 8th is left out; 2nd, 5th and 9th are good only in the bright half. */
const CHANDRA = { bright: [2, 2, 2, 1, 2, 2, 2, 0, 2, 2, 2, 1], dark: [2, 1, 2, 1, 1, 2, 2, 0, 1, 2, 2, 1] };

/* ---------- pieces of time ---------- */

/*
 * Everything is a list of pieces { start, end, level }: 2 first choice, 1 second
 * choice, 0 left out. A good time is what remains when all pieces of level 0
 * have been cut out of the hours of the day.
 */
const levelOf = ([first, second = []], x) => (first.includes(x) ? 2 : second.includes(x) ? 1 : 0);
const ASK = { no: 0, ask: 1 };
const meets = (a, b) => a.start < b.end && b.start < a.end;
const without = (times, cuts) => cuts.reduce((list, cut) => list.flatMap((t) => (meets(t, cut)
  ? [{ start: t.start, end: cut.start }, { start: cut.end, end: t.end }].filter((x) => x.end > x.start) : [t])), times);
/** Whole minutes, never earlier than the start or later than the end, and at least one muhurta long. */
const usable = (times) => times.map(({ start, end }) => ({ start: Math.ceil(start / MINUTE) * MINUTE, end: Math.floor(end / MINUTE) * MINUTE })).filter((t) => t.end - t.start >= MUHURTA);

/** How good the lunar months and the place of the Sun are, for the whole search. */
function seasons(rule, from, to, place) {
  const list = [];
  if (!rule.months) return list;
  for (let m = lunarMonthAt(from); m.start < to; m = lunarMonthAt(m.end + DAY)) {
    const at = (tithi) => whenAngle(ANGLE.tithi, tithi * 12, m.start + tithi * 0.984 * DAY);
    const level = m.adhika ? 0 : Math.max(...[m.index, m.kshaya].filter((i) => i !== undefined).map((i) => levelOf(rule.months, i)));
    if (!m.adhika && m.index === BHADRAPADA) list.push({ start: m.start, end: at(15), level }, { start: at(15), end: m.end, level: 0 });
    else if (!m.adhika && m.index === ASHVAYUJA && rule.navaratri) list.push({ start: m.start, end: at(9), level: ASK[rule.navaratri] }, { start: at(9), end: m.end, level });
    else list.push({ start: m.start, end: m.end, level });
  }
  const [never = [], ask = []] = rule.sun ?? [];
  for (const s of piecesOf(ANGLE.sun, 30, 12, from, to)) {
    if (never.includes(s.index) || ask.includes(s.index)) list.push({ ...s, level: ask.includes(s.index) ? 1 : 0 });
    // Sankramana: the day on which the Sun enters a rashi, from sunrise to sunrise, is not used for new work.
    const date = utcToLocal(new Date(s.start), place.tz), day = sunDay(date, place), own = day && s.start < day.sunrise ? sunDay(addDays(date, -1), place) : day;
    if (own) list.push({ start: own.sunrise, end: own.nextSunrise, level: 0 });
  }
  if (rule.karthari) {
    const start = whenAngle(ANGLE.sun, KARTHARI[0], (from + to) / 2);
    list.push({ start, end: whenAngle(ANGLE.sun, KARTHARI[1], start + 24 * DAY), level: ASK[rule.karthari] });
  }
  return list;
}

/** Full moons with a lunar eclipse that can be seen from the place. Purnima and the Padyami after it are then left out. */
function eclipses(from, to, place) {
  const list = [];
  for (let e = Astronomy.SearchLunarEclipse(new Date(from - 2 * DAY)); e.peak.date.getTime() < to + 2 * DAY; e = Astronomy.NextLunarEclipse(e.peak)) {
    if (e.kind === "penumbral") continue;
    const peak = e.peak.date.getTime(), half = e.sd_partial * MINUTE, day = sunDay(utcToLocal(e.peak.date, place.tz), place);
    if (!day || peak - half < day.sunrise || peak + half > day.sunset) list.push(peak);
  }
  return list;
}

/* ---------- one day ---------- */

function goodDay(ymd, { rule, place, months, eclipsed, feasts, star, rashi }) {
  const eve = sunDay(addDays(ymd, -1), place), day = sunDay(ymd, place);
  if (!eve || !day) return null;
  const weekday = weekdayOf(ymd), dayBefore = (weekday + 6) % 7, feast = feasts.has(`${ymd.month}-${ymd.day}`);
  const [start, end] = HOURS[feast ? "day" : rule.hours](day, localToUtc(ymd, place.tz).getTime(), localToUtc(addDays(ymd, 1), place.tz).getTime());
  const over = (kind, arc, count) => piecesOf(kind, arc, count, start, end);
  const moonStars = over(ANGLE.moon, NAKSHATRA_ARC, 27);

  // The quick checks come first, so that most days are over at once.
  const checks = feast ? [] : [
    // The weekday changes at sunrise, not at midnight.
    ["weekday", () => (rule.days ? [{ start, end: day.sunrise, level: levelOf(rule.days, dayBefore) }, { start: day.sunrise, end, level: levelOf(rule.days, weekday) }] : [])],
    ["month", () => months],
    ["star", () => moonStars.map((s) => ({ ...s, level: levelOf(rule.stars, s.index) }))],
    ["quarter", () => moonStars.filter((s) => rule.quarters?.[s.index]).map((s) => {
      const q = (s.end - s.start) / 4, n = rule.quarters[s.index];
      return { start: s.start + (n - 1) * q, end: s.start + n * q, level: 0 };
    })],
    ["tithi", () => over(ANGLE.tithi, 12, 30).map((t) => {
      const eclipse = (t.index === 14 || t.index === 15) && eclipsed.some((peak) => peak > t.start - DAY / 24 && peak < t.end + DAY / 24);
      return { ...t, level: eclipse ? 0 : levelOf(rule.tithis, t.index + 1) };
    })],
    ["yoga", () => over(ANGLE.yoga, NAKSHATRA_ARC, 27).filter((y) => YOGA_OUT[y.index]).map((y) => ({ start: y.start, end: y.start + ((y.end - y.start) * YOGA_OUT[y.index]) / 60, level: 0 }))],
    ["tarabala", () => (star === undefined ? [] : moonStars.map((s) => { const n = (s.index - star + 27) % 9; return { ...s, number: n + 1, level: TARA[n] }; }))],
    ["chandrabala", () => (rashi === undefined ? [] : over(ANGLE.tithi, 180, 2).flatMap((half) => over(ANGLE.moon, 30, 12).filter((r) => meets(r, half)).map((r) => {
      const n = (r.index - rashi + 12) % 12;
      return { start: Math.max(r.start, half.start), end: Math.min(r.end, half.end), number: n + 1, level: CHANDRA[half.index ? "dark" : "bright"][n] };
    })))],
    ["moudhyam", () => {
      if (!rule.moudhyam) return [];
      const { jupiter, venus } = positions(new Date((start + end) / 2));
      return [{ start, end, level: jupiter.combust || venus.combust ? ASK[rule.moudhyam] : 2 }];
    }],
  ];
  const used = new Map();
  let open = [{ start, end }];
  for (const [name, list] of checks) {
    const pieces = list();
    open = without(open, pieces.filter((p) => p.level === 0));
    if (!usable(open).length) return null;
    used.set(name, pieces.filter((p) => p.level));
  }

  const cuts = [
    ["rahu-out", [rahuOf(day, weekday), yamagandamOf(day, weekday), ...durmuhurthamOf(eve, dayBefore), ...durmuhurthamOf(day, weekday)]],
    ["varjyam-out", varjyamOf(moonStars, start, end)],
    ["vishti-out", over(ANGLE.tithi, 6, 60).filter((k) => karanaOf(k.index) === 6)],
  ];
  const good = usable(without(open, cuts.flatMap(([, list]) => list)));
  if (!good.length) return null;
  const best = usable(without(good, [...used.values()].flat().filter((p) => p.level === 1)));
  const windows = best.length ? best : good;

  const inside = (p) => windows.some((w) => meets(w, p));
  const reasons = feast ? ["festival"] : [];
  for (const name of ["star", "tithi", "weekday", "month", "moudhyam", "tarabala", "chandrabala"]) {
    const levels = (used.get(name) ?? []).filter(inside).map((p) => p.level);
    if (levels.length) reasons.push(`${name}-${Math.min(...levels) === 2 ? "best" : "fair"}`);
  }
  // By the Panchangam a Tuesday at 2 am is still Monday, so say it when such hours are offered.
  if (windows[0].start < day.sunrise) reasons.push("before-sunrise");
  for (const [id, list] of cuts) if (list.some((p) => open.some((t) => meets(t, p)))) reasons.push(id);

  // The two personal checks are given for the longest window.
  const longest = windows.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a)), middle = (longest.start + longest.end) / 2;
  const personal = (wanted) => {
    const p = used.get(wanted)?.find((x) => x.start <= middle && x.end > middle);
    return p ? { number: p.number, good: p.level === 2 } : null;
  };
  return {
    ymd,
    grade: best.length ? "best" : "good",
    reasons,
    windows: windows.map((w) => ({ start: new Date(w.start), end: new Date(w.end) })),
    nakshatras: moonStars.filter(inside).map((s) => s.index),
    tithis: over(ANGLE.tithi, 12, 30).filter(inside).map((t) => t.index),
    tarabala: personal("tarabala"),
    chandrabala: personal("chandrabala"),
  };
}

/* ---------- the search ---------- */

const numberOf = ({ year, month, day }) => Date.UTC(year, month - 1, day) / DAY;

/** Checks one day at a time and yields how much is done, from 0 to 1. The list of good days is the return value. */
function* search({ event, from, to, place, birthNakshatra: star, birthRashi }) {
  const rule = RULES[event], count = numberOf(to) - numberOf(from) + 1;
  if (!rule) throw new RangeError(`No such event: ${event}`);
  if (!(count >= 1 && count <= MAX_DAYS + 1)) throw new RangeError(`The dates must be in order and at most ${MAX_DAYS} days apart.`);
  const opens = localToUtc(from, place.tz).getTime() - DAY, closes = localToUtc(addDays(to, 1), place.tz).getTime() + DAY;
  // A star that lies in one rashi gives the rashi too.
  const first = Math.floor((star * 4) / 9), rashi = birthRashi ?? (first === Math.floor((star * 4 + 3) / 9) ? first : undefined);
  const feasts = new Set((rule.festivals ? observancesBetween(from, to, place) : []).filter((o) => rule.festivals.includes(o.id)).map((o) => `${o.ymd.month}-${o.ymd.day}`));
  const context = { rule, place, star, rashi, feasts, months: seasons(rule, opens, closes, place), eclipsed: eclipses(opens, closes, place) };
  const found = [];
  for (let i = 0; i < count; i++) {
    const day = goodDay(addDays(from, i), context);
    if (day) found.push(day);
    yield (i + 1) / count;
  }
  return found;
}

/**
 * The good days between two dates (both included, at most 180 days apart):
 * [{ ymd, grade: "best" | "good", reasons: [ids], windows: [{ start, end }], nakshatras, tithis, tarabala, chandrabala }].
 * tarabala and chandrabala are { number, good }, or null when no birth star or rashi is given.
 */
export function findMuhurtham(options) {
  const work = search(options);
  for (;;) { const step = work.next(); if (step.done) return step.value; }
}

/** The same without freezing the page: it stops every 12 ms to let the browser draw. onProgress gets a number from 0 to 1. */
export async function findMuhurthamAsync(options, onProgress) {
  const work = search(options);
  for (let rest = performance.now() + 12; ;) {
    const step = work.next();
    if (step.done) { onProgress?.(1); return step.value; }
    if (performance.now() < rest) continue;
    onProgress?.(step.value);
    await new Promise((resolve) => { setTimeout(resolve); });
    rest = performance.now() + 12;
  }
}
