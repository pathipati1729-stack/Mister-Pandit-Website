/**
 * Yearly dates for family days, and the calendar file that carries them to a phone.
 *
 * A day can be kept every year in three ways:
 * - "tithi", for a remembrance day (aabdhikam): the tithi and the lunar month
 *   that were running at the time given. Each year it is the day on which that
 *   tithi runs in the afternoon (aparahna), the longer one if it does so on two
 *   days. A short tithi that misses the afternoon, or never sees a sunrise
 *   (kshaya), is kept on the day it began, so no year is ever skipped.
 * - "nakshatra", for a birthday: the birth star in the same lunar month, on the
 *   day that begins with it. When the star comes twice in the month, the day
 *   nearer to the birth tithi is taken.
 * - "date": the same calendar date. 29 February becomes 28 February.
 *
 * In a year with an extra month (adhika) the regular month is used, not the
 * extra one. Only a remembrance of someone who passed away in an adhika month
 * goes back to the adhika month in the years when that same one comes again.
 */
import { NAKSHATRA_ARC, addDays, angleDiff, localToUtc, norm360, utcToLocal } from "./core.js";
import { choose, daysOf } from "./calendar.js";
import { ANGLE, angleAt, lunarMonthAt, whenAngle } from "./panchangam.js";

const DAY = 864e5;
const numberOf = ({ year, month, day }) => Date.UTC(year, month - 1, day) / DAY;
const datePart = ({ year, month, day }) => ({ year, month, day });

/** The lunar month, the tithi and the star that were running at the time given. */
export function dayOf({ ymd, hour = 12, minute = 0, place }) {
  const moment = localToUtc({ ...datePart(ymd), hour, minute }, place.tz).getTime();
  return { month: lunarMonthAt(moment), tithi: Math.floor(angleAt(ANGLE.tithi, moment) / 12), nakshatra: Math.floor(angleAt(ANGLE.moon, moment) / NAKSHATRA_ARC) };
}

/**
 * The next `count` yearly dates as [{ ymd }], from today on, or from `from` when
 * given. The day itself is not in the list; the first date is about a year after it.
 */
export function yearlyDates({ kind, ymd, hour = 12, minute = 0, place, count = 10, from }) {
  const first = Math.max(numberOf(from ?? utcToLocal(new Date(), place.tz)), numberOf(ymd) + 300);
  const out = [];
  if (kind === "date") {
    for (let year = ymd.year + 1; out.length < count; year++) {
      const leap = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;
      const next = { year, month: ymd.month, day: ymd.month === 2 && ymd.day === 29 && !leap ? 28 : ymd.day };
      if (numberOf(next) >= first) out.push({ ymd: next });
    }
    return out;
  }

  const moment = localToUtc({ ...datePart(ymd), hour, minute }, place.tz).getTime();
  const born = lunarMonthAt(moment), phase = angleAt(ANGLE.tithi, moment);
  const star = Math.floor(angleAt(ANGLE.moon, moment) / NAKSHATRA_ARC), days = daysOf(place);
  const dayIn = kind === "tithi" ? (month) => tithiDay(days, month, Math.floor(phase / 12)) : (month) => starDay(days, month, star, phase);

  let kept = false; // the adhika month of this name has been used, so its regular month is passed over
  for (let month = lunarMonthAt(first * DAY - 70 * DAY); out.length < count; month = lunarMonthAt(month.end + DAY)) {
    if (month.index !== born.index && month.kshaya !== born.index) continue;
    if (month.adhika) {
      if (kind !== "tithi" || !born.adhika) continue;
      kept = true;
    } else if (kept) {
      kept = false;
      continue;
    }
    const day = dayIn(month);
    if (day.n >= first) out.push({ ymd: day.ymd });
  }
  return out;
}

function tithiDay(days, month, tithi) {
  const begin = (k) => whenAngle(ANGLE.tithi, (k % 30) * 12, month.start + (month.end - month.start) * (k / 30));
  return choose(days, begin(tithi), begin(tithi + 1), "afternoon", "more", "first");
}

function starDay(days, month, star, phase) {
  const from = month.start - DAY, middle = (star + 0.5) * NAKSHATRA_ARC;
  const found = [];
  for (let t = from + (norm360(middle - angleAt(ANGLE.moon, from)) / ANGLE.moon.speed) * DAY; t < month.end + DAY; t += 27.32 * DAY) {
    const edge = (n) => whenAngle(ANGLE.moon, ((star + n) % 27) * NAKSHATRA_ARC, t + (n - 0.5) * DAY);
    const day = choose(days, edge(0), edge(1), "sunrise", "first", "first");
    if (day.sunrise >= month.start && day.sunrise < month.end) found.push({ day, away: Math.abs(angleDiff(angleAt(ANGLE.tithi, t), phase)) });
  }
  return found.reduce((a, b) => (b.away < a.away ? b : a)).day;
}

/* ---------- calendar file ---------- */

const encoder = new TextEncoder();
const compact = ({ year, month, day }) => `${String(year).padStart(4, "0")}${String(month).padStart(2, "0")}${String(day).padStart(2, "0")}`;
const plain = (text) => String(text).replace(/\\/g, "\\\\").replace(/[;,]/g, "\\$&").replace(/\r\n?|\n/g, "\\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");

/** Lines may hold 75 bytes. A longer one goes on after a line break and a space; a letter is never cut in two. */
function fold(line) {
  const parts = [];
  let part = "", size = 0;
  for (const letter of line) {
    const n = encoder.encode(letter).length;
    if (size + n > 75) { parts.push(part); part = " "; size = 1; }
    part += letter; size += n;
  }
  return [...parts, part].join("\r\n");
}

/** The same title on the same day always gets the same id, so that saving twice does not make two entries. */
function idOf(title, date) {
  let hash = 0x811c9dc5;
  for (const byte of encoder.encode(title)) hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  return `${date}-${hash.toString(16).padStart(8, "0")}@misterpandit.com`;
}

/**
 * An iCalendar file for [{ title, ymd, note }]: all-day events with a reminder
 * at 9 in the morning, two days before.
 */
export function toICS(events, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mister Pandit//misterpandit.com//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const { title, ymd, note } of events) {
    const date = compact(ymd), name = plain(title);
    lines.push("BEGIN:VEVENT", `UID:${idOf(title, date)}`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${date}`, `DTEND;VALUE=DATE:${compact(addDays(ymd, 1))}`, `SUMMARY:${name}`);
    if (note) lines.push(`DESCRIPTION:${plain(note)}`);
    lines.push("TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${name}`, "TRIGGER:-P1DT15H", "END:VALARM", "END:VEVENT");
  }
  return `${[...lines, "END:VCALENDAR"].map(fold).join("\r\n")}\r\n`;
}
