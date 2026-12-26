import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addDays, positions, siderealLongitude, utcToLocal } from "../../src/scripts/astro/core.js";
import { EVENTS, MAX_DAYS, findMuhurtham, findMuhurthamAsync } from "../../src/scripts/astro/muhurtham.js";
import { lunarMonthAt, panchangam } from "../../src/scripts/astro/panchangam.js";

const HYDERABAD = { name: "Hyderabad", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" };
const NEW_YORK = { name: "New York", lat: 40.713, lon: -74.006, tz: "America/New_York" };
const LONDON = { name: "London", lat: 51.507, lon: -0.128, tz: "Europe/London" };
const MINUTE = 60e3;
const ymdOf = (text) => { const [year, month, day] = text.split("-").map(Number); return { year, month, day }; };
const dateOf = ({ year, month, day }) => `${year}-${month}-${day}`;
const find = (event, from, to, more = {}) => findMuhurtham({ event, from: ymdOf(from), to: ymdOf(to), place: HYDERABAD, ...more });
const meets = (a, b) => a.start < b.end && b.start < a.end;
const words = (lang) => JSON.parse(readFileSync(new URL(`../../src/content/${lang}/panchang.json`, import.meta.url), "utf8"));

/* ---------- what every answer must keep to ---------- */

// Checked with the full panchangam and the positions of the planets, not with the tables inside the finder.
const NO_TITHIS = [4, 9, 14];
const NO_STARS = { marriage: [1, 2, 5, 6, 7, 8, 10, 15, 17, 19, 23, 24], gruhapravesam: [1, 2, 5, 8, 9, 10, 15, 17, 18, 19, 24], upanayanam: [1, 2, 9, 15, 17] };

test("no hour that is given touches a time to avoid, for any occasion at three places", () => {
  for (const [place, from, to] of [[HYDERABAD, "2026-12-26", "2027-6-24"], [NEW_YORK, "2027-1-10", "2027-4-30"], [LONDON, "2028-3-1", "2028-6-30"]]) {
    for (const event of EVENTS) for (const d of find(event, from, to, { place })) {
      const message = `${place.name} ${event} ${dateOf(d.ymd)}`, day = panchangam(d.ymd, place), eve = panchangam(addDays(d.ymd, -1), place), feast = d.reasons.includes("festival");
      assert.ok(["best", "good"].includes(d.grade) && d.windows.length, message);
      d.windows.forEach((w, i) => {
        assert.ok(w.end - w.start >= 48 * MINUTE && w.start % MINUTE === 0 && w.end % MINUTE === 0, message);
        assert.ok(i === 0 || w.start >= d.windows[i - 1].end, message);
        assert.equal(dateOf(utcToLocal(w.start, place.tz)), dateOf(d.ymd), message);
        for (const p of [eve, day]) {
          for (const bad of [p.rahuKalam, p.yamagandam, ...p.durmuhurtham, ...p.varjyam, ...p.karana.filter((k) => k.index === 6)]) assert.ok(!meets(w, bad), `${message} ${bad.start.toISOString()}`);
          if (feast) continue;
          for (const t of p.tithi.filter((x) => meets(w, x))) assert.ok(!NO_TITHIS.includes(t.number) && t.index !== 29, `${message} tithi ${t.index}`);
          for (const s of p.nakshatra.filter((x) => meets(w, x))) assert.ok(!(NO_STARS[event] ?? [1, 8]).includes(s.index), `${message} star ${s.index}`);
        }
        // The weekday of a Panchangam runs from sunrise to sunrise.
        if (!feast && event !== "puja") assert.notEqual(w.start < day.sunrise ? eve.weekday : day.weekday, 2, `${message} is a Tuesday`);
        const noon = (+day.sunrise + +day.sunset) / 2;
        if (event === "gruhapravesam") assert.ok(day.sunrise - w.start <= 96 * MINUTE && w.end <= day.sunset, message);
        else if (["upanayanam", "annaprasana"].includes(event)) assert.ok(w.start >= day.sunrise && w.end <= noon + 1, message);
        else if (event !== "marriage") assert.ok(w.start >= day.sunrise && w.end <= day.sunset, message);
      });
      assert.equal(d.reasons.includes("before-sunrise"), d.windows[0].start < day.sunrise, message);
      if (feast) continue;
      const touched = (list) => [...new Set(list.filter((x) => d.windows.some((w) => meets(w, x))).map((x) => x.index))];
      assert.deepEqual([d.nakshatras, d.tithis], [touched([...eve.nakshatra, ...day.nakshatra]), touched([...eve.tithi, ...day.tithi])], message);
      assert.equal(d.grade === "best", !d.reasons.some((r) => r.endsWith("-fair")), message);
    }
  }
});

test("weddings, new homes and the thread ceremony wait for the right season", () => {
  for (const event of ["marriage", "gruhapravesam", "upanayanam", "aksharabhyasam", "bhoomi-puja"]) for (const from of ["2026-1-1", "2026-6-20", "2026-12-10", "2028-5-1", "2029-1-1"]) {
    for (const d of findMuhurtham({ event, from: ymdOf(from), to: addDays(ymdOf(from), 170), place: HYDERABAD })) {
      if (d.reasons.includes("festival")) continue;
      for (const w of d.windows) {
        const middle = new Date((+w.start + +w.end) / 2), month = lunarMonthAt(+middle), sky = positions(middle), message = `${event} ${dateOf(d.ymd)}`;
        assert.ok(!month.adhika, `${message} adhika`);
        assert.ok(![3, 5, 9].includes(month.index), `${message} month ${month.index}`); // Ashadha, Bhadrapada, Pushya
        assert.ok(!sky.jupiter.combust && !sky.venus.combust, `${message} moudhyam`);
        const sun = Math.floor(siderealLongitude("sun", middle) / 30);
        if (["marriage", "gruhapravesam", "bhoomi-puja"].includes(event)) assert.notEqual(sun, 8, `${message} Sun in Dhanu`);
        if (["marriage", "bhoomi-puja"].includes(event)) assert.notEqual(sun, 11, `${message} Sun in Meena`);
      }
    }
  }
});

test("nothing new begins on the day the Sun enters a rashi", () => {
  // The same rashi at one sunrise and at the next, for every hour that is given. A day runs from sunrise to sunrise.
  for (const event of ["marriage", "gruhapravesam", "upanayanam", "business", "vehicle"]) for (const from of ["2026-1-20", "2027-1-20", "2027-8-10"]) {
    for (const d of findMuhurtham({ event, from: ymdOf(from), to: addDays(ymdOf(from), 170), place: HYDERABAD })) {
      if (d.reasons.includes("festival")) continue;
      const rashi = (date) => Math.floor(siderealLongitude("sun", panchangam(date, HYDERABAD).sunrise) / 30), rise = panchangam(d.ymd, HYDERABAD).sunrise;
      for (const w of d.windows) {
        if (w.start < rise) assert.equal(rashi(addDays(d.ymd, -1)), rashi(d.ymd), `${event} ${dateOf(d.ymd)} before sunrise`);
        if (w.end > rise) assert.equal(rashi(d.ymd), rashi(addDays(d.ymd, 1)), `${event} ${dateOf(d.ymd)}`);
      }
    }
  }
});

/* ---------- weddings and new homes, as Telugu Panchangams print them ---------- */

// The TTD Panchangam for 2026-27, as telugusampada.com follows it, has wedding days on the 6th tithi, on Purnima
// and in the nine nights of Ashvayuja, and new home days on Sundays and while the Sun is in Meena. Many families
// and older books leave these out, so they are given as a second choice.
test("what the printed Panchangams add is a second choice, never the first", () => {
  const all = (event) => ["2026-1-1", "2026-6-30", "2026-12-27", "2027-6-25"].flatMap((from) => findMuhurtham({ event, from: ymdOf(from), to: addDays(ymdOf(from), 178), place: HYDERABAD }));
  const middle = (d) => new Date((+d.windows[0].start + +d.windows[0].end) / 2);
  const nineNights = (d) => { const at = +middle(d), month = lunarMonthAt(at); return month.index === 6 && !month.adhika && at < month.start + 8.8 * 864e5; };
  const inMeena = (d) => Math.floor(siderealLongitude("sun", middle(d)) / 30) === 11;
  const sunday = (d) => d.windows.every((w) => w.start > panchangam(d.ymd, HYDERABAD).sunrise) && panchangam(d.ymd, HYDERABAD).weekday === 0;
  const second = (days, reason, name) => { assert.ok(days.length, name); for (const d of days) assert.ok(d.grade === "good" && d.reasons.includes(reason), `${name} ${dateOf(d.ymd)}`); };
  const weddings = all("marriage"), homes = all("gruhapravesam");
  for (const tithi of [5, 14, 20]) second(weddings.filter((d) => d.tithis.every((t) => t === tithi)), "tithi-fair", `wedding on tithi ${tithi}`);
  second(weddings.filter(nineNights), "month-fair", "wedding in the nine nights");
  assert.deepEqual(homes.filter(nineNights), []);
  second(homes.filter(sunday), "weekday-fair", "new home on a Sunday");
  second(homes.filter(inMeena), "month-fair", "new home while the Sun is in Meena");
  assert.ok(!weddings.some(inMeena));
  // The first choice is still the one of the older books.
  for (const d of [...weddings, ...homes].filter((x) => x.grade === "best")) assert.ok(d.tithis.every((t) => [2, 3, 5, 7, 10, 11, 13, 17, 18, 20].includes(t + 1)), dateOf(d.ymd));
});

/* ---------- what is printed ---------- */

test("moudhyam is where the newspapers and pandits put it", () => {
  const hidden = (graha, day) => positions(new Date(`${day}T06:30:00Z`))[graha].combust;
  // Deccan Chronicle, 12 February 2024: Shukra from 28 April to 11 July, Guru from 3 May to 2 June 2024.
  // onlinejyotish.com: Shukra from 26 November 2025 to 17 February 2026.
  for (const [graha, before, first, last, after] of [
    ["venus", "2024-04-26", "2024-04-29", "2024-07-10", "2024-07-13"], ["jupiter", "2024-05-01", "2024-05-04", "2024-06-01", "2024-06-04"], ["venus", "2025-11-24", "2025-11-27", "2026-02-16", "2026-02-19"],
  ]) assert.deepEqual([before, first, last, after].map((day) => hidden(graha, day)), [false, true, true, false], `${graha} ${first}`);
  for (const event of ["marriage", "gruhapravesam", "upanayanam"]) {
    assert.deepEqual(find(event, "2024-4-29", "2024-7-10"), [], event);
    assert.deepEqual(find(event, "2025-11-28", "2026-2-16"), [], event);
  }
  // Families differ about a new vehicle at such a time, so it is offered with a note.
  assert.ok(find("vehicle", "2024-5-1", "2024-6-30").every((d) => d.reasons.includes("festival") || (d.grade === "good" && d.reasons.includes("moudhyam-fair"))));
});

test("three festivals need no other muhurtham", () => {
  const feasts = (event, from, to) => find(event, from, to).filter((d) => d.reasons.includes("festival")).map((d) => dateOf(d.ymd));
  assert.deepEqual(feasts("aksharabhyasam", "2026-9-1", "2027-2-27"), ["2026-10-20", "2027-2-11"]); // Vijaya Dashami, Vasanta Panchami
  assert.deepEqual(feasts("business", "2027-4-1", "2027-9-27"), ["2027-4-7", "2027-5-9"]); // Ugadi, Akshaya Tritiya
  assert.deepEqual(feasts("vehicle", "2027-9-1", "2027-12-31"), ["2027-10-9"]);
  assert.deepEqual(feasts("marriage", "2027-1-1", "2027-6-29"), []);
});

test("a lunar eclipse closes its full moon only where it can be seen", () => {
  const moons = (day, place) => find("puja", dateOf(addDays(ymdOf(day), -2)), dateOf(addDays(ymdOf(day), 2)), { place }).flatMap((d) => d.tithis).filter((t) => t === 14 || t === 15);
  // 28 August 2026, 04:12 UTC: midnight in New York, morning in Hyderabad. 31 December 2028, 16:51 UTC: night in Hyderabad, noon in New York.
  assert.deepEqual([moons("2026-8-28", HYDERABAD), moons("2026-8-28", NEW_YORK)], [[14], []]);
  assert.deepEqual([moons("2028-12-31", HYDERABAD), moons("2028-12-31", NEW_YORK)], [[], [15]]);
  // The answer for a day does not depend on what was asked before it.
  const place = { ...HYDERABAD, lat: 17.2 }, day = ymdOf("2026-8-28"), alone = findMuhurtham({ event: "puja", from: day, to: day, place });
  assert.deepEqual(find("puja", "2026-8-1", "2026-9-30", { place }).filter((d) => dateOf(d.ymd) === "2026-8-28"), alone);
  assert.equal(utcToLocal(panchangam(day, place).sunrise, place.tz).day, 28);
});

/* ---------- birth star and rashi ---------- */

test("tarabalam and chandrabalam are counted from the birth star and rashi", () => {
  const plain = find("puja", "2027-1-1", "2027-6-29");
  assert.ok(plain.every((d) => d.tarabala === null && d.chandrabala === null && !d.reasons.some((r) => /bala/.test(r))));
  // Rohini lies in Vrishabha, so the rashi need not be given. Krittika is shared by two rashis.
  const rohini = find("puja", "2027-1-1", "2027-6-29", { birthNakshatra: 3 });
  assert.deepEqual(rohini, find("puja", "2027-1-1", "2027-6-29", { birthNakshatra: 3, birthRashi: 1 }));
  assert.ok(rohini.length > 20 && rohini.length < plain.length);
  for (const d of rohini) {
    const longest = d.windows.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a)), moon = siderealLongitude("moon", new Date((+longest.start + +longest.end) / 2)), tara = (star) => ((star - 3 + 27) % 9) + 1;
    assert.equal(d.tarabala.number, tara(Math.floor((moon * 27) / 360)), dateOf(d.ymd));
    assert.equal(d.chandrabala.number, ((Math.floor(moon / 30) - 1 + 12) % 12) + 1, dateOf(d.ymd));
    assert.equal(d.tarabala.good, d.tarabala.number !== 1, dateOf(d.ymd));
    assert.ok(d.chandrabala.number !== 8 && d.nakshatras.every((star) => ![3, 5, 7].includes(tara(star))), dateOf(d.ymd));
  }
  const krittika = find("puja", "2027-1-1", "2027-2-28", { birthNakshatra: 2 });
  assert.ok(krittika.length && krittika.every((d) => d.tarabala && d.chandrabala === null));
  assert.ok(find("puja", "2027-1-1", "2027-2-28", { birthRashi: 4 }).every((d) => d.tarabala === null && d.chandrabala.number !== 8));
});

