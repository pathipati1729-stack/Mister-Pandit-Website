/**
 * Festivals and vratam days, worked out by rule for any year and any place.
 *
 * A tithi can start and end at any hour, so it often touches two days. Each
 * festival therefore asks at which time of the day its tithi must be running:
 * sunrise for Ugadi, midday for Vinayaka Chavithi, after sunset for Deepavali,
 * midnight for Shivaratri. The rules below are the ones Telugu panchangams
 * follow (amanta months, Smarta days). They give the published dates of 2021 to
 * 2031 for Hyderabad; where Telugu practice differs from the all-India lists,
 * the Telugu day is taken and the comment says so. See tests/astro/calendar.test.js.
 */
import { NAKSHATRA_ARC, addDays, riseOrSet, utcToLocal, weekdayOf } from "./core.js";
import { ANGLE, angleAt, lunarMonthAt, sunDay, tithiParts, whenAngle } from "./panchangam.js";

const DAY = 864e5;

/* ---------- the rules ---------- */

/**
 * Times of the day, as [from, to] for a day with sunrise, sunset and next
 * sunrise. The daytime and the night are each cut into five or fifteen parts.
 */
const part = (from, to, a, b) => [from + (to - from) * a, from + (to - from) * b];
const TIMES = {
  dawn: (d) => [d.sunrise - 96 * 60e3, d.sunrise],
  sunrise: (d) => [d.sunrise, d.sunrise],
  /** Three muhurtas after sunrise: the tithi must last at least this long into the day. */
  morning: (d) => part(d.sunrise, d.sunset, 1 / 5, 1 / 5),
  forenoon: (d) => part(d.sunrise, d.sunset, 0, 1 / 2),
  midday: (d) => part(d.sunrise, d.sunset, 2 / 5, 3 / 5),
  afternoon: (d) => part(d.sunrise, d.sunset, 3 / 5, 4 / 5),
  sunset: (d) => [d.sunset, d.sunset],
  evening: (d) => part(d.sunset, d.nextSunrise, 0, 1 / 5),
  moonrise: ({ moonrise }) => [moonrise, moonrise],
  midnight: (d) => part(d.sunset, d.nextSunrise, 7 / 15, 8 / 15),
};

/**
 * [id, lunar month (Chaitra 0), tithi (0 to 29), time of the day, day to take if
 * two days qualify, day to take if none does]. "more" is the day on which the
 * tithi covers more of that time, the first one if it covers all of it on both;
 * "more-last" takes the second one then.
 */
const YEARLY = [
  ["ugadi", 0, 0, "sunrise", "first", "first"],
  // Bhadrachalam and both states take the later day, all-India lists the day with navami at noon (2026: 27 and 26 March).
  ["sri-rama-navami", 0, 8, "morning", "last", "first"],
  ["hanuman-jayanti-chaitra", 0, 14, "sunrise", "first", "first"],
  ["akshaya-tritiya", 1, 2, "morning", "last", "first"],
  ["narasimha-jayanti", 1, 13, "sunset", "last", "last"],
  // The Telugu Hanuman Jayanti, 41 days after the Chaitra one.
  ["hanuman-jayanti", 1, 24, "sunrise", "first", "first"],
  ["vat-purnima", 2, 14, "afternoon", "first", "first"],
  ["ratha-yatra", 3, 1, "sunrise", "first", "first"],
  ["guru-purnima", 3, 14, "sunrise", "first", "first"],
  ["naga-panchami", 4, 4, "sunrise", "first", "first"],
  // Rakhi Purnima in both states is the day that begins with Purnima (Telangana list: 12 August 2022).
  ["raksha-bandhan", 4, 14, "sunrise", "first", "first"],
  ["vinayaka-chavithi", 5, 3, "midday", "first", "first"],
  ["anantha-chaturdashi", 5, 13, "sunrise", "first", "first"],
  ["mahalaya-amavasya", 5, 29, "afternoon", "more", "first"],
  ["bathukamma", 5, 29, "afternoon", "more", "first"],
  ["navaratri", 6, 0, "sunrise", "first", "first"],
  ["durga-ashtami", 6, 7, "sunrise", "first", "first"],
  ["maharnavami", 6, 8, "afternoon", "first", "first"],
  ["atla-taddi", 6, 17, "sunrise", "first", "first"],
  ["dhana-trayodashi", 6, 27, "evening", "more", "last"],
  ["naraka-chaturdashi", 6, 28, "dawn", "first", "last"],
  ["deepavali", 6, 29, "evening", "more", "last"],
  ["bhagini-hastha-bhojanam", 7, 1, "afternoon", "more", "first"],
  ["nagula-chavithi", 7, 3, "midday", "last", "last"],
  ["ksheerabdi-dwadashi", 7, 11, "sunrise", "first", "first"],
  ["karthika-purnima", 7, 14, "sunrise", "first", "first"],
  ["subrahmanya-shashthi", 8, 5, "sunrise", "first", "first"],
  ["datta-jayanti", 8, 14, "evening", "more", "first"],
  ["vasanta-panchami", 10, 4, "forenoon", "first", "first"],
  ["ratha-saptami", 10, 6, "sunrise", "first", "first"],
  ["maha-shivaratri", 10, 28, "midnight", "more-last", "last"],
];

