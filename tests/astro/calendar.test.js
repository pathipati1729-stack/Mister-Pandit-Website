import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, weekdayOf } from "../../src/scripts/astro/core.js";
import { OBSERVANCES, festivals, monthDays, observancesBetween } from "../../src/scripts/astro/calendar.js";
import { panchangam } from "../../src/scripts/astro/panchangam.js";

const HYDERABAD = { name: "Hyderabad", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" };
const NEW_YORK = { name: "New York", lat: 40.713, lon: -74.006, tz: "America/New_York" };
const SYDNEY = { name: "Sydney", lat: -33.869, lon: 151.209, tz: "Australia/Sydney" };
const TROMSO = { name: "Tromso", lat: 69.649, lon: 18.956, tz: "Europe/Oslo" };
const EKADASHI = OBSERVANCES.filter((id) => id.endsWith("-ekadashi")).slice(2); // without Tholi and Vaikuntha, which are second names
const YEARLY = OBSERVANCES.slice(0, OBSERVANCES.indexOf("kamada-ekadashi")).filter((id) => id !== "vaikuntha-ekadashi");

const short = ({ month, day }) => `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
const numberOf = ({ year, month, day }) => Date.UTC(year, month - 1, day) / 864e5;
const years = new Map();
/** All dates of a year in Hyderabad as { id: ["MM-DD", ...] }. */
function datesOf(year) {
  if (!years.has(year)) years.set(year, festivals(year, HYDERABAD).reduce((all, f) => { (all[f.id] ??= []).push(short(f.ymd)); return all; }, {}));
  return years.get(year);
}

/* ---------- printed dates ---------- */

// Dates of 2026 and 2027 as printed for Hyderabad in the Hindu and Telugu calendars of drikpanchang.com (read on 26
// December 2026). Masa Shivaratri of 2026 is as most Indian lists give it, Subrahmanya Shashthi of 2027 as in the
// holiday list of Andhra Pradesh.
const PRINTED = {
  "ugadi": ["03-19", "04-07"], "sri-rama-navami": ["03-26", "04-15"], "hanuman-jayanti-chaitra": ["04-02", "04-20"],
  "akshaya-tritiya": ["04-19", "05-09"], "narasimha-jayanti": ["04-30", "05-18"], "hanuman-jayanti": ["05-12", "05-31"],
  "vat-purnima": ["06-29", "06-18"], "ratha-yatra": ["07-16", "07-05"], "guru-purnima": ["07-29", "07-18"],
  "naga-panchami": ["08-17", "08-06"], "raksha-bandhan": ["08-28", "08-17"], "varalakshmi-vratam": ["08-28", "08-13"],
  "krishna-ashtami": ["09-04", "08-25"], "vinayaka-chavithi": ["09-14", "09-04"], "anantha-chaturdashi": ["09-25", "09-14"],
  "mahalaya-amavasya": ["10-10", "09-29"], "navaratri": ["10-11", "09-30"], "durga-ashtami": ["10-19", "10-07"],
  "maharnavami": ["10-19", "10-08"], "vijaya-dashami": ["10-20", "10-09"], "atla-taddi": ["10-28", "10-18"],
  "dhana-trayodashi": ["11-06", "10-27"], "naraka-chaturdashi": ["11-08", "10-28"], "deepavali": ["11-08", "10-29"],
  "bhagini-hastha-bhojanam": ["11-11", "10-31"], "nagula-chavithi": ["11-13", "11-02"], "ksheerabdi-dwadashi": ["11-21", "11-11"],
  "karthika-purnima": ["11-24", "11-14"], "subrahmanya-shashthi": [null, "12-04"], "gita-jayanti": ["12-20", "12-09"], "datta-jayanti": ["12-23", "12-13"],
  "makara-sankranti": ["01-14", "01-15"], "vasanta-panchami": ["01-23", "02-11"], "ratha-saptami": ["01-25", "02-13"],
  "maha-shivaratri": ["02-15", "03-06"], "holi": ["03-04", "03-22"], "tholi-ekadashi": ["07-25", "07-14"],
  "kamada-ekadashi": ["03-29", "04-17"], "varuthini-ekadashi": ["04-13", "05-02"], "mohini-ekadashi": ["04-27", "05-16"],
  "apara-ekadashi": ["05-13", "06-01"], "nirjala-ekadashi": ["06-25", "06-14"], "yogini-ekadashi": ["07-10", "06-30"],
  "shayana-ekadashi": ["07-25", "07-14"], "kamika-ekadashi": ["08-09", "07-29"], "shravana-putrada-ekadashi": ["08-23", "08-12"],
  "aja-ekadashi": ["09-07", "08-28"], "parivartini-ekadashi": ["09-22", "09-11"], "indira-ekadashi": ["10-06", "09-26"],
  "papankusha-ekadashi": ["10-22", "10-11"], "rama-ekadashi": ["11-05", "10-25"], "prabodhini-ekadashi": ["11-20", "11-10"],
  "utpanna-ekadashi": ["12-04", "11-24"], "mokshada-ekadashi": ["12-20", "12-09"], "saphala-ekadashi": ["", "01-03 12-23"],
  "pushya-putrada-ekadashi": ["", "01-18"], "shattila-ekadashi": ["01-14", "02-02"], "jaya-ekadashi": ["01-29", "02-17"],
  "vijaya-ekadashi": ["02-13", "03-04"], "amalaki-ekadashi": ["02-27", "03-18"], "papamochani-ekadashi": ["03-15", "04-02"],
  "padmini-ekadashi": ["05-27", ""], "parama-ekadashi": ["06-11", ""],
  "purnima": ["01-03 02-01 03-03 04-02 05-01 05-31 06-29 07-29 08-28 09-26 10-26 11-24 12-24", "01-22 02-20 03-22 04-20 05-20 06-18 07-18 08-17 09-15 10-15 11-14 12-13"],
  "pradosham": [
    "01-01 01-16 01-30 02-14 03-01 03-16 03-30 04-15 04-28 05-14 05-28 06-12 06-27 07-12 07-26 08-10 08-25 09-08 09-24 10-08 10-23 11-06 11-22 12-06 12-21",
    "01-05 01-20 02-03 02-18 03-05 03-20 04-04 04-18 05-04 05-17 06-02 06-16 07-01 07-15 07-31 08-14 08-29 09-13 09-27 10-12 10-27 11-11 11-25 12-11 12-25",
  ],
  "sankashta-chaturthi": ["01-06 02-05 03-06 04-05 05-05 06-03 07-03 08-02 08-31 09-29 10-29 11-27 12-26", "01-25 02-24 03-25 04-24 05-23 06-22 07-22 08-20 09-19 10-18 11-17 12-16"],
  "masa-shivaratri": ["01-16 02-15 03-17 04-15 05-15 06-13 07-12 08-11 09-09 10-08 11-07 12-07", null],
  "mesha-sankranti": ["04-14", "04-14"], "vrishabha-sankranti": ["05-15", "05-15"], "mithuna-sankranti": ["06-15", "06-15"], "karka-sankranti": ["07-16", "07-17"],
  "simha-sankranti": ["08-17", "08-17"], "kanya-sankranti": ["09-17", "09-17"], "tula-sankranti": ["10-17", "10-18"], "vrischika-sankranti": ["11-16", "11-17"],
  "dhanu-sankranti": ["12-16", "12-16"], "kumbha-sankranti": ["02-13", "02-13"], "meena-sankranti": ["03-15", "03-15"],
};
// Where we go another way on purpose.
const OURS = {
  2026: { "sri-rama-navami": "03-27", "varalakshmi-vratam": "08-21", "makara-sankranti": "01-15", "holi": "03-03" }, // as in the lists of both states, below
  2027: { "karka-sankranti": "07-16" }, // the Sun enters 5:48 am, two minutes before sunrise
};

test("the dates of 2026 and 2027 are the printed ones", () => {
  for (const [id, dates] of Object.entries(PRINTED)) dates.forEach((printed, i) => {
    if (printed !== null) assert.equal((datesOf(2026 + i)[id] ?? []).join(" "), OURS[2026 + i][id] ?? printed, `${id} ${2026 + i}`);
  });
});

// General and optional holidays printed by the two states: Andhra Pradesh G.O.Rt.No.2437 of 31 October 2017; Telangana as
// in Telangana Today (2021), greythr.com (2022), Deccan Chronicle of 12 December 2023 (2024) and for 2026, The Hans India for 2027.
const STATES = {
  2018: { "bhogi": "01-14", "makara-sankranti": "01-15", "kanuma": "01-16", "vasanta-panchami": "01-22", "maha-shivaratri": "02-13", "holi": "03-02", "ugadi": "03-18", "sri-rama-navami": "03-25", "ratha-yatra": "07-14", "varalakshmi-vratam": "08-24", "raksha-bandhan": "08-26", "krishna-ashtami": "09-03", "vinayaka-chavithi": "09-13", "mahalaya-amavasya": "10-08", "durga-ashtami": "10-17", "maharnavami": "10-17", "vijaya-dashami": "10-18", "naraka-chaturdashi": "11-06", "deepavali": "11-07", "karthika-purnima": "11-23" },
  2021: { "bhogi": "01-13", "makara-sankranti": "01-14", "kanuma": "01-15", "vasanta-panchami": "02-16", "maha-shivaratri": "03-11", "holi": "03-29", "ugadi": "04-13", "sri-rama-navami": "04-21", "ratha-yatra": "07-12", "varalakshmi-vratam": "08-20", "raksha-bandhan": "08-22", "krishna-ashtami": "08-31", "vinayaka-chavithi": "09-10", "bathukamma": "10-06", "durga-ashtami": "10-13", "maharnavami": "10-14", "vijaya-dashami": "10-15", "naraka-chaturdashi": "11-03", "deepavali": "11-04", "karthika-purnima": "11-19" },
  2022: { "bhogi": "01-14", "makara-sankranti": "01-15", "maha-shivaratri": "03-01", "holi": "03-18", "ugadi": "04-02", "sri-rama-navami": "04-10", "varalakshmi-vratam": "08-05", "raksha-bandhan": "08-12", "krishna-ashtami": "08-20", "vinayaka-chavithi": "08-31", "durga-ashtami": "10-03", "maharnavami": "10-04", "vijaya-dashami": "10-05", "naraka-chaturdashi": "10-24", "deepavali": "10-25", "karthika-purnima": "11-08" },
  2024: { "bhogi": "01-14", "makara-sankranti": "01-15", "kanuma": "01-16", "vasanta-panchami": "02-14", "maha-shivaratri": "03-08", "holi": "03-25", "ugadi": "04-09", "sri-rama-navami": "04-17", "ratha-yatra": "07-07", "varalakshmi-vratam": "08-16", "raksha-bandhan": "08-19", "krishna-ashtami": "08-26", "vinayaka-chavithi": "09-07", "bathukamma": "10-02", "durga-ashtami": "10-10", "maharnavami": "10-11", "vijaya-dashami": "10-12", "naraka-chaturdashi": "10-30", "deepavali": "10-31", "karthika-purnima": "11-15" },
  2026: { "bhogi": "01-14", "makara-sankranti": "01-15", "kanuma": "01-16", "vasanta-panchami": "01-23", "maha-shivaratri": "02-15", "holi": "03-03", "ugadi": "03-19", "sri-rama-navami": "03-27", "ratha-yatra": "07-16", "varalakshmi-vratam": "08-21", "raksha-bandhan": "08-28", "krishna-ashtami": "09-04", "vinayaka-chavithi": "09-14", "durga-ashtami": "10-18", "maharnavami": "10-19", "vijaya-dashami": "10-20", "naraka-chaturdashi": "11-08", "deepavali": "11-08", "karthika-purnima": "11-24" },
  2027: { "bhogi": "01-14", "makara-sankranti": "01-15", "kanuma": "01-16", "vasanta-panchami": "02-11", "maha-shivaratri": "03-06", "holi": "03-22", "ugadi": "04-07", "sri-rama-navami": "04-15", "ratha-yatra": "07-05", "varalakshmi-vratam": "08-13", "raksha-bandhan": "08-17", "vinayaka-chavithi": "09-04", "durga-ashtami": "10-07", "maharnavami": "10-08", "vijaya-dashami": "10-09", "naraka-chaturdashi": "10-28", "deepavali": "10-29", "karthika-purnima": "11-14" },
};
// The two states do not always agree with each other on these four. We keep the day the rule gives, which the all-India lists print too.
const DIFFER = {
  2018: { "krishna-ashtami": "09-02" }, 2021: { "krishna-ashtami": "08-30", "naraka-chaturdashi": "11-04" }, 2022: { "krishna-ashtami": "08-18", "deepavali": "10-24" },
  2024: { "durga-ashtami": "10-11", "naraka-chaturdashi": "10-31" }, 2026: { "durga-ashtami": "10-19" }, 2027: {},
};

test("the holiday lists of Andhra Pradesh and Telangana agree, but for eight known days", () => {
  let same = 0, all = 0;
  for (const [year, list] of Object.entries(STATES)) for (const [id, printed] of Object.entries(list)) {
    const ours = datesOf(Number(year))[id].join(" ");
    assert.equal(ours, DIFFER[year][id] ?? printed, `${id} ${year}`);
    all++; same += Number(ours === printed);
  }
  assert.deepEqual([same, all], [105, 113]);
});

/* ---------- the rules themselves ---------- */

test("every year has each yearly festival exactly once and in the right order of the list", () => {
  for (let year = 2015; year <= 2040; year++) {
    const list = festivals(year, HYDERABAD), dates = datesOf(year);
    for (const id of YEARLY) assert.equal(dates[id]?.length, 1, `${id} ${year}`);
    list.slice(1).forEach((f, i) => {
      const before = list[i], step = numberOf(f.ymd) - numberOf(before.ymd);
      assert.ok(step > 0 || (step === 0 && OBSERVANCES.indexOf(f.id) > OBSERVANCES.indexOf(before.id)), `${year} ${before.id} ${f.id}`);
    });
    assert.ok(list.every((f) => f.ymd.year === year && OBSERVANCES.includes(f.id)));
    // 24 ekadashis in a plain lunar year, two more in an adhika month, never closer than 13 days.
    const fasts = list.filter((f) => EKADASHI.includes(f.id)).map((f) => numberOf(f.ymd));
    assert.ok(fasts.length >= 24 && fasts.length <= 26, `${year}: ${fasts.length} ekadashis`);
    fasts.slice(1).forEach((n, i) => assert.ok(n - fasts[i] >= 13 && n - fasts[i] <= 17, `${year} ${n - fasts[i]}`));
    assert.equal(list.filter((f) => f.id.endsWith("-sankranti")).length, 12);
  }
});

test("each festival has its tithi, on every continent", () => {
  const TITHI = {
    "ugadi": 0, "sri-rama-navami": 8, "hanuman-jayanti-chaitra": 14, "akshaya-tritiya": 2, "narasimha-jayanti": 13, "hanuman-jayanti": 24, "vat-purnima": 14, "ratha-yatra": 1, "guru-purnima": 14,
    "naga-panchami": 4, "raksha-bandhan": 14, "krishna-ashtami": 22, "vinayaka-chavithi": 3, "anantha-chaturdashi": 13, "mahalaya-amavasya": 29, "bathukamma": 29, "navaratri": 0, "durga-ashtami": 7, "maharnavami": 8,
    "vijaya-dashami": 9, "atla-taddi": 17, "dhana-trayodashi": 27, "deepavali": 29, "bhagini-hastha-bhojanam": 1, "nagula-chavithi": 3, "ksheerabdi-dwadashi": 11, "karthika-purnima": 14, "subrahmanya-shashthi": 5,
    "datta-jayanti": 14, "vasanta-panchami": 4, "ratha-saptami": 6, "maha-shivaratri": 28, "purnima": 14, "amavasya": 29, "sankashta-chaturthi": 18, "masa-shivaratri": 28,
  };
  for (const [place, year] of [[HYDERABAD, 2033], [NEW_YORK, 2027], [SYDNEY, 2028]]) {
    const list = festivals(year, place);
    for (const id of YEARLY) assert.equal(list.filter((f) => f.id === id).length, 1, `${place.name} ${id}`);
    for (const { id, ymd } of list) if (id in TITHI) assert.ok(panchangam(ymd, place).tithi.some((t) => t.index === TITHI[id]), `${place.name} ${id} ${short(ymd)}`);
  }
  // The tithi runs at the hour that counts, unless it misses that hour on the days beside it too.
  const HOUR = {
    "ugadi": (p) => +p.sunrise, "navaratri": (p) => +p.sunrise, "durga-ashtami": (p) => +p.sunrise, "vinayaka-chavithi": (p) => (+p.sunrise + +p.sunset) / 2,
    "deepavali": (p) => +p.sunset + 36e5, "maha-shivaratri": (p) => (+p.sunset + +p.nextSunrise) / 2, "masa-shivaratri": (p) => (+p.sunset + +p.nextSunrise) / 2,
  };
  for (const place of [HYDERABAD, NEW_YORK, SYDNEY]) for (const year of [2025, 2029, 2034]) for (const { id, ymd } of festivals(year, place)) if (id in HOUR) {
    const runs = [0, -1, 1].map((n) => { const p = panchangam(addDays(ymd, n), place), at = HOUR[id](p); return p.tithi.some((t) => t.index === TITHI[id] && t.start <= at && t.end > at); });
    assert.ok(runs[0] || !(runs[1] || runs[2]), `${place.name} ${id} ${year}-${short(ymd)}`);
  }
  // Weekday festivals and those that hang on another day.
  for (const place of [HYDERABAD, NEW_YORK, SYDNEY]) {
    const at = Object.fromEntries(festivals(2028, place).map((f) => [f.id, f.ymd]));
    assert.equal(weekdayOf(at["varalakshmi-vratam"]), 5);
    assert.ok(numberOf(at["raksha-bandhan"]) - numberOf(at["varalakshmi-vratam"]) <= 7);
    assert.deepEqual([addDays(at.bhogi, 1), addDays(at["makara-sankranti"], 1)], [at["makara-sankranti"], at.kanuma]);
  }
});

test("Vaikuntha Ekadashi comes only while the Sun is in Dhanu, so a year can have none or two", () => {
  const dates = [2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028].map((year) => (datesOf(year)["vaikuntha-ekadashi"] ?? []).join(" "));
  assert.deepEqual(dates, ["01-06 12-25", "", "01-13", "01-02 12-23", "", "01-10 12-30", "12-20", "", "01-08 12-27"]);
});

test("Shivaratri takes the night that chaturdashi fills when it touches two", () => {
  // 13 February 2018: midnight of the 13th is covered fully, that of the 14th only in part. The other years are the known holidays.
  const known = { 2000: "03-04", 2005: "03-08", 2010: "02-12", 2015: "02-17", 2016: "03-07", 2017: "02-24", 2018: "02-13", 2019: "03-04", 2020: "02-21", 2023: "02-18", 2025: "02-26" };
  for (const [year, day] of Object.entries(known)) assert.equal(datesOf(Number(year))["maha-shivaratri"][0], day, year);
});

test("years with an extra or a lost month keep all their festivals", () => {
  // 2029 has an extra Chaitra: Ugadi waits for the regular one.
  assert.deepEqual(datesOf(2029).ugadi, ["04-14"]);
  // Karthika and Margashira share one lunation in 1963, Pushya and Magha in 1983.
  for (const [from, to] of [[{ year: 1963, month: 3, day: 20 }, { year: 1964, month: 4, day: 10 }], [{ year: 1982, month: 3, day: 20 }, { year: 1983, month: 4, day: 10 }]]) {
    const ids = new Set(observancesBetween(from, to, HYDERABAD).map((o) => o.id));
    for (const id of YEARLY) assert.ok(ids.has(id), `${from.year} ${id}`);
  }
  assert.deepEqual([datesOf(1982).deepavali, datesOf(1983)["maha-shivaratri"]], [["11-15"], ["02-11"]]);
});

test("where the Sun does not rise the list is still complete", () => {
  const ids = new Set(festivals(2027, TROMSO).map((f) => f.id));
  for (const id of YEARLY) assert.ok(ids.has(id), id);
});

/* ---------- the wall calendar ---------- */

test("the month view says the same as the panchangam and the festival list", () => {
  for (const [place, year] of [[HYDERABAD, 2026], [NEW_YORK, 2027]]) {
    const all = [];
    for (let month = 1; month <= 12; month++) {
      const days = monthDays({ year, month }, place);
      assert.equal(days.length, new Date(Date.UTC(year, month, 0)).getUTCDate());
      days.forEach((d, i) => {
        const p = panchangam(d.ymd, place);
        assert.deepEqual(d.ymd, { year, month, day: i + 1 });
        assert.equal(d.weekday, p.weekday);
        assert.deepEqual([d.tithi.index, d.tithi.paksha, d.tithi.number], [p.tithi[0].index, p.tithi[0].paksha, p.tithi[0].number], short(d.ymd));
        assert.equal(d.nakshatra.index, p.nakshatra[0].index, short(d.ymd));
        assert.ok(Math.abs(d.tithi.end - p.tithi[0].end) < 5 && Math.abs(d.nakshatra.end - p.nakshatra[0].end) < 5, short(d.ymd));
        assert.deepEqual(d.month, { index: p.month.index, adhika: p.month.adhika }, short(d.ymd));
        for (const id of d.observances) all.push({ id, ymd: d.ymd });
      });
    }
    assert.deepEqual(all, festivals(year, place));
  }
});

test("a month takes less than 700 ms and a year less than 3 seconds", () => {
  const place = { ...HYDERABAD, lat: 16.3 };
  const start = performance.now();
  assert.equal(monthDays({ year: 2044, month: 2 }, place).length, 29);
  const month = performance.now() - start;
  festivals(2045, place);
  assert.ok(month < 700, `month ${month} ms`);
  assert.ok(performance.now() - start - month < 3000);
});
