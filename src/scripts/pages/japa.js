/** Japa counter. One big button, a bell or a buzz after each round, and totals that stay on this phone. */
import { $, h, put, s } from "../lib/dom.js";
import { isoDay, memory, say, text } from "../lib/app.js";
import { ring as ringBell } from "../lib/bell.js";

const [tools, daily] = await Promise.all([text("tools"), text("daily")]);
const t = tools.japa, root = $("[data-japa]"), list = daily.japa;
const day = () => { const d = new Date(); return isoDay({ year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() }); };
const state = { mantra: list[0].id, target: 108, count: 0, round: 0, bell: false, buzz: true, awake: false, days: {}, own: "", ...memory.get("japa", {}) };
const save = () => memory.set("japa", state), LENGTH = 2 * Math.PI * 140;
let lock;

const ring = s("circle", { cx: 160, cy: 160, r: 140, class: "ring-done", "stroke-dasharray": LENGTH, transform: "rotate(-90 160 160)" });
const number = h("span", { class: "japa-count num" }), words = h("div", { class: "japa-words" }), note = h("p", { class: "japa-note", role: "status" }), totals = h("dl", { class: "japa-totals num" });
const pad = h("button", { type: "button", class: "japa-pad" }, s("svg", { viewBox: "0 0 320 320", "aria-hidden": "true" }, s("circle", { cx: 160, cy: 160, r: 140, class: "ring" }), ring), h("span", { class: "japa-face" }, number, h("span", { class: "japa-of num" }), h("span", null, t.tap)));

function draw() {
  const m = list.find((x) => x.id === state.mantra);
  put(words, ...(m ? [h("p", { lang: "te", class: "japa-te" }, m.te), h("p", { lang: "sa" }, m.sa), h("p", { class: "quiet" }, m.roman)] : [h("input", { class: "input", "aria-label": t.own, value: state.own, maxlength: 200, on: { input: (e) => { state.own = e.target.value; save(); } } })]));
  number.textContent = state.count; $(".japa-of", pad).textContent = `/ ${state.target}`;
  ring.setAttribute("stroke-dashoffset", LENGTH * (1 - state.count / state.target));
  const all = Object.values(state.days).reduce((a, b) => a + b, 0);
  put(totals, ...[[t.today, state.days[day()] ?? 0], [say(t.round, { n: "" }).trim(), state.round], [t.total, all]].map(([a, b]) => h("div", null, h("dt", null, a), h("dd", null, b.toLocaleString("en-IN")))));
}
function add(n) {
  if (n < 0 && state.count === 0) return;
  state.count += n; state.days[day()] = Math.max(0, (state.days[day()] ?? 0) + n); note.textContent = "";
  if (state.count >= state.target) { state.count = 0; state.round++; note.textContent = `${t.done}. ${say(t.round, { n: state.round })}`; if (state.bell) ringBell(0.7, 2); if (state.buzz) navigator.vibrate?.([120, 80, 120]); } else if (n > 0 && state.buzz) navigator.vibrate?.(12);
  save(); draw();
}
async function awake(on) { state.awake = on; save(); if (on) lock = await navigator.wakeLock?.request("screen").catch(() => null); else lock?.release(); }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && state.awake) awake(true); });

const pick = h("select", { id: "j-mantra", on: { change: (e) => { state.mantra = e.target.value; state.count = 0; save(); draw(); } } }, list.map((m) => h("option", { value: m.id }, m.name)), h("option", { value: "own" }, t.own));
pick.value = state.mantra;
const target = h("div", { class: "choices" }, [27, 54, 108, 1008].map((n) => h("label", { class: "choice" }, h("input", { type: "radio", name: "target", value: n, checked: state.target === n, on: { change: () => { state.target = n; if (state.count >= n) state.count = 0; save(); draw(); } } }), h("span", { class: "num" }, n))));
const again = h("dialog", { "aria-label": t.reset }, h("div", { class: "dialog-body" }, h("p", { class: "lede" }, t.resetAsk), h("div", { class: "btns" }, h("button", { type: "button", class: "btn btn-ink", on: { click: () => { state.days[day()] = state.days[day()] ?? 0; state.count = 0; state.round = 0; save(); draw(); again.close(); } } }, t.yes), h("button", { type: "button", class: "btn btn-line", on: { click: () => again.close() } }, t.no))));
root.append(h("div", { class: "japa" },
  h("div", { class: "japa-main" }, words, pad, note, h("div", { class: "btns" }, h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => add(-1) } }, t.undo), h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => again.showModal() } }, t.reset))),
  h("div", { class: "japa-side" }, totals, h("div", { class: "field" }, h("label", { for: "j-mantra" }, t.mantra), pick), h("fieldset", { class: "field" }, h("legend", null, t.target), target),
    h("label", { class: "tick" }, h("input", { type: "checkbox", checked: state.bell, on: { change: (e) => { state.bell = e.target.checked; save(); if (state.bell) ringBell(0.7, 2); } } }), h("span", null, t.bell)),
    "vibrate" in navigator && h("label", { class: "tick" }, h("input", { type: "checkbox", checked: state.buzz, on: { change: (e) => { state.buzz = e.target.checked; save(); } } }), h("span", null, t.buzz)),
    "wakeLock" in navigator && h("label", { class: "tick" }, h("input", { type: "checkbox", checked: state.awake, on: { change: (e) => awake(e.target.checked) } }), h("span", null, t.awake)))), again);
pad.addEventListener("click", () => add(1));
if (state.awake) awake(true);
draw();
