/** The Kundali page and the sample. Everything is worked out here, on the visitor's own device. */
import { $, $$, breathe, h, icon, put } from "../lib/dom.js";
import { clock, formatDate, formatDay, handover, memory, readDay, say, text } from "../lib/app.js";
import { birthForm, fromSaved } from "../lib/birth-form.js";
import { chart } from "../lib/chart.js";
import { GRAHA_COLOURS } from "../lib/graha-colours.js";
import { placeName } from "../lib/place.js";
import { tithiName } from "../lib/day-view.js";
import { kundali } from "../astro/kundali.js";
import { VARGAS } from "../astro/vargas.js";

const [w, tools, kw] = await Promise.all([text("panchang"), text("tools"), text("kundali")]);
const t = tools.kundali, words = { ...w, lagna: t.lagna, retroMark: t.retroMark }, root = $("[data-kundali]"), out = $("[data-result]", root), start = $("[data-start]", root);
const GRAHAS = Object.keys(w.grahas), g = (id) => w.grahas[id], list = (ids) => ids.map(g).join(", ");
const longDate = (d, tz) => formatDate(d, tz, { day: "numeric", month: "short", year: "numeric" });
let style = memory.get("chart-style", document.documentElement.lang === "hi" ? "north" : "south");

const section = (id, title, cls, ...kids) => h("section", { id, class: `k-part ${cls}` }, h("div", { class: "wrap" }, h("h2", null, title), kids));
const row = (a, ...b) => b.some(Boolean) && h("div", null, h("dt", null, a), h("dd", null, b));
const table = (head, rows, cls = "") => h("div", { class: "table-scroll", tabindex: 0 }, h("table", { class: cls }, h("thead", null, h("tr", null, head.map((x) => h("th", { scope: "col", class: Array.isArray(x) && x[1] }, Array.isArray(x) ? x[0] : x)))), h("tbody", null, rows)));
/** South or North Indian. There are two of these on the page, and each follows the other. */
const styles = (name) => h("div", { class: "choices no-print", role: "group", "aria-label": t.style }, ["south", "north"].map((x) => h("label", { class: "choice" }, h("input", { type: "radio", name, value: x, checked: style === x, on: { change: () => { style = x; memory.set("chart-style", x); for (const i of $$(`input[value="${x}"]`, out)) i.checked = true; for (const f of redraws) f(); } } }), h("span", null, t[x]))));
const redraws = new Set();

/* ---------- the chart with a house beside it ---------- */
function chartPart(k, d, title) {
  const box = h("div", { class: "k-chart" }), side = h("div", { class: "k-house", "aria-live": "polite" });
  let house = 1;
  const rashis = Object.fromEntries(GRAHAS.map((x) => [x, k.grahas[x].rashi])), retro = GRAHAS.filter((x) => k.grahas[x].retro);
  const read = `${t.lagna}: ${w.rashis[k.lagna.rashi]}. ${GRAHAS.map((x) => `${g(x)}: ${w.rashis[rashis[x]]}`).join(". ")}`;
  function draw() {
    put(box, chart({ lagna: k.lagna.rashi, rashis, retro, words, style, label: read, chosen: house, onHouse: (n) => { house = n; draw(); }, centre: [title, t.sections.chart, formatDay(d.birth)] }));
    const x = k.houses[house - 1], about = kw.houses[house - 1];
    const pick = h("select", { "aria-label": t.tapHouse, on: { change: (e) => { house = Number(e.target.value); draw(); } } }, k.houses.map((y) => h("option", { value: y.house }, `${say(t.houseLine, { n: y.house })}: ${w.rashis[y.rashi]}`)));
    pick.value = String(house);
    put(side, h("div", { class: "field no-print" }, pick), h("h3", null, about.name), h("p", null, about.about),
      h("dl", { class: "points" }, row(t.rashi, w.rashis[x.rashi]), row(t.lord, g(x.lord)), row(t.graha, x.occupants.length ? list(x.occupants) : t.empty)), x.aspects.length > 0 && h("p", { class: "quiet" }, say(t.aspects, { list: list(x.aspects) })));
  }
  redraws.add(draw); draw();
  return h("section", { id: "k-chart", class: "k-part k-first" }, h("div", { class: "wrap k-two" }, h("div", null, box, h("p", { class: "small quiet" }, retro.length ? t.retroNote : "")), h("div", null, styles("style-main"), h("p", { class: "small quiet no-print" }, t.tapHouse), side)));
}