/** The same, but in every lunar month, adhika months too. */
const MONTHLY = [
  ["purnima", 14, "sunrise", "first", "first"],
  ["amavasya", 29, "sunrise", "first", "first"],
  ["pradosham", 12, "evening", "more", "last"],
  ["pradosham", 27, "evening", "more", "last"],
  ["sankashta-chaturthi", 18, "moonrise", "first", "last"],
  ["masa-shivaratri", 28, "midnight", "more-last", "last"],
];

/** Ekadashi names by lunar month: bright half, dark half. The last pair belongs to adhika months. */
const EKADASHI = [
  ["kamada", "varuthini"], ["mohini", "apara"], ["nirjala", "yogini"], ["shayana", "kamika"], ["shravana-putrada", "aja"],
  ["parivartini", "indira"], ["papankusha", "rama"], ["prabodhini", "utpanna"], ["mokshada", "saphala"],
  ["pushya-putrada", "shattila"], ["jaya", "vijaya"], ["amalaki", "papamochani"], ["padmini", "parama"],
].map((pair) => pair.map((name) => `${name}-ekadashi`));

const SANKRANTI = ["mesha", "vrishabha", "mithuna", "karka", "simha", "kanya", "tula", "vrischika", "dhanu", "makara", "kumbha", "meena"].map((r) => `${r}-sankranti`);

/** Every id this file can return, the most important first. Days with several list them in this order. */
export const OBSERVANCES = [...new Set([
  "bhogi", "makara-sankranti", "kanuma", ...YEARLY.map(([id]) => id), "varalakshmi-vratam", "krishna-ashtami", "vijaya-dashami", "holi",
  "tholi-ekadashi", "vaikuntha-ekadashi", "gita-jayanti", ...EKADASHI.flat(), ...MONTHLY.map(([id]) => id), ...SANKRANTI,
])];
const RANK = new Map(OBSERVANCES.map((id, i) => [id, i]));

/* ---------- days ---------- */

const numberOf = ({ year, month, day }) => Date.UTC(year, month - 1, day) / DAY;

/** The days of one place, looked up by day number (days since 1970). */
export function daysOf(place) {
  const book = new Map();
  const at = (n) => {
    if (!book.has(n)) {
      const ymd = addDays({ year: 1970, month: 1, day: 1 }, n);
      // Where the Sun does not rise or set, 6 am and 6 pm by the Sun's mean time keep the list complete.
      const six = n * DAY + (0.25 - place.lon / 360) * DAY;
      book.set(n, { n, ymd, ...(sunDay(ymd, place) ?? { sunrise: six, sunset: six + DAY / 2, nextSunrise: six + DAY }), get moonrise() { return moonriseOf(this, place); } });
    }
    return book.get(n);
  };
  /** The day, sunrise to sunrise, in which an instant lies. */
  const holding = (ms) => {
    let n = Math.floor((ms + (place.lon / 360) * DAY) / DAY);
    while (at(n).sunrise > ms) n--;
    while (at(n + 1).sunrise <= ms) n++;
    return at(n);
  };
  return { at, holding };
}

const moonriseOf = (day, place) => (riseOrSet("moon", +1, new Date(day.sunrise), place) ?? new Date(day.sunset)).getTime();

