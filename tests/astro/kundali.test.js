import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { GRAHAS, addDays, siderealLongitude } from "../../src/scripts/astro/core.js";
import { DOSHA_CANCELS, DOSHA_IDS, DOSHA_REASONS, KAAL_SARP_KINDS, findDoshas, shaniPeriods, shaniStays } from "../../src/scripts/astro/doshas.js";
import { GEMS, gemsFor } from "../../src/scripts/astro/gems.js";
import { kundali } from "../../src/scripts/astro/kundali.js";
import { nowSummary } from "../../src/scripts/astro/panchangam.js";
import { VARGAS, varga } from "../../src/scripts/astro/vargas.js";
import { RASHI_LORDS, YOGA_IDS, countFrom, dignityOf, drishtiOf, findYogas } from "../../src/scripts/astro/yogas.js";

const NOW = new Date("2026-12-26T06:30:00Z");
const HYDERABAD = { name: "Hyderabad", lat: 17.385, lon: 78.4867, tz: "Asia/Kolkata" };
const birthOf = ([year, month, day, hour, minute]) => ({ year, month, day, hour, minute });

/* ---------- places in the zodiac ---------- */

// Invented births. The longitudes (lagna, then the grahas in order without Ketu) were worked out with Swiss
// Ephemeris, Lahiri and mean node, which is not part of this website. The clock differs from today's in most of them.
const REFERENCE = [
  ["Hyderabad", 17.385, 78.4867, "Asia/Kolkata", [1943, 6, 14, 5, 20], 390, [38.112, 58.968, 182.396, 349.846, 36.883, 93.413, 103.730, 53.755, 115.767]],
  ["Vijayawada", 16.5062, 80.648, "Asia/Kolkata", [1988, 11, 2, 23, 47], 330, [106.415, 196.846, 121.495, 336.376, 180.415, 39.984, 160.872, 245.379, 317.222]],
  ["Kathmandu", 27.7172, 85.324, "Asia/Kathmandu", [1979, 3, 21, 12, 5], 330, [80.222, 336.485, 243.930, 323.310, 342.486, 95.476, 297.084, 135.469, 143.462]],
  ["Singapore", 1.3521, 103.8198, "Asia/Singapore", [1971, 1, 9, 7, 15], 450, [271.995, 264.602, 54.467, 207.660, 244.402, 215.603, 218.313, 22.311, 302.082]],
  ["London", 51.5074, -0.1278, "Europe/London", [1943, 7, 18, 2, 30], 120, [39.720, 91.464, 278.670, 13.816, 91.316, 100.653, 135.068, 57.993, 113.962]],
  ["London", 51.5074, -0.1278, "Europe/London", [1970, 1, 15, 9, 10], 60, [272.500, 271.333, 10.792, 329.477, 266.782, 190.616, 269.055, 8.738, 321.088]],
  ["New York", 40.7128, -74.006, "America/New_York", [1944, 2, 11, 19, 55], -240, [137.656, 299.078, 149.001, 47.600, 276.113, 118.997, 265.049, 56.677, 102.888]],
  ["Karachi", 24.8607, 67.0011, "Asia/Karachi", [2002, 7, 7, 21, 25], 360, [277.956, 81.449, 46.913, 92.251, 66.487, 90.523, 122.446, 58.165, 52.533]],
  ["Sydney", -33.8688, 151.2093, "Australia/Sydney", [1986, 12, 25, 13, 33], 660, [347.105, 249.319, 167.989, 326.269, 238.811, 322.803, 204.605, 230.928, 353.185]],
  ["San Jose", 37.3382, -121.8863, "America/Los_Angeles", [2015, 3, 8, 3, 30], -420, [247.887, 323.455, 172.586, 348.487, 299.162, 110.028, 355.033, 220.827, 167.350]],
  ["Reykjavik", 64.1466, -21.9426, "Atlantic/Reykjavik", [1995, 6, 21, 16, 0], 0, [177.627, 66.022, 356.272, 139.524, 46.751, 224.262, 49.583, 330.775, 188.880]],
];

