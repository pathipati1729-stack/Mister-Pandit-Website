import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NAKSHATRA_ARC, addDays, localToUtc, siderealLongitude, utcToLocal, weekdayOf } from "../../src/scripts/astro/core.js";
import { OBSERVANCES } from "../../src/scripts/astro/calendar.js";
import { EVENTS } from "../../src/scripts/astro/muhurtham.js";
import { lunarMonthAt, nowSummary, panchangam } from "../../src/scripts/astro/panchangam.js";

const PLACES = Object.fromEntries([
  ["Hyderabad", 17.384, 78.456, "Asia/Kolkata"], ["Vijayawada", 16.506, 80.648, "Asia/Kolkata"], ["Tirupati", 13.628, 79.419, "Asia/Kolkata"],
  ["Visakhapatnam", 17.687, 83.218, "Asia/Kolkata"], ["Delhi", 28.614, 77.209, "Asia/Kolkata"], ["Kanyakumari", 8.088, 77.539, "Asia/Kolkata"],
  ["Bhuj", 23.242, 69.667, "Asia/Kolkata"], ["New York", 40.713, -74.006, "America/New_York"], ["London", 51.507, -0.128, "Europe/London"],
  ["Singapore", 1.352, 103.82, "Asia/Singapore"], ["Sydney", -33.869, 151.209, "Australia/Sydney"], ["Dubai", 25.205, 55.271, "Asia/Dubai"],
  ["San Francisco", 37.775, -122.419, "America/Los_Angeles"], ["Auckland", -36.848, 174.763, "Pacific/Auckland"], ["Tromso", 69.649, 18.956, "Europe/Oslo"],
].map(([name, lat, lon, tz]) => [name, { name, lat, lon, tz }]));
const HYDERABAD = PLACES.Hyderabad;
const MINUTE = 60e3;
const ymdOf = (text) => { const [year, month, day] = text.split("-").map(Number); return { year, month, day }; };
/** The same "random" numbers on every run. */
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- a printed panchangam ---------- */

