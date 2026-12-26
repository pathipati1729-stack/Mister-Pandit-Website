/** How a day of the Panchangam is written and drawn. Used on the home page and on the Panchangam page. */
import { h } from "./dom.js";
import { clock, clockOn, dayIn, formatDate, formatDay, sameDay, say } from "./app.js";

export const tithiName = (w, t) => (t.number === 15 && t.paksha === "krishna" ? w.tithis[15] : w.tithis[t.number - 1]);
export const monthName = (w, m) => (m.adhika ? `${w.adhika} ${w.months[m.index]}` : w.months[m.index]);

/** "Tadiya, until 8:14 pm" for each piece of the day. */
export function pieces(list, name, tz, ymd, t) {
  return list.map((p, i) => h("span", { class: i ? "then" : "first" }, h("b", null, name(p)), i === list.length - 1 && list.length > 1 && p.end > list[0].start.getTime() + 86400000 ? "" : [" ", h("span", { class: "nowrap" }, say(t.until, { time: clockOn(p.end, tz, ymd) }))]));
}
/** "9:30 am – 10:53 am". The weekday is added when the time falls on another date than `ymd`: a day of the Panchangam runs to the next sunrise. */
export const span = (p, tz, ymd) => `${clock(p.start, tz)}\u00a0– ${clock(p.end, tz)}${ymd && !sameDay(dayIn(p.start, tz), ymd) ? `, ${formatDate(p.start, tz, { weekday: "short" })}` : ""}`;

/** Two periods that touch each other are shown as one. */
export const joined = (list) => list.reduce((out, x) => { const last = out.at(-1); if (last && x.start - last.end < 60000) last.end = x.end; else out.push({ ...x }); return out; }, []);

/**
 * The day from sunrise to sunset as one line, with the times to use and to avoid.
 * Colour is never the only sign: every block is also written out with its time.
 */
export function dayLine(p, words, t, now = new Date()) {
  const { tz } = p.place, from = p.sunrise.getTime(), to = p.sunset.getTime();
  const at = (d) => `${Math.max(0, Math.min(100, ((d - from) / (to - from)) * 100))}%`;
  const inside = (x) => x && x.end > p.sunrise && x.start < p.sunset;
  const block = (kind, name, x) => inside(x) && h("li", { class: kind, css: { "--from": at(x.start), "--to": at(x.end) } }, h("i", { "aria-hidden": "true" }), h("span", null, h("b", null, name), " ", span(x, tz, p.date)));
  const list = [
    block("bad", t.rahu, p.rahuKalam), block("bad", t.yama, p.yamagandam), block("mid", t.gulika, p.gulika),
    ...joined(p.durmuhurtham).map((x) => block("bad", t.dur, x)), ...p.varjyam.map((x) => block("bad", t.varjyam, x)),
    block("good", t.abhijit, p.abhijit), ...p.amritaKalam.map((x) => block("good", t.amrita, x)),
  ].filter(Boolean);
  const running = now > p.sunrise && now < p.sunset;
  return h("div", { class: "line-box" },
    h("div", { class: "line-ends num" }, h("span", null, `${t.sunrise} ${clock(p.sunrise, tz)}`), h("span", null, `${t.sunset} ${clock(p.sunset, tz)}`)),
    h("div", { class: "line-track" }, h("ul", { class: "line num" }, list), running && h("div", { class: "line-now", css: { "--from": at(now) } }, h("span", { class: "num" }, say(t.now, { time: clock(now, tz) })))),
    h("p", { class: "line-key small" }, h("span", { class: "good" }, t.keyGood), h("span", { class: "bad" }, t.keyBad), h("span", { class: "mid" }, t.keyMid)));
}

export const dayTitle = (p) => formatDay(p.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const todayAt = (place) => dayIn(new Date(), place.tz);
