/** Language, words, times and the things this browser remembers. */
const { locale, prefix } = document.body.dataset;
export { locale, prefix };
export const link = (path) => prefix + path;

const cache = new Map();
/** Words for a tool, for example text("panchang"). */
export function text(name) {
  if (!cache.has(name)) cache.set(name, fetch(new URL(`../../text/${locale}/${name}.json`, import.meta.url)).then((r) => {
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return r.json();
  }));
  return cache.get(name);
}
export const say = (pattern, vars) => pattern.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

const TAG = { en: "en-IN", te: "te-IN", hi: "hi-IN" }[locale] ?? "en-IN";
const formats = new Map();
const format = (options) => {
  const key = JSON.stringify(options);
  if (!formats.has(key)) formats.set(key, new Intl.DateTimeFormat(TAG, { numberingSystem: "latn", ...options }));
  return formats.get(key);
};
/** "14 January 2027" stays on one line; only the weekday before it may stand on another. */
const whole = (text) => text.replace(/(\d) (?=\p{L})/gu, "$1\u00a0").replace(/ (?=\d{4}\b)/g, "\u00a0");
export const formatDate = (date, tz, options) => whole(format({ timeZone: tz, ...options }).format(date));
/** A calendar day written out. It has no time zone, so it is read as UTC. */
export const formatDay = ({ year, month, day }, options = { day: "numeric", month: "long", year: "numeric" }) => whole(format({ timeZone: "UTC", ...options }).format(new Date(Date.UTC(year, month - 1, day))));
export const clock = (date, tz) => format({ timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(date).replace(/[\u202f ]/g, "\u00a0"); // never "8:12" on one line and "pm" on the next
export const sameDay = (a, b) => a.year === b.year && a.month === b.month && a.day === b.day;
export const isoDay = ({ year, month, day }) => `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
export const readDay = (value) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? ""); return m ? { year: +m[1], month: +m[2], day: +m[3] } : null; };
export const dayIn = (date, tz) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date).map((x) => [x.type, x.value]));
  return { year: +p.year, month: +p.month, day: +p.day };
};
/** Time of day; adds the weekday when it falls on another date than the one shown. */
export const clockOn = (date, tz, ymd) => (sameDay(dayIn(date, tz), ymd) ? clock(date, tz) : `${clock(date, tz)}, ${formatDate(date, tz, { weekday: "short" })}`);

/** localStorage that never throws, for private windows and full disks. */
export const memory = {
  get(key, fallback = null) { try { const v = localStorage.getItem(`mp.${key}`); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`mp.${key}`, JSON.stringify(value)); return true; } catch { return false; } },
  drop(key) { try { localStorage.removeItem(`mp.${key}`); } catch { /* nothing to remove */ } },
};
/** Passes details between two pages of this site without putting them in the address. */
export const handover = {
  set(key, value) { try { sessionStorage.setItem(`mp.${key}`, JSON.stringify(value)); } catch { /* the next page asks again */ } },
  take(key) { try { const v = sessionStorage.getItem(`mp.${key}`); sessionStorage.removeItem(`mp.${key}`); return v ? JSON.parse(v) : null; } catch { return null; } },
};

export async function share(title, body, url = location.href) {
  if (navigator.share) { try { await navigator.share({ title, text: body, url }); return "shared"; } catch (e) { if (e.name === "AbortError") return "stopped"; } }
  await navigator.clipboard.writeText(`${body}\n${url}`);
  return "copied";
}
export function download(name, type, content) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