// Hyderabad as printed on the day pages of drikpanchang.com (read on 26 December 2026). Hours past 24 are the next
// morning. Tithis and stars are "index end"; the last one runs on into the next day.
const PRINTED = {
  "2026-12-26": {
    sun: "06:44-17:50", tithi: "17 20:04, 18", nakshatra: "7 20:12, 8", yoga: "26 24:22, 0", karana: "5 09:42, 6 20:04, 0 30:34, 1",
    rahuKalam: "09:30-10:54", yamagandam: "13:40-15:03", gulika: "06:44-08:07", abhijit: "11:55-12:39", brahmaMuhurtham: "05:01-05:52",
    durmuhurtham: "06:44-07:28, 07:28-08:13", varjyam: "", amritaKalam: "14:30-15:56",
  },
  "2026-12-27": {
    sun: "06:44-17:50", tithi: "18 17:12, 19", nakshatra: "8 18:04, 9", yoga: "0 20:53, 1", karana: "1 17:12, 2 28:00, 3",
    rahuKalam: "16:27-17:50", yamagandam: "12:17-13:40", gulika: "15:04-16:27", abhijit: "11:55-12:39", brahmaMuhurtham: "05:01-05:53",
    durmuhurtham: "16:21-17:06", varjyam: "07:52-09:19, 29:18-30:48", amritaKalam: "16:37-18:04",
  },
  "2026-12-28": {
    sun: "06:45-17:51", tithi: "19 14:57, 20", nakshatra: "9 16:32, 10", yoga: "1 17:55, 2", karana: "3 14:57, 4 26:05, 5",
    rahuKalam: "08:08-09:31", yamagandam: "10:54-12:18", gulika: "13:41-15:04", abhijit: "11:56-12:40", brahmaMuhurtham: "05:01-05:53",
    durmuhurtham: "12:40-13:24, 14:53-15:38", varjyam: "24:16-25:49", amritaKalam: "14:18-15:48",
  },
  "2026-12-29": {
    sun: "06:45-17:51", tithi: "20 13:24, 21", nakshatra: "10 15:43, 11", yoga: "2 15:30, 3", karana: "5 13:24, 6 24:54, 0",
    rahuKalam: "15:05-16:28", yamagandam: "09:32-10:55", gulika: "12:18-13:41", abhijit: "11:56-12:40", brahmaMuhurtham: "05:02-05:54",
    durmuhurtham: "08:58-09:43, 23:01-23:53", varjyam: "22:53-24:28", amritaKalam: "09:32-11:05",
  },
  "2026-12-30": {
    sun: "06:46-17:52", tithi: "21 12:36, 22", nakshatra: "11 15:36, 12", yoga: "3 13:41, 4", karana: "0 12:36, 1 24:28, 2",
    rahuKalam: "12:19-13:42", yamagandam: "08:09-09:32", gulika: "10:55-12:19", abhijit: "", brahmaMuhurtham: "05:02-05:54",
    durmuhurtham: "11:56-12:41", varjyam: "24:13-25:52", amritaKalam: "08:26-10:02",
  },
  "2026-12-31": {
    sun: "06:46-17:52", tithi: "22 12:32, 23", nakshatra: "12 16:13, 13", yoga: "4 12:26, 5", karana: "2 12:32, 3 24:46, 4",
    rahuKalam: "13:42-15:06", yamagandam: "06:46-08:09", gulika: "09:33-10:56", abhijit: "11:57-12:41", brahmaMuhurtham: "05:03-05:54",
    durmuhurtham: "10:28-11:13, 14:55-15:39", varjyam: "24:38-26:19", amritaKalam: "10:04-11:42",
  },
  "2027-01-01": {
    sun: "06:46-17:53", tithi: "23 13:09, 24", nakshatra: "13 17:29, 14", yoga: "5 11:43, 6", karana: "4 13:09, 5 25:42, 6",
    rahuKalam: "10:56-12:20", yamagandam: "15:06-16:30", gulika: "08:10-09:33", abhijit: "11:57-12:42", brahmaMuhurtham: "05:03-05:55",
    durmuhurtham: "09:00-09:44, 12:42-13:26", varjyam: "23:31-25:14", amritaKalam: "10:45-12:26",
  },
  "2027-01-06": {
    sun: "06:48-17:56", tithi: "28 23:13, 29", nakshatra: "18 30:08, 19", yoga: "10 13:32, 11", karana: "6 09:55, 7 23:13, 8",
    rahuKalam: "12:22-13:45", yamagandam: "08:11-09:35", gulika: "10:58-12:22", abhijit: "", brahmaMuhurtham: "05:05-05:56",
    durmuhurtham: "12:00-12:44", varjyam: "12:07-13:55, 28:20-30:08", amritaKalam: "22:55-24:43",
  },
};
/** Our time and the printed minute: the site cuts off the seconds and runs about half a minute behind Swiss Ephemeris and us. */
function nearMinute(date, ymd, text, message) {
  const [hour, minute] = text.split(":").map(Number), printed = localToUtc({ ...addDays(ymd, Math.floor(hour / 24)), hour: hour % 24, minute }, HYDERABAD.tz);
  const late = (date - printed) / MINUTE;
  assert.ok(late > -1 && late < 2, `${message}: printed ${text}, ours ${late.toFixed(1)} minutes later`);
}

