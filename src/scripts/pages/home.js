/** Home page: everything on it that follows the time, the place and the visitor. */
import { $, $$, breathe, h, icon, withArrow, put, whenNear } from "../lib/dom.js";
import { clock, formatDate, formatDay, handover, isoDay, link, readDay, sameDay, say, text } from "../lib/app.js";
import { HOME, choosePlace, startPlace } from "../lib/place.js";
import { todayAt } from "../lib/day-view.js";
import { fillSheet, keepTime, turnPage } from "../lib/day-sheet.js";
import { work } from "../lib/background.js";
import { hang } from "../lib/bell.js";
import { moonShape } from "../lib/moon.js";
import { thoranam } from "../lib/thoranam.js";
import { ANGLE, angleAt, panchangam } from "../astro/panchangam.js";
import { addDays, localToUtc, utcToLocal, weekdayOf } from "../astro/core.js";

const words = JSON.parse($("[data-home-words]").textContent), MINUTE = 60000;

let place = await startPlace(), today = todayAt(place), p = panchangam(today, place);

/* ---------- The room at the top: morning after sunrise, evening after sunset ---------- */
const hero = $("[data-hero]"), night = $("[data-night]"), lamp = $("[data-lamp]");
async function evening(on) {
  if (!night) return;
  $("span", lamp).textContent = on ? lamp.dataset.on : lamp.dataset.off;
  if (on && night.hidden) {
    const img = $("img", night);
    night.hidden = false; img.loading = "eager";
    try { await img.decode(); } catch { /* the room changes anyway, the picture follows */ }
  }
  hero.classList.toggle("is-evening", on);
}
function greet() {
  if (!p) return;
  const now = new Date(), { hour } = utcToLocal(now, place.tz), past = (now - p.sunset) / MINUTE;
  const part = now < p.sunrise ? "dawn" : hour < 12 && past < -15 ? "morning" : hour < 16 && past < -15 ? "noon" : past < -15 ? "late" : past < 60 ? "dusk" : "night";
  $("[data-greeting]").textContent = say(words.now[part], { place: place.name, sunrise: clock(part === "night" ? p.nextSunrise : p.sunrise, place.tz), sunset: clock(p.sunset, place.tz) });
  return (p.sunrise - now) / MINUTE > 25 || past > -15;
}
evening(greet());
lamp?.addEventListener("click", () => evening(!hero.classList.contains("is-evening")));
hang($("[data-bell]"));

const [w, tools] = await Promise.all([text("panchang"), text("tools")]), t = tools.panchangam;

/* ---------- The calendar page, with the seven days of this week ---------- */
const sheet = $("[data-day-sheet]"), strip = $("[data-week]"), line = $("[data-now]");
let chosen = today, special = new Map();
function tell() {
  if (!p) { put(line); return; }
  if (sameDay(chosen, today)) { const now = keepTime(sheet, p, t, w); line.className = `now is-${now.kind}`; line.textContent = now.text; return; }
  const names = special.get(isoDay(chosen)) ?? [];
  line.className = "now"; line.textContent = names.length ? say(words.special, { day: formatDay(chosen, { weekday: "long" }), names: names.join(", ") }) : "";
}
function showDay(day, turn) {
  const back = isoDay(day) < isoDay(chosen), change = () => { chosen = day; fillSheet(sheet, day, place, w, t); };
  if (turn && !sameDay(day, chosen)) turnPage(sheet, change, back); else change();
  for (const b of strip.children) b.setAttribute("aria-pressed", String(b.dataset.day === isoDay(day)));
  tell();
}
function showWeek() {
  put(strip, ...Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i), names = special.get(isoDay(day));
    return h("button", { type: "button", "data-day": isoDay(day), "aria-pressed": String(sameDay(day, chosen)), "aria-label": formatDay(day, { weekday: "long", day: "numeric", month: "long" }), title: names?.join(", "), on: { click: () => showDay(day, true) } },
      h("span", null, formatDay(day, { weekday: "short" })), moonShape(angleAt(ANGLE.tithi, localToUtc({ ...day, hour: 19 }, place.tz).getTime())), h("b", { class: "num" }, day.day), names && h("i", { "aria-hidden": "true" }));
  }));
}
async function newDay() {
  today = todayAt(place); p = panchangam(today, place); chosen = today;
  greet(); showWeek(); showDay(today);
  /* Small steps, so that a slow phone can scroll in between. */
  await breathe();
  countDown();
  const mine = special = new Map();
  work("observancesBetween", today, addDays(today, 6), place).then((list) => {
    if (mine !== special) return;
    for (const { id, ymd } of list) if (w.festivals[id]) special.set(isoDay(ymd), [...(special.get(isoDay(ymd)) ?? []), w.festivals[id].name]);
    showWeek(); tell();
  });
}
$("[data-place-button]", sheet).addEventListener("click", () => choosePlace(place, (x) => { place = x; newDay(); }));