test("lagna, rashi, nakshatra and pada agree with Swiss Ephemeris, also under old clock rules", () => {
  for (const [name, lat, lon, tz, birth, offset, longitudes] of REFERENCE) {
    const k = kundali(birthOf(birth), { name, lat, lon, tz }, NOW);
    assert.equal(k.birth.utcOffset, offset, `${name} ${birth} clock`);
    longitudes.push((longitudes[8] + 180) % 360);
    ["lagna", ...GRAHAS].forEach((id, i) => {
      const own = id === "lagna" ? k.lagna : k.grahas[id], ref = longitudes[i], message = `${name} ${birth} ${id}`;
      assert.ok(Math.abs(own.lon - ref) < 0.01, `${message}: ${own.lon} and ${ref}`);
      assert.deepEqual([own.rashi, own.nakshatra, own.pada], [Math.floor(ref / 30), Math.floor(ref * 0.075), (Math.floor(ref * 0.3) % 4) + 1], message);
    });
  }
});

test("houses are whole signs from the lagna, with lords, occupants and drishti", () => {
  const k = kundali(birthOf([1988, 11, 2, 23, 47]), HYDERABAD, NOW);
  assert.equal(k.houses.length, 12);
  k.houses.forEach((h, i) => {
    assert.equal(h.house, i + 1);
    assert.equal(h.rashi, (k.lagna.rashi + i) % 12);
    assert.equal(h.lord, RASHI_LORDS[h.rashi]);
    for (const p of h.occupants) assert.equal(k.grahas[p].rashi, h.rashi);
    for (const p of h.aspects) assert.ok(drishtiOf(p).includes(countFrom(k.grahas[p].rashi, h.rashi)));
  });
  assert.equal(k.houses.flatMap((h) => h.occupants).length, 9);
  // Sun, Moon, Mercury and Venus see one house each, Mars, Jupiter and Saturn three.
  assert.equal(k.houses.flatMap((h) => h.aspects).length, 13);
});

test("drishti of a textbook chart", () => {
  const at = { sun: 1, moon: 0, mars: 7, mercury: 8, jupiter: 5, venus: 9, saturn: 7 };
  const seen = { sun: [7], moon: [6], mars: [10, 1, 2], mercury: [2], jupiter: [9, 11, 1], venus: [3], saturn: [9, 1, 4] };
  for (const [p, rashi] of Object.entries(at)) {
    assert.deepEqual(drishtiOf(p).map((n) => (rashi + n - 1) % 12), seen[p], p);
  }
  assert.deepEqual(drishtiOf("rahu"), []);
});

test("birth panchangam agrees with the Panchangam page", () => {
  for (let i = 0; i < 40; i++) {
    const day = addDays({ year: 1961, month: 1, day: 3 }, i * 587), k = kundali({ ...day, hour: (i * 7) % 24, minute: (i * 13) % 60 }, HYDERABAD, NOW);
    const now = nowSummary(k.birth.instant, HYDERABAD), p = k.panchangam;
    assert.deepEqual([p.tithi.index, p.tithi.paksha, p.tithi.number], [now.tithi.index, now.tithi.paksha, now.tithi.number]);
    assert.deepEqual([p.nakshatra, p.pada, p.yoga, p.karana], [now.nakshatra.index, now.nakshatra.pada, now.yoga.index, now.karana.index]);
    assert.equal(p.weekday, (now.weekday + (k.birth.instant < now.sunrise ? 6 : 0)) % 7);
  }
});

test("the weekday changes at sunrise", () => {
  // 15 August 1947 was a Friday; at midnight it was still Thursday by the old count.
  assert.equal(kundali(birthOf([1947, 8, 15, 0, 0]), HYDERABAD, NOW).panchangam.weekday, 4);
  assert.equal(kundali(birthOf([1947, 8, 15, 9, 0]), HYDERABAD, NOW).panchangam.weekday, 5);
  // In the far north in June the Sun does not rise, so the calendar weekday is used.
  const north = kundali(birthOf([1990, 6, 21, 3, 0]), { name: "Tromso", lat: 69.65, lon: 18.96, tz: "Europe/Oslo" }, NOW);
  assert.deepEqual([north.panchangam.weekday, north.panchangam.sunrise], [4, null]);
});

/* ---------- vargas ---------- */