test("eight days, one for each weekday and one with two varjyams, read like the printed panchangam", () => {
  for (const [key, row] of Object.entries(PRINTED)) {
    const ymd = ymdOf(key), p = panchangam(ymd, HYDERABAD);
    const sun = row.sun.split("-");
    nearMinute(p.sunrise, ymd, sun[0], `${key} sunrise`);
    nearMinute(p.sunset, ymd, sun[1], `${key} sunset`);
    for (const name of ["tithi", "nakshatra", "yoga", "karana"]) {
      const wanted = row[name].split(", ").map((x) => x.split(" "));
      assert.deepEqual(p[name].map((x) => x.index), wanted.map(([index]) => Number(index)), `${key} ${name}`);
      wanted.forEach(([, end], i) => { if (end) nearMinute(p[name][i].end, ymd, end, `${key} ${name} ${i}`); });
    }
    for (const name of ["rahuKalam", "yamagandam", "gulika", "abhijit", "brahmaMuhurtham", "durmuhurtham", "varjyam", "amritaKalam"]) {
      const ours = [p[name] ?? []].flat(), wanted = row[name] ? row[name].split(", ").map((x) => x.split("-")) : [];
      // The site lists only what begins after sunrise. We also show a period that is still running from the night.
      const begun = ours.filter((x) => x.start >= p.sunrise || name === "brahmaMuhurtham");
      assert.equal(begun.length, wanted.length, `${key} ${name}`);
      wanted.forEach(([start, end], i) => {
        nearMinute(begun[i].start, ymd, start, `${key} ${name} start`);
        nearMinute(begun[i].end, ymd, end, `${key} ${name} end`);
      });
    }
  }
});

/* ---------- Swiss Ephemeris ---------- */

