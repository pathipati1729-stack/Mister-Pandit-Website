/**
 * Reads the finished site in dist/ and reports what a visitor, a search engine or a screen reader
 * would stumble over. Run `node build.mjs` first.
 *   node tools/check-site.mjs            exit code 1 when something must be fixed
 *   node tools/check-site.mjs --unused   also lists styles and texts that nothing uses
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import config from "../src/site.config.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), dist = join(root, "dist");
const walk = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(dist), served = new Set(files.map((f) => `/${relative(dist, f).replace(/\\/g, "/")}`));
const problems = [], notes = [], bad = (page, text) => problems.push(`${page}: ${text}`), note = (page, text) => notes.push(`${page}: ${text}`);
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" ")), SVG_VOID = new Set("path circle rect line use polygon polyline ellipse stop".split(" "));
const unescape = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" }[k]));

/** Splits a page into tags and text, and checks that every tag is closed in the right order. */
function read(page, source) {
  const items = [], open = [];
  const parts = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>"'/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+)/gi;
  for (const m of source.matchAll(parts)) {
    if (m[1]) { items.push({ tag: m[1].toLowerCase(), at: attributes(m[2]), text: m[3] }); continue; }
    if (m[8] !== undefined) { if (m[8].trim()) items.push({ text: unescape(m[8]).trim(), path: [...open] }); continue; }
    if (!m[5]) continue;
    const tag = m[5].toLowerCase();
    if (m[4]) { const last = open.pop(); if (last?.tag !== tag) bad(page, `</${tag}> closes <${last?.tag}>`); continue; }
    const item = { tag, at: attributes(m[6]), path: [...open], inner: [] };
    items.push(item);
    if (!VOID.has(tag) && !m[7] && !SVG_VOID.has(tag)) open.push(item); else if (SVG_VOID.has(tag) && !m[7]) open.push(item);
  }
  if (open.length) bad(page, `not closed: ${open.map((o) => o.tag).join(", ")}`);
  for (const i of items) if (!i.tag) for (const p of i.path) p.inner.push(i.text);
  return items;
}
const attributes = (s = "") => Object.fromEntries([...s.matchAll(/([^\s=>"'/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map((m) => [m[1].toLowerCase(), unescape(m[2] ?? m[3] ?? m[4] ?? "")]));
const name = (i) => (i.at["aria-label"] ?? i.inner.join(" ")).trim();

const pages = files.filter((f) => f.endsWith(".html")).map((f) => {
  const file = `/${relative(dist, f).replace(/\\/g, "/")}`, url = file === "/index.html" ? "/" : file.replace(/\.html$/, "");
  return { file, url, source: readFileSync(f, "utf8") };
});
for (const p of pages) { p.items = read(p.url, p.source); p.ids = new Set(p.items.filter((i) => i.at?.id).map((i) => i.at.id)); }
const byUrl = new Map(pages.map((p) => [p.url, p])), redirects = new Set(readFileSync(join(dist, "_redirects"), "utf8").split("\n").map((l) => l.split(" ")[0]).filter(Boolean));
const titles = new Map(), descriptions = new Map(), linked = new Set();

for (const { url, items, ids, source } of pages) {
  const all = (...tags) => items.filter((i) => tags.includes(i.tag)), meta = (k) => all("meta").find((i) => i.at.name === k || i.at.property === k)?.at.content;
  const hidden = meta("robots") === "noindex", title = items.find((i) => i.tag === "title")?.inner.join(""), description = meta("description") ?? "";
  if (!title) bad(url, "no title"); else if (title.length > 68) note(url, `title has ${title.length} letters`);
  if (!hidden) {
    if (description.length < 50 || description.length > 165) note(url, `description has ${description.length} letters`);
    if (titles.has(title)) bad(url, `same title as ${titles.get(title)}`); titles.set(title, url);
    if (descriptions.has(description)) bad(url, `same description as ${descriptions.get(description)}`); descriptions.set(description, url);
    const canonical = all("link").find((i) => i.at.rel === "canonical")?.at.href;
    if (canonical !== config.origin + url) bad(url, `canonical is ${canonical}`);
  }
  if (all("html")[0]?.at.lang === undefined) bad(url, "no language");
  const image = meta("og:image")?.replace(config.origin, ""); if (!served.has(image)) bad(url, `share picture is missing: ${image}`);

  const heads = all("h1", "h2", "h3", "h4");
  if (heads.filter((i) => i.tag === "h1").length !== 1) bad(url, `${heads.filter((i) => i.tag === "h1").length} h1 headings`);
  heads.reduce((before, i) => { const n = Number(i.tag[1]); if (before && n > before + 1) bad(url, `heading jumps from h${before} to h${n}: "${name(i)}"`); if (!name(i)) bad(url, `empty ${i.tag}`); return n; }, 0);

  const seen = new Set();
  for (const i of items) {
    if (!i.tag) continue;
    if (i.at.id) { if (seen.has(i.at.id)) bad(url, `id used twice: ${i.at.id}`); seen.add(i.at.id); }
    if ("style" in i.at) bad(url, `style attribute on <${i.tag}> (blocked by our security rule)`);
    for (const k of Object.keys(i.at)) if (/^on/.test(k)) bad(url, `${k} on <${i.tag}> (blocked by our security rule)`);
    for (const k of ["for", "aria-labelledby", "aria-describedby", "aria-controls"]) if (i.at[k]) for (const id of i.at[k].split(" ")) if (!ids.has(id)) bad(url, `${k}="${id}" points to nothing`);
  }
  for (const i of all("script")) { if (/json$/.test(i.at.type ?? "")) { try { JSON.parse(i.text); } catch { bad(url, "data in the page is not valid JSON"); } } else if (i.text?.trim()) bad(url, "script inside the page (blocked by our security rule)"); }
  for (const i of all("img")) {
    if (!("alt" in i.at)) bad(url, `picture without alt: ${i.at.src}`); else if (/^(image|photo|picture) of/i.test(i.at.alt)) note(url, `alt starts with "${i.at.alt.slice(0, 20)}"`);
    if (!i.at.width || !i.at.height) bad(url, `picture without size: ${i.at.src}`);
  }
  for (const i of all("a", "button")) if (!name(i) && !i.path.some((p) => p.tag === "svg")) { const alt = items.some((x) => x.tag === "img" && x.path.includes(i) && x.at.alt); if (!alt) bad(url, `<${i.tag}> without words: ${i.at.href ?? i.at.class}`); }
  for (const i of all("button")) if (!i.at.type && !i.path.some((p) => p.tag === "form")) bad(url, `button without type: ${name(i)}`);
  for (const i of all("input", "select", "textarea")) if (i.at.type !== "hidden" && !i.at["aria-label"] && !i.path.some((p) => p.tag === "label") && !all("label").some((l) => l.at.for && l.at.for === i.at.id)) bad(url, `field without label: ${i.at.name ?? i.at.id ?? i.at.type}`);

  const addresses = [...items.filter((i) => i.tag).flatMap((i) => [i.at.href, i.at.src, i.at.poster, ...(i.at.srcset ?? "").split(",").map((x) => x.trim().split(" ")[0])]), ...[...source.matchAll(/"(\/(?:a|images)\/[^"\s]+)"/g)].map((m) => m[1])].filter(Boolean);
  for (const a of new Set(addresses)) {
    if (/^(https?:|mailto:|tel:|data:)/.test(a)) { if (a.startsWith("http:")) bad(url, `not https: ${a}`); if (/^https:/.test(a) && !a.startsWith(config.origin)) note(url, `outside link: ${a}`); continue; }
    const [path, id] = a.split("#"), [clean] = path.split("?"), target = clean || url;
    if (byUrl.has(target)) { if (target !== url) linked.add(target); if (id && !byUrl.get(target).ids.has(id)) bad(url, `link to a missing place: ${a}`); }
    else if (redirects.has(target)) bad(url, `link goes through a redirect: ${a}`);
    else if (!served.has(target)) bad(url, `broken link: ${a}`);
  }
}
for (const p of pages) if (p.url !== "/" && p.url !== "/404" && !linked.has(p.url)) bad(p.url, "no page links here");

/* Addresses inside styles and scripts, and the list for search engines. */
for (const f of files) {
  const name1 = `/${relative(dist, f).replace(/\\/g, "/")}`;
  if (f.endsWith(".css")) for (const m of readFileSync(f, "utf8").matchAll(/url\("([^"]+)"\)/g)) if (!m[1].startsWith("data:") && !existsSync(join(dirname(f), m[1]))) bad(name1, `missing file: ${m[1]}`);
  if (f.endsWith(".js")) {
    const code = readFileSync(f, "utf8");
    for (const m of code.matchAll(/(?:from\s*|import\s*\(\s*|import\s*)"(\.[^"]+)"/g)) if (!existsSync(join(dirname(f), m[1]))) bad(name1, `missing module: ${m[1]}`);
    if (/\binnerHTML\b|\beval\(|new Function\(/.test(code) && !f.endsWith(".min.js")) bad(name1, "innerHTML or eval");
    if (/\bconsole\.log\(|\bdebugger\b/.test(code)) bad(name1, "left-over console.log");
  }
  if (/\.(js|json|css|html|txt|xml)$/.test(f) && /docs[\\/]website-plan|scratchpad|MP_CONTENT/.test(readFileSync(f, "utf8"))) bad(name1, "names one of our private work folders");
}
const listed = [...readFileSync(join(dist, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(config.origin, "") || "/");
for (const u of listed) if (!byUrl.has(u)) bad("/sitemap.xml", `no page for ${u}`);
for (const p of pages) if (!/content="noindex"/.test(p.source) && !listed.includes(p.url)) bad("/sitemap.xml", `${p.url} is not listed`);

if (process.argv.includes("--unused")) {
  const css = files.filter((f) => f.endsWith(".css")).map((f) => readFileSync(f, "utf8")).join("\n"), scripts = walk(join(root, "src", "scripts")).filter((f) => f.endsWith(".js") && !f.endsWith(".min.js")).map((f) => readFileSync(f, "utf8")).join("\n");
  const inPages = new Set(pages.flatMap((p) => p.items.flatMap((i) => (i.at?.class ?? "").split(/\s+/))));
  const defined = new Set([...css.replace(/url\([^)]*\)/g, "").matchAll(/\.([a-zA-Z][\w-]*)/g)].map((m) => m[1]));
  const inScripts = (c) => new RegExp(`(?<![\\w-])${c}(?![\\w-])`).test(scripts);
  notes.push(`styles nothing uses: ${[...defined].filter((c) => !inPages.has(c) && !inScripts(c)).join(", ") || "none"}`, `classes without a style: ${[...inPages].filter((c) => c && !defined.has(c)).join(", ") || "none"}`);
}
if (notes.length) console.log(`To look at (${notes.length}):\n  ${notes.join("\n  ")}\n`);
if (problems.length) { console.log(`To fix (${problems.length}):\n  ${problems.join("\n  ")}`); process.exit(1); }
console.log(`${pages.length} pages checked, nothing to fix.`);