const at = (rashi, degree, minute = 0) => rashi * 30 + degree + minute / 60;

test("worked examples of all sixteen vargas", () => {
  const examples = [
    // [varga, longitude, rashi]; Mesha is 0
    [1, at(7, 12), 7],
    [2, at(0, 10), 4], [2, at(0, 20), 3], [2, at(1, 10), 3], [2, at(1, 20), 4],
    [3, at(0, 5), 0], [3, at(0, 15), 4], [3, at(0, 25), 8],
    [4, at(1, 8), 4], [4, at(1, 29), 10],
    [7, at(0, 5), 1], [7, at(1, 1), 7],
    [9, at(0, 15, 40), 4], [9, at(6, 20), 0], [9, at(3, 28, 30), 11],
    [10, at(1, 2), 9], [10, at(1, 15), 2],
    [12, at(11, 29), 10],
    [16, at(0, 1), 0], [16, at(1, 1), 4], [16, at(2, 1), 8],
    [20, at(0, 1), 0], [20, at(1, 1), 8], [20, at(2, 1), 4],
    [24, at(0, 1), 4], [24, at(1, 1), 3],
    [27, at(4, 1), 0], [27, at(5, 1), 3], [27, at(6, 1), 6], [27, at(7, 1), 9],
    [30, at(0, 4), 0], [30, at(0, 9), 10], [30, at(0, 17), 8], [30, at(0, 24), 2], [30, at(0, 29), 6],
    [30, at(1, 4), 1], [30, at(1, 11), 5], [30, at(1, 19), 11], [30, at(1, 24), 9], [30, at(1, 29), 7],
    [40, at(0, 1), 1], [40, at(1, 0, 30), 6],
    [45, at(0, 0, 30), 0], [45, at(1, 0, 30), 4], [45, at(2, 0, 30), 8],
    [60, at(9, 13, 25), 11], [60, at(0, 0, 10), 0], [60, at(0, 0, 40), 1],
  ];
  for (const [n, lon, rashi] of examples) assert.equal(varga(lon, n), rashi, `D${n} of ${lon}`);
  assert.deepEqual([...new Set(examples.map(([n]) => n))], VARGAS);
});

test("vargas that simply run round the zodiac do so", () => {
  for (const n of [9, 16, 20, 27]) for (let lon = 0.011; lon < 360; lon += 0.377) assert.equal(varga(lon, n), Math.floor((lon * n) / 30) % 12, `D${n} at ${lon}`);
  for (const n of VARGAS) for (const lon of [0, 29.999999, 30, 359.9999999, 360, -0.0001]) assert.ok(varga(lon, n) >= 0 && varga(lon, n) < 12);
});

/* ---------- dignity and yogas ---------- */

test("dignities", () => {
  const cases = [
    ["sun", 0, 10, "exalted"], ["sun", 6, 10, "debilitated"], ["sun", 4, 10, "moolatrikona"], ["sun", 4, 25, "own"], ["sun", 9, 5, "enemy"], ["sun", 2, 5, "neutral"],
    ["moon", 1, 20, "exalted"], ["moon", 7, 3, "debilitated"], ["moon", 3, 3, "own"], ["mars", 0, 5, "moolatrikona"], ["mars", 0, 20, "own"], ["mars", 9, 28, "exalted"],
    ["mercury", 5, 25, "exalted"], ["mercury", 2, 5, "own"], ["mercury", 11, 15, "debilitated"], ["mercury", 3, 5, "enemy"], ["jupiter", 8, 5, "moolatrikona"], ["jupiter", 8, 15, "own"],
    ["jupiter", 3, 5, "exalted"], ["venus", 6, 10, "moolatrikona"], ["venus", 6, 20, "own"], ["venus", 11, 27, "exalted"], ["saturn", 10, 10, "moolatrikona"], ["saturn", 10, 25, "own"],
    ["saturn", 6, 20, "exalted"], ["saturn", 1, 5, "friend"], ["rahu", 1, 5, null],
  ];
  for (const [p, rashi, degree, expected] of cases) assert.equal(dignityOf(p, rashi, degree), expected, `${p} in ${rashi}`);
});