// 70 days between 1950 and 2060 worked out with Swiss Ephemeris (Lahiri, apparent places, upper edge of the Sun with
// refraction), which is not part of this website: place, day, sunrise in seconds since 1970, sunset in seconds after
// sunrise, then the tithis and the nakshatras as "index end", the end also in seconds after sunrise.
const SWISS = [
  ["Hyderabad", "2013-06-22", 1371859987, 47404, "13 54657, 14 127148", "16 5307, 17 81236, 18 156627"],
  ["Vijayawada", "2044-09-10", 2357079914, 44267, "17 37988, 18 120786", "26 38617, 0 123959"],
  ["Tirupati", "1972-03-06", 68691350, 42950, "20 54121, 21 148416", "15 44101, 16 140250"],
  ["Visakhapatnam", "2058-07-15", 2793916835, 47108, "24 20960, 25 111885", "1 9214, 2 102222"],
  ["Delhi", "1994-09-09", 779070777, 45054, "3 25792, 4 102717", "13 2252, 14 81804, 15 162072"],
  ["Kanyakumari", "2012-01-17", 1326762506, 42152, "23 60905, 24 139923", "14 54825, 15 136296"],
  ["Bhuj", "2016-09-24", 1474679443, 43482, "23 68087, 24 152551", "5 28943, 6 114987"],
  ["New York", "2000-02-28", 951737548, 40377, "23 29443, 24 125306", "17 2597, 18 100128"],
  ["London", "2060-12-16", 2870409657, 28249, "23 1577, 24 97547", "12 37290, 13 135011"],
  ["Singapore", "1950-08-01", -612838454, 43826, "17 7921, 18 95765", "23 814, 24 90930"],
  ["Sydney", "1979-04-01", 291758798, 42295, "4 83041, 5 171482", "2 30641, 3 119683"],
  ["Dubai", "2005-10-14", 1129256204, 41763, "11 62994, 12 139637", "23 53338, 24 132654"],
  ["San Francisco", "2025-01-03", 1735917926, 34691, "3 9878, 4 90371", "22 5193, 23 88090"],
  ["Auckland", "1988-04-05", 576182260, 41492, "17 60984, 18 146685", "14 6008, 15 95032"],
  ["Hyderabad", "1979-12-19", 314413809, 39934, "29 25993, 0 106589", "17 5547, 18 88842"],
  ["Vijayawada", "1986-07-25", 522634546, 46564, "18 4839, 19 89606", "24 51424, 25 140450"],
  ["Tirupati", "1988-11-28", 596681297, 41039, "19 45645, 20 138282", "7 72502, 8 167540"],
  ["Visakhapatnam", "2026-08-28", 1787875945, 45108, "14 14767, 15 101700", "23 77462, 24 165603"],
  ["Delhi", "1966-11-10", -99183037, 39063, "27 67997, 28 143915", "12 25397, 13 103758"],
  ["Kanyakumari", "2025-07-23", 1753231256, 45048, "28 73100, 29 153016", "5 42218, 6 124378"],
  ["Bhuj", "2025-07-07", 1751848871, 48607, "11 61174, 12 152861", "16 68442, 17 162247"],
  ["New York", "1965-01-26", -155562508, 35683, "24 55446, 25 151289", "16 77526, 17 175064"],
  ["London", "2046-07-12", 2414980671, 58572, "8 3369, 9 83864, 10 165565", "14 43559, 15 127417"],
  ["Singapore", "1960-11-30", -286765688, 43380, "11 9332, 12 97916", "0 41746, 1 132808"],
  ["Sydney", "2016-11-08", 1478544515, 49270, "7 46947, 8 131211", "21 14339, 22 101890"],
  ["Dubai", "1955-05-24", -461024948, 48579, "2 31406, 3 107357", "5 59363, 6 138912"],
  ["San Francisco", "1998-05-13", 895064499, 50953, "16 15433, 17 104857", "17 64365, 18 155339"],
  ["Auckland", "2047-10-09", 2454169562, 45915, "19 63814, 20 158567", "3 76606, 4 172991"],
  ["Hyderabad", "2059-05-03", 2819146768, 46051, "20 57703, 21 137528", "19 33267, 20 116124"],
  ["Vijayawada", "1961-06-12", -269999750, 47149, "28 16015, 29 105120", "3 68536, 4 161002"],
  ["Tirupati", "1958-10-11", -354238051, 42802, "27 12654, 28 86483", "11 69897, 12 145908"],
  ["Visakhapatnam", "2032-01-04", 1956790717, 39980, "20 24903, 21 117093", "11 87177"],
  ["Delhi", "1996-07-05", 836524712, 50054, "19 38895, 20 117850", "23 39675, 24 121532"],
  ["Kanyakumari", "1976-07-21", 206757627, 45083, "24 85164, 25 177293", "1 19505, 2 115164"],
  ["Bhuj", "1996-05-29", 833330134, 48390, "10 15222, 11 98015", "13 81905, 14 165214"],
  ["New York", "2042-11-09", 2299145759, 36435, "26 3559, 27 99847", "12 51639, 13 149416"],
  ["London", "1950-01-12", -630172657, 29588, "23 41294, 24 120064", "14 60302, 15 141482"],
  ["Singapore", "2039-04-25", 2187298690, 43752, "1 54879, 2 150739", "2 92650"],
  ["Sydney", "1999-02-23", 919712220, 46961, "7 65052, 8 144643", "2 24411, 3 106123"],
  ["Dubai", "1991-07-12", 679282585, 48951, "0 49788, 1 123836", "6 22777, 7 99459"],
  ["San Francisco", "2026-10-21", 1792592647, 39585, "10 68069, 11 153740", "23 89708"],
  ["Auckland", "1994-12-29", 788634154, 52807, "25 24628, 26 100146", "15 72184, 16 149697"],
  ["Hyderabad", "2027-11-07", 1825548420, 41128, "8 83231, 9 177485", "22 65587, 23 161835"],
  ["Vijayawada", "2042-03-30", 2279752444, 44152, "8 1384, 9 92899", "6 3582, 7 97174"],
  ["Tirupati", "1959-07-30", -329009626, 45886, "24 28641, 25 122820", "2 5810, 3 102337"],
  ["Visakhapatnam", "1961-04-05", -275874060, 44531, "18 13635, 19 95135", "16 56880, 17 140417"],
  ["Delhi", "2035-10-16", 2076108738, 41316, "13 11500, 14 92597", "25 14003, 26 97541"],
  ["Kanyakumari", "1958-06-04", -365383746, 45247, "17 54139, 18 138659", "19 57015, 20 144258"],
  ["Bhuj", "1979-11-13", 311304799, 39852, "23 24432, 24 120516", "9 13836, 10 111525"],
  ["New York", "1963-03-13", -214750074, 42469, "17 11501, 18 106921", "13 23990, 14 121114"],
  ["London", "2052-05-19", 2599704142, 57020, "19 3927, 20 93575", "20 43093, 21 134180"],
  ["Singapore", "1978-08-27", 273020527, 43709, "23 13961, 24 108449", "4 77044, 5 174026"],
  ["Sydney", "2009-09-10", 1252526513, 42072, "20 73494, 21 154992", "1 13169, 2 98246"],
  ["Dubai", "2018-11-09", 1541730692, 39726, "1 47929, 2 137467", "16 45173, 17 136669"],
  ["San Francisco", "2054-04-18", 2660131796, 47915, "11 74373, 12 152620", "10 60389, 11 141293"],
  ["Auckland", "1952-01-10", -567326879, 52302, "12 23987, 13 119237", "4 61477, 5 158469"],
  ["Hyderabad", "2022-03-01", 1646096684, 42469, "28 66365, 29 145803", "22 76389, 23 158554"],
  ["Vijayawada", "2049-01-11", 2493940121, 40406, "7 32904, 8 123903", "26 11841, 0 104094"],
  ["Tirupati", "2041-12-15", 2270681855, 40786, "22 93271", "10 24573, 11 121945"],
  ["Visakhapatnam", "2008-08-09", 1218240500, 46100, "7 33358, 8 128096", "15 63428, 16 160360"],
  ["Delhi", "2033-11-07", 2014938456, 39249, "15 57280, 16 132190", "1 19283, 2 96291"],
  ["Kanyakumari", "1993-07-30", 743992910, 44926, "11 36398, 12 123016", "18 75149, 19 164886"],
  ["Bhuj", "1967-06-20", -80004260, 48833, "12 32531, 13 110030", "16 66730, 17 147473"],
  ["New York", "2007-12-24", 1198498672, 33322, "15 36051, 16 113633", "5 31589, 6 111605"],
  ["London", "2040-03-17", 2215577334, 43231, "4 66028, 5 159144", "1 17442, 2 111312"],
  ["Singapore", "1978-02-06", 255568612, 43433, "28 67649, 29 142628", "20 55776, 21 133279"],
  ["Sydney", "1951-01-21", -597905719, 50566, "12 22915, 13 116009", "5 72687, 6 166786"],
  ["Dubai", "2026-06-16", 1781573318, 49320, "1 64456, 2 139231", "5 33234, 6 110312"],
  ["San Francisco", "2023-08-11", 1691760106, 49539, "25 42015, 26 134916", "4 40246, 5 135285"],
  ["Auckland", "2025-07-01", 1751312082, 34819, "5 33388, 6 125660", "10 28158, 11 122567"],
];

