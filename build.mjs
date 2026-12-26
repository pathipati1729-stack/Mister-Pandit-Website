/**
 * Builds the whole site into dist/. No packages needed: `node build.mjs`.
 *
 *   src/content   words, one folder per language
 *   src/build     page templates (HTML)
 *   src/styles    CSS, joined into one file
 *   src/scripts   browser code, copied as it is
 *   src/images    photographs, renamed with a content hash
 *   src/art       cut-out pictures for the garland and the sky map
 *
 * CSS, scripts, data, fonts and art go into dist/a/<version>/, where <version> changes
 * whenever any of them changes, so browsers may keep them for a year.
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import config from "./src/site.config.mjs";
import { makeContext } from "./src/build/context.mjs";
import { document } from "./src/build/layout.mjs";
import { headers, manifest, redirects, robots, sitemap, speculation } from "./src/build/site-files.mjs";
import allPages from "./src/build/pages/index.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, "src");
const dist = join(root, "dist");
const started = Date.now();

const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
}) : []);
const hash = (data, n = 10) => createHash("sha256").update(data).digest("hex").slice(0, n);
const write = (path, data) => {
  const file = join(dist, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

/* 1. Photographs: hashed names, so a changed picture always gets a new address. */
const images = {};
const readList = (name) => { const f = join(src, "images", name); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {}; };
const list = readList("images.json"), lead = readList("lead.json"), flames = readList("flames.json");
for (const [id, info] of Object.entries(list)) {
  const names = [480, 800, 1536].map((n) => `${id}-${n}.webp`).filter((n) => existsSync(join(src, "images", n)));
  if (!names.length) continue;
  images[id] = { ...info, flames: flames[id], files: names.map((name, i) => {
    const data = readFileSync(join(src, "images", name));
    const url = `/images/${name.replace(".webp", `.${hash(data, 8)}.webp`)}`;
    write(url, data);
    return { url, w: info.sizes[i] };
  }) };
}

/* Pictures for shared links, 1200 x 630 (made by tools/make-cards.py). */
const cards = {};
for (const f of walk(join(src, "images", "cards"))) {
  const data = readFileSync(f), id = basename(f, ".jpg");
  cards[id] = `/images/cards/${id}.${hash(data, 8)}.jpg`;
  write(cards[id], data);
}

/* 2. Styles, scripts, data and words for the tools: one versioned folder. */
const order = ["fonts", "base", "layout", "parts", "home", "pages", "tools", "calendar", "skeleton", "print"];
const css = order.map((n) => join(src, "styles", `${n}.css`)).filter(existsSync).map((f) => readFileSync(f, "utf8")).join("\n")
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").replace(/\n+/g, "\n");
const assets = [["site.css", css]];
for (const dir of ["scripts", "data", "fonts", "art"]) for (const f of walk(join(src, dir))) assets.push([`${dir}/${relative(join(src, dir), f).replace(/\\/g, "/")}`, readFileSync(f)]);
const CLIENT_TEXT = ["panchang", "kundali", "tools", "daily", "answers"];
for (const locale of config.locales) for (const name of CLIENT_TEXT) {
  const content = join(src, "content");
  const own = join(content, locale, `${name}.json`), en = join(content, "en", `${name}.json`);
  const f = existsSync(own) ? own : en;
  if (existsSync(f)) assets.push([`text/${locale}/${name}.json`, JSON.stringify(JSON.parse(readFileSync(f, "utf8")))]);
}
const version = hash(assets.map(([n, d]) => n + hash(d)).join("|"));
const base = `/a/${version}`;
for (const [name, data] of assets) write(`${base}/${name}`, data);

