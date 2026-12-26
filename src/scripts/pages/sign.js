/** The rashifal of one rashi for yesterday, today and tomorrow. */
import { $, h, put } from "../lib/dom.js";
import { formatDay, say, text } from "../lib/app.js";
import { span, todayAt } from "../lib/day-view.js";
import { startPlace } from "../lib/place.js";
import { GRAHA_COLOURS } from "../lib/graha-colours.js";
import { addDays } from "../astro/core.js";
import { dailyRashifal, textOf } from "../astro/rashifal.js";

const [w, tools, kw, place] = await Promise.all([text("panchang"), text("tools"), text("kundali"), startPlace()]);
const root = $("[data-sign]"), out = $("[data-reading]", root), sign = Number(root.dataset.sign), t = tools.rashifal, rw = kw.rashifal;
let shift = 0;

function show() {
  const day = addDays(todayAt(place), shift), r = dailyRashifal(sign, day, place), line = (id) => textOf(rw, r.texts[id]);
  const pick = h("div", { class: "choices", role: "group", "aria-label": t.today }, [[-1, t.yesterday], [0, t.today], [1, t.tomorrow]].map(([n, name]) => h("label", { class: "choice" }, h("input", { type: "radio", name: "day", value: n, checked: n === shift, on: { change: () => { shift = n; show(); $(`input[value="${n}"]`, out).focus(); } } }), h("span", null, name))));
  const stars = h("p", { class: "rating" }, Array.from({ length: 5 }, (_, i) => h("i", { class: i < r.rating ? "on" : undefined, "aria-hidden": "true" })), h("span", null, say(t.rating, { n: r.rating })));
  const area = (id) => h("div", null, h("h3", null, t.parts[id]), h("p", null, line(id)));
  put(out, pick, h("div", { class: "reading" },
    h("div", { class: "reading-main" }, h("h2", null, formatDay(day, { weekday: "long", day: "numeric", month: "long" })), stars, h("p", { class: "lede" }, line("overall")), h("p", null, line("slow")), h("div", { class: "areas" }, ["work", "money", "home", "health"].map(area))),
    h("aside", null, h("dl", { class: "points" },
      r.window && h("div", null, h("dt", null, t.time), h("dd", { class: "num" }, span(r.window, place.tz))),
      h("div", null, h("dt", null, t.colour), h("dd", null, h("i", { class: "dot", css: { "--c": GRAHA_COLOURS[r.colour] }, "aria-hidden": "true" }), rw.colours[r.colour])),
      h("div", null, h("dt", null, t.number), h("dd", { class: "num" }, r.number))),
    h("h3", null, t.why), h("p", null, say(t.moonIn, { sign: w.rashis[r.moon.rashi], n: r.moon.house })), r.reasons.map((x) => h("p", null, rw.reasons[x])), h("p", { class: "small quiet" }, `${rw.notes.colour} ${rw.notes.window}`))));
}
show();
