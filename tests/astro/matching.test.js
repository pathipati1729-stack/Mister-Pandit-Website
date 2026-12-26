import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { kundali } from "../../src/scripts/astro/kundali.js";
import {
  GANAS, GANA_POINTS, KUTA_IDS, NADIS, TARAS, VARNAS, VASHYAS, VASHYA_POINTS, YONIS, YONI_POINTS,
  ashtakoota, compareCharts, janmaDetails, maitriPoints, manglikPair, matchKundali, rashiRelation, taraFrom,
} from "../../src/scripts/astro/matching.js";
import { GRAHAS } from "../../src/scripts/astro/core.js";
import { countFrom } from "../../src/scripts/astro/yogas.js";

const STARS = [
  "ashwini", "bharani", "krittika", "rohini", "mrigashira", "ardra", "punarvasu", "pushya", "ashlesha", "magha", "purva-phalguni", "uttara-phalguni", "hasta", "chitra",
  "swati", "vishakha", "anuradha", "jyeshtha", "mula", "purva-ashadha", "uttara-ashadha", "shravana", "dhanishta", "shatabhisha", "purva-bhadrapada", "uttara-bhadrapada", "revati",
];
/** The Moon in the middle of a pada, written "chitra 3". */
const moon = (text) => { const [star, pada] = text.split(" "); return janmaDetails(((STARS.indexOf(star) * 4 + Number(pada) - 0.5) * 360) / 108); };
const pair = (bride, groom) => { const r = ashtakoota(moon(bride), moon(groom)); return { ...r, points: r.kutas.map((k) => k.score), of: Object.fromEntries(r.kutas.map((k) => [k.id, k])) }; };
const everyMoon = Array.from({ length: 144 }, (_, i) => janmaDetails(i * 2.5 + 1.25));

/* ---------- tables ---------- */

test("tables have the right size and read the same from both sides", () => {
  assert.deepEqual([VASHYA_POINTS.length, YONI_POINTS.length, GANA_POINTS.length], [5, 14, 3]);
  VASHYA_POINTS.forEach((row, i) => { assert.equal(row.length, 5); row.forEach((x, j) => assert.equal(x, VASHYA_POINTS[j][i])); assert.equal(row[i], 2); });
  YONI_POINTS.forEach((row, i) => { assert.equal(row.length, 14); row.forEach((x, j) => { assert.equal(x, YONI_POINTS[j][i]); assert.equal(x === 4, i === j); }); });
  // The seven pairs of sworn enemies.
  const enemies = YONI_POINTS.flatMap((row, i) => row.flatMap((x, j) => (x === 0 && i < j ? [`${YONIS[i]} ${YONIS[j]}`] : [])));
  assert.deepEqual(enemies.sort(), ["buffalo horse", "cat rat", "cow tiger", "dog deer", "elephant lion", "serpent mongoose", "sheep monkey"].map((x) => (x === "buffalo horse" ? "horse buffalo" : x)).sort());
});

test("graha maitri: the published seven by seven table", () => {
  const order = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"], table = [
    [5, 5, 5, 4, 5, 0, 0], [5, 5, 4, 1, 4, 0.5, 0.5], [5, 4, 5, 0.5, 5, 3, 0.5], [4, 1, 0.5, 5, 0.5, 5, 4], [5, 4, 5, 0.5, 5, 0.5, 3], [0, 0.5, 3, 5, 0.5, 5, 5], [0, 0.5, 0.5, 4, 3, 5, 5],
  ];
  order.forEach((a, i) => order.forEach((b, j) => assert.equal(maitriPoints(a, b), table[i][j], `${a} ${b}`)));
});

