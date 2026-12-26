/** Puja planner: a few answers become one page with dates, samagri and what to do when. */
import { $, h, withArrow, put } from "../lib/dom.js";
import { download, formatDay, isoDay, link, memory, readDay, say, share, text } from "../lib/app.js";
import { isOpen, sendRequest } from "../lib/requests.js";
import { addDays } from "../astro/core.js";

const [tools, open] = await Promise.all([text("tools"), isOpen()]);
const t = tools.book, pujas = JSON.parse($("[data-pujas]").textContent), root = $("[data-planner]"), form = $("[data-form]", root), out = $("[data-plan]", root);
const now = new Date(), today = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
const kept = memory.get("plan", {}), wanted = new URLSearchParams(location.search);
const start = { ...kept, ...(wanted.get("puja") ? { puja: wanted.get("puja") } : {}), ...(readDay(wanted.get("date")) ? { date: wanted.get("date") } : {}) };

const id = (n) => `p-${n}`;
const field = (n, label, control, hint) => { control.id = id(n); control.name = n; return h("div", { class: "field" }, h("label", { for: id(n) }, label), control, hint && h("small", null, hint)); };
/** `quiet` hides the name of the group where the heading above already says it. */
const choices = (n, label, list, quiet) => h("fieldset", { class: "field full" }, h("legend", { class: quiet && "sr" }, label), h("div", { class: "choices" }, list.map(([value, name]) => h("label", { class: "choice" }, h("input", { type: "radio", name: n, value, checked: start[n] === value }), h("span", null, name)))));
const part = (title, ...kids) => h("section", { class: "plan-part" }, h("h2", null, title), h("div", { class: "form-grid" }, kids));

const select = h("select", null, h("option", { value: "" }, t.notSure), pujas.map((p) => h("option", { value: p.slug }, p.also ? `${p.name} (${p.also})` : p.name)));
form.append(
  part(t.steps.puja, h("div", { class: "full" }, field("puja", t.choose, select))),
  part(t.steps.day, field("date", t.date, h("input", { type: "date", min: isoDay(today), value: start.date ?? "" })), field("time", t.time, h("input", { type: "time", value: start.time ?? "" })), h("p", { class: "full" }, h("a", { class: "more", href: link("/muhurtham") }, withArrow(t.noDate)))),
  part(t.steps.where, choices("venue", t.steps.where, Object.entries(t.place), true), field("pincode", t.pincode, h("input", { inputmode: "numeric", maxlength: 6, pattern: "[0-9]{6}", autocomplete: "postal-code", value: start.pincode ?? "" }), t.pincodeHint), choices("language", t.language, t.languages.map((x) => [x, x]))),
  part(t.steps.who, field("people", t.people, h("input", { type: "number", min: 1, max: 5000, inputmode: "numeric", value: start.people ?? "" })), choices("samagri", t.samagri, t.samagriWho.map((x) => [x, x])), h("div", { class: "full" }, field("notes", t.notes, h("textarea", { maxlength: 1000 }, start.notes ?? ""), t.notesHint))),
  h("button", { class: "btn btn-main" }, t.make));
select.value = pujas.some((p) => p.slug === start.puja) ? start.puja : "";