/* ---------- The next festival: one mango leaf for every day that is left ---------- */
function countDown() {
  const list = $("[data-coming]"), garland = $("[data-thoranam]"), f = words.festival;
  if (!list) return;
  let shown = 0;
  for (const card of list.children) {
    const day = readDay(card.dataset.date), left = Math.round((Date.UTC(day.year, day.month - 1, day.day) - Date.UTC(today.year, today.month - 1, today.day)) / 86400000);
    card.hidden = left < 0 || shown > 4;
    if (card.hidden) continue;
    const first = shown++ === 0, many = say(f.in, { n: left });
    card.classList.toggle("is-next", first);
    put($("[data-left]", card), left === 0 ? f.today : left === 1 ? f.tomorrow : first ? [h("b", { class: "num" }, left), h("span", null, f.left)] : many);
    if (!first) continue;
    /* On the day itself the whole thread is full of flowers. */
    const days = Array.from({ length: Math.max(left, 0) || 21 }, (_, i) => { const d = addDays(today, i + 1); return { sunday: left === 0 || weekdayOf(d) === 0, label: left ? formatDay(d, { weekday: "short", day: "numeric", month: "long" }) : f.today }; });
    const label = say(f.label, { n: left, name: $("h3", card).textContent });
    put(garland); whenNear(garland, () => thoranam(garland, days, label));
  }
}
await newDay();
setInterval(() => { if (document.hidden) return; if (!sameDay(todayAt(place), today)) newDay(); else { greet(); tell(); } }, 20000);

/* ---------- Occasions: names on one side, photograph and pujas on the other ---------- */
const stage = $("[data-stage]"), panels = $$(".stage-panel", stage);
if (panels.length) {
  const tabs = panels.map((x, i) => h("button", { type: "button", role: "tab", id: `tab-${i}`, "aria-controls": x.id, on: { click: () => open(i) } }, x.dataset.name, icon("arrow", 20)));
  const open = (n, focus) => {
    tabs.forEach((b, i) => { b.setAttribute("aria-selected", String(i === n)); b.tabIndex = i === n ? 0 : -1; });
    panels.forEach((x, i) => { x.hidden = i !== n; });
    if (focus) tabs[n].focus();
    const row = tabs[n].parentElement; if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tabs[n].offsetLeft - (row.clientWidth - tabs[n].offsetWidth) / 2, behavior: "smooth" });
    if (stage.classList.contains("is-live") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      $(".ph", panels[n]).animate([{ opacity: 0.25, transform: "scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "ease-out" });
      $(".stage-text", panels[n]).animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" });
    }
  };
  for (const [i, x] of panels.entries()) { x.setAttribute("role", "tabpanel"); x.setAttribute("aria-labelledby", `tab-${i}`); }
  const names = h("div", { class: "stage-names", role: "tablist", "aria-label": stage.dataset.label, on: { keydown: (e) => {
    const n = tabs.indexOf(document.activeElement), to = { ArrowDown: n + 1, ArrowRight: n + 1, ArrowUp: n - 1, ArrowLeft: n - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n >= 0 && to !== undefined) { e.preventDefault(); open((to + tabs.length) % tabs.length, true); }
  } } }, tabs);
  open(0); stage.prepend(names); stage.classList.add("is-live");
}

/* ---------- The sky of this minute, and of the minute you were born ---------- */
await breathe();
const box = $("[data-birth-short]");
const { birthForm } = await import("../lib/birth-form.js");
const form = birthForm(tools.birth, { short: true });
$("[data-birth-fields]", box).append(form.node, h("button", { class: "btn btn-main" }, words.sky.go));
box.noValidate = true;
box.addEventListener("submit", (e) => { e.preventDefault(); const d = form.read(); if (d) { handover.set("birth", d); location.href = link("/kundali"); } });

let birth = null;
whenNear($("[data-sky-home]"), async () => {
  $("[data-sky-home]").classList.add("is-near");
  const { skyView } = await import("../lib/sky-view.js"), canvas = $("[data-sky-canvas]"), gap = $("[data-sky-gap]"), said = $("[data-sky-now]");
  const view = skyView(canvas, { names: { ...w, earth: tools.sky.earth }, stars: 70, drift: true, lean: 0.76, place: () => {
    const a = canvas.getBoundingClientRect(), b = gap.getBoundingClientRect(), unit = Math.min(b.width / 3.04, b.height / 2.2);
    return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height * 0.47, unit };
  } });
  const now = () => { const sky = view.show(new Date()); said.textContent = say(tools.sky.now, { moon: w.rashis[sky.moon.rashi], star: w.nakshatras[sky.moon.nakshatra], sun: w.rashis[sky.sun.rashi] }); };
  now(); view.greet();
  let last = "";
  const back = h("button", { type: "button", class: "btn btn-line btn-small", hidden: true, on: { click: () => { back.hidden = true; last = ""; birth = null; drawChart(); view.travel(new Date(), { done: now }); } } }, words.sky.back);
  said.after(back);
  form.node.addEventListener("change", () => {
    const x = form.peek(), key = JSON.stringify([x.day, x.hour, x.minute, x.place?.name]);
    if (!x.day || key === last) return;
    last = key;
    const whole = x.hour !== null && Boolean(x.place), where = x.place ?? HOME, at = localToUtc({ ...x.day, hour: x.hour ?? 12, minute: x.minute ?? 0 }, where.tz), date = formatDay(x.day);
    birth = whole ? { at, place: where } : null;
    /* On a phone the sky stands above the form. The page goes up to it, so that nobody misses the way back in time. */
    if (whole && gap.getBoundingClientRect().bottom < innerHeight / 2) { document.activeElement.blur(); said.scrollIntoView({ block: "start" }); }
    view.travel(at, {
      onDate: (d) => { said.textContent = say(words.sky.going, { date: formatDate(d, where.tz, { month: "long", year: "numeric" }) }); },
      done: (sky) => { back.hidden = false; said.textContent = say(whole ? words.sky.born : words.sky.bornDay, { date, rashi: w.rashis[sky.moon.rashi], star: w.nakshatras[sky.moon.nakshatra] }); drawChart(); },
    });
  });
});