test("sunrise, tithis and nakshatras agree with Swiss Ephemeris on 70 days at 14 places", () => {
  for (const [name, key, sunrise, sunset, tithis, stars] of SWISS) {
    const p = panchangam(ymdOf(key), PLACES[name]), after = (date) => date / 1000 - sunrise, message = `${name} ${key}`;
    assert.ok(Math.abs(after(p.sunrise)) < 5, `${message} sunrise`);
    assert.ok(Math.abs(after(p.sunset) - sunset) < 5, `${message} sunset`);
    for (const [ours, row] of [[p.tithi, tithis], [p.nakshatra, stars]]) {
      const wanted = row.split(", ").map((x) => x.split(" ").map(Number));
      assert.deepEqual(ours.map((x) => x.index), wanted.map(([index]) => index), message);
      // The largest difference is 39 seconds, in 2060, where the two disagree on how fast the Earth will turn.
      wanted.forEach(([, end], i) => assert.ok(Math.abs(after(ours[i].end) - end) < 45, `${message} ${i}`));
    }
  }
});

/* ---------- how the parts fit together ---------- */

test("every list covers the day from sunrise to sunrise without a gap", () => {
  const random = dice(7), names = Object.keys(PLACES).filter((n) => n !== "Tromso");
  for (let i = 0; i < 120; i++) {
    const place = PLACES[names[i % names.length]], ymd = addDays({ year: 1900, month: 1, day: 1 }, Math.floor(random() * 73000)), p = panchangam(ymd, place), message = `${place.name} ${JSON.stringify(ymd)}`;
    assert.deepEqual(p.date, ymd);
    assert.equal(p.weekday, weekdayOf(ymd));
    assert.ok(p.sunrise < p.sunset && p.sunset < p.nextSunrise, message);
    for (const list of [p.tithi, p.nakshatra, p.yoga, p.karana]) {
      assert.ok(list[0].start <= p.sunrise && list[0].end > p.sunrise && list.at(-1).start < p.nextSunrise && list.at(-1).end >= p.nextSunrise, message);
      list.slice(1).forEach((x, k) => assert.equal(+x.start, +list[k].end, message));
    }
    assert.ok(p.moonRashi[0].end > p.sunrise && p.moonRashi.at(-1).end >= p.nextSunrise, message);
    assert.equal(p.moonRashi[0].rashi, Math.floor(siderealLongitude("moon", p.sunrise) / 30), message);
    assert.equal(p.sunRashi, Math.floor(siderealLongitude("sun", p.sunrise) / 30), message);
    assert.equal(p.nakshatra[0].pada, Math.floor((siderealLongitude("moon", p.sunrise) % NAKSHATRA_ARC) / (NAKSHATRA_ARC / 4)) + 1, message);
    for (const t of p.tithi) assert.deepEqual([t.paksha, t.number], t.index < 15 ? ["shukla", t.index + 1] : ["krishna", t.index - 14], message);
    assert.equal(p.paksha, p.tithi[0].paksha, message);
    // Each tithi is two karanas long, and the fixed ones stand around the new moon.
    const half = p.karana.find((k) => +k.start === +p.tithi[0].start) ? p.tithi[0].index * 2 : p.tithi[0].index * 2 + 1;
    p.karana.forEach((k, n) => { const h = (half + n) % 60; assert.equal(k.index, h === 0 ? 10 : h >= 57 ? h - 50 : (h - 1) % 7, message); });
    for (const x of [p.rahuKalam, p.yamagandam, p.gulika]) assert.ok(x.start >= p.sunrise && x.end <= +p.sunset + 1 && Math.abs(x.end - x.start - (p.sunset - p.sunrise) / 8) < 2, message);
    assert.equal(p.abhijit === null, p.weekday === 3, message);
    assert.ok(p.brahmaMuhurtham.end < p.sunrise, message);
    for (const x of [p.moonrise, p.moonset]) assert.ok(x === null || (x >= p.sunrise && x < p.nextSunrise), message);
  }
});

