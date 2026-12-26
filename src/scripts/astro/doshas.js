/**
 * Doshas of a birth chart, and the three Saturn periods with real dates.
 *
 * Families worry about these more than about anything else in a chart, so the
 * rules here are the narrow ones, every cancellation is reported, and a dosha
 * that is cancelled is never called active. The gentle words are in
 * kundali.json (doshas, doshaReasons, doshaCancels, kaalSarp, shani).
 */
import { angleDiff, norm360 } from "./core.js";
import { countFrom, kemadruma, reader } from "./yogas.js";

const HOUR = 3600e3, YEAR = 365.25 * 24 * HOUR;

/* ---------- Saturn from rashi to rashi ---------- */

/**
 * Saturn's sidereal rashi changes from 1795 to 2224. Each entry is the number
 * of hours after the one before, in base 36; a minus sign means that Saturn
 * stepped back into the rashi it came from. Worked out once from core.js, as
 * searching for the dates on a phone would be slow. A test works them out again.
 */
export const SHANI_FROM = Date.UTC(1795, 0, 1);
const SHANI_FIRST = 1;
const SHANI_CHANGES = `
  a8m -41u cn 9x4 -34j 1no 9nh -27e 2o8 els eqh f5o -1c2 3kf f38 -3hm 1g3 fcf f4q -29w 2qo ew1 eon -3aw 1jb 9r9 -21j 2t1 9ru -w1 3p9 ebm edz
  ejd -3wt o5 ab9 -1mk 3am eyg fm7 -f8 477 f58 -2wi 24w f4f exl -2lf 2do epb ege ec8 ebc -3qq u5 9tu -2pn 25p 9wu -12r 3o5 eqz f1j -1x1 330
  f3g -45s gu fni f2k -2t5 27f exl enp -448 dc a1p -2nw 27e 9lm -1s2 30q 9ty -lw 3wg eeh ejf etb -27a 2s5 ezl fa8 -1gj 3hh f4l -3fo 1ik f87
  evw -35v 1rj a3d -10j 3o1 egm ec7 eb9 ee3 -3a9 1hp 9vc -1tj 32q erz ez7 -2gg 2kp f4m fis -t0 3y5 f1e -3de 1kf f10 en7 ehw -3b6 1gy 9ml
  -2gv 2dp 9kr -1of 347 ef9 ejt erp -2rr 27d f21 f60 -23y 2xh f4x -47y dg fl5 eux -3uv v2 a3i -1wp 2yv eh7 ec9 eba edu el2 -2g3 2hh etx ey2
  -2zu 202 f7a fa0 -1p3 3a8 f15 -455 h6 ajh -19r 3j5 en7 egz edj -34v 1nh 9kx -2eb 2gg 9pb -1b0 3ga ekk eqy -3dw 1he f70 f3z -2ox 2cz f6j
  fal -1dj 3i4 eus eq8 -2ko 2cd 9uh -12s 3l5 ech ebe eds ejw -325 1tg ago -6g 4ad ext -3ll 19a fd6 f6g -2bk 2q8 f1w ezs -21k 2we enq egg ecs
  -40w ee 9wy -32e 1qc 9np -23u 2rp elx eqw f9f -zr 3tk f3b -39k 1py fa3 f5e -23j 2we evf eoh -36x 1o4 9qm -1xz 2wa 9uc -o8 3uh ebo edy ejc
  -3rg w8 a9e -1i6 3e6 eyb k8d f4v -2vf 262 f3w ex1 -2mz 2bz ep2 eg9 ecd ebo -3tr pm 9vk -2qp 24m 9wx -13i 3np erc f2n -1tp 362 f3q -3xr tl
  fiw f31 -2o2 2co ewy enl -3vp r4 9we -2kh 2ay 9ln -1om 33p 9xy -bj 42n ee8 ej8 etd -265 2t6 ezm fan -1ep 3iy f4g -3ei 1k4 f7p evn -361 1r9
  a2f -12v 3ma ege ec4 ebd ee6 -3c7 1f9 9vn -1ve 315 esb ezw -2f5 2m5 f52 fpf -d0 480 f21 -36v 1s6 ezv ena ei0 -33p 1q1 9l7 -2a9 2k9 9li
  -1gw 3ae eeq ejb erl -2pe 29t f1q f6k -20y 309`;

