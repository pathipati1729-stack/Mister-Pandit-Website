/**
 * Panchangam for any day and any place: the five limbs (weekday, tithi,
 * nakshatra, yoga, karana), the lunar month and year, and the good and bad
 * periods of the day.
 *
 * Practice followed: Telugu panchangams made from modern (drik) positions with
 * the Lahiri ayanamsa. The day runs from sunrise to the next sunrise. Sunrise
 * is the upper edge of the Sun with refraction, as seen from flat ground.
 */
import { NAKSHATRA_ARC, addDays, angleDiff, localToUtc, norm360, riseOrSet, siderealLongitude, utcToLocal, weekdayOf } from "./core.js";

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const asDate = (ms) => new Date(Math.round(ms));

/* ---------- Sun and Moon at any instant ---------- */

/**
 * The Sun and Moon move smoothly, so core.js is asked for them once every 12
 * hours and the values in between are read by 8-point interpolation. The error
 * is far below a second of time, and a whole year takes a fraction of a second.
 */
const STEP = 12 * HOUR;
const WEIGHTS = [1, -7, 21, -35, 35, -21, 7, -1];
const samples = new Map();

function sample(k) {
  let s = samples.get(k);
  if (!s) {
    if (samples.size > 6000) samples.clear();
    const date = new Date(k * STEP);
    s = [siderealLongitude("sun", date), siderealLongitude("moon", date)];
    samples.set(k, s);
  }
  return s;
}

/**
 * The angles a panchangam is built on. Each is a sum of the Sun's and the
 * Moon's sidereal longitude; `speed` is the average in degrees per day.
 */
export const ANGLE = {
  sun: { sun: 1, moon: 0, speed: 0.9856 },
  moon: { sun: 0, moon: 1, speed: 13.1764 },
  tithi: { sun: -1, moon: 1, speed: 12.1908 },
  yoga: { sun: 1, moon: 1, speed: 14.162 },
};

/** Value of one of the angles above at an instant in milliseconds, 0 to 360. */
export function angleAt(kind, ms) {
  const x = ms / STEP, k = Math.floor(x), u = x - k + 3;
  if (u === 3) { const [s, m] = sample(k); return norm360(kind.sun * s + kind.moon * m); }
  let [sun, moon] = sample(k - 3), lastSun = sun, lastMoon = moon, top = 0, bottom = 0;
  for (let j = 0; j < 8; j++) {
    const [s, m] = sample(k - 3 + j);
    sun += norm360(s - lastSun); moon += norm360(m - lastMoon);
    lastSun = s; lastMoon = m;
    const w = WEIGHTS[j] / (u - j);
    top += w * (kind.sun * sun + kind.moon * moon); bottom += w;
  }
  return norm360(top / bottom);
}

/** The instant (ms) closest to `near` when an angle stands at `target` degrees. */
export function whenAngle(kind, target, near) {
  let t = near, rate = kind.speed / DAY, gap = angleDiff(target, angleAt(kind, t));
  for (let i = 0; i < 20 && Math.abs(gap / rate) > 1; i++) {
    const next = t + gap / rate, nextGap = angleDiff(target, angleAt(kind, next));
    if (nextGap !== gap) rate = (gap - nextGap) / (next - t);
    t = next; gap = nextGap;
  }
  return t;
}

/**
 * Every piece of `arc` degrees an angle passes through between two instants.
 * The first piece is the one running at `from`; its start lies before `from`.
 */
export function piecesOf(kind, arc, count, from, to) {
  const list = [];
  let index = Math.floor(angleAt(kind, from) / arc) % count;
  let start = whenAngle(kind, index * arc, from);
  while (start < to) {
    const end = whenAngle(kind, ((index + 1) % count) * arc, start + (arc / kind.speed) * DAY);
    if (end > from) list.push({ index, start, end });
    index = (index + 1) % count; start = end;
  }
  return list;
}

/* ---------- the parts of a day ---------- */

const sunCache = new Map();

/** Sunrise, sunset and next sunrise in ms for a calendar day, or null where the Sun does not rise and set. */
export function sunDay(ymd, place) {
  const own = riseAndSet(ymd, place), next = own && riseAndSet(addDays(ymd, 1), place);
  return next ? { sunrise: own[0], sunset: own[1], nextSunrise: next[0] } : null;
}

function riseAndSet({ year, month, day }, place) {
  const key = `${place.lat},${place.lon},${place.tz},${year}-${month}-${day}`;
  if (sunCache.has(key)) return sunCache.get(key);
  const rise = riseOrSet("sun", +1, localToUtc({ year, month, day }, place.tz), place);
  const set = rise && riseOrSet("sun", -1, rise, place);
  const value = set ? [rise.getTime(), set.getTime()] : null;
  if (sunCache.size > 3000) sunCache.clear();
  sunCache.set(key, value);
  return value;
}

/** Which eighth of the daytime each period takes, Sunday first (same in all regions). */
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];
const eighth = (n, day) => {
  const len = (day.sunset - day.sunrise) / 8;
  return { start: day.sunrise + (n - 1) * len, end: day.sunrise + n * len };
};
export const rahuOf = (day, weekday) => eighth(RAHU[weekday], day);
export const yamagandamOf = (day, weekday) => eighth(YAMA[weekday], day);

