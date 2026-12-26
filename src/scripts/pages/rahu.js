/** Rahu Kalam: today's sky from sunrise to sunset as an arch of eight parts, with the Sun where it stands now. */
import { $, h, put, s } from "../lib/dom.js";
import { clock, sameDay, say } from "../lib/app.js";
import { choosePlace, placeName, startPlace } from "../lib/place.js";
import { span, todayAt } from "../lib/day-view.js";
import { addDays, weekdayOf } from "../astro/core.js";
import { panchangam } from "../astro/panchangam.js";

const root = $("[data-rahu]"), words = JSON.parse($("[data-rahu-words]").textContent), note = $("[data-table-note]", root);
let place = await startPlace();

const at = (part, r) => { const a = Math.PI * (1 - part); return [Math.cos(a) * r, -Math.sin(a) * r]; };
const point = (part, r) => at(part, r).map((x) => x.toFixed(1)).join(" ");
const arch = (from, to, inner, outer) => `M${point(from, outer)}A${outer} ${outer} 0 0 1 ${point(to, outer)}L${point(to, inner)}A${inner} ${inner} 0 0 0 ${point(from, inner)}Z`;

function dial(p, now) {
  const from = p.sunrise.getTime(), long = p.sunset - p.sunrise, share = (d) => (d - from) / long, named = [["bad", words.rahu, p.rahuKalam], ["yama", words.yama, p.yamagandam], ["mid", words.gulika, p.gulika]];
  const part = share(now), up = part > 0 && part < 1, [x, y] = at(Math.min(1, Math.max(0, part)), 176);
  return s("svg", { viewBox: "-215 -212 430 262", role: "img", "aria-label": named.map(([, name, t]) => `${name} ${span(t, place.tz)}`).join(", ") },
    s("defs", null, s("linearGradient", { id: "day", x1: 0, x2: 1, y1: 0, y2: 0 }, s("stop", { offset: 0, "stop-color": "#f8c98c" }), s("stop", { offset: .5, "stop-color": "#fdf4df" }), s("stop", { offset: 1, "stop-color": "#f3b07c" }))),
    s("path", { d: arch(0, 1, 96, 150), fill: "url(#day)" }),
    Array.from({ length: 7 }, (_, i) => { const [a, b] = [point((i + 1) / 8, 96), point((i + 1) / 8, 150)]; return s("path", { d: `M${a}L${b}`, class: "dial-part" }); }),
    named.map(([kind, , t]) => s("path", { d: arch(share(t.start), share(t.end), kind === "bad" ? 90 : 96, kind === "bad" ? 156 : 150), class: `dial-${kind}` })),
    s("path", { d: `M${point(0, 176)}A176 176 0 0 1 ${point(1, 176)}`, class: "dial-way" }),
    up && s("g", { class: "dial-sun", transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, s("circle", { r: 22 }), s("circle", { r: 13 })),
    s("path", { d: "M-205 1H205", class: "dial-ground" }),
    named.map(([kind, name, t]) => { const mid = (share(t.start) + share(t.end)) / 2; return s("text", { transform: `translate(${point(mid, 119)}) rotate(${(180 * mid - 90).toFixed(1)})`, class: `dial-name dial-t-${kind}` }, name.split(" ")[0].replace("Yamagandam", "Yama")); }),
    s("text", { x: -150, y: 24, class: "dial-end" }, clock(p.sunrise, place.tz)), s("text", { x: 150, y: 24, class: "dial-end" }, clock(p.sunset, place.tz)));
}
function show() {
  const today = todayAt(place), p = panchangam(today, place), now = new Date();
  $("[data-place-name]", root).textContent = placeName(place);
  if (!p) return;
  const r = p.rahuKalam, line = $("[data-rahu-now]", root), kind = now < r.start ? "later" : now < r.end ? "now" : "over";
  $("[data-rahu-time]", root).textContent = span(r, place.tz);
  line.className = `now is-${{ now: "bad", later: "mid", over: "good" }[kind]}`;
  line.textContent = say(words[kind], { time: clock(kind === "now" ? r.end : r.start, place.tz) });
  put($("[data-dial]", root), dial(p, now));
}
function table() {
  const today = todayAt(place), start = addDays(today, -weekdayOf(today));
  note.textContent = say(note.dataset.text, { place: placeName(place) });
  [...$("[data-rows]", root).rows].forEach((row, i) => {
    const ymd = addDays(start, i), p = panchangam(ymd, place);
    row.classList.toggle("is-today", sameDay(ymd, today));
    if (p) [p.rahuKalam, p.yamagandam, p.gulika].forEach((t, k) => { row.cells[k + 1].textContent = span(t, place.tz); });
  });
}
show(); table();
setInterval(() => { if (!document.hidden) show(); }, 30000);
$("[data-place]", root).addEventListener("click", () => choosePlace(place, (p) => { place = p; show(); table(); }));