/* ---------- The same sky as a birth chart ---------- */
async function drawChart() {
  const [{ chart }, { lagnaLongitude, positions }] = await Promise.all([import("../lib/chart.js"), import("../astro/core.js")]);
  const at = birth?.at ?? new Date(), where = birth?.place ?? place, sky = Object.values(positions(at)), lagna = Math.floor(lagnaLongitude(at, where.lat, where.lon) / 30), name = say(birth ? words.chartMine : words.chartNow, { place: where.name });
  put($("[data-chart-now]"), chart({ lagna, rashis: Object.fromEntries(sky.map((g) => [g.graha, g.rashi])), retro: sky.filter((g) => g.retro).map((g) => g.graha), words: { ...w, lagna: tools.kundali.lagna, retroMark: tools.kundali.retroMark }, label: `${name}. ${tools.kundali.lagna}: ${w.rashis[lagna]}. ${sky.map((g) => `${w.grahas[g.graha]}: ${w.rashis[g.rashi]}`).join(". ")}`, centre: [formatDate(at, where.tz, { day: "numeric", month: "long", year: "numeric" }), clock(at, where.tz)] }));
  $("[data-chart-name]").textContent = name;
}
whenNear($("[data-chart-now]"), () => { drawChart(); setInterval(() => { if (!birth && !document.hidden) drawChart(); }, MINUTE); });

/* ---------- Rashifal: the line for today opens here ---------- */
const signs = $("[data-signs]"), reading = $("[data-reading]");
signs?.addEventListener("click", async (e) => {
  const a = e.target.closest("a[data-sign]");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.classList.contains("is-open")) return;
  e.preventDefault();
  const n = Number(a.dataset.sign), [{ dailyRashifal, textOf }, k] = await Promise.all([import("../astro/rashifal.js"), text("kundali")]), r = dailyRashifal(n, today, place);
  for (const x of $$("a", signs)) x.classList.toggle("is-open", x === a);
  put(reading,
    h("div", null, h("h3", null, w.rashis[n]), h("span", { class: "rating", role: "img", "aria-label": say(tools.rashifal.rating, { n: r.rating }) }, Array.from({ length: 5 }, (_, i) => h("i", { class: i < r.rating && "on" })))),
    h("p", { class: "lede" }, textOf(k.rashifal, r.texts.overall)), h("a", { class: "more", href: a.href }, withArrow(reading.dataset.open)));
  reading.hidden = false;
  reading.scrollIntoView({ block: "nearest", behavior: "smooth" });
});
