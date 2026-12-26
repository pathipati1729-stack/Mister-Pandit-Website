/** Prashna: the chart of the moment a question is asked. */
import { $, h, icon, put } from "../lib/dom.js";
import { formatDate, text, say } from "../lib/app.js";
import { choosePlace, placeName, startPlace } from "../lib/place.js";
import { tithiName, todayAt } from "../lib/day-view.js";
import { chart } from "../lib/chart.js";
import { addDays, lagnaLongitude, placeOf, positions, weekdayOf } from "../astro/core.js";
import { panchangam } from "../astro/panchangam.js";

const [w, tools] = await Promise.all([text("panchang"), text("tools")]);
const t = tools.prashna, k = tools.kundali, p = tools.panchangam, form = $("[data-prashna]"), out = $("[data-result]");
let place = await startPlace();

/** One hora is an hour from sunrise. The first belongs to the lord of the weekday, and each next one to the graha that is slower. */
const HORA = ["sun", "venus", "mercury", "moon", "saturn", "jupiter", "mars"], DAY_LORD = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn"];
const horaOf = (date, day) => HORA[(HORA.indexOf(DAY_LORD[weekdayOf(day.date)]) + Math.min(23, Math.floor((date - day.sunrise) / 3600000))) % 7];

const question = h("input", { id: "ask-it", class: "input", maxlength: 200, autocomplete: "off", "aria-describedby": "ask-hint" });
const townName = h("span", null, placeName(place));
const town = h("button", { type: "button", class: "place-button", on: { click: () => choosePlace(place, (x) => { place = x; townName.textContent = placeName(x); }) } }, icon("pin", 18), townName, h("span", { class: "u" }, p.change));
form.append(h("div", { class: "field" }, h("label", { for: "ask-it" }, t.question), question, h("small", { id: "ask-hint" }, t.questionHint)), town, h("div", { class: "btns" }, h("button", { class: "btn btn-main" }, t.go)));

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const now = new Date(), sky = positions(now), lagna = placeOf(lagnaLongitude(now, place.lat, place.lon));
  let day = panchangam(todayAt(place), place);
  if (day && now < day.sunrise) day = panchangam(addDays(todayAt(place), -1), place);
  const running = (list) => list.find((x) => now < x.end) ?? list.at(-1);
  const row = (a, b) => h("div", null, h("dt", null, a), h("dd", null, b));
  const at = (x) => `${w.rashis[x.rashi]}, ${w.nakshatras[x.nakshatra]}`;
  const title = h("h2", { tabindex: -1 }, question.value.trim() || t.title);
  put(out, h("div", { class: "moment" },
    h("div", { class: "moment-chart" }, chart({ lagna: lagna.rashi, rashis: Object.fromEntries(Object.values(sky).map((g) => [g.graha, g.rashi])), retro: Object.values(sky).filter((g) => g.retro).map((g) => g.graha), words: { ...w, lagna: k.lagna, retroMark: k.retroMark }, label: t.title, centre: [k.lagna, w.rashis[lagna.rashi]] })),
    h("div", null, title, h("p", null, say(t.asked, { time: formatDate(now, place.tz, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }), place: placeName(place) })),
      h("dl", { class: "points" }, row(t.lagna, at(lagna)), row(t.moon, at(sky.moon)), day && row(p.tithi, tithiName(w, running(day.tithi))), day && row(t.hora, w.grahas[horaOf(now, day)])),
      h("div", { class: "btns no-print" }, h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => print() } }, t.print), h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => { put(out); question.value = ""; question.focus(); } } }, t.again)))));
  title.focus({ preventScroll: true }); out.scrollIntoView({ block: "nearest" });
});
