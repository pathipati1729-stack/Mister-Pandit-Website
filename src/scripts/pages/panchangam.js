/** Panchangam page: any date, any place. The date is kept in the address so that the page can be shared. */
import { $, $$, h, put } from "../lib/dom.js";
import { clock, dayIn, isoDay, link, readDay, sameDay, say, text } from "../lib/app.js";
import { choosePlace, startPlace } from "../lib/place.js";
import { joined, monthName, span, todayAt } from "../lib/day-view.js";
import { fillSheet, keepTime, turnPage } from "../lib/day-sheet.js";
import { work } from "../lib/background.js";
import { addDays } from "../astro/core.js";

const [w, tools] = await Promise.all([text("panchang"), text("tools")]);
const t = tools.panchangam, root = $("[data-panchangam]"), sheet = $("[data-day-sheet]", root), input = $("[data-day-input]");
let place = await startPlace(), ymd = readDay(new URLSearchParams(location.search).get("date")) ?? todayAt(place), turn = 0, timer = 0;

const row = (name, ...value) => h("div", null, h("dt", null, name), h("dd", null, value));
const times = (name, list) => list.length > 0 && row(name, list.map((x) => h("span", { class: "first" }, h("b", null, span(x, place.tz, ymd)))));

async function show(back) {
  const mine = ++turn, more = $("[data-more]", root), special = $("[data-special]", root), { tz } = place;
  let p;
  input.value = isoDay(ymd);
  const change = () => { p = fillSheet(sheet, ymd, place, w, t); };
  if (back === undefined) change(); else turnPage(sheet, change, back);
  put(special);
  $("[data-today]").hidden = sameDay(ymd, todayAt(place));
  $("[data-now]", root).hidden = true;
  if (!p) { put(more); return; }
  const tell = () => { const line = $("[data-now]", root), now = sameDay(ymd, todayAt(place)) && keepTime(sheet, p, t, w); line.hidden = !now; if (now) { line.className = `now is-${now.kind}`; line.textContent = now.text; } };
  tell(); clearInterval(timer); timer = setInterval(() => { if (!document.hidden) tell(); }, 20000);
  put(more, 
    h("section", null, h("h2", null, t.good), h("dl", { class: "day-list num" },
      row(t.brahma, span(p.brahmaMuhurtham, tz, ymd)), p.abhijit && row(t.abhijit, span(p.abhijit, tz, ymd)), times(t.amrita, p.amritaKalam))),
    h("section", null, h("h2", null, t.bad), h("dl", { class: "day-list num" },
      row(t.rahu, span(p.rahuKalam, tz, ymd)), row(t.yama, span(p.yamagandam, tz, ymd)), row(t.gulika, span(p.gulika, tz, ymd)), times(t.dur, joined(p.durmuhurtham)), times(t.varjyam, p.varjyam))),
    h("section", null, h("h2", null, t.yearTitle), h("dl", { class: "day-list num" },
      row(t.samvatsara, w.samvatsaras[p.samvatsara]), row(t.ayana, w.ayanas[p.ayana]), row(t.ritu, w.ritus[p.ritu]), row(t.month, monthName(w, p.month)), row(t.paksha, w.pakshas[p.paksha]), row(t.shaka, p.shakaYear), row(t.vikram, p.vikramYear))),
    h("section", null, h("h2", null, `${w.grahas.sun}, ${w.grahas.moon}`), h("dl", { class: "day-list num" },
      row(t.sunRashi, w.rashis[p.sunRashi]), row(t.moonRashi, p.moonRashi.map((m, i, all) => h("span", { class: "first" }, h("b", null, w.rashis[m.rashi]), i < all.length - 1 ? ` ${say(t.until, { time: clock(m.end, tz) })}` : ""))),
      row(t.moonrise, p.moonrise ? clock(p.moonrise, tz) : t.none), row(t.moonset, p.moonset ? clock(p.moonset, tz) : t.none))));
  const list = (await work("observancesBetween", ymd, ymd, place)).map((x) => x.id).filter((id) => w.festivals[id]);
  if (mine === turn && list.length) put(special, ...list.map((id) => h("div", { class: "special" }, h("b", null, w.festivals[id].name), h("p", null, w.festivals[id].line))));
}
const go = (next) => { const back = isoDay(next) < isoDay(ymd); if (isoDay(next) === isoDay(ymd)) return; ymd = next; const today = todayAt(place); history.replaceState(null, "", isoDay(next) === isoDay(today) ? location.pathname : `${link("/panchangam")}?date=${isoDay(next)}`); show(back); };

for (const b of $$("[data-step]")) b.addEventListener("click", () => go(addDays(ymd, Number(b.dataset.step))));
$("[data-today]").addEventListener("click", () => go(dayIn(new Date(), place.tz)));
input.addEventListener("change", () => { const d = readDay(input.value); if (d && d.year >= 1700 && d.year < 2300) go(d); });
$("[data-place-button]", sheet).addEventListener("click", () => choosePlace(place, (p) => { place = p; show(); }));
show();
