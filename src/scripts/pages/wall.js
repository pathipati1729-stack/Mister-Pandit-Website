/** A month of the printed calendar: marks today. */
import { $ } from "../lib/dom.js";
import { isoDay } from "../lib/app.js";
import { HOME } from "../lib/place.js";
import { todayAt } from "../lib/day-view.js";

const wall = $("[data-wall]"), today = todayAt(HOME);
if (isoDay(today).startsWith(wall.dataset.wall)) for (const a of wall.querySelectorAll(`#d${today.day}, .mini-grid [href$="#d${today.day}"]`)) a.classList.add("is-today");
