/** Yearly dates by nakshatram, tithi or calendar date, saved to the phone's own calendar. */
import { $, h, put } from "../lib/dom.js";
import { download, formatDay, isoDay, memory, readDay, say, text } from "../lib/app.js";
import { placeSearch, startPlace } from "../lib/place.js";
import { monthName, tithiName } from "../lib/day-view.js";
import { tithiParts } from "../astro/panchangam.js";
import { dayOf, toICS, yearlyDates } from "../astro/reminders.js";

const [tools, w, place] = await Promise.all([text("tools"), text("panchang"), startPlace()]);
const t = tools.reminders, b = tools.birth, root = $("[data-reminders]");
let mine = memory.get("reminders", []);
const today = () => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }; };
const daysTo = (d) => { const n = today(); return Math.round((Date.UTC(d.year, d.month - 1, d.day) - Date.UTC(n.year, n.month - 1, n.day)) / 86400000); };
const inDays = (d) => { const n = daysTo(d); return n === 0 ? t.today : n === 1 ? t.tomorrow : say(t.days, { n }); };
const full = (d) => formatDay(d, { weekday: "short", day: "numeric", month: "long", year: "numeric" });

const who = h("input", { id: "r-who", maxlength: 60, "aria-describedby": "r-who-hint" }), date = h("input", { id: "r-date", type: "date", min: "1900-01-01", max: "2099-12-31", required: true }), time = h("input", { id: "r-time", type: "time", value: "12:00" });
const town = placeSearch({ id: "r-place", value: place }), hint = h("p", { class: "small quiet" }, t.kindHint.nakshatra), error = h("p", { class: "error", role: "alert" });
const kinds = h("div", { class: "choices" }, Object.entries(t.kinds).map(([k, name], i) => h("label", { class: "choice" }, h("input", { type: "radio", name: "kind", value: k, checked: i === 0, on: { change: () => { hint.textContent = t.kindHint[k]; timeBox.hidden = k === "date"; } } }), h("span", null, name))));
const timeBox = h("div", { class: "field" }, h("label", { for: "r-time" }, t.time), time);
const out = h("div", { "aria-live": "polite" }), list = h("div", { class: "my-list" });
const form = h("form", { class: "panel", novalidate: true }, h("div", { class: "field" }, h("label", { for: "r-who" }, t.who), who, h("small", { id: "r-who-hint" }, t.whoHint)), h("fieldset", { class: "field" }, h("legend", null, t.kind), kinds, hint),
  h("div", { class: "form-grid" }, h("div", { class: "field" }, h("label", { for: "r-date" }, t.date), date), timeBox, h("div", { class: "field full" }, h("label", { for: "r-place" }, t.place), town.node)), error, h("button", { class: "btn btn-main" }, t.go));
/** "Shravanam, Shukla Paksham, Dashami" or "Moola, in Shravanam": what the years are counted by. */
const found = (kind, day) => { const d = dayOf(day), at = tithiParts(d.tithi); return say(t.found[kind], { month: monthName(w, d.month), paksha: w.pakshas[at.paksha], tithi: tithiName(w, at), star: w.nakshatras[d.nakshatra] }); };
const events = (name, dates) => dates.map((d) => ({ title: name, ymd: d }));

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const ymd = readDay(date.value), [hour, minute] = (time.value || "12:00").split(":").map(Number), kind = new FormData(form).get("kind");
  if (!ymd) { error.textContent = b.needDate; date.focus(); return; }
  if (!town.input.place) { error.textContent = b.needPlace; town.input.focus(); return; }
  error.textContent = "";
  const dates = yearlyDates({ kind, ymd, hour, minute, place: town.input.place, count: 11 }).map((x) => x.ymd ?? x).filter((d) => daysTo(d) >= 0).slice(0, 10), name = who.value.trim() || t.kinds[kind];
  put(out, h("section", { class: "found-dates" }, h("h2", null, name), kind !== "date" && h("p", { class: "quiet" }, found(kind, { ymd, hour, minute, place: town.input.place })), h("p", { class: "lede" }, say(t.next, { date: full(dates[0]) }), ` (${inDays(dates[0])})`), h("h3", null, t.list), h("ol", { class: "date-list num" }, dates.map((d) => h("li", null, full(d)))),
    h("div", { class: "btns" }, h("button", { type: "button", class: "btn btn-ink btn-small", on: { click: () => download(`${name}.ics`, "text/calendar", toICS(events(name, dates))) } }, t.add),
      h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { mine = [...mine.filter((x) => x.name !== name), { name, dates: dates.map(isoDay) }]; memory.set("reminders", mine); showList(); } } }, t.keep))));
});
function showList() {
  const rows = mine.map((x) => ({ ...x, next: x.dates.map(readDay).find((d) => daysTo(d) >= 0) })).filter((x) => x.next).sort((x, y) => daysTo(x.next) - daysTo(y.next));
  put(list, h("h2", null, t.mine), rows.length ? h("ul", null, rows.map((x) => h("li", null, h("b", null, x.name), h("span", null, `${full(x.next)} (${inDays(x.next)})`), h("button", { type: "button", class: "text-button", "aria-label": `${t.remove}: ${x.name}`, on: { click: () => { mine = mine.filter((y) => y.name !== x.name); memory.set("reminders", mine); showList(); } } }, t.remove)))) : h("p", null, t.empty),
    rows.length > 0 && h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => download("mister-pandit-reminders.ics", "text/calendar", toICS(rows.flatMap((x) => events(x.name, x.dates.map(readDay))))) } }, t.saveAll), h("p", { class: "small quiet" }, t.privacy));
}
root.append(h("div", null, form, out), list);
showList();