/** A chart made up for a rule: rashis of the lagna and the grahas, each at 15 degrees unless a longitude is given. */
function made(lagna, rashis, { lon = {}, combust = [] } = {}) {
  const base = { sun: 0, moon: 0, mars: 0, mercury: 0, jupiter: 0, venus: 0, saturn: 0, rahu: 0, ketu: 6, ...rashis };
  const grahas = Object.fromEntries(Object.entries(base).map(([p, r]) => {
    const l = lon[p] ?? r * 30 + 15, rashi = Math.floor(l / 30);
    return [p, { lon: l, rashi, degree: l - rashi * 30, house: countFrom(lagna, rashi), dignity: dignityOf(p, rashi, l - rashi * 30), combust: combust.includes(p) }];
  }));
  return { lagna: { rashi: lagna, lon: lon.lagna ?? lagna * 30 + 15 }, grahas };
}
const yogaIds = (chart) => findYogas(chart).map((y) => y.id);
const yoga = (chart, id) => findYogas(chart).find((y) => y.id === id);

test("yogas are found where the rule says, and only there", () => {
  // Moon in Karka: Jupiter in Tula is 4th from it, in Simha 2nd.
  assert.ok(yogaIds(made(0, { moon: 3, jupiter: 6 })).includes("gajakesari"));
  assert.ok(!yogaIds(made(0, { moon: 3, jupiter: 4 })).includes("gajakesari"));

  // Mars in Makara for Mesha lagna: 10th house and exalted.
  assert.equal(yoga(made(0, { mars: 9 }), "ruchaka").strength, "strong");
  assert.ok(!yogaIds(made(1, { mars: 9 })).includes("ruchaka"), "not from the 9th house");
  assert.equal(yoga(made(3, { jupiter: 3 }), "hamsa").houses[0], 1);
  assert.ok(yogaIds(made(2, { mercury: 5 })).includes("bhadra"));
  assert.ok(yogaIds(made(9, { saturn: 6 })).includes("shasha"));
  assert.ok(yogaIds(made(5, { venus: 11 })).includes("malavya"));

  // Around the Moon in Simha.
  const around = (extra) => yogaIds(made(0, { sun: 8, moon: 4, mars: 8, mercury: 8, jupiter: 8, venus: 8, saturn: 8, ...extra })).filter((id) => ["sunapha", "anapha", "durudhura", "kemadruma", "kemadruma-bhanga"].includes(id));
  assert.deepEqual(around({ venus: 5 }), ["sunapha"]);
  assert.deepEqual(around({ venus: 3 }), ["anapha"]);
  assert.deepEqual(around({ venus: 3, mars: 5 }), ["durudhura"]);
  assert.deepEqual(around({ sun: 5 }), ["kemadruma-bhanga"], "the Sun does not count, Jupiter in the 5th place sees the Moon");
  assert.deepEqual(around({ jupiter: 9, sun: 5 }), ["kemadruma"]);

  assert.ok(yogaIds(made(0, { moon: 0, mercury: 5, jupiter: 6, venus: 7 })).includes("adhi"));
  assert.ok(yogaIds(made(0, { sun: 4, mercury: 4 })).includes("budhaditya"));
  assert.ok(yogaIds(made(0, { moon: 2, mars: 8 })).includes("chandra-mangala"), "facing each other");
  assert.ok(yogaIds(made(0, { sun: 5, mercury: 9, jupiter: 11, saturn: 8, rahu: 1, ketu: 7, mars: 6, venus: 1, moon: 6 })).includes("shubha-kartari") === false, "Rahu beside the lagna spoils it");
  assert.ok(yogaIds(made(0, { sun: 5, mercury: 1, jupiter: 11, saturn: 8, rahu: 2, ketu: 8, mars: 6, venus: 1, moon: 6 })).includes("shubha-kartari"));

  // Mesha lagna: Jupiter owns the 9th, Saturn the 10th.
  assert.ok(yogaIds(made(0, { jupiter: 4, saturn: 4 })).includes("dharma-karmadhipati"));
  // Vrishabha lagna: Saturn owns the 9th and 10th and stands in the 10th.
  assert.ok(yogaIds(made(1, { saturn: 10 })).includes("yogakaraka"));
  // Sun in Tula, Venus (its lord) in a kendra from the lagna.
  assert.ok(yogaIds(made(0, { sun: 6, venus: 3, mars: 1, moon: 1 })).includes("neecha-bhanga"));
  // Mesha lagna: Mercury owns the 6th and stands in the 8th; Jupiter owns the 12th and stands in the 6th.
  const vipareeta = yogaIds(made(0, { mercury: 7, jupiter: 5, mars: 11 }));
  assert.ok(["harsha", "vimala", "sarala"].every((id) => vipareeta.includes(id)));
});

