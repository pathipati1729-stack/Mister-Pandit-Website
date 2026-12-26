/**
 * The hours of a festival at one place: when its tithi begins and ends, and the
 * part of the day in which families do the puja.
 *
 * The daytime and the night are each cut into five or fifteen equal parts, as
 * the Panchangam does. A time that needs the tithi is cut off where the tithi
 * begins or ends. The steady lagnas (Vrishabha, Simha, Vrischika, Kumbha) are
 * given for the two Lakshmi pujas in which families look for them.
 */
import { lagnaLongitude, riseOrSet } from "./core.js";
import { ANGLE, sunDay, whenAngle } from "./panchangam.js";

const MINUTE = 60e3, DAY = 864e5;
const share = (from, to, a, b) => ({ start: from + (to - from) * a, end: from + (to - from) * b });

/** Parts of the day by name. */
const PARTS = {
  dawn: (d) => ({ start: d.sunrise - 96 * MINUTE, end: d.sunrise }),
  firstThird: (d) => share(d.sunrise, d.sunset, 0, 1 / 3),
  forenoon: (d) => share(d.sunrise, d.sunset, 0, 1 / 2),
  midday: (d) => share(d.sunrise, d.sunset, 2 / 5, 3 / 5),
  /** From the eighth of fifteen parts (Kutapam) to the end of the afternoon: the time for those who have passed away. */
  elders: (d) => share(d.sunrise, d.sunset, 7 / 15, 4 / 5),
  /** Vijaya Muhurtham, the eleventh of the fifteen parts of the day. */
  vijaya: (d) => share(d.sunrise, d.sunset, 10 / 15, 11 / 15),
  /** Pradosham, the first fifth of the night. */
  evening: (d) => share(d.sunset, d.nextSunrise, 0, 1 / 5),
  /** Lingodbhavam or Nishitam, the eighth of the fifteen parts of the night. */
  midnight: (d) => share(d.sunset, d.nextSunrise, 7 / 15, 8 / 15),
  yama1: (d) => share(d.sunset, d.nextSunrise, 0, 1 / 4),
  yama2: (d) => share(d.sunset, d.nextSunrise, 1 / 4, 2 / 4),
  yama3: (d) => share(d.sunset, d.nextSunrise, 2 / 4, 3 / 4),
  yama4: (d) => share(d.sunset, d.nextSunrise, 3 / 4, 1),
};

/** Festival: [tithi 0 to 29 or null, times]. A star after a name means that the tithi must be there too. */
const HOURS = {
  bhogi: [null, ["dawn"]],
  "makara-sankranti": [null, ["entry"]],
  kanuma: [null, []],
  "vasanta-panchami": [4, ["forenoon*"]],
  "ratha-saptami": [6, ["dawn"]],
  "maha-shivaratri": [28, ["midnight", "yama1", "yama2", "yama3", "yama4"]],
  holi: [14, []],
  ugadi: [0, ["forenoon"]],
  "sri-rama-navami": [8, ["midday"]],
  "akshaya-tritiya": [2, ["forenoon*"]],
  "hanuman-jayanti": [24, []],
  "tholi-ekadashi": [10, ["breakFast"]],
  "guru-purnima": [14, []],
  "naga-panchami": [4, ["forenoon*"]],
  "varalakshmi-vratam": [null, ["simha", "vrischika", "kumbha"]],
  "raksha-bandhan": [14, ["rakhi"]],
  "krishna-ashtami": [22, ["midnight"]],
  "vinayaka-chavithi": [3, ["midday*", "moonset"]],
  "mahalaya-amavasya": [29, ["elders"]],
  bathukamma: [29, ["beforeSunset"]],
  navaratri: [0, ["firstThird*"]],
  "durga-ashtami": [7, ["sandhi"]],
  maharnavami: [8, ["vijaya"]],
  "vijaya-dashami": [9, ["vijaya"]],
  "atla-taddi": [17, ["moonrise"]],
  "dhana-trayodashi": [27, ["evening*"]],
  "naraka-chaturdashi": [28, ["dawn"]],
  deepavali: [29, ["evening*", "vrishabha"]],
  "nagula-chavithi": [3, ["midday"]],
  "karthika-purnima": [14, ["dawn", "evening"]],
};
const LAGNAS = { vrishabha: 1, simha: 4, vrischika: 7, kumbha: 10 };

