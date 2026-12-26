/** Small HTML helpers. Everything interpolated into `html` is escaped unless it is already Html. */
class Html {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}
const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (v) => String(v).replace(/[&<>"']/g, (c) => MAP[c]);
export const raw = (v) => new Html(String(v));

const show = (v) => {
  if (v === null || v === undefined || v === false || v === true) return "";
  if (v instanceof Html) return v.value;
  if (Array.isArray(v)) return v.map(show).join("");
  return esc(v);
};
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += show(values[i]) + strings[i + 1];
  return new Html(out);
}
/** Attributes from an object; false/undefined are left out, true gives a bare attribute. */
export const attrs = (o) => raw(Object.entries(o)
  .filter(([, v]) => v !== false && v !== undefined && v !== null)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join(""));
/** JSON that is safe inside a <script type="application/json"> block. */
export const json = (v) => raw(JSON.stringify(v).replace(/</g, "\\u003c"));
/** Puts values into a sentence: fill("until {time}", { time }). */
export const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