/**
 * Durmuhurtham: the muhurtas (fifteenths of the day, 16 to 30 are fifteenths of
 * the night) that Telugu panchangams leave out on each weekday, Sunday first.
 */
const DURMUHURTHAM = [[14], [9, 12], [4, 22], [8], [6, 12], [4, 9], [1, 2]];
const muhurta = (n, day) => {
  const [base, len, k] = n <= 15
    ? [day.sunrise, (day.sunset - day.sunrise) / 15, n - 1]
    : [day.sunset, (day.nextSunrise - day.sunset) / 15, n - 16];
  return { start: base + k * len, end: base + (k + 1) * len };
};
export const durmuhurthamOf = (day, weekday) => DURMUHURTHAM[weekday].map((n) => muhurta(n, day));

/**
 * Varjyam and Amrita Kalam: the ghati of the nakshatra at which each begins
 * (Ashwini first). A nakshatra is taken as 60 ghatis whatever its real length,
 * and each period lasts 4 of them. Mula has two varjyams in Telugu panchangams.
 */
const VARJYAM = [
  [50], [24], [30], [40], [14], [21], [30], [20], [32], [30], [20], [18], [21], [20],
  [14], [14], [10], [14], [20, 56], [24], [20], [10], [10], [18], [16], [24], [30],
];
const AMRITA = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
const ghatiPeriod = (star, ghati) => {
  const g = (star.end - star.start) / 60;
  return { start: star.start + ghati * g, end: star.start + (ghati + 4) * g };
};
const touching = (from, to) => (p) => p.end > from && p.start < to;
export const varjyamOf = (stars, from, to) => stars.flatMap((s) => VARJYAM[s.index].map((g) => ghatiPeriod(s, g))).filter(touching(from, to));
const amritaOf = (stars, from, to) => stars.map((s) => ghatiPeriod(s, AMRITA[s.index])).filter(touching(from, to));

/* ---------- names of tithi, karana, month and year ---------- */

/** Tithi 0 to 29 as paksha and number: 0 is Shukla Padyami, 14 Purnima, 29 Amavasya. */
export const tithiParts = (index) => ({ index, paksha: index < 15 ? "shukla" : "krishna", number: (index % 15) + 1 });

/**
 * Half tithi 0 to 59 to karana: Bava to Vishti are 0 to 6 and repeat, then
 * Shakuni 7, Chatushpada 8, Naga 9 (end of the month) and Kimstughna 10 (start).
 */
export const karanaOf = (half) => (half === 0 ? 10 : half > 56 ? half - 50 : (half - 1) % 7);

/**
 * The lunar month running at an instant, amanta: from one new moon to the next,
 * as Telugu, Kannada and Marathi calendars count. It takes its name from the
 * rashi the Sun enters during it (Mesha gives Chaitra). A month in which the
 * Sun enters no rashi is adhika. In the rare month with two entries (1963-64,
 * 1983) the second name is lost; it is given as `kshaya`.
 */
export function lunarMonthAt(ms) {
  const start = whenAngle(ANGLE.tithi, 0, ms - (angleAt(ANGLE.tithi, ms) / ANGLE.tithi.speed) * DAY);
  const end = whenAngle(ANGLE.tithi, 0, start + 29.53 * DAY);
  const at = Math.floor(angleAt(ANGLE.sun, start) / 30), passed = (Math.floor(angleAt(ANGLE.sun, end) / 30) - at + 12) % 12;
  const month = { index: (at + 1) % 12, adhika: passed === 0, start, end };
  if (passed === 2) month.kshaya = (at + 2) % 12;
  return month;
}

/**
 * Year numbers. The year begins at Ugadi, so an adhika Chaitra (2029) still
 * belongs to the old year. Samvatsara names follow the southern count without
 * any skipped year (2026-27 is Parabhava, number 39 from Prabhava at 0). The
 * Vikrama year is the northern Chaitra one.
 */
export function yearsOf(ymd, month) {
  const beforeUgadi = month.index >= 8 || (month.index === 0 && month.adhika);
  const began = ymd.month <= 4 && beforeUgadi ? ymd.year - 1 : ymd.year;
  const shakaYear = began - 78;
  return { shakaYear, vikramYear: began + 57, samvatsara: (((shakaYear + 11) % 60) + 60) % 60 };
}

/* ---------- the panchangam ---------- */

const dated = ({ start, end, ...rest }) => ({ ...rest, start: asDate(start), end: asDate(end) });

