/**
 * Core sky calculations shared by every tool on the site.
 *
 * Positions come from Astronomy Engine (MIT). This file adds what Indian
 * astrology needs on top: the Lahiri ayanamsa, the lunar nodes, the lagna and
 * safe conversion between local clock time and UTC for any place.
 * Runs unchanged in the browser and in Node (tests).
 */
import * as Astronomy from "./astronomy.min.js";

export { Astronomy };

export const GRAHAS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];

const BODY = {
  sun: Astronomy.Body.Sun,
  moon: Astronomy.Body.Moon,
  mars: Astronomy.Body.Mars,
  mercury: Astronomy.Body.Mercury,
  jupiter: Astronomy.Body.Jupiter,
  venus: Astronomy.Body.Venus,
  saturn: Astronomy.Body.Saturn,
};

const HOUR = 3600e3;
const DAY = 24 * HOUR;
export const NAKSHATRA_ARC = 360 / 27;

export const norm360 = (x) => ((x % 360) + 360) % 360;
/** Signed difference a - b in the range -180..180. */
export const angleDiff = (a, b) => ((a - b + 540) % 360 + 360) % 360 - 180;

/* ---------- time ---------- */

const formatters = new Map();
function formatterFor(tz) {
  if (!formatters.has(tz)) {
    formatters.set(tz, new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric", era: "short",
    }));
  }
  return formatters.get(tz);
}

/** The clock on the wall in `tz` at a given instant. weekday: 0 = Sunday. */
export function utcToLocal(date, tz) {
  const p = {};
  for (const part of formatterFor(tz).formatToParts(date)) p[part.type] = part.value;
  const year = Number(p.year), month = Number(p.month), day = Number(p.day);
  return {
    year, month, day,
    hour: Number(p.hour), minute: Number(p.minute), second: Number(p.second),
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  };
}

/** Offset of `tz` from UTC in milliseconds at a given instant (history aware). */
export function tzOffset(date, tz) {
  const l = utcToLocal(date, tz);
  return Date.UTC(l.year, l.month - 1, l.day, l.hour, l.minute, l.second) - Math.floor(date.getTime() / 1000) * 1000;
}

/** Turns a local clock reading into an exact instant. */
export function localToUtc({ year, month, day, hour = 0, minute = 0, second = 0 }, tz) {
  const wall = Date.UTC(year, month - 1, day, hour, minute, second);
  let guess = wall - tzOffset(new Date(wall), tz);
  for (let i = 0; i < 3; i++) {
    const next = wall - tzOffset(new Date(guess), tz);
    if (next === guess) break;
    guess = next;
  }
  return new Date(guess);
}

export const addDays = ({ year, month, day }, n) => {
  const d = new Date(Date.UTC(year, month - 1, day + n));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
};
export const weekdayOf = ({ year, month, day }) => new Date(Date.UTC(year, month - 1, day)).getUTCDay();

/* ---------- sky ---------- */

const centuriesTT = (time) => time.tt / 36525;

/**
 * Lahiri (Chitrapaksha) ayanamsa in degrees, including nutation, so that it
 * can be taken straight off an apparent tropical longitude.
 * Constant and rate fitted to the Swiss Ephemeris definition (tests/astro).
 */
export function ayanamsa(date) {
  const time = Astronomy.MakeTime(date);
  const T = centuriesTT(time);
  return 23.8570924 + (5028.796195 * T + 1.1054348 * T * T) / 3600 + Astronomy.e_tilt(time).dpsi / 3600;
}

/** Mean lunar node (Rahu), tropical, of date. */
function meanNode(time) {
  const T = centuriesTT(time);
  const omega = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000;
  return norm360(omega + Astronomy.e_tilt(time).dpsi / 3600);
}

/** Apparent geocentric tropical longitude of date, in degrees. */
export function tropicalLongitude(graha, date) {
  const time = Astronomy.MakeTime(date);
  if (graha === "rahu") return meanNode(time);
  if (graha === "ketu") return norm360(meanNode(time) + 180);
  if (graha === "moon") return norm360(Astronomy.Ecliptic(Astronomy.GeoVector(BODY.moon, time, true)).elon);
  return norm360(Astronomy.Ecliptic(Astronomy.GeoVector(BODY[graha], time, true)).elon);
}

