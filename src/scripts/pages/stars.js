/** Find your birth star from the date, time and place of birth. */
import { $, h, withArrow, put, s } from "../lib/dom.js";
import { clock, dayIn, handover, link, sameDay, say, text } from "../lib/app.js";
import { birthForm } from "../lib/birth-form.js";
import { localToUtc, positions } from "../astro/core.js";
import { ANGLE, angleAt, whenAngle } from "../astro/panchangam.js";

const [w, k, tools] = await Promise.all([text("panchang"), text("kundali"), text("tools")]);
const words = JSON.parse($("[data-star-words]").textContent), form = $("[data-form]"), found = $("[data-found]"), ring = $("[data-ring-moon]"), ARC = 360 / 27;
const birth = birthForm(tools.birth, { short: true });
form.append(birth.node, h("button", { type: "submit", class: "btn btn-main" }, words.find));

/** Puts the Moon on the ring. */
function moonAt(lon) {
  const a = (lon * Math.PI) / 180;
  put(ring, s("circle", { class: "ring-moon", r: 9, cx: (Math.cos(a) * 84).toFixed(1), cy: (-Math.sin(a) * 84).toFixed(1) }));
}
const nowLon = positions(new Date()).moon.lon;
moonAt(nowLon);
$("[data-ring-now]").textContent = w.nakshatras[Math.floor(nowLon / ARC)];

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const d = birth.read();
  if (!d) return;
  const { tz } = d.place, at = localToUtc(d.birth, tz), lon = positions(at).moon.lon, star = Math.floor(lon / ARC), pada = Math.floor((lon % ARC) / (ARC / 4)), rashi = Math.floor(lon / 30);
  /* The Moon moves on once a day. If it did so on the day of birth, a birth time that is only roughly known can give the star next to it. */
  const edges = [star, (star + 1) % 27].map((n) => new Date(whenAngle(ANGLE.moon, n * ARC, at.getTime()))).filter((x) => sameDay(dayIn(x, tz), d.birth));
  const change = edges[0], after = change && Math.floor(angleAt(ANGLE.moon, change.getTime() + 60e3) / ARC);
  put(found, h("div", { class: "star-found" },
    h("h2", null, say(words.result, { star: w.nakshatras[star], pada: pada + 1 })),
    h("p", null, say(words.resultText, { rashi: w.rashis[rashi], letter: k.letters[star * 4 + pada] })),
    change && h("p", { class: "small" }, say(words.resultEdge, { next: w.nakshatras[after], time: clock(change, tz) })),
    h("p", { class: "links" }, h("a", { class: "more", href: link(`/nakshatram/${words.slugs[star]}`) }, withArrow(say(words.about, { star: w.nakshatras[star] }))), h("a", { class: "more", href: link("/kundali"), on: { click: () => handover.set("birth", d) } }, withArrow(words.chart)))));
  moonAt(lon);
  $("[data-ring-note]").textContent = words.yours; $("[data-ring-now]").textContent = w.nakshatras[star];
  for (const a of document.querySelectorAll(".star-ring a")) a.classList.toggle("is-mine", a.getAttribute("href") === link(`/nakshatram/${words.slugs[star]}`));
  found.scrollIntoView({ block: "nearest", behavior: "smooth" });
});
