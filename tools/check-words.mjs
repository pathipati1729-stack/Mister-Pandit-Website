/**
 * Reads every English text on the site and reports wording that is hard to read or sounds machine-made.
 *   node tools/check-words.mjs                all files in src/content/en
 *   node tools/check-words.mjs pujas.json     only the named files
 * Exit code 1 when something must be rewritten.
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "content", "en");
const files = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(dir).filter((f) => f.endsWith(".json"));

/** Words that sound like an advert or like a machine. Each has a plainer way to say it. */
const NEVER = `seamless seamlessly effortless effortlessly elevate elevated embark journey journeys tapestry testament delve delving unlock unlocks
unlocking nestled vibrant bustling hassle curated curate holistic thoughtfully meticulously meticulous profound profoundly timeless transformative
transform empower empowering empowers foster fosters fostering underscore underscores resonate resonates pivotal paramount myriad plethora intricate
realm realms beacon bespoke captivating enchanting immerse immersive leverage robust utilize utilise facilitate comprehensive cutting-edge
game-changer landscape multifaceted nuanced crucial moreover furthermore additionally notably ultimately essentially serene serenity soulful
harness harnessing unwavering heartfelt cherished cherish poignant invaluable indispensable streamline streamlined endeavour endeavor
commence commences commencing auspiciousness signifies signify encompasses encompass embodies embody ensuring showcase showcases
divine-grace sanctity sacredness`.split(/\s+/).filter(Boolean);
const PHRASES = [
  /\bnot (just|only|merely)\b[^.]{0,60}\bbut\b/i, /\bisn'?t (just|only|about)\b/i, /\bmore than (just|a mere)\b/i, /\bwhether you(?:'re| are)\b/i,
  /\bat your fingertips\b/i, /\brich (tradition|heritage|culture|history)\b/i, /\bin today'?s (world|fast|busy)/i, /\bplays? (a|an) (vital|key|important|crucial|central) role\b/i,
  /\bserves? as (a|an)\b/i, /\bstands? as (a|an)\b/i, /\bit is (important|worth|essential) (to note|noting)\b/i, /\bwith (care|love) and (devotion|respect|precision)\b/i,
  /\ba sense of\b/i, /\bdeeply (rooted|personal|spiritual|meaningful)\b/i, /\bpeace of mind\b/i, /\bstep into\b/i, /\bfrom start to finish\b/i,
  /\bevery step of the way\b/i, /\bcomes? alive\b/i, /\bdivine (energy|blessings|grace|presence)\b/i, /\bpositive (energy|vibes|energies)\b/i, /\bguid(e|ing) you through\b/i,
];
const syllables = (w) => {
  const s = w.toLowerCase().replace(/[^a-z]/g, "").replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  return Math.max(1, (s.match(/[aeiouy]{1,2}/g) || []).length);
};
const SKIP_KEYS = new Set(["slug", "image", "id", "href", "search", "topic", "group", "service", "status", "sa", "te", "roman", "occasions", "related", "pujas", "type", "icon", "source"]);

let bad = 0;
for (const file of files) {
  const data = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const texts = [];
  (function walk(v, path) {
    if (typeof v === "string") texts.push([path, v]);
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${path}[${i}]`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!SKIP_KEYS.has(k)) walk(x, path ? `${path}.${k}` : k);
  })(data, "");

  const problems = [], starts = new Map(), seen = new Map();
  let words = 0, sentences = 0, syl = 0, long = 0;
  for (const [path, text] of texts) {
    const lower = ` ${text.toLowerCase().replace(/[^a-z' -]/g, " ")} `;
    for (const w of NEVER) if (lower.includes(` ${w} `)) problems.push(`${path}: "${w}"`);
    for (const p of PHRASES) { const m = text.match(p); if (m) problems.push(`${path}: "${m[0]}"`); }
    if (/[\u2014\u2013]/.test(text) && !/\d\s?\u2013\s?\d/.test(text)) problems.push(`${path}: long dash`);
    if (/!/.test(text)) problems.push(`${path}: exclamation mark`);
    if (text.split(/\s+/).length < 8) continue;
    for (const s of text.split(/(?<=[.?])\s+/)) {
      const list = s.match(/[A-Za-z][A-Za-z'-]*/g) || [];
      if (list.length < 3) continue;
      sentences++; words += list.length; syl += list.reduce((n, w) => n + syllables(w), 0);
      if (list.length > 26) { long++; problems.push(`${path}: ${list.length} words in one sentence: "${s.slice(0, 90)}..."`); }
      const start = list.slice(0, 3).join(" ").toLowerCase();
      starts.set(start, (starts.get(start) || 0) + 1);
      const key = s.trim().toLowerCase();
      if (list.length > 7) seen.set(key, (seen.get(key) || 0) + 1);
    }
  }
  const ease = sentences ? 206.835 - 1.015 * (words / sentences) - 84.6 * (syl / words) : 0;
  const often = [...starts].filter(([, n]) => n > Math.max(6, sentences * 0.02)).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const copies = [...seen].filter(([, n]) => n > 2);
  copies.forEach(([s, n]) => problems.push(`used ${n} times: "${s.slice(0, 90)}"`));
  console.log(`\n${file}: ${sentences} sentences, ${sentences ? (words / sentences).toFixed(1) : 0} words each on average, reading ease ${ease.toFixed(0)} (aim for 65 or more)`);
  if (often.length) console.log(`  same start often: ${often.map(([s, n]) => `"${s}" x${n}`).join(", ")}`);
  problems.slice(0, 60).forEach((p) => console.log(`  - ${p}`));
  if (problems.length > 60) console.log(`  ... and ${problems.length - 60} more`);
  bad += problems.length;
}
console.log(bad ? `\n${bad} places to rewrite.` : "\nNothing to rewrite.");
process.exit(bad ? 1 : 0);