test("adhika months fall where they are known to, and the two rare lost months keep their name", () => {
  const adhika = [], kshaya = [];
  for (let m = lunarMonthAt(Date.UTC(2010, 0, 20)); m.start < Date.UTC(2035, 0, 1); m = lunarMonthAt(m.end + 864e5)) {
    if (m.adhika) adhika.push(`${new Date(m.end).getUTCFullYear()} ${m.index}`);
    if (m.kshaya !== undefined) kshaya.push(m);
  }
  // Vaishakha 2010, Bhadrapada 2012, Ashadha 2015, Jyeshtha 2018, Ashvayuja 2020, Shravana 2023, Jyeshtha 2026, Chaitra 2029, Bhadrapada 2031, Ashadha 2034.
  assert.deepEqual(adhika, ["2010 1", "2012 5", "2015 3", "2018 2", "2020 6", "2023 4", "2026 2", "2029 0", "2031 5", "2034 3"]);
  assert.equal(kshaya.length, 0);
  // 1963: Karthika and Margashira in one lunation. 1983: Pushya and Magha.
  assert.deepEqual([[1963, 10, 25], [1983, 0, 25]].map((x) => { const m = lunarMonthAt(Date.UTC(...x)); return [m.index, m.kshaya, m.adhika]; }), [[7, 8, false], [9, 10, false]]);
});