test("gana, nadi and yoni of the 27 nakshatras", () => {
  const by = (key, value) => STARS.filter((s) => moon(`${s} 1`)[key] === value).join(" ");
  assert.equal(by("gana", "deva"), "ashwini mrigashira punarvasu pushya hasta swati anuradha shravana revati");
  assert.equal(by("gana", "manushya"), "bharani rohini ardra purva-phalguni uttara-phalguni purva-ashadha uttara-ashadha purva-bhadrapada uttara-bhadrapada");
  assert.equal(by("gana", "rakshasa"), "krittika ashlesha magha chitra vishakha jyeshtha mula dhanishta shatabhisha");
  assert.equal(by("nadi", "adi"), "ashwini ardra punarvasu uttara-phalguni hasta jyeshtha mula shatabhisha purva-bhadrapada");
  assert.equal(by("nadi", "madhya"), "bharani mrigashira pushya purva-phalguni chitra anuradha purva-ashadha dhanishta uttara-bhadrapada");
  assert.equal(by("nadi", "antya"), "krittika rohini ashlesha magha swati vishakha uttara-ashadha shravana revati");
  const yonis = {
    horse: "ashwini shatabhisha", elephant: "bharani revati", sheep: "krittika pushya", serpent: "rohini mrigashira", dog: "ardra mula", cat: "punarvasu ashlesha", rat: "magha purva-phalguni",
    cow: "uttara-phalguni uttara-bhadrapada", buffalo: "hasta swati", tiger: "chitra vishakha", deer: "anuradha jyeshtha", monkey: "purva-ashadha shravana", mongoose: "uttara-ashadha", lion: "dhanishta purva-bhadrapada",
  };
  for (const [yoni, stars] of Object.entries(yonis)) {
    assert.equal(by("yoni", yoni), stars);
    // One of each pair of stars is the male and one the female.
    if (yoni !== "mongoose") assert.deepEqual(stars.split(" ").map((s) => moon(`${s} 1`).yoniMale).sort(), [false, true], yoni);
  }
});

test("varna and vashya of the rashis, with the two rashis that are split at 15 degrees", () => {
  const varna = (r) => janmaDetails(r * 30 + 5).varna, vashya = (r, degree) => janmaDetails(r * 30 + degree).vashya;
  assert.deepEqual([3, 7, 11].map(varna), Array(3).fill("brahmin"));
  assert.deepEqual([0, 4, 8].map(varna), Array(3).fill("kshatriya"));
  assert.deepEqual([1, 5, 9].map(varna), Array(3).fill("vaishya"));
  assert.deepEqual([2, 6, 10].map(varna), Array(3).fill("shudra"));
  assert.deepEqual([vashya(8, 14.9), vashya(8, 15.1), vashya(9, 14.9), vashya(9, 15.1)], ["manava", "chatushpada", "chatushpada", "jalachara"]);
  assert.deepEqual([vashya(4, 1), vashya(7, 1), vashya(3, 1), vashya(0, 1), vashya(5, 1)], ["vanachara", "keeta", "jalachara", "chatushpada", "manava"]);
});

/* ---------- worked examples ---------- */