test("every yoga has a known id and group, and the strongest come first", () => {
  const groups = ["raja", "dhana", "moon", "sun", "mahapurusha", "other"], ranks = ["strong", "moderate", "mild"], seen = new Set();
  for (let i = 0; i < 500; i++) {
    const list = findYogas(kundali({ ...addDays({ year: 1950, month: 1, day: 1 }, i * 53), hour: (i * 5) % 24, minute: 17 }, HYDERABAD, NOW));
    assert.equal(new Set(list.map((y) => y.id)).size, list.length);
    list.forEach((y, j) => {
      assert.ok(YOGA_IDS.includes(y.id) && groups.includes(y.group) && ranks.includes(y.strength), JSON.stringify(y));
      assert.ok(y.grahas.length > 0 && y.houses.every((h) => h >= 1 && h <= 12));
      if (j) assert.ok(ranks.indexOf(y.strength) >= ranks.indexOf(list[j - 1].strength));
      seen.add(y.id);
    });
  }
  assert.ok(seen.size >= YOGA_IDS.length - 2, `only ${seen.size} kinds seen in 500 births`);
});

test("Parivartana: 28 Maha, 8 Khala and 30 Dainya pairs of houses, as Phaladeepika counts them", () => {
  const kinds = new Map();
  for (let lagna = 0; lagna < 12; lagna++) for (let x = 1; x <= 12; x++) for (let y = x + 1; y <= 12; y++) {
    const a = RASHI_LORDS[(lagna + x - 1) % 12], b = RASHI_LORDS[(lagna + y - 1) % 12];
    if (a === b) continue;
    const found = yogaIds(made(lagna, { [a]: (lagna + y - 1) % 12, [b]: (lagna + x - 1) % 12 })).filter((id) => id.startsWith("parivartana"));
    // Another pair may stand in exchange by chance, so ask for the one that belongs to these two houses.
    const own = findYogas(made(lagna, { [a]: (lagna + y - 1) % 12, [b]: (lagna + x - 1) % 12 })).filter((q) => q.id.startsWith("parivartana"))
      .find((q) => [q, ...(q.more ?? [])].some((m) => m.houses.join() === `${x},${y}` && m.grahas.includes(a) && m.grahas.includes(b)));
    assert.ok(own, `lagna ${lagna}, houses ${x} and ${y}, found ${found}`);
    assert.equal(kinds.get(`${x}-${y}`) ?? own.id, own.id);
    kinds.set(`${x}-${y}`, own.id);
  }
  const count = (id) => [...kinds.values()].filter((k) => k === `parivartana-${id}`).length;
  assert.deepEqual([kinds.size, count("maha"), count("khala"), count("dainya")], [66, 28, 8, 30]);
});

/* ---------- doshas ---------- */

const BIRTH = new Date("1990-01-01T00:00:00Z");
const dosha = (chart, id) => findDoshas(chart, BIRTH, NOW).find((d) => d.id === id);

