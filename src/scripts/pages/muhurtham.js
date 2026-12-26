/** Muhurtham finder: occasion and dates in, good days with hours and reasons out. */
import { $, h, put } from "../lib/dom.js";
import { clock, download, formatDay, isoDay, link, memory, readDay, say, text } from "../lib/app.js";
import { placeName, placeSearch, startPlace } from "../lib/place.js";
import { tithiName, todayAt } from "../lib/day-view.js";
import { addDays } from "../astro/core.js";
import { EVENTS, findMuhurthamAsync } from "../astro/muhurtham.js";
import { tithiParts } from "../astro/panchangam.js";

const [w, tools, place] = await Promise.all([text("panchang"), text("tools"), startPlace()]);
const t = tools.muhurtham, form = $("[data-finder]"), out = $("[data-found]"), kept = memory.get("muhurtham", {}), asked = new URLSearchParams(location.search), wanted = asked.get("for");
const ids = Array.isArray(EVENTS) ? EVENTS.map((e) => e.id ?? e) : Object.keys(EVENTS), today = todayAt(place);

const pick = (id, list, value, none) => { const el = h("select", { id }, none && h("option", { value: "" }, none), list.map(([v, name]) => h("option", { value: v }, name))); el.value = value ?? (none ? "" : list[0][0]); return el; };
const event = pick("m-event", ids.map((x) => [x, w.events[x]?.name ?? x]), ids.includes(wanted) ? wanted : ids.includes(kept.event) ? kept.event : ids[0]);
const from = h("input", { id: "m-from", type: "date", value: asked.get("from") ?? isoDay(today) }), to = h("input", { id: "m-to", type: "date", value: asked.get("to") ?? isoDay(addDays(today, 90)) });
const town = placeSearch({ id: "m-place", value: place }), star = pick("m-star", w.nakshatras.map((x, i) => [String(i), x]), kept.star, t.starNone), sign = pick("m-rashi", w.rashis.map((x, i) => [String(i), x]), kept.rashi, t.starNone);
const note = h("p", { class: "error", role: "alert" }), button = h("button", { class: "btn btn-main" }, t.go);
const field = (label, control, hint, full) => h("div", { class: full ? "field full" : "field" }, h("label", { for: (control.input ?? control).id }, label), control.node ?? control, hint && h("small", null, hint));
form.append(h("div", { class: "form-grid" }, field(t.event, event, null, true), field(t.from, from), field(t.to, to), field(t.place, town, null, true), field(t.star, star), field(t.rashi, sign), h("p", { class: "small full quiet" }, t.starHint)), note, button);

/* A nakshatram that lies in one rashi fills in the rashi by itself. */
star.addEventListener("change", () => { const n = Number(star.value), first = Math.floor((n * 4) / 9), last = Math.floor((n * 4 + 3) / 9); if (star.value !== "" && first === last) sign.value = String(first); });

let run = 0;
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = readDay(from.value), b = readDay(to.value), days = a && b ? (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86400000 : NaN;
  note.textContent = !(days >= 0) ? t.wrongOrder : days > 180 ? t.tooLong : town.input.place ? "" : tools.birth.needPlace;
  if (note.textContent) return;
  const mine = ++run, at = town.input.place;
  memory.set("muhurtham", { event: event.value, star: star.value, rashi: sign.value });
  const bar = h("progress", { max: 1, value: 0, "aria-label": t.working });
  button.disabled = true; put(out, h("p", { class: "working" }, t.working, bar)); out.scrollIntoView({ block: "nearest" });
  const list = await findMuhurthamAsync({ event: event.value, from: a, to: b, place: at, birthNakshatra: star.value === "" ? undefined : Number(star.value), birthRashi: sign.value === "" ? undefined : Number(sign.value) }, (part) => { bar.value = typeof part === "number" ? part : part.done / part.total; });
  button.disabled = false;
  if (mine !== run) return;
  const name = w.events[event.value]?.name ?? event.value;
  const title = h("h2", { class: "result-head", tabindex: -1 }, list.length ? (list.length === 1 ? t.foundOne : say(t.found, { n: list.length })) : t.none);
  put(out, title, h("p", { class: "quiet" }, list.length ? `${name}, ${placeName(at)}` : t.noneText), h("ol", { class: "good-days" }, list.map((d) => h("li", { class: d.grade === "best" ? "best" : undefined },
    h("div", { class: "big-date num" }, formatDay(d.ymd, { weekday: "short" }), h("b", null, d.ymd.day), formatDay(d.ymd, { month: "short", year: "numeric" })),
    h("div", null,
      h("h3", null, d.nakshatras.map((i) => w.nakshatras[i]).join(", "), h("span", { class: d.grade === "best" ? "grade is-best" : "grade" }, d.grade === "best" ? t.best : t.good)),
      h("p", { class: "quiet" }, d.tithis.map((i) => tithiName(w, tithiParts(i))).join(", ")),
      h("ul", { class: "hours num" }, d.windows.map((x) => h("li", null, `${clock(x.start, at.tz)}\u00a0– ${clock(x.end, at.tz)}`))),
      h("details", { class: "why" }, h("summary", null, t.why), h("ul", { class: "dots" }, d.reasons.map((r) => h("li", null, w.reasons[r] ?? r))))),
    h("div", { class: "btns" }, h("a", { class: "btn btn-ink btn-small", href: `${link("/book")}?date=${isoDay(d.ymd)}` }, t.plan),
      h("button", { type: "button", class: "btn btn-line btn-small", on: { click: async () => { const { toICS } = await import("../astro/reminders.js"); download(`${event.value}-${isoDay(d.ymd)}.ics`, "text/calendar", toICS([{ title: name, ymd: d.ymd, note: d.windows.map((x) => `${clock(x.start, at.tz)} - ${clock(x.end, at.tz)}`).join(", ") }])); } } }, t.save),
      h("a", { class: "more", href: `${link("/panchangam")}?date=${isoDay(d.ymd)}` }, t.full))))));
  title.focus({ preventScroll: true });
});
/* A link that names the dates shows the days at once. */
if (asked.get("from")) form.requestSubmit();