test("worked examples from books and websites, kuta by kuta", () => {
  // Groom Chitra 3rd pada (Tula), bride Shatabhisha 3rd pada (Kumbha), worked out in a Sanskrit textbook as
  // 1, 1/2, 3, 1, 5, 6, 0, 8. It takes Kumbha as a water rashi. Most tables, and we, call it human: 2 for vashya.
  assert.deepEqual(pair("shatabhisha 3", "chitra 3").points, [1, 2, 3, 1, 5, 6, 0, 8]);
  // Bride Shravana in the second half of Makara, groom Chitra in Kanya: 1, 1/2, 3, 1, 4, 0, 0, 8 on a public page.
  // Its gana table is turned round: for a rakshasa groom and a deva bride we give 1.
  assert.deepEqual(pair("shravana 3", "chitra 2").points, [1, 0.5, 3, 1, 4, 1, 0, 8]);

  // Bride, groom and the points a widely used panchangam website gives. Together they use every value a kuta can take.
  const published = [
    ["anuradha 1", "ardra 3", [0, 1, 1.5, 0, 0.5, 5, 0, 8]],
    ["ardra 2", "revati 3", [1, 0.5, 1.5, 2, 0.5, 6, 7, 8]],
    ["magha 4", "mula 4", [1, 0, 3, 1, 5, 6, 0, 8]],
    ["shatabhisha 2", "ashwini 2", [1, 1, 1.5, 4, 0.5, 0, 7, 0]],
    ["swati 2", "ashwini 2", [1, 1, 1.5, 0, 3, 6, 7, 8]],
    ["uttara-ashadha 2", "ashwini 2", [1, 2, 1.5, 2, 0.5, 6, 7, 8]],
    ["swati 2", "krittika 2", [1, 1, 1.5, 3, 5, 1, 0, 0]],
    ["purva-phalguni 2", "rohini 2", [0, 0, 1.5, 1, 0, 6, 7, 8]],
    ["shatabhisha 2", "ardra 2", [1, 2, 3, 2, 4, 0, 0, 0]],
    ["pushya 2", "uttara-phalguni 2", [0, 0.5, 1.5, 3, 1, 5, 7, 8]],
  ];
  for (const [bride, groom, points] of published) {
    const r = pair(bride, groom);
    assert.deepEqual(r.points, points, `${bride} with ${groom}`);
    assert.equal(r.total, points.reduce((a, b) => a + b));
  }
});

test("totals of a published chart of nakshatra pairs", () => {
  // The chart gives one number for a pair of nakshatras, the lowest of all their padas and of both directions.
  const lowest = (a, padasA, b, padasB) => Math.min(...padasA.flatMap((p) => padasB.flatMap((q) => [pair(`${a} ${p}`, `${b} ${q}`).total, pair(`${b} ${q}`, `${a} ${p}`).total])));
  const all = [1, 2, 3, 4];
  const chart = [
    ["ashwini", all, "bharani", all, 33], ["krittika", [1], "rohini", all, 10], ["rohini", all, "mrigashira", [1, 2], 35], ["punarvasu", [4], "pushya", all, 34], ["magha", all, "uttara-ashadha", [2, 3, 4], 2.5],
    ["purva-phalguni", all, "uttara-phalguni", [1], 34], ["chitra", [3, 4], "vishakha", [1, 2, 3], 34.5], ["jyeshtha", all, "anuradha", all, 30], ["purva-ashadha", all, "uttara-ashadha", [1], 35], ["uttara-bhadrapada", all, "revati", all, 33],
  ];
  for (const [a, padasA, b, padasB, total] of chart) assert.equal(lowest(a, padasA, b, padasB), total, `${a} with ${b}`);
});

test("tara counts from one nakshatra to the other, and the third, fifth and seventh are not good", () => {
  assert.equal(TARAS.length, 9);
  assert.deepEqual([0, 1, 2, 4, 6, 8, 9, 26].map((n) => TARAS[taraFrom(0, n)]), ["janma", "sampat", "vipat", "pratyak", "naidhana", "parama-mitra", "janma", "parama-mitra"]);
  assert.equal(TARAS[taraFrom(26, 0)], "sampat");
  for (let i = 0; i < 27; i++) for (let j = 0; j < 27; j++) {
    const k = pair(`${STARS[i]} 1`, `${STARS[j]} 1`).of.tara, good = (n) => !["vipat", "pratyak", "naidhana"].includes(TARAS[n]);
    assert.equal(k.score, (good(taraFrom(i, j)) ? 1.5 : 0) + (good(taraFrom(j, i)) ? 1.5 : 0));
  }
});

/* ---------- the whole table ---------- */