let stays;
/** Every unbroken stay of Saturn in a rashi, in order: { rashi, start, end } with times in ms. */
export function shaniStays() {
  if (stays) return stays;
  stays = [];
  let rashi = SHANI_FIRST, start = SHANI_FROM;
  for (const entry of SHANI_CHANGES.trim().split(/\s+/)) {
    const end = start + parseInt(entry.replace("-", ""), 36) * HOUR;
    stays.push({ rashi, start, end });
    rashi = (rashi + (entry.startsWith("-") ? 11 : 1)) % 12;
    start = end;
  }
  return stays;
}

/**
 * The periods in which Saturn stands in one of `houses`, counted from the Moon
 * rashi: those over since birth, the one running at `now` and the next one.
 * Saturn often steps back for a few months, so a period keeps its exact stays;
 * between two stays of one period there can be a short break.
 *
 *   { past: [..], running: null | period, next: null | period },  period = { start, end, stays: [{ house, start, end }] }
 */
export function shaniPeriods(moonRashi, houses, birth, now) {
  const from = birth.getTime(), at = now.getTime(), list = [];
  for (const s of shaniStays()) {
    const house = countFrom(moonRashi, s.rashi);
    if (!houses.includes(house)) continue;
    const stay = { house, start: new Date(s.start), end: new Date(s.end) }, last = list.at(-1);
    if (last && s.start - last.end.getTime() < YEAR) { last.stays.push(stay); last.end = stay.end; }
    else list.push({ start: stay.start, end: stay.end, stays: [stay] });
  }
  // A period that was running at birth keeps its real start. Nothing is listed beyond 120 years.
  const life = list.filter((p) => p.end.getTime() > from && p.start.getTime() < from + 120 * YEAR);
  return {
    past: life.filter((p) => p.end.getTime() <= at),
    running: life.find((p) => p.start.getTime() <= at && at < p.end.getTime()) ?? null,
    next: life.find((p) => p.start.getTime() > at) ?? null,
  };
}

/* ---------- the doshas ---------- */

/** Order in which findDoshas() returns them. */
export const DOSHA_IDS = ["manglik", "kaal-sarp", "sade-sati", "ashtama-shani", "kantaka-shani", "guru-chandala", "grahan", "pitru", "gandanta", "kemadruma"];

/** Kaal Sarp by the house of Rahu from the lagna, 1 to 12. */
export const KAAL_SARP_KINDS = ["anant", "kulik", "vasuki", "shankhpal", "padma", "mahapadma", "takshak", "karkotak", "shankhachur", "ghatak", "vishdhar", "sheshnag"];

/** Every reason and cancellation id, so that the texts can be checked against them. */
export const DOSHA_REASONS = [
  "mars-from-lagna", "mars-from-moon", "mars-from-venus", "all-between-nodes", "one-outside-nodes",
  "saturn-in-sade-sati", "saturn-in-8", "saturn-in-4", "saturn-in-7", "saturn-in-10", "saturn-short-break",
  "jupiter-with-rahu", "sun-with-rahu", "sun-with-ketu", "moon-with-rahu", "moon-with-ketu", "sun-with-saturn",
  "node-in-9", "ninth-lord-with-node", "ninth-lord-in-dusthana", "moon-gandanta", "lagna-gandanta", "moon-alone",
];
export const DOSHA_CANCELS = [
  "mars-own-or-exalted", "mars-simha-kumbha", "mars-house-rashi", "jupiter-with-or-sees-mars", "mars-yogakaraka",
  "jupiter-own-or-exalted", "jupiter-sees-sun", "jupiter-sees-ninth",
  "moon-in-kendra", "moon-with-graha", "graha-in-kendra-from-moon", "jupiter-sees-moon",
];

