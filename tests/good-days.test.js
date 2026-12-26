import { test } from "node:test";
import assert from "node:assert/strict";
import { firstChoiceDays } from "../src/build/good-days.mjs";

const engines = await Promise.all(["core", "panchangam", "muhurtham"].map((f) => import(`../src/scripts/astro/${f}.js`)));
const astro = Object.assign({}, ...engines), HYDERABAD = { name: "Hyderabad", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" };
const at = (year, month, day, hour, minute = 0) => astro.localToUtc({ year, month, day, hour, minute }, HYDERABAD.tz);
const day = (ymd) => `${ymd.year}-${ymd.month}-${ymd.day}`;

/** Stands in for the finder: it gives the days of the list that lie between the two dates. */
const finder = (list) => ({ ...astro, findMuhurtham: ({ from, to }) => list.filter((d) => Date.UTC(d.ymd.year, d.ymd.month - 1, d.ymd.day) >= Date.UTC(from.year, from.month - 1, from.day) && Date.UTC(d.ymd.year, d.ymd.month - 1, d.ymd.day) <= Date.UTC(to.year, to.month - 1, to.day)) });
const best = (month, date, ...windows) => ({ ymd: { year: 2027, month, day: date }, grade: "best", windows: windows.map(([start, end]) => ({ start, end })) });

test("hours that go on after midnight stay together and belong to the evening before", () => {
  const { days } = firstChoiceDays(finder([best(2, 22, [at(2027, 2, 22, 20), at(2027, 2, 23, 0)]), best(2, 23, [at(2027, 2, 23, 0), at(2027, 2, 23, 4)])]), "marriage", 2027, HYDERABAD);
  assert.equal(days.length, 1);
  assert.equal(day(days[0].ymd), "2027-2-22");
  assert.deepEqual(days[0].spans, [{ start: +at(2027, 2, 22, 20), end: +at(2027, 2, 23, 4) }]);
  assert.equal(days[0].night, false);
});

test("hours that begin after midnight are put under the day before and called a night", () => {
  const { days } = firstChoiceDays(finder([best(5, 8, [at(2027, 5, 8, 1), at(2027, 5, 8, 4)])]), "marriage", 2027, HYDERABAD);
  assert.deepEqual(days.map((d) => [day(d.ymd), d.night]), [["2027-5-7", true]]);
});

test("hours that run over sunrise are cut there and give two days", () => {
  const { days } = firstChoiceDays(finder([best(2, 11, [at(2027, 2, 11, 3), at(2027, 2, 11, 10)])]), "marriage", 2027, HYDERABAD);
  assert.deepEqual(days.map((d) => day(d.ymd)), ["2027-2-10", "2027-2-11"]);
  assert.equal(days[0].spans[0].end, days[1].spans[0].start);
});

test("second-choice days are not listed, but their months are named", () => {
  const { days, others } = firstChoiceDays(finder([{ ...best(11, 3, [at(2027, 11, 3, 9), at(2027, 11, 3, 11)]), grade: "good" }]), "marriage", 2027, HYDERABAD);
  assert.equal(days.length, 0);
  assert.deepEqual([...others], [11]);
});

test("the wedding days of 2027 for Hyderabad", () => {
  const { days } = firstChoiceDays(astro, "marriage", 2027, HYDERABAD);
  assert.deepEqual(days.map((d) => day(d.ymd)), ["2027-2-10", "2027-2-11", "2027-2-22", "2027-2-25", "2027-3-10", "2027-5-7", "2027-5-24", "2027-6-10", "2027-6-16", "2027-6-21"]);
  for (const d of days) for (const x of d.spans) assert.ok(x.end - x.start > 30 * 60e3, `${day(d.ymd)} has a window of only ${(x.end - x.start) / 60e3} minutes`);
});
