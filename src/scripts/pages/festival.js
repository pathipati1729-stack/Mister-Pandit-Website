/** Festival page: days to go, the hours for the visitor's own town, saving the date and sending the page to the family. */
import { $, $$, h, put } from "../lib/dom.js";
import { clockOn, download, formatDay, isoDay, readDay, sameDay, say, share, text } from "../lib/app.js";
import { work } from "../lib/background.js";
import { choosePlace, HOME, placeName, startPlace } from "../lib/place.js";
import { tithiName, todayAt } from "../lib/day-view.js";

const root = $("[data-festival]"), id = root.dataset.festival, words = JSON.parse($("[data-festival-words]").textContent);
const dates = $$("[data-years] [data-date]", root).map((row) => readDay(row.dataset.date));
let place = await startPlace();

/** The next time this festival comes. The page was built some time ago, so the date on it may be over. */
const coming = () => { const today = isoDay(todayAt(place)); return dates.find((d) => isoDay(d) >= today) ?? dates.at(-1); };
let ymd = coming();

function showDate() {
  const today = todayAt(place), days = Math.round((Date.UTC(ymd.year, ymd.month - 1, ymd.day) - Date.UTC(today.year, today.month - 1, today.day)) / 864e5);
  $("[data-month-name]", root).textContent = formatDay(ymd, { month: "long", year: "numeric" });
  $("[data-day-number]", root).textContent = ymd.day;
  $("[data-weekday]", root).textContent = formatDay(ymd, { weekday: "long" });
  $("[data-togo]", root).textContent = days < 0 ? words.over : days === 0 ? words.today : days === 1 ? words.tomorrow : say(words.days, { n: days });
  for (const row of $$("[data-years] [data-date]", root)) row.classList.toggle("is-next", sameDay(readDay(row.dataset.date), ymd));
}
async function showHours() {
  const [w, { festivalTimes }, { tithiParts }] = await Promise.all([text("panchang"), import("../astro/festival-times.js"), import("../astro/panchangam.js")]);
  const x = festivalTimes(id, ymd, place), { tz } = place, when = (d) => clockOn(d, tz, ymd);
  const note = $("[data-times-note]", root);
  $("[data-times-title]", root).textContent = say(words.times, { place: placeName(place) });
  note.textContent = say(note.dataset.text, { place: placeName(place) });
  if (!x) return;
  const tithi = x.tithi && tithiName(w, tithiParts(x.tithi.index)), row = (label, value, strong) => h("div", { class: strong && "is-main" }, h("dt", null, label), h("dd", null, value));
  put($("[data-hours]", root),
    x.times.map((p) => row(words.labels[p.key], p.end ? `${when(p.start)} – ${when(p.end)}` : when(p.start), true)),
    tithi && [row(say(words.begins, { tithi }), when(x.tithi.start)), row(say(words.ends, { tithi }), when(x.tithi.end))],
    row(words.sunrise, when(x.sunrise)), row(words.sunset, when(x.sunset)));
}
/** In another country a festival can fall one day earlier or later, so its days are worked out again for that town. */
async function moveTo(next) {
  place = next;
  if (Math.abs(place.lon - HOME.lon) > 12) {
    const own = await Promise.all([...new Set(dates.map((d) => d.year))].map(async (y) => (await work("festivals", y, place)).find((f) => f.id === id)?.ymd));
    if (place !== next) return;
    own.forEach((d, i) => { if (d) dates[i] = d; });
    $$("[data-years] tr", root).forEach((row, i) => { row.dataset.date = isoDay(dates[i]); row.children[1].textContent = formatDay(dates[i], { day: "numeric", month: "long" }); row.children[2].textContent = formatDay(dates[i], { weekday: "long" }); });
  }
  ymd = coming(); showDate(); await showHours();
}

showDate();
/* The page already has the hours of its own date and town. Anything else is worked out now. */
if (place.lat !== HOME.lat || place.lon !== HOME.lon) moveTo(place); else if (isoDay(ymd) !== root.dataset.date) showHours();
$("[data-place]", root).addEventListener("click", () => choosePlace(place, moveTo));
$("[data-save]", root).addEventListener("click", async () => {
  const { toICS } = await import("../astro/reminders.js");
  download(`${id}-${ymd.year}.ics`, "text/calendar", toICS([{ title: root.dataset.name, ymd, note: `${words.line} ${location.origin}${location.pathname}` }]));
});
$("[data-share]", root).addEventListener("click", async (e) => {
  const button = e.currentTarget, label = button.textContent, done = await share(document.title, `${root.dataset.name}: ${formatDay(ymd, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`, location.origin + location.pathname);
  if (done === "copied") { button.textContent = words.shared; setTimeout(() => { button.textContent = label; }, 2600); }
});
