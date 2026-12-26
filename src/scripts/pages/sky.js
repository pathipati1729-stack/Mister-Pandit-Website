/** Sky map: the ring of the zodiac with any date, a slider and a list of the nine grahas. */
import { $, h, put } from "../lib/dom.js";
import { formatDate, isoDay, memory, readDay, text } from "../lib/app.js";
import { startPlace } from "../lib/place.js";
import { FIRST, LAST, skyView } from "../lib/sky-view.js";
import { localToUtc, utcToLocal } from "../astro/core.js";

const [w, tools, place] = await Promise.all([text("panchang"), text("tools"), startPlace()]);
const t = tools.sky, root = $("[data-sky]"), DAY = 86400000;

const canvas = h("canvas", { tabindex: 0, role: "img", "aria-label": t.label, "aria-describedby": "sky-hint" });
const when = h("input", { type: "datetime-local", id: "sky-date", class: "input" }), play = h("button", { type: "button", class: "btn btn-main btn-small" }, t.play);
const slider = h("input", { type: "range", min: -730, max: 730, value: 0, step: 1, id: "sky-range", "aria-label": t.date });
const line = h("p", { class: "sky-line" }), list = h("ul", { class: "sky-list" });
let at = new Date(), centreDay = new Date(), timer = 0, speed = 1, last = 0;

const speeds = h("div", { class: "choices", role: "group", "aria-label": t.speed }, [1, 7, 30].map((n, i) => h("label", { class: "choice" }, h("input", { type: "radio", name: "speed", value: n, checked: i === 0, on: { change: () => { speed = n; } } }), h("span", null, t.speeds[i]))));
const birth = memory.get("birth");
root.append(h("div", { class: "sky-view" }, canvas, h("p", { class: "small", id: "sky-hint" }, t.hint)),
  h("div", { class: "sky-side" }, line, h("div", { class: "field" }, h("label", { for: "sky-date" }, t.date), when), slider,
    h("div", { class: "btns" }, play, h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => fly(new Date()) } }, t.today),
      birth && h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { const [hour, minute] = birth.time.split(":").map(Number); fly(localToUtc({ ...readDay(birth.date), hour, minute }, birth.place.tz)); } } }, t.mine)), speeds,
    h("h2", null, t.list), list));
const view = skyView(canvas, { names: { ...w, earth: t.earth }, place: (wide, high) => ({ x: wide / 2, y: high * 0.48, unit: wide * 0.325 }), lean: 0.72 });

function tell(sky) {
  line.textContent = `${formatDate(at, place.tz, { day: "numeric", month: "long", year: "numeric" })}. ${w.grahas.moon}: ${w.rashis[sky.moon.rashi]}, ${w.nakshatras[sky.moon.nakshatra]}.`;
  put(list, ...Object.values(sky).map((g) => h("li", null, h("i", { class: `body body-${g.graha}`, "aria-hidden": "true" }), h("b", null, w.grahas[g.graha]), h("span", { class: "num" }, `${w.rashis[g.rashi]} ${Math.floor(g.degree)}°`), h("span", null, w.nakshatras[g.nakshatra]), h("span", { class: "sky-back" }, g.retro ? t.retro : ""))));
}
function fields(from) {
  if (from !== "input") { const l = utcToLocal(at, place.tz); when.value = `${isoDay(l)}T${String(l.hour).padStart(2, "0")}:${String(l.minute).padStart(2, "0")}`; }
  if (from !== "slider") { if (from !== "play") centreDay = at; slider.value = Math.round((at - centreDay) / DAY); }
}
function setTime(date, from) { at = new Date(Math.min(LAST, Math.max(FIRST, date.getTime()))); fields(from); tell(view.show(at)); }
/** Lets the sky run to a far date instead of jumping there. */
function fly(date, from) { stop(); at = date; fields(from); view.travel(date, { onDate: (d) => { line.textContent = formatDate(d, place.tz, { month: "long", year: "numeric" }); }, done: tell }); }

function step(now) {
  if (!timer) return;
  const passed = Math.min(80, now - last); last = now;
  setTime(new Date(at.getTime() + ((passed / 1000) * speed * DAY) * 3), "play");
  if (at.getTime() >= LAST) stop(); else timer = requestAnimationFrame(step);
}
function stop() { cancelAnimationFrame(timer); timer = 0; play.textContent = t.play; }
play.addEventListener("click", () => { if (timer) return stop(); last = performance.now(); play.textContent = t.stop; timer = requestAnimationFrame(step); });
when.addEventListener("change", () => { const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(when.value), d = m && readDay(m[1]); if (d) fly(localToUtc({ ...d, hour: +m[2], minute: +m[3] }, place.tz), "input"); });
slider.addEventListener("input", () => { stop(); setTime(new Date(centreDay.getTime() + slider.value * DAY), "slider"); });
setTime(new Date());
view.greet();
