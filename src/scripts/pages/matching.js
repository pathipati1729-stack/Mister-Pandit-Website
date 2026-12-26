/** Kundali matching: eight kutas, 36 points, and the Manglik check for both. */
import { $, breathe, h, put, s } from "../lib/dom.js";
import { say, share, text } from "../lib/app.js";
import { birthForm } from "../lib/birth-form.js";
import { kundali } from "../astro/kundali.js";
import { matchKundali } from "../astro/matching.js";

const [w, tools, kw] = await Promise.all([text("panchang"), text("tools"), text("kundali")]);
const t = tools.matching, root = $("[data-matching]"), form = $("[data-form]", root), out = $("[data-result]", root);
const bride = birthForm(tools.birth, {}), groom = birthForm(tools.birth, {});
form.append(h("div", { class: "panel" }, h("h2", null, t.bride), bride.node), h("div", { class: "panel" }, h("h2", null, t.groom), groom.node), h("button", { class: "btn btn-main" }, t.go));

/** What each kuta compares, written in words. */
const side = { varna: (x) => kw.varnas[x], vashya: (x) => kw.vashyas[x], tara: (x) => kw.taras[x].name, yoni: (x) => kw.yonis[x], maitri: (x) => w.grahas[x], gana: (x) => kw.ganas[x], bhakoot: (x) => say(t.places, { n: x }), nadi: (x) => kw.nadis[x] };

function dial(score) {
  const r = 92, all = 2 * Math.PI * r;
  return h("div", { class: "score" }, s("svg", { viewBox: "0 0 220 220", "aria-hidden": "true" }, s("circle", { cx: 110, cy: 110, r, class: "score-all" }), s("circle", { cx: 110, cy: 110, r, class: "score-now", "stroke-dasharray": `${(score / 36) * all} ${all}`, transform: "rotate(-90 110 110)" })), h("p", null, h("b", { class: "num" }, score), h("span", null, t.of36)));
}
function show(a, b) {
  const m = matchKundali(kundali(a.birth, a.place), kundali(b.birth, b.place)), band = kw.bands[m.band];
  const names = [a.name || t.bride, b.name || t.groom], label = h("span", null, t.share);
  const title = h("h2", { tabindex: -1 }, `${names[0]} & ${names[1]}`);
  put(out, h("div", { class: "match-top" }, dial(m.total), h("div", null, title, h("p", { class: "band-name" }, band.name), h("p", null, band.text),
    h("div", { class: "btns no-print" }, h("button", { type: "button", class: "btn btn-line btn-small", on: { click: async () => { if (await share(t.title, say(t.shareText, { score: m.total })) === "copied") { label.textContent = tools.book.copied; setTimeout(() => { label.textContent = t.share; }, 1800); } } } }, label), h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => print() } }, t.print), h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { put(out); form.hidden = false; form.scrollIntoView({ block: "start" }); } } }, t.again)))),
  h("ol", { class: "kutas" }, m.kutas.map((x) => h("li", null, h("div", { class: "kuta-head" }, h("h3", null, kw.kutas[x.id].name), h("p", { class: "num" }, h("b", null, x.score), ` / ${x.max}`)), h("div", { class: "kuta-bar", "aria-hidden": "true" }, h("i", { css: { "--w": `${(x.score / x.max) * 100}%` } })), h("p", null, kw.kutas[x.id].about), h("p", { class: "quiet" }, `${t.brideIs}: ${side[x.id](x.bride)}. ${t.groomIs}: ${side[x.id](x.groom)}.`), x.exceptions.length > 0 && h("p", { class: "quiet" }, `${t.exception}: ${x.exceptions.map((e) => kw.kutaExceptions[e]).join(" ")}`)))),
  h("div", { class: "panel manglik" }, h("h2", null, t.manglik), h("dl", { class: "points" }, [["bride", names[0]], ["groom", names[1]]].map(([id, name]) => h("div", null, h("dt", null, name), h("dd", null, m.manglik[id] === "none" ? t.no : `${t.yes}: ${kw.levels[m.manglik[id]]}`)))), h("p", null, kw.manglikPair[m.manglik.state])));
  form.hidden = true; title.focus({ preventScroll: true }); out.scrollIntoView();
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = bride.read(); if (!a) return;
  const b = groom.read(); if (!b) return;
  put(out, h("p", { class: "working" }, tools.kundali.working), h("div", { class: "bones bones-text" })); await breathe(); show(a, b);
});
