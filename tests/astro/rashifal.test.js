import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { addDays, siderealLongitude } from "../../src/scripts/astro/core.js";
import { panchangam } from "../../src/scripts/astro/panchangam.js";
import { LINES, SLOW, dailyRashifal, textOf } from "../../src/scripts/astro/rashifal.js";
import { RASHI_LORDS, countFrom } from "../../src/scripts/astro/yogas.js";

const HYDERABAD = { name: "Hyderabad", lat: 17.385, lon: 78.4867, tz: "Asia/Kolkata" };
const LONDON = { name: "London", lat: 51.5074, lon: -0.1278, tz: "Europe/London" };
const SYDNEY = { name: "Sydney", lat: -33.8688, lon: 151.2093, tz: "Australia/Sydney" };
const FIRST = { year: 2026, month: 12, day: 26 };
const RASHIS = Array.from({ length: 12 }, (_, i) => i);
const words = (lang) => new URL(`../../src/content/${lang}/kundali.json`, import.meta.url);
const read = (lang) => JSON.parse(readFileSync(words(lang), "utf8"));

test("the same rashi, day and place always read the same", () => {
  for (const rashi of RASHIS) {
    const a = dailyRashifal(rashi, FIRST, HYDERABAD, { nakshatra: 5 }), b = dailyRashifal(rashi, FIRST, HYDERABAD, { nakshatra: 5 });
    assert.deepEqual(a, b);
  }
  // A Date means the day it is at that place: this one is already the 27th in Hyderabad and still the 26th in London.
  const late = new Date("2026-12-26T20:00:00Z");
  assert.deepEqual(dailyRashifal(3, late, HYDERABAD), dailyRashifal(3, { year: 2026, month: 12, day: 27 }, HYDERABAD));
  assert.deepEqual(dailyRashifal(3, late, LONDON), dailyRashifal(3, FIRST, LONDON));
});

test("houses are counted from the rashi, with the Moon at mid-day", () => {
  for (let i = 0; i < 30; i++) {
    const ymd = addDays(FIRST, i * 11), sky = panchangam(ymd, HYDERABAD), noon = (sky.sunrise.getTime() + sky.sunset.getTime()) / 2;
    const r = dailyRashifal(i % 12, ymd, HYDERABAD);
    assert.equal(r.at.getTime(), Math.floor(noon));
    for (const [graha, t] of Object.entries(r.transits)) {
      assert.equal(t.rashi, Math.floor(siderealLongitude(graha, r.at) / 30), graha);
      assert.equal(t.house, countFrom(i % 12, t.rashi));
    }
    assert.equal(r.moon.house, r.transits.moon.house);
    const change = sky.moonRashi[1] && sky.moonRashi[0].end;
    assert.equal(r.moon.change?.at.getTime(), change?.getTime());
  }
});

test("good and hard houses of the passing grahas, as Phaladeepika counts them", () => {
  const welcome = { sun: [3, 6, 10, 11], moon: [1, 3, 6, 7, 10, 11], mars: [3, 6, 11], jupiter: [2, 5, 7, 9, 11], saturn: [3, 6, 11] }, seen = {};
  for (let i = 0; i < 1500; i++) {
    const r = dailyRashifal(i % 12, addDays(FIRST, i * 7), HYDERABAD);
    for (const [graha, houses] of Object.entries(welcome)) {
      const t = r.transits[graha];
      assert.equal(t.state === "good", houses.includes(t.house), `${graha} ${t.house}`);
      (seen[graha] ??= new Set()).add(t.house);
    }
    assert.equal(r.moon.state === "hard", [4, 8, 12].includes(r.moon.house));
  }
  for (const graha of ["sun", "moon", "mars"]) assert.equal(seen[graha].size, 12);
});

test("the rating is 1 to 5, and its reasons are named", () => {
  const w = read("en").rashifal, count = Array(6).fill(0);
  for (let i = 0; i < 365; i++) for (const rashi of RASHIS) {
    const r = dailyRashifal(rashi, addDays(FIRST, i), HYDERABAD, i % 2 ? { nakshatra: (rashi * 9) >> 2 } : {});
    count[r.rating]++;
    assert.equal(r.reasons.length, i % 2 ? 3 : 2);
    for (const reason of r.reasons) assert.equal(typeof w.reasons[reason], "string", reason);
    assert.equal(r.tara === null, !(i % 2));
  }
  assert.equal(count[0], 0);
  assert.ok(count.slice(1).every((n) => n > 50), `spread ${count}`);
  // Most days are ordinary ones; very low and very high are rare.
  assert.ok(count[2] + count[3] + count[4] > 3 * (count[1] + count[5]), `spread ${count}`);
});

