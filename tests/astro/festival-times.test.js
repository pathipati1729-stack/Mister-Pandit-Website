import { test } from "node:test";
import assert from "node:assert/strict";
import { festivals } from "../../src/scripts/astro/calendar.js";
import { addDays, localToUtc, utcToLocal } from "../../src/scripts/astro/core.js";
import { FESTIVALS_WITH_HOURS, festivalTimes } from "../../src/scripts/astro/festival-times.js";
import { ANGLE, angleAt } from "../../src/scripts/astro/panchangam.js";

const HYDERABAD = { name: "Hyderabad", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" };
const DELHI = { name: "New Delhi", lat: 28.636, lon: 77.224, tz: "Asia/Kolkata" };
const PLACES = [HYDERABAD, DELHI, { name: "Dallas", lat: 32.783, lon: -96.807, tz: "America/Chicago" }, { name: "Sydney", lat: -33.868, lon: 151.207, tz: "Australia/Sydney" }];
const MINUTE = 60e3, DAY = 864e5;

/** Is a moment within `minutes` of a printed local time such as [2027, 10, 29, 18, 34]? */
function near(date, [year, month, day, hour, minute], place, minutes, what) {
  const printed = localToUtc({ year, month, day, hour, minute }, place.tz).getTime();
  assert.ok(Math.abs(date - printed) <= minutes * MINUTE, `${what}: ${JSON.stringify(utcToLocal(date, place.tz))} but printed ${hour}:${String(minute).padStart(2, "0")}`);
}
const line = (x, key) => x.times.find((t) => t.key === key);

/* ---------- against printed hours ---------- */

test("Deepavali 2027 in New Delhi has the printed hours", () => {
  const x = festivalTimes("deepavali", { year: 2027, month: 10, day: 29 }, DELHI);
  // As printed by drikpanchang.com: Amavasya 8:47 pm to 7:05 pm, Pradosham from 5:39 pm, Vrishabha 6:34 to 8:30 pm.
  near(x.tithi.start, [2027, 10, 28, 20, 47], DELHI, 2, "Amavasya begins");
  near(x.tithi.end, [2027, 10, 29, 19, 5], DELHI, 2, "Amavasya ends");
  near(line(x, "evening").start, [2027, 10, 29, 17, 39], DELHI, 2, "Pradosham begins");
  near(line(x, "evening").end, [2027, 10, 29, 19, 5], DELHI, 2, "it ends with Amavasya");
  near(line(x, "vrishabha").start, [2027, 10, 29, 18, 34], DELHI, 3, "Vrishabha begins");
  near(line(x, "vrishabha").end, [2027, 10, 29, 20, 30], DELHI, 3, "Vrishabha ends");
});

test("Maha Shivaratri 2027 in New Delhi has the printed hours", () => {
  const x = festivalTimes("maha-shivaratri", { year: 2027, month: 3, day: 6 }, DELHI);
  near(x.tithi.start, [2027, 3, 6, 12, 3], DELHI, 2, "Chaturdashi begins");
  near(x.tithi.end, [2027, 3, 7, 13, 46], DELHI, 2, "Chaturdashi ends");
  near(line(x, "midnight").start, [2027, 3, 7, 0, 7], DELHI, 3, "Lingodbhavam begins");
  near(line(x, "midnight").end, [2027, 3, 7, 0, 57], DELHI, 3, "Lingodbhavam ends");
  near(line(x, "yama1").start, [2027, 3, 6, 18, 24], DELHI, 3, "the first yamam begins");
  near(line(x, "yama1").end, [2027, 3, 6, 21, 28], DELHI, 3, "the first yamam ends");
});

test("Varalakshmi Vratam 2027 in Hyderabad has the printed lagnas", () => {
  const x = festivalTimes("varalakshmi-vratam", { year: 2027, month: 8, day: 13 }, HYDERABAD);
  near(line(x, "simha").start, [2027, 8, 13, 6, 19], HYDERABAD, 3, "Simha begins");
  near(line(x, "simha").end, [2027, 8, 13, 8, 26], HYDERABAD, 3, "Simha ends");
  near(line(x, "vrischika").start, [2027, 8, 13, 12, 41], HYDERABAD, 3, "Vrischika begins");
  near(line(x, "vrischika").end, [2027, 8, 13, 14, 55], HYDERABAD, 3, "Vrischika ends");
  near(line(x, "kumbha").start, [2027, 8, 13, 18, 52], HYDERABAD, 3, "Kumbha begins");
  near(line(x, "kumbha").end, [2027, 8, 13, 20, 30], HYDERABAD, 3, "Kumbha ends");
});

/* ---------- for every festival, in four countries and four years ---------- */

test("the hours lie inside their day, in order, and inside the tithi they need", () => {
  let checked = 0;
  for (const place of PLACES) for (const year of [2026, 2027, 2028, 2029]) for (const { id, ymd } of festivals(year, place)) {
    if (!FESTIVALS_WITH_HOURS.includes(id)) continue;
    const x = festivalTimes(id, ymd, place), what = `${id} ${ymd.year}-${ymd.month}-${ymd.day} ${place.name}`;
    checked++;
    assert.ok(x, what);
    assert.ok(x.sunrise < x.sunset && x.sunset - x.sunrise < 17 * 60 * MINUTE, what);
    if (x.tithi) {
      assert.ok(x.tithi.end - x.tithi.start > 0.78 * DAY && x.tithi.end - x.tithi.start < 1.13 * DAY, `${what}: length of the tithi`);
      const now = Math.floor(angleAt(ANGLE.tithi, (x.tithi.start.getTime() + x.tithi.end.getTime()) / 2) / 12);
      assert.equal(now, x.tithi.index, `${what}: tithi`);
      // Colours are played on the morning after Pournami, so that one tithi may be over since the evening.
      assert.ok(x.tithi.start < x.sunrise.getTime() + DAY && x.tithi.end > x.sunrise.getTime() - (id === "holi" ? 0.6 : 0.2) * DAY, `${what}: the tithi touches the day`);
    }
    for (const t of x.times) {
      assert.ok(t.start instanceof Date && Number.isFinite(t.start.getTime()), `${what} ${t.key}`);
      // A rakhi may be tied from morning to night, every other time is a part of the day.
      if (t.end) assert.ok(t.end > t.start && t.end - t.start < (t.key === "rakhi" ? 16 : 8) * 60 * MINUTE, `${what} ${t.key}: ${(t.end - t.start) / MINUTE} minutes`);
      if (t.key !== "entry" && t.key !== "sandhi") assert.ok(t.start > x.sunrise.getTime() - 3 * 60 * MINUTE && t.start < x.sunrise.getTime() + 1.1 * DAY, `${what} ${t.key}: on that day`);
    }
  }
  assert.ok(checked > 420, `${checked} festival days`);
});

test("a day without hours of its own gives nothing", () => {
  assert.equal(festivalTimes("subrahmanya-shashthi", { year: 2027, month: 12, day: 4 }, HYDERABAD), null);
  assert.deepEqual(festivalTimes("kanuma", addDays({ year: 2027, month: 1, day: 15 }, 1), HYDERABAD).times, []);
});