export const siderealLongitude = (graha, date) => norm360(tropicalLongitude(graha, date) - ayanamsa(date));

/** Rashi, nakshatra and pada for a sidereal longitude. All indexes start at 0. */
export function placeOf(lon) {
  const l = norm360(lon);
  const rashi = Math.floor(l / 30);
  const nakshatra = Math.floor(l / NAKSHATRA_ARC);
  return {
    lon: l,
    rashi,
    degree: l - rashi * 30,
    nakshatra,
    pada: Math.floor((l - nakshatra * NAKSHATRA_ARC) / (NAKSHATRA_ARC / 4)) + 1,
  };
}

/** Degrees moved per day; negative means retrograde. */
export function speedOf(graha, date) {
  const t = date.getTime();
  return angleDiff(siderealLongitude(graha, new Date(t + HOUR)), siderealLongitude(graha, new Date(t - HOUR))) * 12;
}

/** Combustion limits in degrees from the Sun (retrograde value second). */
const COMBUST = { moon: [12, 12], mars: [17, 17], mercury: [14, 12], jupiter: [11, 11], venus: [10, 8], saturn: [15, 15] };

/** All nine grahas at an instant, sidereal (Lahiri, mean node). */
export function positions(date) {
  const out = {};
  for (const g of GRAHAS) {
    const speed = speedOf(g, date);
    out[g] = { graha: g, ...placeOf(siderealLongitude(g, date)), speed, retro: speed < 0 && g !== "rahu" && g !== "ketu" };
  }
  for (const [g, [direct, back]] of Object.entries(COMBUST)) {
    out[g].combust = Math.abs(angleDiff(out[g].lon, out.sun.lon)) < (out[g].retro ? back : direct);
  }
  return out;
}

/** Sidereal longitude of the lagna (ascendant). East longitude is positive. */
export function lagnaLongitude(date, lat, lon) {
  const time = Astronomy.MakeTime(date);
  const ramc = (norm360(Astronomy.SiderealTime(time) * 15 + lon) * Math.PI) / 180;
  const eps = (Astronomy.e_tilt(time).tobl * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  return norm360((asc * 180) / Math.PI - ayanamsa(date));
}

/* ---------- rising and setting ---------- */

/** Next rise (+1) or set (-1) after `from`, or null (polar regions). Upper limb, with refraction. */
export function riseOrSet(graha, direction, from, place, limitDays = 1.2) {
  const t = Astronomy.SearchRiseSet(BODY[graha], new Astronomy.Observer(place.lat, place.lon, 0), direction, from, limitDays);
  return t ? t.date : null;
}

/** Sunrise, sunset and the next sunrise for a calendar day at a place. */
export function sunTimes(ymd, place) {
  const midnight = localToUtc({ ...ymd, hour: 0, minute: 0 }, place.tz);
  const sunrise = riseOrSet("sun", +1, midnight, place);
  if (!sunrise) return null;
  const sunset = riseOrSet("sun", -1, sunrise, place);
  const nextSunrise = sunset && riseOrSet("sun", +1, sunset, place);
  return sunset && nextSunrise ? { sunrise, sunset, nextSunrise } : null;
}

/**
 * First instant after `from` when the steadily growing angle f(date) reaches
 * `target` degrees. `rate` is a rough speed in degrees per day.
 */
export function searchAngle(f, target, from, rate, precisionMs = 500) {
  const gap = norm360(target - f(from));
  let lo = from.getTime();
  let hi = lo + (gap / rate) * DAY;
  const past = (ms) => angleDiff(f(new Date(ms)), target) >= 0;
  const step = Math.max((2 / rate) * DAY, HOUR);
  while (!past(hi)) { lo = hi; hi += step; }
  while (hi - step > from.getTime() && past(hi - step) && Math.abs(angleDiff(f(new Date(hi - step)), target)) < 90) hi -= step;
  lo = Math.max(from.getTime(), Math.min(lo, hi - step));
  while (hi - lo > precisionMs) {
    const mid = (lo + hi) / 2;
    if (past(mid)) hi = mid; else lo = mid;
  }
  return new Date(hi);
}
