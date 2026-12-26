/** Festival list: choose the year and the kind, work it out for another place, and save dates to the phone's calendar. */
import { $, $$, h, icon, put } from "../lib/dom.js";
import { download, formatDay, isoDay, memory, say, text } from "../lib/app.js";
import { choosePlace, HOME, placeName } from "../lib/place.js";
import { work } from "../lib/background.js";
import { festivalGroup } from "../lib/festival-groups.js";

const [w, tools] = await Promise.all([text("panchang"), text("tools")]);
const t = tools.festivals, root = $("[data-festivals]"), box = $("[data-fest-list]", root), note = $("[data-fest-note]", root);
const pages = JSON.parse($("[data-fest-pages]", root).textContent);
let place = HOME, year = Number($("input[name=year]:checked", root).value), group = "main", run = 0;
const done = new Map();

async function dates() {
  const key = `${year}|${place.lat}|${place.lon}`;
  if (!done.has(key)) { box.setAttribute("aria-busy", "true"); done.set(key, await work("festivals", year, place)); }
  return done.get(key).filter((f) => festivalGroup(f.id) === group);
}
const save = async (list, name) => {
  const { toICS } = await import("../astro/reminders.js");
  download(`${name}.ics`, "text/calendar", toICS(list.map((f) => ({ title: w.festivals[f.id]?.name ?? f.id, ymd: f.ymd, note: w.festivals[f.id]?.line }))));
};
async function show() {
  const mine = ++run, list = await dates();
  if (mine !== run) return;
  box.removeAttribute("aria-busy");
  const now = new Date(), today = isoDay({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  note.textContent = say(t.note, { place: placeName(place) });
  put(box, h("div", { class: "fest-year is-chosen" }, h("h2", { class: "num" }, String(year)), h("ol", null, list.map((f) => h("li", { class: isoDay(f.ymd) < today ? "over" : undefined },
    h("time", { datetime: isoDay(f.ymd) }, h("b", { class: "num" }, f.ymd.day), h("span", null, formatDay(f.ymd, { month: "short" }))),
    h("div", null, h("h3", null, pages[f.id] ? h("a", { href: pages[f.id] }, w.festivals[f.id].name) : w.festivals[f.id]?.name ?? f.id), h("p", null, w.festivals[f.id]?.line ?? "")),
    h("p", { class: "fest-day" }, formatDay(f.ymd, { weekday: "long" })),
    h("button", { type: "button", class: "icon-button", "aria-label": `${t.add}: ${w.festivals[f.id]?.name ?? f.id}`, title: t.add, on: { click: () => save([f], f.id) } }, icon("plus"))))),
  h("p", { class: "mt" }, h("button", { type: "button", class: "btn btn-line", on: { click: () => save(list, `mister-pandit-${group}-${year}`) } }, t.addAll))));
}
for (const r of $$("input[type=radio]", root)) r.addEventListener("change", () => { if (r.name === "year") year = Number(r.value); else group = r.value; show(); });
$("[data-mine]", root).addEventListener("click", () => choosePlace(memory.get("place"), (p) => { place = p; show(); }));
show();