test("the year changes at Ugadi", () => {
  // Ugadi, then the samvatsara from Prabhava at 0: Plava, Shubhakrut, Shobhakrut, Krodhi, Vishvavasu, Parabhava, Plavanga, Keelaka, Saumya.
  const ugadi = { "2021-4-13": 34, "2022-4-2": 35, "2023-3-22": 36, "2024-4-9": 37, "2025-3-30": 38, "2026-3-19": 39, "2027-4-7": 40, "2028-3-27": 41, "2029-4-14": 42 };
  for (const [key, samvatsara] of Object.entries(ugadi)) {
    const day = ymdOf(key), on = panchangam(day, HYDERABAD), before = panchangam(addDays(day, -1), HYDERABAD);
    assert.deepEqual([on.samvatsara, on.shakaYear, on.vikramYear], [samvatsara, day.year - 78, day.year + 57], key);
    assert.deepEqual([before.samvatsara, before.shakaYear, before.vikramYear], [samvatsara - 1, day.year - 79, day.year + 56], `the day before ${key}`);
    // In 2026 Padyami begins after sunrise and is over before the next one, so the day still begins with Amavasya.
    assert.deepEqual([on.tithi[0].index, on.month.index, on.ritu], key === "2026-3-19" ? [29, 11, 5] : [0, 0, 0], key);
  }
  // The extra Chaitra of 2029 still belongs to the old year.
  assert.deepEqual(panchangam({ year: 2029, month: 3, day: 25 }, HYDERABAD).month, { index: 0, adhika: true });
  assert.equal(panchangam({ year: 2029, month: 3, day: 25 }, HYDERABAD).samvatsara, 41);
  const ayana = (month, day) => panchangam({ year: 2026, month, day }, HYDERABAD).ayana;
  assert.deepEqual([ayana(1, 14), ayana(1, 15), ayana(7, 16), ayana(7, 17)], ["dakshinayana", "uttarayana", "uttarayana", "dakshinayana"]);
});

test("far years and far places", () => {
  for (const ymd of [{ year: 1700, month: 1, day: 1 }, { year: 1899, month: 12, day: 31 }, { year: 2299, month: 12, day: 31 }]) {
    const p = panchangam(ymd, HYDERABAD);
    assert.ok(p.tithi.length && p.nakshatra.length && p.samvatsara >= 0 && p.samvatsara < 60, ymd.year);
  }
  // Tromso: midnight sun in June and polar night in December, so there is no day from sunrise to sunrise.
  assert.equal(panchangam({ year: 2026, month: 6, day: 21 }, PLACES.Tromso), null);
  assert.equal(panchangam({ year: 2026, month: 12, day: 21 }, PLACES.Tromso), null);
  assert.ok(panchangam({ year: 2026, month: 3, day: 21 }, PLACES.Tromso).sunrise);
  assert.equal(nowSummary(new Date("2026-06-21T10:00:00Z"), PLACES.Tromso).rahuKalam, null);
});

test("a day that comes with a clock time is still the whole day", () => {
  const place = { ...HYDERABAD, lat: 17.1 }, late = panchangam({ year: 2026, month: 8, day: 28, hour: 9, minute: 42, second: 49, weekday: 5 }, place);
  assert.equal(utcToLocal(late.sunrise, place.tz).day, 28);
  assert.deepEqual(late, panchangam({ year: 2026, month: 8, day: 28 }, place));
});

/* ---------- the card on the home page ---------- */