/** Chooses the day for something that runs from `start` to `end`, by one of the TIMES. */
export function choose(days, start, end, time, ifBoth, ifNone) {
  const first = days.holding(start).n, found = [];
  let last = first - 1; // the last day whose time was over before the tithi began
  for (let n = first - 1; n <= first + 3; n++) {
    const day = days.at(n), [from, to] = TIMES[time](day);
    const cover = from === to ? Number(start <= from && from < end) : (Math.min(end, to) - Math.max(start, from)) / (to - from);
    if (cover > 0) found.push({ day, cover });
    if (to <= start) last = n;
  }
  if (!found.length) return days.at(ifNone === "first" ? last : last + 1);
  if (ifBoth === "more") return found.reduce((a, b) => (b.cover > a.cover ? b : a)).day;
  if (ifBoth === "more-last") return found.reduce((a, b) => (b.cover >= a.cover ? b : a)).day;
  return (ifBoth === "first" ? found[0] : found.at(-1)).day;
}

/* ---------- festivals that need more than a tithi ---------- */

const starAt = (ms) => Math.floor(angleAt(ANGLE.moon, ms) / NAKSHATRA_ARC);

/**
 * Krishna Ashtami: ashtami at midnight. If Rohini is not there that night but
 * joins ashtami on the next day, the next day. Vaishnava temples often keep it a day later.
 */
function krishnaAshtami(days, start, end) {
  const night = choose(days, start, end, "midnight", "last", "last"), next = days.at(night.n + 1);
  if (starAt((night.sunset + night.nextSunrise) / 2) === 3) return night;
  return next.sunrise < end && starAt(next.sunrise) <= 3 && starAt(end) >= 3 ? next : night;
}

/**
 * Vijaya Dashami: dashami in the afternoon. If Shravana is not there that
 * afternoon but fills the next day while dashami still lasts three muhurtas, the next day.
 */
function vijayaDashami(days, start, end) {
  const day = choose(days, start, end, "afternoon", "first", "first"), next = days.at(day.n + 1);
  const shravana = (ms) => starAt(ms) === 21;
  const later = end > TIMES.morning(next)[0] && shravana(next.sunrise) && shravana(TIMES.afternoon(next)[0]);
  return later && !TIMES.afternoon(day).some(shravana) ? next : day;
}

/**
 * Ekadashi for families (Smarta): the day that begins with ekadashi, the second
 * one if two do. When dwadashi would be over before the following sunrise, the
 * fast is broken in it, so the fast itself moves one day earlier.
 */
function ekadashi(days, start, end, dwadashiEnd) {
  const day = choose(days, start, end, "sunrise", "last", "first");
  const alone = start <= day.sunrise && start > days.at(day.n - 1).sunrise;
  return alone && dwadashiEnd < day.nextSunrise ? days.at(day.n - 1) : day;
}

/** Holi: the day after the evening of Kama Dahanam, which needs Purnima after sunset. */
const holi = (days, start, end) => days.at(choose(days, start, end, "evening", "more", "first").n + 1);

/** Varalakshmi Vratam: the Friday before Shravana Purnima, never Purnima itself (21 August 2026; all-India lists say the 28th). */
function varalakshmi(days, purnima) {
  let n = purnima.n - 1;
  while (weekdayOf(days.at(n).ymd) !== 5) n--;
  return days.at(n);
}

/* ---------- putting a range together ---------- */