test("a birth nakshatra adds tarabalam", () => {
  const plain = dailyRashifal(0, FIRST, HYDERABAD);
  const taras = Array.from({ length: 27 }, (_, n) => dailyRashifal(0, FIRST, HYDERABAD, { nakshatra: n }).tara);
  assert.equal(taras[plain.moon.nakshatra].id, "janma");
  assert.equal(new Set(taras.map((t) => t.id)).size, 9);
  for (const t of taras) assert.equal(t.state, { janma: "mixed", vipat: "hard", pratyak: "hard", naidhana: "hard" }[t.id] ?? "good");
});

test("every line has words in every language, and a week does not repeat itself", () => {
  for (const lang of ["en", "te", "hi"]) {
    if (!existsSync(words(lang))) continue;
    const w = read(lang).rashifal;
    assert.equal(w.overall.length, 12);
    for (const house of w.overall) assert.equal(house.length, LINES.overall);
    for (const area of ["work", "money", "home", "health"]) for (const mood of ["good", "steady", "careful"]) assert.equal(w[area][mood].length, LINES.area);
    for (const graha of SLOW) assert.equal(w.transits[graha].length, 12);
    const all = [...w.overall, ...["work", "money", "home", "health"].flatMap((a) => Object.values(w[a])), ...Object.values(w.transits)].flat();
    assert.equal(new Set(all).size, all.length, `${lang}: no line is there twice`);

    for (const rashi of RASHIS) {
      let week = [];
      for (let i = 0; i < 120; i++) {
        const r = dailyRashifal(rashi, addDays(FIRST, i), HYDERABAD), texts = Object.entries(r.texts).map(([part, id]) => [part, textOf(w, id)]);
        assert.deepEqual(texts.map(([part]) => part), ["overall", "slow", "work", "money", "home", "health"]);
        for (const [, text] of texts) assert.equal(typeof text, "string");
        week.push(...texts.map(([, text]) => text));
        if (week.length > 42) week = week.slice(-42);
        // The background line comes back after five days, as there are five slow grahas. Everything else stays new for a week.
        const daily = week.filter((_, j) => j % 6 !== 1);
        assert.equal(new Set(daily).size, daily.length, `${lang}, rashi ${rashi}, day ${i}`);
        assert.ok(w.colours[r.colour]);
      }
    }
    // On one day the twelve rashis do not all say the same.
    const today = RASHIS.map((rashi) => Object.values(dailyRashifal(rashi, FIRST, HYDERABAD).texts).join(" "));
    assert.equal(new Set(today).size, 12);
  }
});

test("the good hour keeps clear of the times to avoid", () => {
  for (const place of [HYDERABAD, LONDON, SYDNEY]) for (let i = 0; i < 60; i++) {
    const ymd = addDays(FIRST, i * 6), sky = panchangam(ymd, place), bad = [sky.rahuKalam, sky.yamagandam, ...sky.durmuhurtham];
    for (const rashi of [i % 12, (i + 5) % 12]) {
      const { window } = dailyRashifal(rashi, ymd, place);
      assert.ok(window, `${place.name} ${JSON.stringify(ymd)} rashi ${rashi}`);
      assert.ok(window.start >= sky.sunrise && window.end <= sky.sunset);
      const minutes = (window.end - window.start) / 6e4, hora = (sky.sunset - sky.sunrise) / 12 / 6e4;
      assert.ok(minutes >= 0.6 * hora - 0.01 && minutes <= hora + 0.01);
      for (const b of bad) assert.ok(window.end <= b.start || window.start >= b.end);
    }
  }
});

test("colour and number belong to the lord of the Moon's rashi, unless he is an enemy of the reader's own lord", () => {
  const numbers = { sun: 1, moon: 2, jupiter: 3, mercury: 5, venus: 6, saturn: 8, mars: 9 };
  for (let i = 0; i < 60; i++) {
    const r = dailyRashifal(i % 12, addDays(FIRST, i), HYDERABAD);
    assert.ok([RASHI_LORDS[r.moon.rashi], RASHI_LORDS[i % 12]].includes(r.colour));
    assert.equal(r.number, numbers[r.colour]);
  }
});

test("where the Sun does not rise there is a reading, but no good hour", () => {
  const r = dailyRashifal(2, { year: 2027, month: 6, day: 20 }, { name: "Tromso", lat: 69.65, lon: 18.96, tz: "Europe/Oslo" });
  assert.equal(r.window, null);
  assert.ok(r.rating >= 1 && r.texts.overall.startsWith("overall."));
});

test("a reading takes well under 15 ms", () => {
  dailyRashifal(0, FIRST, HYDERABAD);
  const start = performance.now();
  for (let i = 0; i < 60; i++) dailyRashifal(i % 12, addDays(FIRST, i), HYDERABAD);
  assert.ok((performance.now() - start) / 60 < 15);
});