test("every couple: points within the limits", () => {
  const max = { varna: 1, vashya: 2, tara: 3, yoni: 4, maitri: 5, gana: 6, bhakoot: 7, nadi: 8 };
  assert.equal(Object.values(max).reduce((a, b) => a + b), 36);
  let lowest = 36;
  const full = new Set();
  for (const bride of everyMoon) for (const groom of everyMoon) {
    const r = ashtakoota(bride, groom);
    assert.deepEqual(r.kutas.map((k) => k.id), KUTA_IDS);
    for (const k of r.kutas) assert.ok(k.max === max[k.id] && k.score >= 0 && k.score <= k.max);
    assert.equal(r.kutas.reduce((a, k) => a + k.score, 0), r.total);
    // Only varna and gana ask who is the bride and who is the groom.
    const other = ashtakoota(groom, bride);
    for (const i of [1, 2, 3, 4, 6, 7]) assert.equal(r.kutas[i].score, other.kutas[i].score, r.kutas[i].id);
    if (r.total === 36) full.add(`${STARS[bride.nakshatra]} ${bride.rashi}, ${STARS[groom.nakshatra]} ${groom.rashi}`);
    lowest = Math.min(lowest, r.total);
  }
  // Only one couple gets all 36: a bride of Rohini and a groom of Mrigashira, both in Vrishabha.
  assert.deepEqual([...full], ["rohini 1, mrigashira 1"]);
  assert.ok(lowest < 5, `lowest ${lowest}`);
});

test("two people of the same nakshatra and rashi get everything but Nadi: 28", () => {
  for (let i = 0; i < 108; i++) {
    const d = janmaDetails(((i + 0.5) * 360) / 108), r = ashtakoota(d, d);
    assert.deepEqual([r.total, r.kutas[7].score], [28, 0], `pada ${i}`);
    assert.ok(!r.kutas[7].exceptions.includes("same-star-different-pada"));
  }
});

test("bhakoot is 0 only for rashis 2 and 12, 5 and 9, or 6 and 8 apart", () => {
  for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) {
    const r = ashtakoota(janmaDetails(a * 30 + 1), janmaDetails(b * 30 + 1)), n = countFrom(a, b);
    assert.equal(r.kutas[6].score, [2, 12, 5, 9, 6, 8].includes(n) ? 0 : 7, `${a} ${b}`);
  }
});

test("usual exceptions are named, but the points stay as they are", () => {
  // Mesha and Vrischika are 6 and 8 apart, but Mars owns both. With the same nadi the old books do not allow this.
  const bhakoot = (a, b) => { const k = pair(a, b).of.bhakoot; assert.equal(k.score, 0); return k.exceptions; };
  assert.ok(bhakoot("ashwini 1", "anuradha 1").includes("same-lord"));
  assert.deepEqual(bhakoot("bharani 1", "anuradha 1"), []);
  // Mithuna and Tula are 5 and 9 apart. Mercury and Venus are friends.
  assert.ok(bhakoot("punarvasu 1", "swati 1").includes("lords-friends"));
  // One nakshatra in two rashis, two nakshatras in one rashi, two padas of one nakshatra.
  const nadi = (a, b) => { const k = pair(a, b).of.nadi; assert.equal(k.score, 0); return k.exceptions; };
  assert.ok(nadi("krittika 1", "krittika 2").includes("same-star-different-rashi"));
  assert.ok(nadi("krittika 2", "rohini 1").includes("same-rashi-different-star"));
  assert.ok(nadi("rohini 1", "rohini 2").includes("same-star-different-pada"));
  assert.deepEqual(nadi("ashwini 1", "jyeshtha 1"), []);
  // An exception is only named where points are missing.
  for (const a of everyMoon) for (const b of [everyMoon[7], everyMoon[80], everyMoon[133]]) for (const k of ashtakoota(a, b).kutas) if (k.score === k.max) assert.deepEqual(k.exceptions, [], k.id);
});

/* ---------- two charts ---------- */

const PLACE = { name: "Hyderabad", lat: 17.385, lon: 78.4867, tz: "Asia/Kolkata" }, NOW = new Date("2026-12-26T06:30:00Z");
const chart = (year, month, day, hour, minute) => kundali({ year, month, day, hour, minute }, PLACE, NOW);
const a = chart(1994, 5, 17, 6, 42), b = chart(1991, 11, 3, 19, 5);

