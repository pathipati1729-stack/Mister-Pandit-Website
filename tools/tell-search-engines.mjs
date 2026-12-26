/**
 * Tells Bing, Yandex, Naver, Seznam and Yep which pages are new or changed, through IndexNow.
 * Google does not take part: it reads /sitemap.xml by itself.
 *
 *   node tools/tell-search-engines.mjs              every page of the live sitemap
 *   node tools/tell-search-engines.mjs /pujas /ask  only these pages
 *   node tools/tell-search-engines.mjs --try        only show what would be sent
 *
 * Run it after a release is live, not from a preview. The key is public by design: a file with the
 * same name lies on our site, and that is how the search engines know that we sent the list.
 */
import config from "../src/site.config.mjs";

const args = process.argv.slice(2), onlyShow = args.includes("--try"), paths = args.filter((a) => a.startsWith("/"));
const { origin, indexNowKey: key } = config, host = new URL(origin).host;

const read = async (path) => {
  const answer = await fetch(origin + path, { redirect: "manual" });
  if (!answer.ok) throw new Error(`${origin}${path} answers ${answer.status}`);
  return answer.text();
};

const found = (await read(`/${key}.txt`)).trim();
if (found !== key) throw new Error(`The key file on ${host} does not hold the key.`);

const live = [...(await read("/sitemap.xml")).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const urlList = paths.length ? paths.map((p) => origin + p) : live;
const unknown = urlList.filter((u) => !live.includes(u));
if (unknown.length) throw new Error(`Not in the live sitemap: ${unknown.join(", ")}`);

console.log(`${urlList.length} pages of ${host}`);
if (onlyShow) { console.log(urlList.join("\n")); process.exit(0); }

const answer = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `${origin}/${key}.txt`, urlList }),
});
/* 200: taken. 202: taken, and they still check the key. */
console.log(`IndexNow answers ${answer.status} ${answer.statusText}`);
if (!answer.ok) { console.log(await answer.text()); process.exit(1); }