test("Manglik: houses, strength and cancellations", () => {
  // Mesha lagna, Mars in Tula (7th). Moon and Venus are placed so that Mars is 3rd from both.
  const far = { moon: 4, venus: 4, jupiter: 5 };
  const seventh = dosha(made(0, { ...far, mars: 6 }), "manglik");
  assert.deepEqual([seventh.active, seventh.level, seventh.reasons, seventh.cancelled, seventh.houses.lagna], [true, "strong", ["mars-from-lagna"], [], 7]);
  assert.equal(dosha(made(0, { ...far, mars: 1 }), "manglik").houses.lagna, 2);
  assert.equal(dosha(made(0, { moon: 11, venus: 11, jupiter: 5, mars: 4 }), "manglik").level, "none", "the 5th house and the 6th from the Moon do not count");
  // Only from the Moon: a light form.
  const moonOnly = dosha(made(0, { moon: 8, venus: 0, jupiter: 0, mars: 2 }), "manglik");
  assert.deepEqual([moonOnly.active, moonOnly.level, moonOnly.reasons], [true, "mild", ["mars-from-moon"]]);

  const cancelled = (chart) => { const d = dosha(chart, "manglik"); assert.ok(!d.active && d.level === "mild" && d.reasons.length > 0); return d.cancelled; };
  assert.ok(cancelled(made(0, { ...far, mars: 7 })).includes("mars-own-or-exalted"));
  assert.ok(cancelled(made(3, { moon: 2, venus: 2, jupiter: 5, mars: 4 })).includes("mars-yogakaraka"));
  assert.ok(cancelled(made(9, { moon: 8, venus: 8, jupiter: 0, mars: 10 })).includes("mars-simha-kumbha"));
  assert.ok(cancelled(made(0, { ...far, jupiter: 6, mars: 6 })).includes("jupiter-with-or-sees-mars"));
  assert.deepEqual(cancelled(made(1, { moon: 0, venus: 0, jupiter: 7, mars: 2 })), ["mars-house-rashi"], "2nd house in Mithuna");
});

test("Kaal Sarp: full, partial and none, named after the house of Rahu", () => {
  const between = { sun: 1, moon: 2, mars: 3, mercury: 1, jupiter: 4, venus: 2, saturn: 5, rahu: 0, ketu: 6 };
  const full = dosha(made(0, between), "kaal-sarp");
  assert.deepEqual([full.active, full.level, full.form, full.kind], [true, "moderate", "full", "anant"]);
  assert.equal(dosha(made(5, between), "kaal-sarp").kind, KAAL_SARP_KINDS[7]);
  // One graha just outside, still in the rashi of Rahu.
  assert.deepEqual([dosha(made(0, between, { lon: { sun: 5 } }), "kaal-sarp").form, dosha(made(0, between, { lon: { sun: 5 } }), "kaal-sarp").level], ["partial", "mild"]);
  assert.equal(dosha(made(0, { ...between, sun: 9 }), "kaal-sarp").level, "none");
});

test("the doshas made by two grahas together, Pitru, Gandanta and Kemadruma", () => {
  assert.deepEqual(dosha(made(0, { jupiter: 0, rahu: 0 }), "guru-chandala").reasons, ["jupiter-with-rahu"]);
  assert.equal(dosha(made(0, { jupiter: 3, rahu: 3, ketu: 9 }), "guru-chandala").active, false, "Jupiter exalted");
  assert.deepEqual(dosha(made(0, { sun: 0, moon: 6 }), "grahan").reasons, ["sun-with-rahu", "moon-with-ketu"]);
  assert.equal(dosha(made(0, { sun: 0, moon: 2 }, { lon: { sun: 28, rahu: 2 } }), "grahan").level, "mild", "far apart in the rashi");
  assert.equal(dosha(made(0, { sun: 0, moon: 2, jupiter: 1 }), "pitru").active, true);
  assert.equal(dosha(made(0, { sun: 0, moon: 2, jupiter: 4 }), "pitru").active, false, "Jupiter looks at the Sun");
  assert.equal(dosha(made(0, { sun: 2, moon: 2, saturn: 3, jupiter: 1 }), "pitru").level, "none");
  assert.deepEqual(dosha(made(0, {}, { lon: { moon: 119.5 } }), "gandanta"), { id: "gandanta", active: true, level: "moderate", reasons: ["moon-gandanta"], cancelled: [] });
  assert.equal(dosha(made(0, {}, { lon: { moon: 242 } }), "gandanta").level, "mild");
  assert.equal(dosha(made(0, {}, { lon: { moon: 90.5 } }), "gandanta").level, "none", "Mithuna and Karka have no such joint");
  assert.deepEqual(dosha(made(0, {}, { lon: { lagna: 358, moon: 45 } }), "gandanta").reasons, ["lagna-gandanta"]);
  const alone = { sun: 8, moon: 4, mars: 8, mercury: 8, venus: 8, saturn: 8 };
  assert.equal(dosha(made(0, { ...alone, jupiter: 9 }), "kemadruma").active, true);
  assert.deepEqual(dosha(made(0, { ...alone, jupiter: 8 }), "kemadruma").cancelled, ["jupiter-sees-moon"]);
});