/** When a rashi rises between two instants: [start, end] in ms, or null. */
function lagnaTime(rashi, from, to, place) {
  const at = (ms) => Math.floor(lagnaLongitude(new Date(ms), place.lat, place.lon) / 30);
  /** The minute in which the answer changes between two instants. */
  const edge = (a, b, inside) => { while (b - a > 15e3) { const mid = (a + b) / 2; if ((at(mid) === rashi) === inside) b = mid; else a = mid; } return b; };
  const step = 10 * MINUTE;
  let start = null;
  for (let t = from; t <= to + 3 * 60 * MINUTE; t += step) {
    const here = at(t) === rashi;
    if (here && start === null) { if (t > to) return null; start = t === from ? edge(from - 3 * 60 * MINUTE, from, true) : edge(t - step, t, true); }
    if (!here && start !== null) return { start, end: edge(t - step, t, false) };
  }
  return null;
}

/**
 * @returns {{sunrise, sunset, tithi: {index, start, end}|null, times: {key, start, end?}[]}|null}
 * `key` names a line in the words of the page. Times with only a start are one moment.
 */
export function festivalTimes(id, ymd, place) {
  const day = sunDay(ymd, place), rule = HOURS[id];
  if (!day || !rule) return null;
  const [k, names] = rule, { sunrise, sunset, nextSunrise } = day;
  let tithi = null;
  if (k !== null) {
    const start = whenAngle(ANGLE.tithi, k * 12, sunrise);
    tithi = { index: k, start, end: whenAngle(ANGLE.tithi, ((k + 1) % 30) * 12, start + DAY * 0.984) };
  }
  const special = {
    /** The moment the Sun enters Makara. */
    entry: () => ({ start: whenAngle(ANGLE.sun, 270, sunrise) }),
    breakFast: () => ({ start: nextSunrise }),
    beforeSunset: () => ({ start: sunset }),
    moonrise: () => { const t = riseOrSet("moon", +1, new Date(sunset - 3 * 60 * MINUTE), place); return t && { start: t.getTime() }; },
    moonset: () => { const t = riseOrSet("moon", -1, new Date(sunset - 60 * MINUTE), place); return t && { start: t.getTime() }; },
    /** The last and the first 24 minutes on both sides of the end of Ashtami. */
    sandhi: () => ({ start: tithi.end - 24 * MINUTE, end: tithi.end + 24 * MINUTE }),
    /** After Bhadra, which is the first half of Purnima, and before Purnima is over. */
    rakhi: () => {
      const bhadra = whenAngle(ANGLE.tithi, k * 12 + 6, tithi.start + DAY / 2);
      return { start: Math.max(sunrise, bhadra), end: Math.min(tithi.end, sunset + (nextSunrise - sunset) / 5) };
    },
  };
  const times = [];
  for (const name of names) {
    const key = name.replace("*", "");
    let t = LAGNAS[key] !== undefined ? lagnaTime(LAGNAS[key], key === "vrishabha" ? sunset : sunrise, nextSunrise, place) : (special[key] ?? (() => PARTS[key](day)))();
    if (name.endsWith("*") && t) t = { start: Math.max(t.start, tithi.start), end: Math.min(t.end, tithi.end) };
    if (t && (t.end === undefined || t.end - t.start > 5 * MINUTE)) times.push({ key, start: new Date(t.start), ...(t.end === undefined ? {} : { end: new Date(t.end) }) });
  }
  return { sunrise: new Date(sunrise), sunset: new Date(sunset), tithi: tithi && { index: k, start: new Date(tithi.start), end: new Date(tithi.end) }, times };
}
export const FESTIVALS_WITH_HOURS = Object.keys(HOURS);
