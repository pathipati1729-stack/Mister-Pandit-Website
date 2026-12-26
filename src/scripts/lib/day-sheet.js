/** The page of a wall calendar: fills it for a day, and tears it off when another day is chosen. */
import { $, $$, calm, h, put } from "./dom.js";
import { clock, formatDay, say } from "./app.js";
import { dayLine, monthName, pieces, span, tithiName } from "./day-view.js";
import { placeName } from "./place.js";
import { rightNow } from "./now.js";
import { panchangam } from "../astro/panchangam.js";

const named = (name, x, { place, date }) => h("span", { class: "first" }, h("b", null, name), ` ${span(x, place.tz, date)}`);

/** @returns the Panchangam of that day, or null where the Sun does not rise or set */
export function fillSheet(sheet, ymd, place, w, t) {
  const p = panchangam(ymd, place), { tz } = place, part = (key, ...value) => put($(`[data-day="${key}"]`, sheet), value), line = $("[data-day-line]", sheet);
  sheet.classList.remove("is-waiting");
  part("place", placeName(place));
  part("month", formatDay(ymd, { month: "long", year: "numeric" }));
  part("number", String(ymd.day));
  part("weekday", formatDay(ymd, { weekday: "long" }));
  if (!p) { for (const el of $$("dd", sheet)) put(el, t.none); part("lunar", ""); put(line, h("p", null, t.nothing)); return null; }
  part("lunar", `${monthName(w, p.month)}, ${w.pakshas[p.paksha]}`);
  part("tithi", pieces(p.tithi, (x) => tithiName(w, x), tz, ymd, t));
  part("nakshatra", pieces(p.nakshatra, (x) => w.nakshatras[x.index], tz, ymd, t));
  part("yoga", pieces(p.yoga, (x) => w.yogas[x.index], tz, ymd, t));
  part("karana", pieces(p.karana, (x) => w.karanas[x.index], tz, ymd, t));
  part("sunrise", clock(p.sunrise, tz)); part("sunset", clock(p.sunset, tz));
  part("good", p.abhijit ? named(t.abhijit, p.abhijit, p) : p.amritaKalam[0] ? named(t.amrita, p.amritaKalam[0], p) : named(t.brahma, p.brahmaMuhurtham, p));
  part("avoid", named(t.rahu, p.rahuKalam, p), named(t.yama, p.yamagandam, p));
  put(line, dayLine(p, w, t));
  return p;
}

/** Moves the line that shows the time, and says what is running now. */
export function keepTime(sheet, p, t, words) {
  const now = new Date(), tz = p.place.tz, from = p.sunrise.getTime(), to = p.sunset.getTime(), hand = $(".line-now", sheet), x = rightNow(p, now);
  if (hand) {
    if (now > p.sunset) hand.remove();
    else { hand.style.setProperty("--from", `${((now - from) / (to - from)) * 100}%`); hand.firstChild.textContent = say(t.now, { time: clock(now, tz) }); }
  } else if (now > p.sunrise && now < p.sunset) put($("[data-day-line]", sheet), dayLine(p, words, t));
  return { kind: x.kind, text: say(t.running[x.kind], { name: t[x.name], time: x.kind === "next" ? clock(x.start, tz) : x.end && clock(x.end, tz) }) };
}

/** The old page falls away and shows the next one. Going back, the page of the earlier day comes up again and covers it. */
export function turnPage(sheet, change, back = false) {
  if (calm() || !sheet.animate) return change();
  const page = sheet.cloneNode(true), time = { duration: 560, easing: "cubic-bezier(.45,.05,.75,.6)" };
  const away = [{ transform: "none", opacity: 1 }, { transform: "translateY(10px) rotate(-.6deg)", opacity: 1, offset: 0.22 }, { transform: "translate(5%, 62%) rotate(7deg)", opacity: 0 }];
  page.inert = true; page.setAttribute("aria-hidden", "true"); page.removeAttribute("data-day-sheet"); page.classList.add("torn", back ? "torn-under" : "torn-over");
  sheet.after(page); change();
  const moving = back ? sheet.animate([away[2], { ...away[1], offset: 0.78 }, away[0]], { ...time, easing: "cubic-bezier(.2,.5,.4,1)" }) : page.animate(away, { ...time, fill: "forwards" });
  const done = () => page.remove();
  moving.finished.then(done, done);
}