test("a dosha that is cancelled is never active, and one that is absent has no reasons", () => {
  for (let i = 0; i < 300; i++) {
    const k = kundali({ ...addDays({ year: 1955, month: 2, day: 1 }, i * 83), hour: (i * 11) % 24, minute: 40 }, HYDERABAD, NOW);
    assert.deepEqual(k.doshas.map((d) => d.id), DOSHA_IDS);
    for (const d of k.doshas) {
      assert.ok(d.reasons.every((r) => DOSHA_REASONS.includes(r)) && d.cancelled.every((c) => DOSHA_CANCELS.includes(c)), JSON.stringify(d));
      assert.equal(d.level === "none", d.reasons.length === 0);
      if (d.level === "none") assert.ok(!d.active && d.cancelled.length === 0);
      if (d.id !== "manglik") assert.equal(d.active, d.reasons.length > 0 && d.cancelled.length === 0);
    }
  }
});

test("the stored rashi changes of Saturn are those of the sky", () => {
  const stays = shaniStays(), rashiAt = (ms) => Math.floor(siderealLongitude("saturn", new Date(ms)) / 30);
  assert.ok(stays.length > 360);
  for (const s of stays) {
    assert.equal(rashiAt(s.start + 3600e3), s.rashi, new Date(s.start).toISOString());
    assert.equal(rashiAt(s.end - 3600e3), s.rashi, new Date(s.end).toISOString());
  }
});

test("Saturn periods have the published dates", () => {
  const day = (d) => d.toISOString().slice(0, 10), now = new Date("2026-12-26T00:00:00Z");
  const sadeSati = (moon, birth = BIRTH) => shaniPeriods(moon, [12, 1, 2], birth, now);
  // Kumbha rashi: Saturn entered Makara on 24 January 2020 and leaves Meena for good in February 2028.
  const kumbha = sadeSati(10);
  assert.deepEqual([day(kumbha.running.start), day(kumbha.running.end)], ["2020-01-24", "2028-02-23"]);
  assert.equal(kumbha.running.stays.find((s) => s.start <= now && now < s.end).house, 2);
  // Makara rashi: over since 29 March 2025.
  const makara = sadeSati(9);
  assert.equal(makara.running, null);
  assert.equal(day(makara.past.at(-1).end), "2025-03-29");
  assert.ok(makara.next.start > now);
  // Ashtama Shani of Simha rashi runs since Saturn entered Meena.
  const simha = shaniPeriods(4, [8], BIRTH, now);
  assert.equal(day(simha.running.start), "2025-03-29");
  // A period that began before birth keeps its real start, and one that ended before birth is left out.
  const early = shaniPeriods(3, [12, 1, 2], new Date("1947-08-14T18:30:00Z"), now).past[0];
  assert.deepEqual([day(early.start), day(early.end)], ["1943-08-05", "1950-09-20"]);
  // Everyone meets Sade Sati every 29 and a half years. It lasts 6.4 to 9 years, as Saturn moves unevenly.
  for (let moon = 0; moon < 12; moon++) {
    const { past, running, next } = shaniPeriods(moon, [12, 1, 2], new Date("1910-01-01T00:00:00Z"), now), all = [...past, running, next].filter(Boolean);
    all.forEach((p, i) => {
      const years = (p.end - p.start) / 31557600e3;
      assert.ok(years > 6.3 && years < 9, `${moon}: ${years}`);
      if (i) assert.ok(Math.abs((p.start - all[i - 1].start) / 31557600e3 - 29.5) < 0.5);
    });
  }
});

/* ---------- gems ---------- */

