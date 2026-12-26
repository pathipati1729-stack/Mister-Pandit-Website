/**
 * The daily rashifal, from gochara: where the grahas stand on that day, counted
 * from the reader's Moon rashi. Good and hard houses follow Phaladeepika,
 * chapter 26. Nothing is random, so a day always reads the same.
 *
 * Results carry text ids such as "overall.2.1", which are paths inside
 * `rashifal` in kundali.json; textOf() looks them up.
 */
import { NAKSHATRA_ARC, localToUtc, siderealLongitude, utcToLocal } from "./core.js";
import { TARAS, taraFrom } from "./matching.js";
import { ANGLE, angleAt, panchangam } from "./panchangam.js";
import { RASHI_LORDS, countFrom, relation } from "./yogas.js";

/** Houses from the Moon rashi in which a passing graha is welcome. */
const WELCOME = {
  sun: [3, 6, 10, 11], moon: [1, 3, 6, 7, 10, 11], mars: [3, 6, 11], mercury: [2, 4, 6, 8, 10, 11],
  jupiter: [2, 5, 7, 9, 11], venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], saturn: [3, 6, 11], rahu: [3, 6, 10, 11],
};
/** Chandrashtama (8th) and the 4th and 12th are the days on which families go slowly. The other houses lie in between. */
const moonState = (house) => (WELCOME.moon.includes(house) ? "good" : [4, 8, 12].includes(house) ? "hard" : "mixed");

/** The grahas that set the background for weeks or years. */
export const SLOW = ["sun", "mars", "jupiter", "saturn", "rahu"];
/** The grahas each part of life is read from, next to the Moon. */
const AREAS = { work: ["sun", "saturn"], money: ["jupiter", "mercury"], home: ["venus", "mars"], health: ["sun", "mars"] };

/** How many lines there are to choose from in kundali.json. */
export const LINES = { overall: 4, area: 8 };

/** Tarabalam: the 3rd, 5th and 7th are hard, the 1st is mixed, the rest are good. */
const taraState = (tara) => ([2, 4, 6].includes(tara) ? "hard" : tara === 0 ? "mixed" : "good");

const POINTS = { good: 1, mixed: 0, hard: -1 };

/** Lucky colour and number belong to a graha. The numbers are the usual Indian ones. */
const NUMBERS = { sun: 1, moon: 2, jupiter: 3, mercury: 5, venus: 6, saturn: 8, mars: 9 };

/* ---------- a good hour ---------- */

/** The hour lords, in order. The first hora of a day belongs to the lord of the weekday (Sunday first in DAY_LORDS). */
const HORAS = ["sun", "venus", "mercury", "moon", "saturn", "jupiter", "mars"];
const DAY_LORDS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];

/**
 * One hora of the day that suits the rashi. First choice is a gentle graha: the
 * rashi lord itself, a friend of it, or at least no enemy. After that come the
 * Sun, Mars and Saturn when they are the lord or its friend. Rahu Kalam,
 * Yamagandam and Durmuhurtham are cut out, and what is left must be most of the
 * hora. The first two horas come last, as they are over before people read this.
 */
function goodHora(rashi, day) {
  const lord = RASHI_LORDS[rashi], sunrise = day.sunrise.getTime(), length = (day.sunset.getTime() - sunrise) / 12;
  const liking = (p) => ["own", "friend", "neutral", "enemy"].indexOf(relation(lord, p));
  const gentle = ["jupiter", "venus", "mercury", "moon"].filter((p) => liking(p) <= 2).sort((a, b) => liking(a) - liking(b));
  const others = ["sun", "mars", "saturn"].filter((p) => liking(p) <= 1);
  const avoid = [day.rahuKalam, day.yamagandam, ...day.durmuhurtham].map((x) => [x.start.getTime(), x.end.getTime()]);
  const first = HORAS.indexOf(DAY_LORDS[day.weekday]);
  for (const graha of [...gentle, ...others]) {
    for (const k of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1]) {
      if (HORAS[(first + k) % 7] !== graha) continue;
      let from = sunrise + k * length, to = from + length;
      for (const [a, b] of avoid) {
        if (a >= to || b <= from) continue;
        if (a - from > to - b) to = a; else from = b;
      }
      if (to - from >= 0.6 * length) return { graha, start: new Date(Math.round(from)), end: new Date(Math.round(to)) };
    }
  }
  return null;
}

