/** Deity of the weekday and one sloka a day. The same date always shows the same sloka. */
import { $, h, icon, put } from "../lib/dom.js";
import { formatDay, say, share, text } from "../lib/app.js";
import { addDays, weekdayOf } from "../astro/core.js";

const [tools, daily, w] = await Promise.all([text("tools"), text("daily"), text("panchang")]);
const t = tools.today, root = $("[data-today-page]"), d = new Date();
let ymd = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };

const verse = (x) => h("figure", { class: "mantra" }, h("p", { lang: "te" }, x.te), h("p", { lang: "sa", class: "sa" }, x.sa), h("p", { class: "roman" }, x.roman), h("p", { class: "meaning" }, h("b", null, `${t.meaning}: `), x.meaning));
/* From five in the evening the page speaks of the evening. */
if (d.getHours() >= 17 || d.getHours() < 3) { document.documentElement.classList.add("is-dusk"); const line = $("[data-evening-text]"); if (line) line.textContent = line.dataset.eveningText; }

function show() {
  const wd = weekdayOf(ymd), deity = daily.deities[wd], n = Math.floor(Date.UTC(ymd.year, ymd.month - 1, ymd.day) / 86400000), sloka = daily.slokas[((n % daily.slokas.length) + daily.slokas.length) % daily.slokas.length];
  const label = h("span", null, t.share);
  const step = (k) => () => { ymd = addDays(ymd, k); show(); };
  put(root, h("div", { class: "today-bar" }, h("button", { type: "button", class: "icon-button", "aria-label": t.before, on: { click: step(-1) } }, icon("left")), h("p", { class: "today-date" }, formatDay(ymd, { weekday: "long", day: "numeric", month: "long" })), h("button", { type: "button", class: "icon-button", "aria-label": t.after, on: { click: step(1) } }, icon("right"))),
    h("div", { class: "today-cols" },
      h("section", null, h("p", { class: "today-kind" }, t.deity), h("h2", null, deity.name ?? deity.deity), h("p", null, deity.text ?? deity.about), h("h3", null, t.offer), h("p", null, deity.offering ?? deity.offer), deity.mantra && verse(deity.mantra)),
      h("section", null, h("p", { class: "today-kind" }, t.sloka), h("h2", null, sloka.source), verse(sloka), h("h3", null, t.think), h("p", null, sloka.reflection), h("button", { type: "button", class: "btn btn-line btn-small", on: { click: async () => { if (await share(t.sloka, `${sloka.te}\n\n${sloka.roman}\n\n${sloka.meaning}\n(${sloka.source})`) === "copied") { label.textContent = t.copied; setTimeout(() => { label.textContent = t.share; }, 1800); } } } }, label))),
    h("section", { class: "week-list" }, h("h2", null, t.week), h("ul", null, daily.deities.map((x, i) => h("li", { class: i === wd ? "is-now" : undefined }, h("b", null, w.weekdays[i]), h("span", null, x.name ?? x.deity))))));
}
show();
