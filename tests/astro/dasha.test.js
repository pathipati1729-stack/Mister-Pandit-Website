import { test } from "node:test";
import assert from "node:assert/strict";
import { DASHA_ORDER, DASHA_YEARS, DASHA_YEAR_DAYS, nakshatraLord, runningDasha, vimshottari } from "../../src/scripts/astro/dasha.js";
import { kundali } from "../../src/scripts/astro/kundali.js";

const DAY = 86400e3, BIRTH = new Date("1990-05-04T03:15:00Z"), NOW = new Date("2026-12-26T06:30:00Z");
const day = (date) => date.toISOString().slice(0, 10);
const chart = ([year, month, date, hour, minute], lat, lon, tz = "Asia/Kolkata") => kundali({ year, month, day: date, hour, minute }, { name: "", lat, lon, tz }, NOW);

test("nine lords share 120 years, in the order of the nakshatras", () => {
  assert.equal(Object.values(DASHA_YEARS).reduce((a, b) => a + b), 120);
  assert.equal(DASHA_YEAR_DAYS, 365.25);
  assert.deepEqual(DASHA_ORDER, ["ketu", "venus", "sun", "moon", "mars", "rahu", "jupiter", "saturn", "mercury"]);
  assert.deepEqual([0, 3, 7, 8, 9, 13, 26].map(nakshatraLord), ["ketu", "moon", "saturn", "mercury", "ketu", "mars", "mercury"]);
});

test("balance at birth, from textbook exercises", () => {
  const left = (lon) => { const b = vimshottari(lon, BIRTH).balance; return [b.lord, b.y, b.m, b.d]; };
  assert.deepEqual(left(90 + 14 + 27 / 60 + 15 / 3600), ["saturn", 3, 1, 25]);
  assert.deepEqual(left(48 + 40 / 60), ["moon", 3, 6, 0]);
  assert.ok(Math.abs(vimshottari(201.5, BIRTH).balance.years - 14.2) < 1e-9);
  assert.deepEqual(left(0), ["ketu", 7, 0, 0]);
  assert.deepEqual(left(360 - 1e-9), ["mercury", 0, 0, 0]);
});

test("dashas of long published example charts", () => {
  // India, 15 August 1947 at midnight, New Delhi: Saturn first.
  const india = chart([1947, 8, 15, 0, 0], 28.6139, 77.209);
  assert.deepEqual([india.dasha.balance.lord, india.dasha.balance.y, india.dasha.balance.m], ["saturn", 18, 0]);
  const starts = Object.fromEntries(india.dasha.mahas.map((m) => [m.lord, m.start.getTime()]));
  const printed = { mercury: "1965-09-10", ketu: "1982-09-10", venus: "1989-09-10", sun: "2009-09-10", moon: "2015-09-10", mars: "2025-09-10", rahu: "2032-09-10" };
  for (const [lord, date] of Object.entries(printed)) assert.ok(Math.abs(starts[lord] - Date.parse(date)) <= 2 * DAY, `${lord} ${new Date(starts[lord]).toISOString()}`);

  // Exercises of a well known textbook, with the balance it prints: years, months, days.
  const near = (k, lord, y, m, d) => {
    assert.equal(k.dasha.balance.lord, lord);
    assert.ok(Math.abs(k.dasha.balance.years * 360 - (y * 360 + m * 30 + d)) < 1, `${lord} ${JSON.stringify(k.dasha.balance)}`);
  };
  near(chart([1963, 8, 7, 21, 14], 21.45, 83.9667), "rahu", 0, 0, 13);
  near(chart([1972, 6, 1, 4, 16], 16.25, 81.2), "sun", 4, 8, 27);
  near(chart([1954, 11, 12, 7, 52], 12.5, 78.8333), "moon", 4, 7, 3);
  near(chart([2000, 4, 28, 5, 50], 42.5, -71.2, "America/New_York"), "mars", 2, 2, 29);
  // Another one prints the Mercury dasha as 29 May 1991 to 28 May 2008.
  const mercury = chart([1946, 10, 16, 12, 58], 20.5, 85.8333).dasha.mahas.find((m) => m.lord === "mercury");
  assert.deepEqual([day(mercury.start), day(mercury.end)], ["1991-05-29", "2008-05-28"]);
});

test("parts follow one another without a gap and add up", () => {
  for (const lon of [0, 3.21, 47.9, 133.3333, 200.01, 266.6, 359.99]) {
    const tree = vimshottari(lon, BIRTH), full = (p) => p.fullStart ?? p.start;
    assert.equal(tree.mahas.length, 9);
    assert.equal(tree.mahas[0].start.getTime(), BIRTH.getTime());
    // All nine together make 120 years from the moment the first one really began.
    assert.ok(Math.abs(tree.mahas[8].end - full(tree.mahas[0]) - 120 * DASHA_YEAR_DAYS * DAY) <= 2);
    const check = (list, parent) => {
      list.forEach((p, i) => { if (i) assert.ok(Math.abs(p.start - list[i - 1].end) <= 1); assert.ok(p.end > p.start); });
      assert.ok(Math.abs(list[0].start - parent.start) <= 1 && Math.abs(list.at(-1).end - parent.end) <= 1);
      if (!parent.fullStart) assert.ok(list.length === 9 && list[0].lord === parent.lord && Math.abs(list.reduce((a, p) => a + p.years, 0) - parent.years) < 1e-9);
    };
    for (const maha of tree.mahas) { check(maha.antars, maha); for (const antar of maha.antars) check(antar.pratyantars, antar); }
  }
});

test("an antar dasha is the share of its lord", () => {
  const venus = vimshottari(0, BIRTH).mahas[1];
  assert.equal(venus.lord, "venus");
  // Venus in Venus: 3 years 4 months. Sun in Venus: 1 year.
  assert.ok(Math.abs(venus.antars[0].years - 10 / 3) < 1e-9 && Math.abs(venus.antars[1].years - 1) < 1e-9);
  assert.ok(Math.abs(venus.antars[1].pratyantars[0].years - 0.05) < 1e-9);
});

test("pratyantar dashas are worked out only when they are asked for", () => {
  const antar = vimshottari(100, BIRTH).mahas[2].antars[3], property = Object.getOwnPropertyDescriptor(antar, "pratyantars");
  assert.equal(typeof property.get, "function");
  assert.equal(antar.pratyantars, antar.pratyantars, "and kept");
});

test("the running dasha", () => {
  const tree = vimshottari(100, BIRTH), first = tree.mahas[0], last = tree.mahas[8];
  assert.equal(runningDasha(tree, new Date(BIRTH - 1)), null);
  assert.equal(runningDasha(tree, last.end), null);
  assert.equal(runningDasha(tree, BIRTH).maha, first);
  assert.equal(runningDasha(tree, new Date(last.end - 1)).maha, last);
  // On the exact change the new one runs.
  assert.equal(runningDasha(tree, tree.mahas[1].start).maha, tree.mahas[1]);
  for (let t = BIRTH.getTime(); t < last.end.getTime(); t += 97.31 * DAY) {
    const { maha, antar, pratyantar } = runningDasha(tree, new Date(t));
    for (const p of [maha, antar, pratyantar]) assert.ok(p.start - 1 <= t && t < p.end.getTime());
    assert.ok(maha.antars.includes(antar) && antar.pratyantars.includes(pratyantar));
  }
});