test("the summary of this moment is a piece of the full panchangam", () => {
  const random = dice(99), names = Object.keys(PLACES).filter((n) => n !== "Tromso");
  for (let i = 0; i < 60; i++) {
    const place = PLACES[names[i % names.length]], date = new Date(Date.UTC(1990, 0, 1) + random() * 60 * 365 * 864e5), s = nowSummary(date, place), local = utcToLocal(date, place.tz);
    const today = panchangam(local, place), day = date < today.sunrise ? panchangam(addDays(local, -1), place) : today;
    for (const name of ["tithi", "nakshatra", "yoga", "karana"]) {
      const piece = day[name].find((x) => x.start <= date && x.end > date);
      assert.equal(s[name].index, piece.index, `${place.name} ${date.toISOString()} ${name}`);
      assert.ok(Math.abs(s[name].end - piece.end) < 5 && Math.abs(s[name].start - piece.start) < 5, name);
    }
    assert.deepEqual([s.date, s.weekday], [today.date, today.weekday]);
    assert.deepEqual([+s.rahuKalam.start, +s.rahuKalam.end], [+today.rahuKalam.start, +today.rahuKalam.end]);
    assert.equal(s.rahuKalam.state, date < today.rahuKalam.start ? "later" : date < today.rahuKalam.end ? "now" : "over");
  }
  // Saturday 26 December 2026 in Hyderabad: Rahu Kalam 9:30 to 10:54.
  assert.deepEqual(["03:30", "04:30", "05:30"].map((t) => nowSummary(new Date(`2026-12-26T${t}:00Z`), HYDERABAD).rahuKalam.state), ["later", "now", "over"]);
});

test("a day takes far less than 40 ms", () => {
  const start = performance.now();
  for (let i = 0; i < 100; i++) panchangam(addDays({ year: 2040, month: 1, day: 1 }, i * 9), PLACES.Delhi);
  assert.ok((performance.now() - start) / 100 < 40);
  const again = performance.now();
  for (let i = 0; i < 100; i++) nowSummary(new Date(Date.UTC(2041, 0, 1) + i * 5e8), PLACES.Delhi);
  assert.ok((performance.now() - again) / 100 < 40);
});

/* ---------- the words ---------- */

const words = (lang) => JSON.parse(readFileSync(new URL(`../../src/content/${lang}/panchang.json`, import.meta.url), "utf8"));

test("the words in English, Telugu and Hindi have the same shape and leave nothing out", () => {
  const sizes = { weekdays: 7, tithis: 16, nakshatras: 27, yogas: 27, karanas: 11, months: 12, ritus: 6, samvatsaras: 60, rashis: 12, rashisEnglish: 12 };
  const script = { en: /^[\x20-\x7e]+$/, te: /^[\u0c00-\u0c7f\u200c\d\s.,()]+$/, hi: /^[\u0900-\u097f\d\s.,()-]+$/ };
  const shape = (x) => (typeof x === "string" ? "text" : Array.isArray(x) ? x.length : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])));
  for (const lang of ["en", "te", "hi"]) {
    const w = words(lang);
    for (const [name, size] of Object.entries(sizes)) { assert.equal(w[name].length, size, `${lang} ${name}`); assert.equal(new Set(w[name]).size, size, `${lang} ${name} has a name twice`); }
    assert.deepEqual(Object.keys(w.pakshas), ["shukla", "krishna"]);
    assert.deepEqual(Object.keys(w.ayanas), ["uttarayana", "dakshinayana"]);
    assert.deepEqual(Object.keys(w.grahas), ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"]);
    assert.deepEqual(Object.keys(w.festivals), OBSERVANCES);
    assert.deepEqual(Object.keys(w.events), EVENTS);
    assert.deepEqual(shape(w), shape(words("en")), lang);
    const { rashisEnglish, ...own } = w;
    for (const text of JSON.stringify(own, (k, v) => (typeof v === "string" ? `\u0001${v}\u0001` : v)).match(/\\u0001.*?\\u0001/g).map((x) => x.slice(6, -6))) assert.match(text, script[lang], lang);
    for (const { name, line } of Object.values(w.festivals)) assert.ok(name && line.endsWith(lang === "hi" ? "।" : "."), name);
    assert.equal(new Set(Object.values(w.festivals).map((f) => f.line)).size, OBSERVANCES.length, `${lang}: every festival has its own line`);
    for (const reason of Object.values(w.reasons)) assert.ok(reason.endsWith(lang === "hi" ? "।" : "."), reason);
  }
});