/* 3. Pages. Dates and hours are worked out here with the same engine that runs in the browser, so that they can be read without JavaScript. */
const load = (path) => import(pathToFileURL(join(src, "scripts", path)).href);
const engines = ["core", "panchangam", "calendar", "festival-times", "muhurtham", "matching", "dasha"];
const astro = Object.assign({}, ...(await Promise.all(engines.map((n) => load(`astro/${n}.js`)))));
const { festivalGroup } = await load("lib/festival-groups.js");
const festivalYears = Object.fromEntries(config.festivalYears.map((year) => [year, astro.festivals(year, config.defaultPlace)]));
const today = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: config.defaultPlace.tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)]));
const written = [], unseen = new Set(), cardless = new Set();
for (const locale of config.locales) {
  const ctx = makeContext(root, locale, images, lead);
  ctx.asset = (p) => `${base}/${p}`;
  ctx.today = today;
  Object.assign(ctx, { astro, cards, festivalYears, festivalGroup });
  ctx.iso = ({ year, month, day }) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  /* "14 January 2027" stays on one line; only the weekday before it may stand on another. */
  ctx.dayText = ({ year, month, day }, options) => new Intl.DateTimeFormat(`${locale}-IN`, { timeZone: "UTC", numberingSystem: "latn", ...options }).format(new Date(Date.UTC(year, month - 1, day))).replace(/(\d) (?=\p{L})/gu, "$1\u00a0").replace(/ (?=\d{4}\b)/g, "\u00a0");
  const { tz } = config.defaultPlace, inTown = (options) => new Intl.DateTimeFormat(`${locale}-IN`, { timeZone: tz, numberingSystem: "latn", ...options });
  const hour = inTown({ hour: "numeric", minute: "2-digit", hour12: true }), weekday = inTown({ weekday: "short" });
  /** A time of day, and the same with the weekday when it falls on another date than `ymd`. */
  ctx.clock = (date) => hour.format(date).replace(/[\u202f ]/g, "\u00a0");
  ctx.clockOn = (date, ymd) => { const d = astro.utcToLocal(date, tz); return ctx.clock(date) + (d.day === ymd.day && d.month === ymd.month ? "" : `, ${weekday.format(date)}`); };
  ctx.tithiName = (x) => { const list = ctx.content.panchang.tithis; return x.number === 15 && x.paksha === "krishna" ? list[15] : list[x.number - 1]; };
  const pages = await allPages(ctx);
  const known = new Set();
  for (const page of pages) {
    if (known.has(page.path)) throw new Error(`Two pages for ${page.path}`);
    known.add(page.path);
    const url = ctx.url(page.path);
    const file = page.file ?? (url === "/" ? "index.html" : `${url.slice(1)}.html`);
    write(file, String(document(ctx, page)));
    const photos = ctx.photosOf(page.image);
    if (photos.length && !cards[photos[0]]) cardless.add(photos[0]);
    written.push({ locale, ...page, url, file, pictures: photos.map((id) => images[id].files.at(-1).url) });
  }
  for (const subject of ctx.unseen) unseen.add(subject);
}

/* 4. Files that search engines, phones and Cloudflare read. */
if (existsSync(join(src, "static"))) cpSync(join(src, "static"), dist, { recursive: true });
const dayText = [today.year, today.month, today.day].map((n) => String(n).padStart(2, "0")).join("-");
write("sitemap.xml", sitemap(config, written, dayText));
write(`${config.indexNowKey}.txt`, config.indexNowKey);
write("speculation.json", speculation());
write("robots.txt", robots(config));
write("site.webmanifest", manifest(config));
write("_headers", headers());
write("_redirects", redirects(config));
/* Files of the live version come straight from the file server. Only other versions go to functions/a. */
write("version.json", JSON.stringify({ version }));
write("_routes.json", JSON.stringify({ version: 1, include: ["/api/*", "/a/*"], exclude: [`${base}/*`] }));

const size = walk(dist).reduce((n, f) => n + statSync(f).size, 0);
console.log(`${written.length} pages, ${Object.keys(images).length} photographs, ${(size / 1048576).toFixed(1)} MB, version ${version}, ${Date.now() - started} ms -> dist/`);
if (cardless.size) console.log(`No share picture yet for: ${[...cardless].join(" ")}`);
if (unseen.size) console.log(`No photograph yet for: ${[...unseen].join(", ")}`);