/** `formed` but cancelled gives active false and level mild, with both lists filled. */
const result = (id, { reasons, cancelled = [], level, ...rest }) => {
  const formed = reasons.length > 0, active = formed && cancelled.length === 0;
  return { id, active, level: !formed ? "none" : active ? level : "mild", reasons, cancelled: formed ? cancelled : [], ...rest };
};
const NONE = { reasons: [] };

/**
 * Manglik (Kuja dosha): Mars in the 1st, 2nd, 4th, 7th, 8th or 12th from the
 * lagna, the Moon or Venus. Northern lists often leave out the 2nd house and
 * southern ones the 1st; both are kept, as most calculators do.
 */
const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];
/** Rashis in which Mars does no harm in a given house (Mesha is 0). */
const MANGLIK_FREE = { 2: [2, 5], 4: [0, 7], 7: [3, 9], 8: [8, 11], 12: [1, 6] };

function manglik({ g, lagna, from, sees, together }) {
  const houses = { lagna: from("lagna", "mars"), moon: from("moon", "mars"), venus: from("venus", "mars") };
  const refs = Object.keys(houses).filter((ref) => MANGLIK_HOUSES.includes(houses[ref]));
  const free = refs.filter((ref) => MANGLIK_FREE[houses[ref]]?.includes(g.mars.rashi));
  const general = [
    [0, 7, 9].includes(g.mars.rashi) && "mars-own-or-exalted",
    [4, 10].includes(g.mars.rashi) && "mars-simha-kumbha",
    (together("jupiter", "mars") || sees("jupiter", "mars")) && "jupiter-with-or-sees-mars",
    // For Karka and Simha lagna Mars owns a kendra and a trikona.
    [3, 4].includes(lagna) && "mars-yogakaraka",
  ].filter(Boolean);
  const left = general.length ? [] : refs.filter((ref) => !free.includes(ref));

  const strong = left.includes("lagna") && ([7, 8].includes(houses.lagna) || left.length === 3);
  const active = left.length > 0;
  return {
    id: "manglik", active,
    level: !refs.length ? "none" : !active ? "mild" : strong ? "strong" : left.includes("lagna") ? "moderate" : "mild",
    reasons: refs.map((ref) => `mars-from-${ref}`),
    cancelled: refs.length ? [...general, ...(free.length ? ["mars-house-rashi"] : [])] : [],
    houses,
  };
}

/**
 * Kaal Sarp: all seven grahas on one side of the line from Rahu to Ketu. With
 * exactly one graha outside that shares its rashi with Rahu or Ketu it is
 * called partial. The oldest books do not name this dosha at all.
 */
function kaalSarp({ g }) {
  const seven = Object.keys(g).filter((p) => p !== "rahu" && p !== "ketu");
  const ahead = seven.filter((p) => norm360(g[p].lon - g.rahu.lon) < 180), behind = seven.filter((p) => !ahead.includes(p));
  const outside = ahead.length < behind.length ? ahead : behind;
  const partial = outside.length === 1 && [g.rahu.rashi, g.ketu.rashi].includes(g[outside[0]].rashi);
  if (outside.length && !partial) return result("kaal-sarp", NONE);
  return result("kaal-sarp", {
    reasons: [partial ? "one-outside-nodes" : "all-between-nodes"], level: partial ? "mild" : "moderate",
    form: partial ? "partial" : "full", kind: KAAL_SARP_KINDS[g.rahu.house - 1],
  });
}

/** Sade Sati (12th, 1st and 2nd from the Moon), Ashtama Shani (8th) and Kantaka Shani (4th, 7th and 10th; Telugu homes call the 4th Ardhashtama). */
function shani(id, houses, moonRashi, birth, now) {
  const periods = shaniPeriods(moonRashi, houses, birth, now);
  const stay = periods.running?.stays.find((s) => s.start <= now && now < s.end);
  if (!periods.running) return result(id, { ...NONE, periods });
  const reason = !stay ? "saturn-short-break" : id === "sade-sati" ? "saturn-in-sade-sati" : `saturn-in-${stay.house}`;
  const level = stay && (stay.house === 1 || stay.house === 8) ? "moderate" : "mild";
  return result(id, { reasons: [reason], level, house: stay?.house ?? null, periods });
}