/* ---------- the other parts ---------- */
function facts(k, d) {
  const p = k.panchangam, a = k.avakahada, tz = d.place.tz, run = k.running;
  return section("k-facts", t.sections.facts, "", h("dl", { class: "points points-wide" },
    !d.unknown && row(t.lagna, w.rashis[k.lagna.rashi]), row(t.rashi, w.rashis[a.rashi]), row(t.nakshatra, `${w.nakshatras[a.nakshatra]}, ${say(t.pada, { n: a.pada })}`),
    row(t.letter, kw.letters[a.letter]), row(t.tithi, `${tithiName(w, p.tithi)}, ${w.pakshas[p.tithi.paksha]}`), row(t.weekday, w.weekdays[p.weekday]), row(t.yoga, w.yogas[p.yoga]), row(t.karana, w.karanas[p.karana]),
    p.sunrise && row(t.sunrise, clock(p.sunrise, tz)), run && row(t.running, `${g(run.maha.lord)}, ${g(run.antar.lord)}`), row(t.gana, kw.ganas[a.gana]), row(t.yoni, kw.yonis[a.yoni]), row(t.nadi, kw.nadis[a.nadi]), row(t.varna, kw.varnas[a.varna]), row(t.vashya, kw.vashyas[a.vashya])));
}
const you = (k, d) => section("k-you", t.sections.you, "k-tint", h("div", { class: "k-two k-text" },
  !d.unknown && h("div", null, h("h3", null, say(t.aboutLagna, { sign: w.rashis[k.lagna.rashi] })), h("p", null, kw.lagna[k.lagna.rashi])),
  h("div", null, h("h3", null, say(t.aboutMoon, { sign: w.rashis[k.grahas.moon.rashi] })), h("p", null, kw.moonSigns[k.grahas.moon.rashi]))));

const degree = (x) => { const m = Math.floor(x * 60); return `${Math.floor(m / 60)}° ${String(m % 60).padStart(2, "0")}′`; };
const grahas = (k) => section("k-grahas", t.sections.grahas, "", table([t.graha, t.sign, [t.degree, "wide-only"], t.nakshatra, t.house, [t.state, "state"]], [["lagna", { ...k.lagna, house: 1 }], ...GRAHAS.map((id) => [id, k.grahas[id]])].map(([id, x]) => {
  const state = [x.dignity && kw.dignities[x.dignity].name, x.retro && t.retro, x.combust && t.combust].filter(Boolean).join(", ");
  return h("tr", null, h("th", { scope: "row" }, id === "lagna" ? t.lagna : [h("i", { class: "dot", css: { "--c": GRAHA_COLOURS[id] }, "aria-hidden": "true" }), g(id)]),
    h("td", null, w.rashis[x.rashi], h("small", { class: "under num" }, degree(x.degree))), h("td", { class: "num wide-only" }, degree(x.degree)), h("td", null, `${w.nakshatras[x.nakshatra]}\u00a0${x.pada}`), h("td", { class: "num" }, x.house), h("td", { class: "state" }, state));
}), "graha-table"));

const houses = (k) => section("k-houses", t.sections.houses, "", table([t.house, t.rashi, t.lord, t.graha], k.houses.map((x) => h("tr", null, h("th", { scope: "row" }, h("span", { class: "house-no num" }, x.house), h("span", { class: "house-name" }, kw.houses[x.house - 1].name)), h("td", null, w.rashis[x.rashi]), h("td", null, g(x.lord)), h("td", null, x.occupants.length ? list(x.occupants) : "–"))), "house-table"));

const yogas = (k) => section("k-yogas", t.sections.yogas, "k-tint", k.yogas.length === 0 ? h("p", null, t.noYogas) : h("ul", { class: "k-list" }, k.yogas.map((y) => h("li", null, h("h3", null, kw.yogas[y.id].name), h("p", { class: "k-state" }, `${kw.levels[y.strength]}: ${list(y.grahas)}`), h("p", null, kw.yogas[y.id].meaning)))));