/** The full panchangam of a day. Null only where the Sun does not rise or set that day. */
export function panchangam(ymd, place) {
  const day = sunDay(ymd, place);
  if (!day) return null;
  const { sunrise, sunset, nextSunrise } = day;
  const weekday = weekdayOf(ymd);
  const over = (kind, arc, count) => piecesOf(kind, arc, count, sunrise, nextSunrise);

  const tithi = over(ANGLE.tithi, 12, 30).map((p) => ({ ...p, ...tithiParts(p.index) }));
  const stars = over(ANGLE.moon, NAKSHATRA_ARC, 27);
  const quarter = Math.floor((angleAt(ANGLE.moon, sunrise) % NAKSHATRA_ARC) / (NAKSHATRA_ARC / 4)) + 1;
  const month = lunarMonthAt(sunrise);
  // A Padyami that begins after one sunrise and is over before the next (19 March 2026) is kept on the day it begins. If it is Ugadi, the year is new from that day.
  const lostPadyami = tithi.length > 2 && tithi[1].index === 0;
  const sunRashi = Math.floor(angleAt(ANGLE.sun, sunrise) / 30);

  const moonrise = riseOrSet("moon", +1, new Date(sunrise), place);
  const moonset = riseOrSet("moon", -1, new Date(sunrise), place);
  const inDay = (d) => (d && d.getTime() < nextSunrise ? d : null);

  // Brahma Muhurtham: the last but one of the 15 parts of the night that ends at this sunrise.
  const before = riseAndSet(addDays(ymd, -1), place);
  const nightPart = (before ? sunrise - before[1] : nextSunrise - sunset) / 15;

  return {
    date: { year: ymd.year, month: ymd.month, day: ymd.day },
    place,
    weekday,
    sunrise: asDate(sunrise),
    sunset: asDate(sunset),
    nextSunrise: asDate(nextSunrise),
    moonrise: inDay(moonrise),
    moonset: inDay(moonset),
    tithi: tithi.map(dated),
    nakshatra: stars.map((s, i) => dated({ index: s.index, pada: i ? 1 : quarter, start: s.start, end: s.end })),
    yoga: over(ANGLE.yoga, NAKSHATRA_ARC, 27).map(dated),
    karana: over(ANGLE.tithi, 6, 60).map((k) => dated({ index: karanaOf(k.index), start: k.start, end: k.end })),
    sunRashi,
    moonRashi: over(ANGLE.moon, 30, 12).map((r) => ({ rashi: r.index, end: asDate(r.end) })),
    month: { index: month.index, adhika: month.adhika, ...(month.kshaya === undefined ? {} : { kshaya: month.kshaya }) },
    paksha: tithi[0].paksha,
    // Ritu by the lunar month (Chaitra and Vaishakha are Vasanta), as said in the sankalpam.
    ritu: Math.floor(month.index / 2),
    // Ayana by the sidereal Sun: it changes at Makara and Karka Sankranti, not at the solstice.
    ayana: sunRashi >= 9 || sunRashi <= 2 ? "uttarayana" : "dakshinayana",
    ...yearsOf(ymd, lostPadyami ? lunarMonthAt(tithi[2].start) : month),
    rahuKalam: dated(rahuOf(day, weekday)),
    yamagandam: dated(yamagandamOf(day, weekday)),
    gulika: dated(eighth(GULIKA[weekday], day)),
    // Abhijit is the 8th of the 15 parts of the day. It is not used on Wednesday, when it is the durmuhurtham.
    abhijit: weekday === 3 ? null : dated(muhurta(8, day)),
    brahmaMuhurtham: dated({ start: sunrise - 2 * nightPart, end: sunrise - nightPart }),
    durmuhurtham: durmuhurthamOf(day, weekday).map(dated),
    varjyam: varjyamOf(stars, sunrise, nextSunrise).map(dated),
    amritaKalam: amritaOf(stars, sunrise, nextSunrise).map(dated),
  };
}

/** What is running at one instant, for the card on the home page. */
export function nowSummary(date, place) {
  const ms = date.getTime();
  const { year, month: m, day: d, weekday } = utcToLocal(date, place.tz);
  const ymd = { year, month: m, day: d };
  const running = (kind, arc, count) => piecesOf(kind, arc, count, ms, ms + 1)[0];
  const tithi = running(ANGLE.tithi, 12, 30), star = running(ANGLE.moon, NAKSHATRA_ARC, 27), karana = running(ANGLE.tithi, 6, 60);
  const month = lunarMonthAt(ms), day = sunDay(ymd, place), rahu = day && rahuOf(day, weekday);
  return {
    at: date,
    date: ymd,
    weekday,
    sunrise: day && asDate(day.sunrise),
    sunset: day && asDate(day.sunset),
    tithi: dated({ ...tithiParts(tithi.index), start: tithi.start, end: tithi.end }),
    nakshatra: dated({
      index: star.index, pada: Math.floor((angleAt(ANGLE.moon, ms) % NAKSHATRA_ARC) / (NAKSHATRA_ARC / 4)) + 1, start: star.start, end: star.end,
    }),
    yoga: dated(running(ANGLE.yoga, NAKSHATRA_ARC, 27)),
    karana: dated({ index: karanaOf(karana.index), start: karana.start, end: karana.end }),
    month: { index: month.index, adhika: month.adhika },
    // Rahu Kalam of the calendar day, and whether it is still to come, running or over.
    rahuKalam: rahu && { ...dated(rahu), state: ms < rahu.start ? "later" : ms < rahu.end ? "now" : "over" },
  };
}