/** Two grahas in one rashi. Closer than 10 degrees is given more weight. */
const closeness = (g, a, b) => (Math.abs(angleDiff(g[a].lon, g[b].lon)) < 10 ? "moderate" : "mild");

/** Guru Chandala: Jupiter with Rahu. */
function guruChandala({ g, together, isStrong }) {
  if (!together("jupiter", "rahu")) return result("guru-chandala", NONE);
  return result("guru-chandala", {
    reasons: ["jupiter-with-rahu"], cancelled: isStrong("jupiter") ? ["jupiter-own-or-exalted"] : [], level: closeness(g, "jupiter", "rahu"),
  });
}

/** Grahan: the Sun or the Moon in one rashi with Rahu or Ketu. */
function grahan({ g, together }) {
  const pairs = [["sun", "rahu"], ["sun", "ketu"], ["moon", "rahu"], ["moon", "ketu"]].filter(([a, b]) => together(a, b));
  return result("grahan", {
    reasons: pairs.map(([a, b]) => `${a}-with-${b}`),
    level: pairs.some(([a, b]) => closeness(g, a, b) === "moderate") ? "moderate" : "mild",
  });
}

/**
 * Pitru: the lists differ a lot from one writer to the next. Here it needs the
 * Sun with Rahu, or the Sun with Ketu or Saturn together with a sign from the
 * 9th house, the house of the father and the elders.
 */
function pitru({ g, lagna, lordOf, sees, together }) {
  const lord = lordOf(9);
  const sun = ["rahu", "ketu", "saturn"].filter((p) => together("sun", p)).map((p) => `sun-with-${p}`);
  const ninth = [
    ["rahu", "ketu"].some((p) => g[p].house === 9) && "node-in-9",
    ["rahu", "ketu"].some((p) => together(lord, p)) && "ninth-lord-with-node",
    [6, 8, 12].includes(g[lord].house) && "ninth-lord-in-dusthana",
  ].filter(Boolean);
  if (!sun.includes("sun-with-rahu") && !(sun.length && ninth.length)) return result("pitru", NONE);
  const ninthRashi = (lagna + 8) % 12, seesNinth = g.jupiter.house === 9 || [5, 7, 9].includes(countFrom(g.jupiter.rashi, ninthRashi));
  return result("pitru", {
    reasons: [...sun, ...ninth],
    cancelled: [(together("jupiter", "sun") || sees("jupiter", "sun")) && "jupiter-sees-sun", seesNinth && "jupiter-sees-ninth"].filter(Boolean),
    level: sun.includes("sun-with-rahu") && ninth.length ? "moderate" : "mild",
  });
}

/** Gandanta: the Moon or the lagna within 3 degrees 20 minutes of the joint between a water and a fire rashi. */
function gandanta({ g }, lagnaLon) {
  const gap = (lon) => Math.abs(angleDiff(lon, Math.round(lon / 120) * 120));
  const near = [["moon", gap(g.moon.lon)], ["lagna", gap(lagnaLon)]].filter(([, d]) => d <= 10 / 3);
  return result("gandanta", { reasons: near.map(([p]) => `${p}-gandanta`), level: near.some(([, d]) => d <= 1) ? "moderate" : "mild" });
}

/**
 * All ten doshas, always in the same order:
 *
 *   { id, active, level: none|mild|moderate|strong, reasons, cancelled, periods? }
 *
 * `chart` needs lagna { lon, rashi } and the grahas with lon, rashi, house and dignity.
 */
export function findDoshas(chart, birth, now) {
  const read = reader(chart), moon = chart.grahas.moon.rashi;
  const lone = kemadruma(chart);
  return [
    manglik(read),
    kaalSarp(read),
    shani("sade-sati", [12, 1, 2], moon, birth, now),
    shani("ashtama-shani", [8], moon, birth, now),
    shani("kantaka-shani", [4, 7, 10], moon, birth, now),
    guruChandala(read),
    grahan(read),
    pitru(read),
    gandanta(read, chart.lagna.lon),
    result("kemadruma", { reasons: lone.present ? ["moon-alone"] : [], cancelled: lone.cancelled, level: "moderate" }),
  ];
}
