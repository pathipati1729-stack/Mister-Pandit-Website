/** The first-choice days of a whole year for one occasion, as a printed Panchangam lists them. `astro` holds the engines (see build.mjs). */
const MINUTE = 60e3;
const key = ({ year, month, day }) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export const localDay = (astro, ms, place) => { const { year, month, day } = astro.utcToLocal(new Date(ms), place.tz); return { year, month, day }; };

/**
 * The finder gives calendar days, which end at midnight. Here hours that go on after
 * midnight are joined again, cut at sunrise, and put under the day whose sunrise came
 * before them. `night` says that all hours of the day come after midnight.
 *
 * @returns {{days: {ymd, spans: {start: number, end: number}[], night: boolean}[], others: Set<number>}}
 * `others` holds the months (1 to 12) in which the finder has second-choice days.
 */
export function firstChoiceDays(astro, event, year, place) {
  const sunrise = (ymd) => astro.sunTimes(ymd, place).sunrise.getTime(), on = (ms) => localDay(astro, ms, place);
  /* The finder looks at half a year at most, so the year is asked for in three parts. */
  const parts = [[1, 1, 5, 31], [6, 1, 10, 31], [11, 1, 12, 31]].map(([a, b, x, y]) => [{ year, month: a, day: b }, { year, month: x, day: y }]);
  const found = parts.flatMap(([from, to]) => astro.findMuhurtham({ event, from, to, place })), joined = [];
  for (const { start, end } of found.filter((d) => d.grade === "best").flatMap((d) => d.windows).sort((a, b) => a.start - b.start)) {
    const last = joined.at(-1);
    if (last && start - last.end < MINUTE) last.end = +end; else joined.push({ start: +start, end: +end });
  }
  const days = new Map();
  for (const span of joined.flatMap((x) => { const up = sunrise(on(x.start)); return x.start < up && x.end > up ? [{ start: x.start, end: up }, { start: up, end: x.end }] : [x]; })) {
    const own = on(span.start), ymd = span.start < sunrise(own) ? astro.addDays(own, -1) : own;
    if (!days.has(key(ymd))) days.set(key(ymd), { ymd, spans: [] });
    days.get(key(ymd)).spans.push(span);
  }
  return {
    days: [...days.values()].map((d) => ({ ...d, night: d.spans.every((x) => key(on(x.start)) !== key(d.ymd)) })),
    others: new Set(found.filter((d) => d.grade !== "best").map((d) => d.ymd.month)),
  };
}