/** Everything between two calendar days (both included), as [{ id, ymd }] in date order. */
export function observancesBetween(from, to, place) {
  const days = daysOf(place), a = numberOf(from), b = numberOf(to), out = [];
  const add = (id, day) => { if (day.n >= a && day.n <= b) out.push({ id, day }); };
  const opens = days.at(a).sunrise - 3 * DAY, closes = days.at(b).sunrise + 4 * DAY;

  for (let month = lunarMonthAt(opens); month.start < closes; month = lunarMonthAt(month.end + DAY)) {
    const starts = new Map([[0, month.start], [30, month.end]]);
    /** The instant at which tithi k of this month begins. */
    const begin = (k) => {
      if (!starts.has(k)) starts.set(k, whenAngle(ANGLE.tithi, k * 12, month.start + (month.end - month.start) * (k / 30)));
      return starts.get(k);
    };
    const near = (k, ahead = 0) => { const t = month.start + k * 0.984 * DAY; return t > opens - DAY && t < closes + ahead * DAY; };
    const put = (id, k, ...rule) => { if (near(k)) add(id, choose(days, begin(k), begin(k + 1), ...rule)); };
    // In a month that holds two names (kshaya) the festivals of both are kept.
    const names = month.adhika ? [] : [month.index, month.kshaya].filter((m) => m !== undefined);

    for (const [id, m, k, ...rule] of YEARLY) if (names.includes(m)) put(id, k, ...rule);
    for (const [id, k, ...rule] of MONTHLY) put(id, k, ...rule);
    if (names.includes(4) && near(14, 7)) add("varalakshmi-vratam", varalakshmi(days, choose(days, begin(14), begin(15), "sunrise", "first", "first")));
    if (names.includes(4) && near(22)) add("krishna-ashtami", krishnaAshtami(days, begin(22), begin(23)));
    if (names.includes(6) && near(9)) add("vijaya-dashami", vijayaDashami(days, begin(9), begin(10)));
    if (names.includes(11) && near(14)) add("holi", holi(days, begin(14), begin(15)));

    for (const [half, k] of [[0, 10], [1, 25]]) {
      if (!near(k)) continue;
      const day = ekadashi(days, begin(k), begin(k + 1), begin(k + 2));
      for (const m of month.adhika ? [12] : names) add(EKADASHI[m][half], day);
      if (half) continue;
      if (names.includes(3)) add("tholi-ekadashi", day);
      if (names.includes(8)) add("gita-jayanti", day);
      // Vaikuntha (Mukkoti) Ekadashi, as in temples: the bright ekadashi at sunrise while the Sun is in Dhanu. Some years have none, some two.
      const temple = choose(days, begin(k), begin(k + 1), "sunrise", "last", "first");
      if (Math.floor(angleAt(ANGLE.sun, temple.sunrise) / 30) === 8) add("vaikuntha-ekadashi", temple);
    }
  }

  const last = days.at(b).sunrise + 2 * DAY;
  for (let r = Math.floor(angleAt(ANGLE.sun, opens) / 30) + 1, t = opens; ; r++) {
    t = whenAngle(ANGLE.sun, (r % 12) * 30, t + 15 * DAY);
    if (t > last) break;
    const local = utcToLocal(new Date(t), place.tz), n = numberOf(local);
    if (r % 12 === 9) {
      // Sankranti is kept on the next day when the Sun enters Makara after midday (15 January 2026; all-India lists say the 14th).
      const day = days.at(local.hour < 12 ? n : n + 1);
      add("bhogi", days.at(day.n - 1)); add("makara-sankranti", day); add("kanuma", days.at(day.n + 1));
    } else {
      // The good hours of Karka Sankranti come before the entry, so an entry before dawn belongs to the day before.
      add(SANKRANTI[r % 12], days.at(r % 12 === 3 && t < days.at(n).sunrise ? n - 1 : n));
    }
  }
  return out.sort((x, y) => x.day.n - y.day.n || RANK.get(x.id) - RANK.get(y.id)).map(({ id, day }) => ({ id, ymd: day.ymd }));
}

/** Every festival and vratam day of a calendar year, as [{ id, ymd }] in date order. */
export const festivals = (year, place) => observancesBetween({ year, month: 1, day: 1 }, { year, month: 12, day: 31 }, place);

/**
 * One light entry for each day of a calendar month, for the wall calendar:
 * tithi and nakshatra at sunrise with their end times, the lunar month, and the
 * ids of what falls on that day.
 */
export function monthDays({ year, month }, place) {
  const days = daysOf(place), first = numberOf({ year, month, day: 1 }), count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const special = new Map();
  for (const { id, ymd } of observancesBetween({ year, month, day: 1 }, { year, month, day: count }, place)) {
    special.set(ymd.day, [...(special.get(ymd.day) ?? []), id]);
  }
  const runningAt = (kind, arc, ms) => {
    const index = Math.floor(angleAt(kind, ms) / arc), left = arc - (angleAt(kind, ms) % arc);
    return { index, end: new Date(Math.round(whenAngle(kind, ((index + 1) * arc) % 360, ms + (left / kind.speed) * DAY))) };
  };
  let lunar = lunarMonthAt(days.at(first).sunrise);
  return Array.from({ length: count }, (_, i) => {
    const day = days.at(first + i), tithi = runningAt(ANGLE.tithi, 12, day.sunrise);
    if (day.sunrise >= lunar.end) lunar = lunarMonthAt(day.sunrise);
    return {
      ymd: day.ymd,
      weekday: weekdayOf(day.ymd),
      tithi: { ...tithiParts(tithi.index), end: tithi.end },
      nakshatra: runningAt(ANGLE.moon, NAKSHATRA_ARC, day.sunrise),
      month: { index: lunar.index, adhika: lunar.adhika },
      observances: special.get(day.ymd.day) ?? [],
    };
  });
}
