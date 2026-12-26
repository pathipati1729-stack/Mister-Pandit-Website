/** The visitor's place: a list of 9,177 towns that is searched on the phone itself. */
import { $, h, icon, put } from "./dom.js";
import { memory, text } from "./app.js";

export const HOME = { name: "Hyderabad", region: "Telangana", country: "IN", lat: 17.384, lon: 78.456, tz: "Asia/Kolkata" };
let list;
const plain = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function towns() {
  list ??= fetch(new URL("../../data/places.json", import.meta.url)).then((r) => r.json()).then(({ rows, zones }) =>
    rows.map(([name, region, country, lat, lon, z, also = ""]) => ({ name, region, country, lat, lon, tz: zones[z], key: plain(`${name} ${also}`) })));
  return list;
}
const tidy = ({ name, region, country, lat, lon, tz }) => ({ name, region, country, lat, lon, tz });

export async function searchPlaces(query, limit = 8) {
  const q = plain(query).trim();
  if (q.length < 2) return [];
  const all = await towns(), first = [], later = [];
  for (const p of all) {
    if (p.key.startsWith(q)) first.push(p);
    else if (p.key.includes(` ${q}`) || (q.length > 3 && p.key.includes(q))) later.push(p);
    if (first.length >= limit) break;
  }
  return [...first, ...later].slice(0, limit).map(tidy);
}
export async function nearest(lat, lon) {
  const rad = Math.PI / 180;
  let best, score = Infinity;
  for (const p of await towns()) {
    const a = Math.sin(((p.lat - lat) * rad) / 2) ** 2 + Math.cos(lat * rad) * Math.cos(p.lat * rad) * Math.sin(((p.lon - lon) * rad) / 2) ** 2;
    if (a < score) { score = a; best = p; }
  }
  return tidy(best);
}

/** The saved place; for visitors outside India, the biggest town in their time zone. */
export async function startPlace() {
  const saved = memory.get("place");
  if (saved?.tz) return saved;
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!tz || tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return HOME;
  try { return tidy((await towns()).find((p) => p.tz === tz) ?? HOME); } catch { return HOME; }
}
export const placeName = (p) => [p.name, p.country === "IN" ? "" : p.region || p.country].filter(Boolean).join(", ");
const COUNTRY = new Intl.DisplayNames([document.documentElement.lang || "en"], { type: "region" });
const where = (p) => [p.region === p.name ? "" : p.region, p.country === "IN" ? "" : COUNTRY.of(p.country)].filter(Boolean).join(", ");

/** Search box with a list under it. Works with the keyboard and with screen readers. */
export function placeSearch({ id, value, onPick, hint, required }) {
  let options = [], at = -1, turn = 0;
  const box = h("div", { class: "options", id: `${id}-list`, role: "listbox", hidden: true });
  const input = h("input", { id, type: "text", role: "combobox", autocomplete: "off", spellcheck: "false", "aria-expanded": "false", "aria-controls": `${id}-list`, "aria-autocomplete": "list", "aria-describedby": hint, value: value ? `${value.name}${where(value) ? `, ${where(value)}` : ""}` : "", required });
  const close = () => { box.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); at = -1; };
  const pick = (p) => { input.value = `${p.name}${where(p) ? `, ${where(p)}` : ""}`; input.place = p; close(); onPick?.(p); input.dispatchEvent(new Event("change", { bubbles: true })); };
  const mark = (n) => { at = (n + options.length) % options.length; [...box.children].forEach((o, i) => o.setAttribute("aria-selected", String(i === at))); input.setAttribute("aria-activedescendant", `${id}-${at}`); box.children[at].scrollIntoView({ block: "nearest" }); };
  input.place = value ?? null;
  input.addEventListener("input", async () => {
    input.place = null;
    const mine = ++turn, found = await searchPlaces(input.value);
    if (mine !== turn) return;
    options = found; at = -1;
    put(box, ...found.map((p, i) => h("div", { role: "option", id: `${id}-${i}`, "aria-selected": "false", on: { mousedown: (e) => e.preventDefault(), click: () => pick(p) } }, h("b", null, p.name), h("span", null, where(p)))));
    box.hidden = !found.length; input.setAttribute("aria-expanded", String(Boolean(found.length)));
  });
  input.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "ArrowDown") { e.preventDefault(); mark(at + 1); } else if (e.key === "ArrowUp") { e.preventDefault(); mark(at - 1); }
    else if (e.key === "Enter") { e.preventDefault(); pick(options[Math.max(at, 0)]); } else if (e.key === "Escape") { e.stopPropagation(); close(); }
  });
  input.addEventListener("blur", () => { if (!box.hidden && !input.place && options.length && plain(input.value) === plain(options[0].name)) pick(options[0]); close(); });
  input.addEventListener("focus", () => towns());
  return { input, node: h("div", { class: "place-field" }, input, box) };
}

/** Opens a window to choose a place. Calls `done` with it and remembers it. */
export async function choosePlace(current, done) {
  const t = (await text("tools")).place;
  const finish = (p) => { memory.set("place", p); dialog.close(); done(p); };
  const note = h("p", { class: "small", role: "status" });
  const search = placeSearch({ id: "place-search", onPick: finish });
  const locate = h("button", { type: "button", class: "btn btn-line btn-small", on: { click: () => {
    note.textContent = t.finding;
    navigator.geolocation.getCurrentPosition(async ({ coords }) => finish({ ...(await nearest(coords.latitude, coords.longitude)), lat: +coords.latitude.toFixed(3), lon: +coords.longitude.toFixed(3) }), () => { note.textContent = t.blocked; }, { timeout: 12000, maximumAge: 600000 });
  } } }, icon("pin"), h("span", null, t.useMine));
  const dialog = h("dialog", { "aria-labelledby": "place-title" }, h("div", { class: "dialog-body" },
    h("div", { class: "dialog-head" }, h("h2", { id: "place-title" }, t.title), h("button", { type: "button", class: "icon-button", "aria-label": t.close, on: { click: () => dialog.close() } }, icon("close"))),
    h("div", { class: "field" }, h("label", { for: "place-search" }, t.label), search.node, h("small", null, t.hint)),
    "geolocation" in navigator && locate, note));
  dialog.addEventListener("close", () => dialog.remove());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog); dialog.showModal(); $("input", dialog).focus();
}
