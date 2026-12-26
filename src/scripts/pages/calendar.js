/** The month as a Telugu wall calendar. */
import { $, breathe, h, icon, put } from "../lib/dom.js";
import { formatDay, isoDay, link, readDay, sameDay, text } from "../lib/app.js";
import { choosePlace, placeName, startPlace } from "../lib/place.js";
import { monthName, tithiName, todayAt } from "../lib/day-view.js";
import { festivalGroup } from "../lib/festival-groups.js";
import { work } from "../lib/background.js";
import { weekdayOf } from "../astro/core.js";
import { panchangam, tithiParts } from "../astro/panchangam.js";

const [w, tools] = await Promise.all([text("panchang"), text("tools")]);
const t = tools.calendar, root = $("[data-month]");
let turn = 0, place = await startPlace(), at = readDay(`${new URLSearchParams(location.search).get("month")}-01`) ?? { ...todayAt(place), day: 1 };

const tithi = (x) => (typeof x === "number" ? tithiName(w, tithiParts(x)) : tithiName(w, x));
async function show() {
  const today = todayAt(place), step = (n) => { const m = at.month - 1 + n; at = { year: at.year + Math.floor(m / 12), month: ((m % 12) + 12) % 12 + 1, day: 1 }; history.replaceState(null, "", `?month=${isoDay(at).slice(0, 7)}`); show(); };
  const title = h("h2", null, formatDay(at, { month: "long", year: "numeric" }));
  const bar = h("div", { class: "month-bar" }, h("div", null,
    h("button", { type: "button", class: "icon-button", "aria-label": t.prev, on: { click: () => step(-1) } }, icon("left")), title,
    h("button", { type: "button", class: "icon-button", "aria-label": t.next, on: { click: () => step(1) } }, icon("right"))),
  h("div", null, h("button", { type: "button", class: "text-button", on: { click: () => choosePlace(place, (p) => { place = p; show(); }) } }, placeName(place)),
    h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { at = { ...todayAt(place), day: 1 }; history.replaceState(null, "", location.pathname); show(); } } }, t.thisMonth),
    h("button", { type: "button", class: "btn btn-line btn-small no-phone", on: { click: () => print() } }, t.print)));
  put(root, bar, h("p", { class: "sr" }, t.working), h("div", { class: "bones bones-month" }));
  await breathe();
  const mine = ++turn, days = await work("monthDays", { year: at.year, month: at.month }, place);
  if (mine !== turn) return;
  const first = panchangam({ ...at, day: 1 }, place), last = panchangam(days.at(-1).ymd ?? { ...at, day: days.length }, place);
  const lunar = [...new Set([first, last].filter(Boolean).map((p) => monthName(w, p.month)))].join(" – ");
  const cells = days.map((d, i) => {
    const ymd = d.ymd ?? { ...at, day: i + 1 }, wd = weekdayOf(ymd), kept = (d.observances ?? d.festivals ?? []).filter((id) => w.festivals[id]);
    return h("a", { href: `${link("/panchangam")}?date=${isoDay(ymd)}`, class: [wd === 0 || kept.some((id) => festivalGroup(id) === "main") ? "red" : "", sameDay(ymd, today) ? "is-today" : ""].join(" ").trim() },
      h("span", { class: "n num" }, ymd.day), h("span", { class: "wd" }, w.weekdays[wd]), h("span", null, tithi(d.tithi)), h("span", null, w.nakshatras[d.nakshatra?.index ?? d.nakshatra]), kept.map((id) => h("span", { class: festivalGroup(id) === "main" ? "feast" : "feast is-small" }, w.festivals[id].name)));
  });
  const lead = weekdayOf({ ...at, day: 1 }), tail = (7 - ((lead + cells.length) % 7)) % 7;
  put(root, bar, h("p", { class: "month-lunar" }, first ? `${lunar}, ${w.samvatsaras[first.samvatsara]}` : ""), h("div", { class: "month-grid" },
    w.weekdays.map((d) => h("div", { class: "week" }, d)), Array.from({ length: lead }, () => h("div", { class: "blank" })), cells, Array.from({ length: tail }, () => h("div", { class: "blank" }))));
}
show();
