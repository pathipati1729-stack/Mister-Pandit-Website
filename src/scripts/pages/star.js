/** A birth star: whether the Moon is there now, and the next days on which it comes back. */
import { $, h, put } from "../lib/dom.js";
import { clock, formatDate, say } from "../lib/app.js";
import { startPlace } from "../lib/place.js";
import { ANGLE, angleAt, whenAngle } from "../astro/panchangam.js";

const star = Number($("[data-star]").dataset.star), box = $("[data-next]"), { tz } = await startPlace(), ARC = 360 / 27, MONTH = 27.32 * 864e5, now = Date.now();
const inside = Math.floor(angleAt(ANGLE.moon, now) / ARC) === star;
$("[data-moon-now]").hidden = !inside;

const list = [];
for (let near = now, tries = 0; list.length < 4 && tries < 7; near += MONTH, tries++) {
  const start = whenAngle(ANGLE.moon, star * ARC, near), end = whenAngle(ANGLE.moon, ((star + 1) % 27) * ARC, start + 864e5);
  if (end > now && !list.some((x) => Math.abs(x.start - start) < 864e5)) list.push({ start, end });
}
const day = (ms) => formatDate(new Date(ms), tz, { weekday: "short", day: "numeric", month: "short" }), hour = (ms) => clock(new Date(ms), tz);
put(box, list.sort((a, b) => a.start - b.start).map(({ start, end }) => h("li", null, h("b", null, formatDate(new Date(start), tz, { weekday: "long", day: "numeric", month: "long" })), h("span", null, say(box.dataset.line, { from: `${day(start)}, ${hour(start)}`, to: `${day(end)}, ${hour(end)}` })))));