function doshas(k, d) {
  const tz = d.place.tz, month = { month: "short", year: "numeric" }, years = (p) => `${formatDate(p.start, tz, month)} – ${formatDate(p.end, tz, month)}`;
  /** Why this dosha is there, for this chart: "Kuja is in house 7 from your lagna." */
  const reasons = (x) => x.reasons.map((id) => say(kw.doshaReasons[id], { n: x.houses?.[id.replace("mars-from-", "")] }));
  const next = (x) => x.periods && [[t.now, x.periods.running], [t.next, !x.periods.running && x.periods.next]].filter(([, p]) => p).map(([label, p]) => `${label}: ${years(p)}`).join(". ");
  const formed = k.doshas.filter((x) => x.reasons.length > 0), clear = k.doshas.filter((x) => x.reasons.length === 0);
  const card = (x) => {
    const own = kw.doshas[x.id];
    return h("li", { class: x.active && "is-on" }, h("h3", null, own.name), h("p", { class: "k-state" }, x.active ? `${t.active}: ${kw.levels[x.level]}` : t.partly),
      x.kind && h("p", null, `${kw.kaalSarp.kinds[x.kind]}. ${kw.kaalSarp.forms[x.form]}`), h("p", null, own.meaning), h("p", null, reasons(x).join(" ")),
      x.cancelled.length > 0 && h("p", null, `${t.cancelled}: ${x.cancelled.map((c) => kw.doshaCancels[c]).join(" ")}`), next(x) && h("p", { class: "num" }, next(x)), x.active && h("p", { class: "quiet" }, own.tradition));
  };
  return section("k-doshas", t.sections.doshas, "", formed.length > 0 && h("ul", { class: "k-list" }, formed.map(card)),
    clear.length > 0 && h("div", { class: "k-clear" }, h("h3", null, t.notActive), h("div", { class: "faq" }, clear.map((x) => h("details", null, h("summary", null, h("span", null, kw.doshas[x.id].name), icon("plus", 22)), h("p", null, kw.doshas[x.id].meaning), next(x) && h("p", { class: "num" }, next(x)))))));
}

function dasha(k, d) {
  const tz = d.place.tz, now = Date.now(), first = k.dasha.mahas[0].start.getTime(), last = k.dasha.mahas.at(-1).end.getTime(), part = (x) => `${((x.end - x.start) / (last - first)) * 100}%`;
  const age = (date) => Math.max(0, Math.floor((date - k.birth.instant) / 31557600000));
  const running = (x) => now >= x.start && now < x.end;
  return section("k-dasha", t.sections.dasha, "k-tint", k.running && h("p", { class: "lede" }, say(t.dashaNow, { maha: g(k.running.maha.lord), antar: g(k.running.antar.lord), date: longDate(k.running.antar.end, tz) })),
    k.running && h("p", null, kw.dashas[k.running.maha.lord]),
    h("div", { class: "dasha-bar", "aria-hidden": "true" }, k.dasha.mahas.map((m) => h("span", { class: running(m) ? "is-now" : undefined, css: { "--w": part(m), "--c": GRAHA_COLOURS[m.lord] } }, h("b", null, g(m.lord))))),
    h("div", { class: "dashas" }, k.dasha.mahas.map((m) => h("details", { open: running(m) }, h("summary", null, h("b", null, h("i", { class: "dot", css: { "--c": GRAHA_COLOURS[m.lord] }, "aria-hidden": "true" }), g(m.lord)), h("span", { class: "num" }, `${longDate(m.start, tz)} – ${longDate(m.end, tz)}`), h("span", { class: "num quiet" }, `${t.age} ${age(m.start)}–${age(m.end)}`), running(m) && h("span", { class: "tag" }, t.current)),
      h("ul", { class: "antars" }, m.antars.map((a) => h("li", { class: running(a) ? "is-now" : undefined }, h("b", null, g(a.lord)), h("span", { class: "num" }, `${longDate(a.start, tz)} – ${longDate(a.end, tz)}`))))))));
}

function vargas(k) {
  let n = 9;
  const box = h("div", { class: "k-chart" }), about = h("div");
  const pick = h("select", { id: "varga", on: { change: (e) => { n = Number(e.target.value); draw(); } } }, VARGAS.map((x) => h("option", { value: x }, `D${x}: ${kw.vargas[`d${x}`].name}`)));
  function draw() {
    const { lagna, ...rashis } = k.vargas[`d${n}`], v = kw.vargas[`d${n}`];
    put(box, chart({ lagna, rashis, words, style, label: `${v.name}. ${t.lagna}: ${w.rashis[lagna]}. ${GRAHAS.map((x) => `${g(x)}: ${w.rashis[rashis[x]]}`).join(". ")}`, centre: [`D${n}`, v.name] }));
    put(about, h("h3", null, v.name), h("p", null, v.about)); pick.value = String(n);
  }
  redraws.add(draw); draw();
  return section("k-vargas", t.sections.vargas, "", h("div", { class: "k-two" }, box, h("div", null, h("div", { class: "field no-print" }, h("label", { for: "varga" }, t.vargaPick), pick), styles("style-varga"), about)),
    h("p", { class: "table-hint small" }, t.swipe), table(["", t.lagna, ...GRAHAS.map(g)], VARGAS.map((x) => h("tr", null, h("th", { scope: "row" }, `D${x} ${kw.vargas[`d${x}`].name}`), ["lagna", ...GRAHAS].map((y) => h("td", null, w.rashis[k.vargas[`d${x}`][y]])))), "tight"));
}