/* ---------- the reading ---------- */

/**
 * @param rashi    0 to 11, the Moon rashi of the reader
 * @param date     { year, month, day }, or a Date (then its day at `place` is used)
 * @param options  { nakshatra } 0 to 26, the birth nakshatra, adds tarabalam
 *
 * The Moon is taken at the middle of the day, so that the reading follows the
 * rashi it holds for most of the daytime. `moon.change` tells when it moves on.
 */
export function dailyRashifal(rashi, date, place, { nakshatra } = {}) {
  const { year, month, day } = date instanceof Date ? utcToLocal(date, place.tz) : date;
  const ymd = { year, month, day }, sky = panchangam(ymd, place);
  const noon = sky ? (sky.sunrise.getTime() + sky.sunset.getTime()) / 2 : localToUtc({ ...ymd, hour: 12 }, place.tz).getTime();
  const at = new Date(noon), moonLon = angleAt(ANGLE.moon, noon);

  const transits = {};
  for (const graha of Object.keys(WELCOME)) {
    const sign = Math.floor((graha === "moon" ? moonLon : siderealLongitude(graha, at)) / 30), house = countFrom(rashi, sign);
    transits[graha] = { rashi: sign, house, state: graha === "moon" ? moonState(house) : WELCOME[graha].includes(house) ? "good" : "hard" };
  }

  const star = Math.floor(moonLon / NAKSHATRA_ARC), count = nakshatra === undefined ? null : taraFrom(nakshatra, star);
  const tara = count === null ? null : { index: count, id: TARAS[count], state: taraState(count) };
  const [now, next] = sky?.moonRashi ?? [];
  const moon = { ...transits.moon, nakshatra: star, change: next ? { at: now.end, from: now.rashi, to: next.rashi } : null };

  // The day: 3, one more or less for the Moon, one for the slow grahas, half for the tara.
  const welcome = SLOW.filter((p) => transits[p].state === "good").length;
  const slow = welcome >= 3 ? "good" : welcome === 0 ? "hard" : "mixed";
  const rating = Math.min(5, Math.max(1, Math.round(3 + POINTS[moon.state] + POINTS[slow] + (tara ? POINTS[tara.state] / 2 : 0))));

  // Lines take turns: a rashi meets all eight before one comes back, and the twelve rashis are spread over them.
  const n = Math.floor(Date.UTC(year, month - 1, day) / 864e5);
  const areas = Object.fromEntries(Object.entries(AREAS).map(([area, grahas], i) => {
    const points = POINTS[moon.state] + grahas.reduce((sum, p) => sum + (transits[p].state === "good" ? 0.5 : -0.5), 0);
    const mood = points >= 1 ? "good" : points <= -1 ? "careful" : "steady";
    return [area, `${area}.${mood}.${(n * 3 + rashi * 5 + i * 2) % LINES.area}`];
  }));
  const speaker = SLOW[(n + rashi) % SLOW.length];

  // Colour and number of the lord of the rashi the Moon is in; when that lord is no friend of the reader's own lord, the own lord's.
  const own = RASHI_LORDS[rashi], host = RASHI_LORDS[moon.rashi], lucky = relation(own, host) === "enemy" ? own : host;

  return {
    rashi, date: ymd, at, rating,
    reasons: [`moon-${moon.state}`, `slow-${slow}`, ...(tara ? [`tara-${tara.state}`] : [])],
    moon, tara, transits,
    texts: {
      overall: `overall.${moon.house - 1}.${(n + rashi) % LINES.overall}`,
      slow: `transits.${speaker}.${transits[speaker].house - 1}`,
      ...areas,
    },
    window: sky && goodHora(rashi, sky),
    colour: lucky, number: NUMBERS[lucky],
  };
}

/** The text behind an id, from the `rashifal` part of kundali.json. */
export const textOf = (words, id) => id.split(".").reduce((part, key) => part[key], words);
