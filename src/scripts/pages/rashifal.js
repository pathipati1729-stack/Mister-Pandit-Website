/** Today's line and rating for all twelve rashis. */
import { $$, h, put } from "../lib/dom.js";
import { formatDay, say, text } from "../lib/app.js";
import { todayAt } from "../lib/day-view.js";
import { startPlace } from "../lib/place.js";
import { dailyRashifal, textOf } from "../astro/rashifal.js";

const [tools, kw, place] = await Promise.all([text("tools"), text("kundali"), startPlace()]);
const day = todayAt(place), t = tools.rashifal;
for (const el of $$("[data-sign-today]")) {
  const r = dailyRashifal(Number(el.dataset.signToday), day, place);
  put(el, h("span", { class: "rating", role: "img", "aria-label": say(t.rating, { n: r.rating }) }, Array.from({ length: 5 }, (_, i) => h("i", { class: i < r.rating && "on" }))), h("span", { class: "sign-line" }, textOf(kw.rashifal, r.texts.overall)));
}
for (const el of $$("[data-today-date]")) el.textContent = formatDay(day, { weekday: "long", day: "numeric", month: "long" });