const gems = (k) => section("k-gems", t.sections.gems, "", h("p", { class: "note" }, t.gemNote), h("ul", { class: "k-list" }, k.gems.stones.map((x) => h("li", null, h("h3", null, kw.gems[x.gem].name), h("p", { class: "k-state" }, `${kw.gemRoles[x.role].name}: ${g(x.graha)}`), h("p", null, kw.gems[x.gem].note), h("p", { class: "quiet" }, say(t.wear, { metal: kw.metals[x.metal], finger: kw.fingers[x.finger].toLowerCase(), day: w.weekdays[x.day] }))))));

/* ---------- the whole result ---------- */
function show(d, { sample = false, focus = true } = {}) {
  const k = kundali(d.birth, d.place, new Date());
  redraws.clear();
  const isKept = () => { const s = memory.get("birth"); return Boolean(s && s.date === d.date && s.time === d.time && s.place.lat === d.place.lat); };
  const keep = h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { if (isKept()) memory.drop("birth"); else memory.set("birth", { name: d.name, date: d.date, time: d.time, unknown: d.unknown, place: d.place }); keep.textContent = isKept() ? t.forget : t.save; } } }, isKept() ? t.forget : t.save);
  const title = h("h2", { class: "k-title", tabindex: -1 }, sample ? t.sampleName : d.name ? say(t.for, { name: d.name }) : t.forYou);
  const shown = ["chart", "facts", "you", "grahas", ...(d.unknown ? [] : ["houses"]), "yogas", "doshas", "dasha", "vargas", "gems"];
  put(out, 
    h("div", { class: "wrap k-head" }, h("div", null, title, h("p", null, `${formatDay(d.birth)}, ${clock(k.birth.instant, d.place.tz)}, ${placeName(d.place)}`)),
      h("div", { class: "btns no-print" }, !sample && h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { put(out); start.hidden = false; start.scrollIntoView(); } } }, t.edit), !sample && keep, h("button", { type: "button", class: "btn btn-ink btn-small", on: { click: () => { for (const x of $$("details", out)) x.open = true; print(); } } }, t.print))),
    d.unknown && h("div", { class: "wrap" }, h("p", { class: "note" }, t.noTime)),
    h("nav", { class: "k-nav no-print", "aria-label": t.title }, h("ul", { class: "wrap" }, shown.map((x) => h("li", null, h("a", { href: `#k-${x}` }, t.sections[x]))))),
    chartPart(k, d, sample ? t.sampleName : d.name || t.forYou), facts(k, d), you(k, d), grahas(k), !d.unknown && houses(k), yogas(k), doshas(k, d), dasha(k, d), vargas(k), gems(k),
    h("div", { class: "wrap" }, h("div", { class: "note care" }, h("h2", null, t.careTitle), h("p", null, t.care))));
  if (focus) { title.focus({ preventScroll: true }); out.scrollIntoView(); }
}

if (root.hasAttribute("data-sample")) {
  /* An invented birth. It belongs to nobody. */
  const date = "1996-11-14", place = { name: "Vijayawada", region: "Andhra Pradesh", country: "IN", lat: 16.517, lon: 80.617, tz: "Asia/Kolkata" };
  show({ name: "", date, time: "07:35", unknown: false, place, birth: { ...readDay(date), hour: 7, minute: 35 } }, { sample: true, focus: false });
} else {
  const handed = handover.take("birth"), kept = memory.get("birth"), form = $("[data-form]", root), fields = birthForm(tools.birth, { value: handed ?? kept });
  const button = h("button", { class: "btn btn-main" }, tools.birth.go);
  form.append(fields.node, button);
  const go = async (d) => { button.disabled = true; put(out, h("div", { class: "wrap" }, h("p", { class: "working" }, t.working), h("div", { class: "bones bones-text" }))); await breathe(); show(d); start.hidden = true; out.scrollIntoView(); button.disabled = false; };
  form.addEventListener("submit", (e) => { e.preventDefault(); const d = fields.read(); if (d) go(d); });
  if (handed) go(fromSaved(handed));
}
