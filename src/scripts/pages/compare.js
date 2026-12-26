/** Two birth charts side by side, and where the grahas of one fall for the other. */
import { $, breathe, h, put } from "../lib/dom.js";
import { formatDate, formatDay, memory, say, text } from "../lib/app.js";
import { birthForm } from "../lib/birth-form.js";
import { chart } from "../lib/chart.js";
import { placeName } from "../lib/place.js";
import { kundali } from "../astro/kundali.js";
import { compareCharts } from "../astro/matching.js";

const [w, tools, kw] = await Promise.all([text("panchang"), text("tools"), text("kundali")]);
const t = tools.compare, k = tools.kundali, words = { ...w, lagna: k.lagna, retroMark: k.retroMark }, root = $("[data-compare]"), form = $("[data-form]", root), out = $("[data-result]", root);
const one = birthForm(tools.birth, { value: memory.get("birth") }), two = birthForm(tools.birth, {});
form.append(h("div", { class: "panel" }, h("h2", null, t.first), one.node), h("div", { class: "panel" }, h("h2", null, t.second), two.node), h("button", { class: "btn btn-main" }, t.go));
const GRAHAS = Object.keys(w.grahas), style = memory.get("chart-style", "south"), point = (id) => (id === "lagna" ? k.lagna : w.grahas[id]);

function person(d, x, name) {
  const rashis = Object.fromEntries(GRAHAS.map((id) => [id, x.grahas[id].rashi]));
  return h("section", null, h("h2", null, name), h("p", { class: "quiet" }, `${formatDay(d.birth)}, ${placeName(d.place)}`),
    chart({ lagna: x.lagna.rashi, rashis, retro: GRAHAS.filter((id) => x.grahas[id].retro), words, style, label: `${name}. ${k.lagna}: ${w.rashis[x.lagna.rashi]}. ${GRAHAS.map((id) => `${w.grahas[id]}: ${w.rashis[rashis[id]]}`).join(". ")}`, centre: [name, formatDay(d.birth)] }),
    h("dl", { class: "points" }, [[k.lagna, w.rashis[x.lagna.rashi]], [k.rashi, w.rashis[x.grahas.moon.rashi]], [k.nakshatra, w.nakshatras[x.grahas.moon.nakshatra]], [t.dashas, x.running ? `${w.grahas[x.running.maha.lord]}, ${w.grahas[x.running.antar.lord]} (${formatDate(x.running.antar.end, d.place.tz, { month: "short", year: "numeric" })})` : "–"]].map(([a, b]) => h("div", null, h("dt", null, a), h("dd", null, b)))));
}
function overlay(title, map) {
  const by = Array.from({ length: 12 }, (_, i) => GRAHAS.filter((id) => map[id] === i + 1)).map((ids, i) => [i + 1, ids]).filter(([, ids]) => ids.length);
  return h("section", null, h("h3", null, title), h("ul", { class: "overlay" }, by.map(([n, ids]) => h("li", null, h("b", null, say(t.house, { n })), h("span", null, h("strong", null, ids.map((id) => w.grahas[id]).join(", ")), h("small", null, kw.compare.overlay[n - 1]))))));
}
function show(a, b) {
  const x = kundali(a.birth, a.place), y = kundali(b.birth, b.place), c = compareCharts(x, y), names = [a.name || t.person1, b.name || t.person2];
  const pairs = c.placements.map((p) => h("div", null, h("dt", null, point(p.id)), h("dd", null, `${names[0]}: ${w.rashis[p.a]}. ${names[1]}: ${w.rashis[p.b]}.`, h("small", null, kw.compare.relations[p.relation]))));
  const links = c.crossings.map((p) => say(p.relation === "same" ? t.links.together : t.links.opposite, { a: names[0], b: names[1], ga: point(p.a), gb: point(p.b) }));
  const title = h("h2", { tabindex: -1 }, t.same);
  put(out, h("div", { class: "side-by-side" }, person(a, x, names[0]), person(b, y, names[1])),
    h("div", { class: "panel" }, title, h("dl", { class: "points pairs" }, pairs), links.length ? h("ul", { class: "dots" }, links.map((l) => h("li", null, l))) : h("p", null, t.nothing), c.running.lords && h("p", null, kw.compare.lords[c.running.lords])),
    h("div", { class: "side-by-side overlays" }, overlay(say(t.overlay, { a: names[0], b: names[1] }), c.overlays.aInB), overlay(say(t.overlay, { a: names[1], b: names[0] }), c.overlays.bInA)),
    h("div", { class: "btns no-print" }, h("button", { type: "button", class: "btn btn-line", on: { click: () => { put(out); form.hidden = false; form.scrollIntoView({ block: "start" }); } } }, t.again), h("button", { type: "button", class: "btn btn-line", on: { click: () => print() } }, tools.kundali.print)));
  form.hidden = true; title.focus({ preventScroll: true }); out.scrollIntoView();
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = one.read(); if (!a) return;
  const b = two.read(); if (!b) return;
  put(out, h("p", { class: "working" }, k.working), h("div", { class: "bones bones-text" })); await breathe(); show(a, b);
});