function dates(date) {
  if (!date) return Object.entries(t.todo).sort((a, b) => b[0] - a[0]).map(([n, what]) => ({ n: +n, what }));
  const left = Math.round((Date.UTC(date.year, date.month - 1, date.day) - Date.UTC(today.year, today.month - 1, today.day)) / 86400000);
  return Object.entries(t.todo).sort((a, b) => b[0] - a[0]).map(([n, what]) => ({ n: +n, what, day: addDays(date, -n) })).filter(({ n }) => n <= left || n === 0);
}
function show(plan, move) {
  const puja = pujas.find((p) => p.slug === plan.puja), date = readDay(plan.date), name = puja?.name ?? t.notSure, todo = dates(date);
  const facts = [date && formatDay(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), plan.time, plan.venue && t.place[plan.venue], plan.pincode, plan.language, plan.people, puja?.duration, puja?.pandits].filter(Boolean);
  const asText = () => [say(t.planFor, { puja: name }), facts.join(", "), "", ...todo.map((x) => `${x.day ? formatDay(x.day, { day: "numeric", month: "short" }) : say(t.daysBefore, { n: x.n })}: ${x.what}`), ...(puja?.samagri ? ["", `${t.bring}:`, ...puja.samagri.map((x) => `- ${x}`)] : [])].join("\n");
  const copy = h("span", null, t.share);
  put(out, h("article", { class: "plan", id: "plan" },
    h("header", null, h("h2", { tabindex: -1 }, say(t.planFor, { puja: name })), h("p", { class: "lede" }, facts.join(" · ")), plan.notes && h("p", { class: "note" }, plan.notes)),
    h("div", { class: "plan-cols" },
      h("section", null, h("h3", null, t.when), h("ol", { class: "plan-days" }, todo.map((x) => h("li", null, h("b", null, x.n === 0 ? t.onDay : x.day ? formatDay(x.day, { weekday: "short", day: "numeric", month: "short" }) : say(t.daysBefore, { n: x.n })), h("p", null, x.what))))),
      puja && h("section", null, h("h3", null, t.bring), h("ul", { class: "dots" }, puja.samagri.map((x) => h("li", null, x))))),
    h("div", { class: "btns no-print" }, date && h("button", { type: "button", class: "btn btn-ink btn-small", on: { click: async () => { const { toICS } = await import("../astro/reminders.js"); download("puja-plan.ics", "text/calendar", toICS([{ title: name, ymd: date, note: facts.join(", ") }, ...todo.filter((x) => x.n > 0).map((x) => ({ title: `${name}: ${x.what}`, ymd: x.day }))])); } } }, t.calendar),
      h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => print() } }, t.print),
      h("button", { type: "button", class: "btn btn-line btn-small", on: { click: async () => { if (await share(say(t.planFor, { puja: name }), asText(), link("/book")) === "copied") { copy.textContent = t.copied; setTimeout(() => { copy.textContent = t.share; }, 1800); } } } }, copy),
      puja && h("a", { class: "btn btn-line btn-small", href: link(`/pujas/${puja.slug}`) }, t.guide),
      date && h("a", { class: "btn btn-line btn-small", href: `${link("/panchangam")}?date=${plan.date}` }, t.panchangam)),
    h("p", { class: "small quiet no-print" }, `${t.saved} `, h("button", { type: "button", class: "text-button", on: { click: () => { memory.drop("plan"); form.reset(); select.value = ""; put(out); form.scrollIntoView(); } } }, t.clear))),
  h("section", { class: "send panel no-print" }, h("h2", null, t.sendTitle), open ? sender(plan) : h("p", null, t.sendClosed)));
  if (move) $("h2", out).focus();
}
function sender(plan) {
  const name = h("input", { autocomplete: "name", maxlength: 80 }), phone = h("input", { type: "tel", autocomplete: "tel", maxlength: 20 }), agree = h("input", { type: "checkbox" }), trap = h("input", { tabindex: -1, autocomplete: "off" }), note = h("p", { role: "status" }), button = h("button", { type: "button", class: "btn btn-main" }, t.send);
  button.addEventListener("click", async () => {
    const digits = phone.value.replace(/\D/g, "");
    if (!name.value.trim()) { note.textContent = t.needName; name.focus(); return; }
    if (digits.length < 8 || digits.length > 15) { note.textContent = t.needPhone; phone.focus(); return; }
    if (!agree.checked) { agree.focus(); return; }
    button.disabled = true;
    const number = await sendRequest({ kind: "puja", ...plan, name: name.value, reach: phone.value, agree: true, website: trap.value });
    note.textContent = number ? say(t.sent, { id: number }) : t.failed; button.disabled = Boolean(number);
  });
  return h("div", { class: "form-grid" }, h("p", { class: "full" }, t.sendText), field("name", t.name, name), field("phone", t.phone, phone), h("label", { class: "tick full" }, agree, h("span", null, t.agree)), h("div", { class: "sr", "aria-hidden": "true" }, trap), h("div", { class: "full" }, button), note);
}
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const plan = Object.fromEntries([...new FormData(form)].filter(([, v]) => v)); memory.set("plan", plan); show(plan, true);
});
if (Object.keys(kept).length && !wanted.size) show(kept, false);