/* ---------- the search itself ---------- */

test("dates come in order, and wrong questions are refused", () => {
  const list = find("travel", "2027-1-1", "2027-6-30"), at = (d) => Date.UTC(d.ymd.year, d.ymd.month - 1, d.ymd.day);
  list.slice(1).forEach((d, i) => assert.ok(at(d) > at(list[i])));
  assert.deepEqual(findMuhurtham({ event: "travel", from: list[0].ymd, to: list[0].ymd, place: HYDERABAD }), [list[0]]);
  assert.equal(MAX_DAYS, 180);
  assert.doesNotThrow(() => find("puja", "2027-1-1", "2027-6-30"));
  assert.throws(() => find("puja", "2027-1-1", "2027-7-1"), RangeError);
  assert.throws(() => find("puja", "2027-1-2", "2027-1-1"), RangeError);
  assert.throws(() => find("haircut", "2027-1-1", "2027-1-2"), RangeError);
});

test("the version for the page gives the same days, reports how far it is and lets the page breathe", async () => {
  const place = { ...HYDERABAD, lat: 16.31 }, options = { event: "marriage", from: ymdOf("2031-1-1"), to: ymdOf("2031-6-29"), place, birthNakshatra: 10, birthRashi: 4 }, parts = [];
  let ticks = 0;
  const timer = setInterval(() => ticks++, 1), list = await findMuhurthamAsync(options, (part) => parts.push(part));
  clearInterval(timer);
  assert.deepEqual(list, findMuhurtham(options));
  assert.ok(parts.every((x, i) => x > 0 && x <= 1 && (i === 0 || x >= parts[i - 1])) && parts.at(-1) === 1);
  assert.ok(ticks > 0 && parts.length > 2, `${ticks} ticks, ${parts.length} reports`);
  assert.deepEqual(await findMuhurthamAsync({ ...options, event: "travel" }), findMuhurtham({ ...options, event: "travel" }));
  await assert.rejects(findMuhurthamAsync({ ...options, event: "haircut" }), RangeError);
});

test("180 days take less than 1.5 seconds", () => {
  EVENTS.forEach((event, i) => {
    const start = performance.now();
    findMuhurtham({ event, from: ymdOf("2032-1-1"), to: ymdOf("2032-6-28"), place: { ...HYDERABAD, lat: 12 + i } });
    assert.ok(performance.now() - start < 1500, `${event} ${performance.now() - start} ms`);
  });
});

test("every reason has its words in the three languages, and no words are left over", () => {
  const used = new Set();
  for (const event of EVENTS) for (const [from, to] of [["2026-12-26", "2027-6-24"], ["2027-6-25", "2027-12-21"]]) for (const d of find(event, from, to, { birthNakshatra: 5, birthRashi: 2 })) {
    assert.equal(new Set(d.reasons).size, d.reasons.length);
    d.reasons.forEach((r) => used.add(r));
  }
  for (const lang of ["en", "te", "hi"]) assert.deepEqual(Object.keys(words(lang).reasons).sort(), [...used].sort(), lang);
});