test("the score decides the band", () => {
  const moonAt = (lon) => ({ grahas: { moon: { lon } }, doshas: [{ id: "manglik", level: "none" }] }), bands = new Set();
  for (let x = 0; x < 144; x += 5) for (let y = 0; y < 144; y++) {
    const m = matchKundali(moonAt(x * 2.5 + 1.25), moonAt(y * 2.5 + 1.25));
    assert.equal(m.band, m.total < 18 ? "below-18" : m.total < 25 ? "18-24" : m.total < 33 ? "25-32" : "33-36");
    bands.add(m.band);
  }
  assert.equal(bands.size, 4);
});

test("matchKundali uses the Moon of both charts and reads Mars the same from both sides", () => {
  const m = matchKundali(a, b);
  assert.equal(m.max, 36);
  assert.equal(m.total, ashtakoota(janmaDetails(a.grahas.moon.lon), janmaDetails(b.grahas.moon.lon)).total);
  assert.deepEqual(Object.keys(m.manglik), ["bride", "groom", "balanced", "state"]);
  const levels = ["none", "mild", "moderate", "strong"];
  for (const x of levels) for (const y of levels) {
    const p = manglikPair(x, y), q = manglikPair(y, x);
    assert.deepEqual([p.state, p.balanced], [q.state, q.balanced], "both directions read the same");
    assert.equal(p.balanced, p.state !== "one");
  }
  assert.deepEqual(["none", "mild", "strong"].map((x) => manglikPair(x, "none").state), ["neither", "light", "one"]);
  assert.equal(manglikPair("strong", "moderate").state, "both");
});

test("compareCharts: placements, houses in the other chart and running dashas", () => {
  const c = compareCharts(a, b);
  assert.deepEqual(c.placements.map((p) => p.id), ["lagna", "sun", "moon", "venus", "mars"]);
  for (const p of c.placements) assert.equal(p.relation, rashiRelation(p.a, p.b));
  for (const id of GRAHAS) {
    assert.equal(c.overlays.aInB[id], countFrom(b.lagna.rashi, a.grahas[id].rashi));
    assert.equal(c.overlays.bInA[id], countFrom(a.lagna.rashi, b.grahas[id].rashi));
  }
  assert.deepEqual([c.running.a, c.running.b], [a.running, b.running]);
  const same = compareCharts(a, a);
  assert.ok(same.placements.every((p) => p.relation === "same"));
  assert.equal(same.running.lords, "same");
});

test("the words cover every id of the matching", () => {
  for (const lang of ["en", "te", "hi"]) {
    const url = new URL(`../../src/content/${lang}/kundali.json`, import.meta.url);
    if (!existsSync(url)) continue;
    const w = JSON.parse(readFileSync(url, "utf8")), keys = (part) => Object.keys(w[part]).sort();
    assert.deepEqual(keys("kutas"), [...KUTA_IDS].sort());
    assert.deepEqual(keys("varnas"), [...VARNAS].sort());
    assert.deepEqual(keys("vashyas"), [...VASHYAS].sort());
    assert.deepEqual(keys("yonis"), [...YONIS].sort());
    assert.deepEqual(keys("ganas"), [...GANAS].sort());
    assert.deepEqual(keys("nadis"), [...NADIS].sort());
    assert.deepEqual(keys("bands"), ["18-24", "25-32", "33-36", "below-18"]);
    assert.deepEqual(keys("manglikPair"), ["both", "light", "neither", "one"]);
    const named = new Set();
    for (const x of everyMoon) for (const y of everyMoon) for (const k of ashtakoota(x, y).kutas) k.exceptions.forEach((e) => named.add(e));
    assert.deepEqual(keys("kutaExceptions"), [...named].sort());
    const relations = new Set(Array.from({ length: 12 }, (_, i) => rashiRelation(0, i)));
    assert.deepEqual(Object.keys(w.compare.relations).sort(), [...relations].sort());
  }
});
