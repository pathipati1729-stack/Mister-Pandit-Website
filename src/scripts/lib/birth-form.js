/** The birth details form: name, date, time, place. Used by Kundali, matching and comparison. */
import { h } from "./dom.js";
import { readDay, isoDay } from "./app.js";
import { placeSearch } from "./place.js";

let count = 0;
/**
 * @returns {{ node, read(): object|null, peek(): object, set(details): void }}  read() returns null and shows what is missing.
 */
export function birthForm(t, { value, short = false, title } = {}) {
  const n = `b${++count}`;
  const error = (id) => h("p", { class: "error", id: `${n}-${id}-error`, hidden: true });
  const now = new Date(), today = isoDay({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  const name = h("input", { id: `${n}-name`, autocomplete: "off", maxlength: 60, value: value?.name ?? "" });
  const date = h("input", { id: `${n}-date`, type: "date", min: "1800-01-01", max: "2199-12-31", required: true, "aria-describedby": `${n}-date-error`, value: value?.date ?? "" });
  const time = h("input", { id: `${n}-time`, type: "time", required: true, "aria-describedby": `${n}-time-error`, value: value?.time ?? "" });
  const unknown = h("input", { type: "checkbox", checked: value?.unknown ?? false, on: { change: () => { time.disabled = unknown.checked; if (unknown.checked) time.value = "12:00"; } } });
  const place = placeSearch({ id: `${n}-place`, value: value?.place, hint: `${n}-place-error`, required: true });
  const errors = { date: error("date"), time: error("time"), place: error("place") };
  const field = (id, label, control, extra) => h("div", { class: `field f-${id}` }, h("label", { for: `${n}-${id}` }, label), control, extra, errors[id]);
  if (unknown.checked) time.disabled = true;

  const node = h("div", { class: short ? "birth birth-small" : "birth" }, title && h("h3", null, title),
    field("name", t.name, name), field("date", t.date, date),
    field("time", t.time, time, !short && h("label", { class: "tick" }, unknown, h("span", null, t.unknown))),
    field("place", t.place, place.node, !short && h("small", null, t.placeHint)));

  const show = (id, input, message) => { errors[id].textContent = message; errors[id].hidden = !message; input.setAttribute("aria-invalid", String(Boolean(message))); };
  return {
    node,
    set(d) { name.value = d.name ?? ""; date.value = d.date ?? ""; time.value = d.time ?? ""; if (d.place) { place.input.place = d.place; place.input.value = d.place.name; } unknown.checked = Boolean(d.unknown); time.disabled = unknown.checked; },
    /** What is filled in so far, without pointing at mistakes. */
    peek() { const day = readDay(date.value), clock = /^(\d{1,2}):(\d{2})/.exec(time.value); return { day: day && day.year >= 1800 && date.value <= today ? day : null, hour: clock && +clock[1], minute: clock && +clock[2], place: place.input.place }; },
    read() {
      const day = readDay(date.value), clock = /^(\d{1,2}):(\d{2})/.exec(time.value), town = place.input.place;
      show("date", date, !day || day.year < 1800 || day.year > 2199 ? t.needDate : date.value > today ? t.future : "");
      show("time", time, clock ? "" : t.needTime);
      show("place", place.input, town ? "" : t.needPlace);
      const wrong = [date, time, place.input].find((x) => x.getAttribute("aria-invalid") === "true");
      if (wrong) { wrong.focus(); return null; }
      return { name: name.value.trim(), date: date.value, time: time.value.slice(0, 5), unknown: unknown.checked, place: town, birth: { ...day, hour: +clock[1], minute: +clock[2] } };
    },
  };
}
export const fromSaved = (d) => { const day = readDay(d.date), [hour, minute] = d.time.split(":").map(Number); return { ...d, birth: { ...day, hour, minute } }; };
