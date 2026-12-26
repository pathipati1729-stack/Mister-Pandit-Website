import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, localToUtc } from "../../src/scripts/astro/core.js";
import { nowSummary, panchangam } from "../../src/scripts/astro/panchangam.js";
import { toICS, yearlyDates } from "../../src/scripts/astro/reminders.js";

const HYDERABAD = { name: "Hyderabad", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" };
const PLACES = [HYDERABAD, { name: "Delhi", lat: 28.614, lon: 77.209, tz: "Asia/Kolkata" }, { name: "New York", lat: 40.713, lon: -74.006, tz: "America/New_York" }, { name: "London", lat: 51.507, lon: -0.128, tz: "Europe/London" }, { name: "Sydney", lat: -33.869, lon: 151.209, tz: "Australia/Sydney" }];
const FROM = { year: 2026, month: 12, day: 26 };
const ymdOf = (text) => { const [year, month, day] = text.split("-").map(Number); return { year, month, day }; };
const iso = ({ year, month, day }) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
const numberOf = ({ year, month, day }) => Date.UTC(year, month - 1, day) / 864e5;
const dates = (options) => yearlyDates({ place: HYDERABAD, from: FROM, ...options }).map((x) => iso(x.ymd));

/* ---------- yearly dates ---------- */

test("a yearly tithi falls on the printed dates of two festivals that go by the same rule", () => {
  const from = { year: 2021, month: 1, day: 1 };
  // Bhaiya Dooj (Karthika Shukla Vidiya) and Sarva Pitru Amavasya (Bhadrapada Amavasya), both taken by the afternoon, as printed by drikpanchang.com.
  assert.deepEqual(dates({ kind: "tithi", ymd: ymdOf("2019-10-29"), hour: 12, count: 11, from }),
    ["2021-11-06", "2022-10-26", "2023-11-14", "2024-11-03", "2025-10-23", "2026-11-11", "2027-10-31", "2028-10-19", "2029-11-07", "2030-10-28", "2031-11-16"]);
  assert.deepEqual(dates({ kind: "tithi", ymd: ymdOf("2019-09-28"), hour: 12, count: 11, from }),
    ["2021-10-06", "2022-09-25", "2023-10-14", "2024-10-02", "2025-09-21", "2026-10-10", "2027-09-29", "2028-09-18", "2029-10-07", "2030-09-27", "2031-10-15"]);
});

test("for any birth or passing: one date a year, in the right month, with the right tithi or star", () => {
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) {
    const place = PLACES[i % PLACES.length], kind = i % 2 ? "tithi" : "nakshatra", ymd = addDays({ year: 1901, month: 1, day: 1 }, Math.floor(random() * 45900)), hour = Math.floor(random() * 24), minute = Math.floor(random() * 60);
    const then = nowSummary(localToUtc({ ...ymd, hour, minute }, place.tz), place), list = yearlyDates({ kind, ymd, hour, minute, place, count: 6, from: FROM }), message = `${kind} ${iso(ymd)} ${hour}:${minute} ${place.name}`;
    assert.equal(list.length, 6, message);
    list.forEach((x, k) => {
      const day = panchangam(x.ymd, place), pieces = kind === "tithi" ? day.tithi : day.nakshatra, wanted = then[kind].index, on = `${message} ${iso(x.ymd)}`;
      assert.ok(pieces.some((p) => p.index === wanted), on);
      if (kind === "nakshatra" || (wanted !== 0 && wanted !== 29)) assert.ok(day.month.index === then.month.index || day.month.kshaya === then.month.index, on);
      // The regular month, but for a passing in an adhika month when that month is back.
      if (day.month.adhika && !(wanted === 0 || wanted === 29)) assert.ok(kind === "tithi" && then.month.adhika, on);
      const gap = numberOf(x.ymd) - (k ? numberOf(list[k - 1].ymd) : numberOf(FROM));
      assert.ok(k ? gap > 320 && gap < 415 : gap >= 0 && gap < 415, `${on} after ${gap} days`);
      if (kind !== "tithi") return;
      // The tithi runs in the afternoon (the fourth fifth of the day), or it does so on neither of the days beside it.
      const afternoon = (n) => { const p = panchangam(addDays(x.ymd, n), place), part = (p.sunset - p.sunrise) / 5, start = +p.sunrise + 3 * part; return p.tithi.filter((t) => t.index === wanted).reduce((sum, t) => sum + Math.max(0, Math.min(+t.end, start + part) - Math.max(+t.start, start)), 0); };
      assert.ok(afternoon(0) >= Math.max(afternoon(-1), afternoon(1)) - 60e3, on);
    });
  }
});

test("extra months: birthdays keep the regular month, a remembrance goes back to the extra month when it returns", () => {
  // Jyeshtha 2026 comes twice: the extra month from 17 May, the regular one from 15 June.
  const from = { year: 2026, month: 1, day: 1 };
  assert.deepEqual(dates({ kind: "tithi", ymd: ymdOf("2019-06-08"), count: 2, from }), ["2026-06-20", "2027-06-09"]);
  assert.deepEqual(dates({ kind: "nakshatra", ymd: ymdOf("2019-06-08"), count: 1, from }).map((d) => panchangam(ymdOf(d), HYDERABAD).month), [{ index: 2, adhika: false }]);
  // 20 May 2018 was in the extra Jyeshtha. It is back in 2026 and 2037.
  const list = dates({ kind: "tithi", ymd: ymdOf("2018-05-20"), hour: 9, count: 12, from }), extra = list.filter((d) => panchangam(ymdOf(d), HYDERABAD).month.adhika);
  assert.deepEqual([list[0], extra], ["2026-05-21", ["2026-05-21", "2037-05-20"]]);
  assert.ok(dates({ kind: "nakshatra", ymd: ymdOf("2018-05-20"), hour: 9, count: 12, from }).every((d) => !panchangam(ymdOf(d), HYDERABAD).month.adhika));
});

