/** Loads the words for one language and gives pages their helpers. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import config from "../site.config.mjs";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));

function loadFolder(root, locale) {
  const dir = join(root, "src", "content", locale);
  const out = {};
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) if (f.endsWith(".json")) out[f.slice(0, -5)] = read(join(dir, f));
  return out;
}

export function makeContext(root, locale, images, lead = {}) {
  const en = loadFolder(root, "en");
  const own = locale === "en" ? en : loadFolder(root, locale);
  /** Whole files fall back to English, so a missing translation can never break a page. */
  const content = new Proxy({}, { get: (_, key) => own[key] ?? en[key] });
  const get = (source, path) => path.split(".").reduce((o, k) => (o === undefined ? undefined : o[k]), source);
  const t = (path, vars) => {
    const value = get(own.ui, path) ?? get(en.ui, path);
    if (value === undefined) throw new Error(`Missing text: ui.${path}`);
    if (!vars || typeof value !== "string") return value;
    return value.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  };
  const prefix = locale === config.defaultLocale ? "" : `/${locale}`;
  return {
    config, locale, content, t, images,
    /** Subjects that a page asked for but that have no photograph yet. The build names them at the end. */
    unseen: new Set(),
    /**
     * The photographs of a subject, best one first. A city home leads and the
     * older picture supports it, unless src/images/lead.json gives another order.
     */
    photosOf: (id) => (lead[id] ?? [`city-${id}`, id]).filter((x) => images[x]),
    /** Address of a page in the current language. */
    url: (path) => (path.startsWith("/") ? (prefix + path).replace(/(.)\/$/, "$1") : path),
    prefix,
    /** The words of another language, for pages that show both. Empty when that language is not there. */
    other: (l) => loadFolder(root, l),
    has: (file) => Boolean(own[file] ?? en[file]),
  };
}
