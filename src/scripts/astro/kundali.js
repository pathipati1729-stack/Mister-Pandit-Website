/**
 * The birth chart (Kundali): everything the chart pages show, worked out in the
 * reader's own browser. Sidereal zodiac with the Lahiri ayanamsa, mean node for
 * Rahu and Ketu, and whole-sign houses: the rashi of the lagna is the 1st house.
 *
 * All rashi and nakshatra numbers start at 0, houses run from 1 to 12, weekdays
 * from 0 (Sunday). Names come from panchang.json, readings from kundali.json.
 */
import {
  GRAHAS, NAKSHATRA_ARC, addDays, ayanamsa, lagnaLongitude, localToUtc, norm360, placeOf, positions, riseOrSet, tzOffset, weekdayOf,
} from "./core.js";
import { nakshatraLord, runningDasha, vimshottari } from "./dasha.js";
import { findDoshas } from "./doshas.js";
import { gemsFor } from "./gems.js";
import { janmaDetails } from "./matching.js";
import { karanaOf, tithiParts } from "./panchangam.js";
import { VARGAS, varga } from "./vargas.js";
import { RASHI_LORDS, countFrom, dignityOf, drishtiOf, findYogas } from "./yogas.js";

/**
 * The Vedic day runs from sunrise to sunrise, so someone born at 3 in the
 * morning belongs to the weekday before. Gives that weekday and the sunrise it
 * began with. Where the Sun does not rise, the calendar weekday is used.
 */
function vedicDay(ymd, instant, place) {
  const riseOn = (day) => riseOrSet("sun", +1, localToUtc(day, place.tz), place);
  const own = riseOn(ymd);
  if (!own || own <= instant) return { weekday: weekdayOf(ymd), sunrise: own, beforeSunrise: false };
  const dayBefore = addDays(ymd, -1);
  return { weekday: weekdayOf(dayBefore), sunrise: riseOn(dayBefore), beforeSunrise: true };
}

/** Tithi, yoga and karana from the two luminaries, numbered as in panchangam.js. */
function limbs(sun, moon) {
  const gap = norm360(moon - sun);
  return {
    tithi: tithiParts(Math.floor(gap / 12)),
    yoga: Math.floor(norm360(moon + sun) / NAKSHATRA_ARC) % 27,
    karana: karanaOf(Math.floor(gap / 6)),
  };
}

/**
 * @param birth  { year, month, day, hour, minute } on the clock of the birth place
 * @param place  { name, lat, lon, tz } with an IANA time zone, so old clock changes are followed
 * @param now    the moment for the running dasha and the Saturn periods
 */
export function kundali(birth, place, now = new Date()) {
  const instant = localToUtc(birth, place.tz);
  const rising = placeOf(lagnaLongitude(instant, place.lat, place.lon));
  const lagna = { ...rising, lord: RASHI_LORDS[rising.rashi], nakshatraLord: nakshatraLord(rising.nakshatra) };

  const grahas = {};
  for (const [id, p] of Object.entries(positions(instant))) {
    grahas[id] = {
      ...p,
      lord: RASHI_LORDS[p.rashi],
      nakshatraLord: nakshatraLord(p.nakshatra),
      house: countFrom(lagna.rashi, p.rashi),
      dignity: dignityOf(id, p.rashi, p.degree),
    };
  }

  const houses = Array.from({ length: 12 }, (_, i) => {
    const house = i + 1, rashi = (lagna.rashi + i) % 12;
    return {
      house, rashi, lord: RASHI_LORDS[rashi],
      occupants: GRAHAS.filter((p) => grahas[p].house === house),
      aspects: GRAHAS.filter((p) => drishtiOf(p).includes(countFrom(grahas[p].rashi, rashi))),
    };
  });

  const { moon, sun } = grahas, chart = { lagna, grahas };
  const day = { year: birth.year, month: birth.month, day: birth.day };
  const dasha = vimshottari(moon.lon, instant);
  const doshas = findDoshas(chart, instant, now);

  return {
    birth: { ...birth, instant, utcOffset: tzOffset(instant, place.tz) / 60e3 },
    place, now,
    ayanamsa: ayanamsa(instant),
    lagna, grahas, houses,
    panchangam: { ...limbs(sun.lon, moon.lon), nakshatra: moon.nakshatra, pada: moon.pada, ...vedicDay(day, instant, place) },
    avakahada: janmaDetails(moon.lon),
    vargas: Object.fromEntries(VARGAS.map((n) => [
      `d${n}`, { lagna: varga(lagna.lon, n), ...Object.fromEntries(GRAHAS.map((p) => [p, varga(grahas[p].lon, n)])) },
    ])),
    dasha,
    running: runningDasha(dasha, now),
    yogas: findYogas(chart),
    doshas,
    sadeSati: doshas.find((d) => d.id === "sade-sati"),
    gems: gemsFor(lagna.rashi),
  };
}