test("calendar dates, leap days and the first date", () => {
  assert.deepEqual(dates({ kind: "date", ymd: ymdOf("2000-02-29"), count: 3 }), ["2027-02-28", "2028-02-29", "2029-02-28"]);
  assert.deepEqual(dates({ kind: "date", ymd: ymdOf("1990-12-26"), count: 2 }), ["2026-12-26", "2027-12-26"]);
  assert.deepEqual(dates({ kind: "date", ymd: ymdOf("1990-12-25"), count: 1 }), ["2027-12-25"]);
  // Something that happened yesterday has its first yearly day next year, not tomorrow.
  for (const kind of ["tithi", "nakshatra", "date"]) assert.ok(dates({ kind, ymd: ymdOf("2026-12-25"), hour: 22, count: 1 })[0] > "2027-12-01", kind);
  assert.equal(yearlyDates({ kind: "tithi", ymd: ymdOf("1980-05-05"), place: HYDERABAD }).length, 10);
  const today = new Date(Date.now() - 36 * 36e5).toISOString().slice(0, 10);
  assert.ok(iso(yearlyDates({ kind: "nakshatra", ymd: ymdOf("1980-05-05"), place: HYDERABAD })[0].ymd) >= today);
});

/* ---------- the calendar file ---------- */

const NOW = new Date("2026-12-26T10:00:00Z");
const unfold = (text) => text.replace(/\r\n /g, "");

test("the calendar file is valid, also with Telugu text", () => {
  const events = [
    { title: "పుట్టిన రోజు: అమ్మ, నాన్న; తాతయ్య", ymd: ymdOf("2027-12-31"), note: "మొదటి వరుస\nరెండవ వరుస, చాలా పొడవైన వాక్యం ఇది కాబట్టి దీన్ని రెండు మూడు వరుసలుగా మడవాలి \\ అంతే" },
    { title: "Grandfather's remembrance day, a long name that needs more than one line in the file 🙏", ymd: ymdOf("2028-02-28") },
  ];
  const text = toICS(events, NOW), lines = text.split("\r\n");
  assert.ok(text.endsWith("END:VCALENDAR\r\n") && !/[^\r]\n|\r[^\n]/.test(text));
  for (const line of lines) {
    assert.ok(new TextEncoder().encode(line).length <= 75, line);
    assert.ok(!line.includes("\ufffd") && line.isWellFormed(), "no letter is cut in two");
  }
  const flat = unfold(text).split("\r\n");
  assert.deepEqual(flat.slice(0, 5), ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mister Pandit//misterpandit.com//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"]);
  assert.equal(flat.filter((x) => x === "BEGIN:VEVENT").length, 2);
  assert.ok(flat.includes("SUMMARY:పుట్టిన రోజు: అమ్మ\\, నాన్న\\; తాతయ్య"));
  assert.ok(flat.includes("DESCRIPTION:మొదటి వరుస\\nరెండవ వరుస\\, చాలా పొడవైన వాక్యం ఇది కాబట్టి దీన్ని రెండు మూడు వరుసలుగా మడవాలి \\\\ అంతే"));
  // All day: the end is the next day, also over New Year and in a leap year. The phone reminds at 9 in the morning, two days before.
  assert.deepEqual(flat.filter((x) => /^DT(START|END)/.test(x)), ["DTSTART;VALUE=DATE:20271231", "DTEND;VALUE=DATE:20280101", "DTSTART;VALUE=DATE:20280228", "DTEND;VALUE=DATE:20280229"]);
  assert.equal(flat.filter((x) => x === "TRIGGER:-P1DT15H").length, 2);
  assert.equal(flat.filter((x) => x === "DTSTAMP:20261226T100000Z").length, 2);
  for (const part of ["VCALENDAR", "VEVENT", "VALARM"]) assert.equal(flat.filter((x) => x === `BEGIN:${part}`).length, flat.filter((x) => x === `END:${part}`).length);
});

test("saving the same day again keeps its id, another day or name gets its own", () => {
  const ids = (events, now) => unfold(toICS(events, now)).split("\r\n").filter((x) => x.startsWith("UID:"));
  const a = { title: "Amma", ymd: ymdOf("2027-03-05") };
  assert.deepEqual(ids([a], NOW), ids([{ ...a, note: "With a note" }], new Date(+NOW + 1e9)));
  const all = ids([a, { ...a, title: "Nanna" }, { ...a, ymd: ymdOf("2028-03-05") }], NOW);
  assert.equal(new Set(all).size, 3);
  assert.ok(all.every((id) => /^UID:\d{8}-[0-9a-f]{8}@misterpandit\.com$/.test(id)));
  assert.equal(toICS([], NOW).split("\r\n").length, 7);
});