test("gems by lagna: life, benefic and lucky stone", () => {
  const lists = [
    "coral ruby yellow-sapphire", "diamond emerald blue-sapphire", "emerald diamond blue-sapphire", "pearl coral yellow-sapphire", "ruby yellow-sapphire coral", "emerald blue-sapphire diamond",
    "diamond blue-sapphire emerald", "coral yellow-sapphire pearl", "yellow-sapphire coral ruby", "blue-sapphire diamond emerald", "blue-sapphire emerald diamond", "yellow-sapphire pearl coral",
  ];
  lists.forEach((list, lagna) => {
    const { stones, avoid } = gemsFor(lagna);
    assert.equal(stones.map((s) => s.gem).join(" "), list);
    assert.ok(avoid.length > 0 && avoid.every((a) => !list.split(" ").includes(a.gem)));
  });
  assert.deepEqual(gemsFor(0).avoid, [{ graha: "mercury", gem: "emerald" }]);
});

/* ---------- words ---------- */

const words = (lang) => new URL(`../../src/content/${lang}/kundali.json`, import.meta.url);
const read = (lang) => JSON.parse(readFileSync(words(lang), "utf8"));
const LANGS = ["en", "te", "hi"].filter((lang) => existsSync(words(lang)));
const shape = (v, path = "") =>
  typeof v === "string" ? [path] : Array.isArray(v) ? v.flatMap((x, i) => shape(x, `${path}[${i}]`)) : Object.entries(v).flatMap(([key, x]) => shape(x, `${path}.${key}`));

test("the words cover every id of the chart, in the same shape in every language", () => {
  const first = shape(read("en"));
  for (const lang of LANGS) {
    const w = read(lang), has = (part, ids, keys) => {
      assert.deepEqual(Object.keys(w[part]).sort(), [...ids].sort(), `${lang} ${part}`);
      if (keys) for (const id of ids) assert.deepEqual(Object.keys(w[part][id]), keys, `${lang} ${part}.${id}`);
    };
    assert.deepEqual(shape(w), first, lang);
    for (const [path, text] of shape(w).map((p) => [p, p.split(/[.[\]]+/).filter(Boolean).reduce((v, key) => v[key], w)])) assert.ok(text.trim() === text && text.length > 0, `${lang} ${path}`);
    has("levels", ["none", "mild", "moderate", "strong"]);
    has("grahas", GRAHAS, ["short"]);
    has("dignities", ["exalted", "moolatrikona", "own", "friend", "neutral", "enemy", "debilitated"], ["name", "text"]);
    has("dashas", GRAHAS);
    has("yogaGroups", ["raja", "dhana", "moon", "sun", "mahapurusha", "other"]);
    has("yogas", YOGA_IDS, ["name", "meaning"]);
    has("doshas", DOSHA_IDS, ["name", "meaning", "tradition"]);
    has("doshaReasons", DOSHA_REASONS);
    has("doshaCancels", DOSHA_CANCELS);
    has("shani", ["12", "1", "2", "4", "7", "8", "10"], ["name", "text"]);
    assert.deepEqual(Object.keys(w.kaalSarp.kinds), KAAL_SARP_KINDS);
    has("gems", Object.values(GEMS).map((g) => g.gem), ["name", "note"]);
    has("gemRoles", ["life", "benefic", "lucky", "avoid", "askFirst"], ["name", "note"]);
    has("metals", [...new Set(Object.values(GEMS).map((g) => g.metal))]);
    has("fingers", [...new Set(Object.values(GEMS).map((g) => g.finger))]);
    has("vargas", VARGAS.map((n) => `d${n}`), ["name", "about"]);
    assert.deepEqual([w.houses.length, w.lagna.length, w.moonSigns.length, w.letters.length], [12, 12, 12, 108]);
    for (const ref of ["lagna", "moon", "venus"]) assert.ok(w.doshaReasons[`mars-from-${ref}`].includes("{n}"));
    assert.ok(!/[\u2014\u2013!]/.test(JSON.stringify(w)), `${lang}: no long dashes or exclamation marks`);
  }
});

/* ---------- speed ---------- */

test("a chart takes well under 150 ms", () => {
  kundali(birthOf([1980, 1, 1, 1, 1]), HYDERABAD, NOW);
  const start = performance.now();
  for (let i = 0; i < 20; i++) kundali(birthOf([1981 + i, 5, 9, 14, 20]), HYDERABAD, NOW);
  assert.ok((performance.now() - start) / 20 < 150);
});
