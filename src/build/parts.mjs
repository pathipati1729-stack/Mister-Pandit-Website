/** Building blocks shared by the page templates. */
import { readFileSync } from "node:fs";
import { attrs, html, raw } from "./html.mjs";

const icons = JSON.parse(readFileSync(new URL("./icons.json", import.meta.url), "utf8"));
export const icon = (name, size = 20) => {
  if (!icons[name]) throw new Error(`No icon "${name}"`);
  return raw(`<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`);
};

/* The Om mark: public-domain Om symbol with our own crescent, the same drawing as in the apps. */
const OM = [
  "M 90.456847,353.9498 C 51.797347,340.13485 23.72672,305.75839 12.612487,258.6184 C 7.5684267,237.22321 6.1421397,201.86984 10.323594,201.86984 C 11.712834,201.86984 15.42322,211.57056 18.568972,223.427 C 25.452892,249.37152 37.19436,273.76855 48.535988,285.69407 C 67.374717,305.50242 114.0356,313.26029 140.92106,301.05394 C 161.86409,291.54544 170.35697,268.94603 161.24995,246.95931 C 154.21242,229.96943 138.24701,224.28836 108.50834,228.19197 C 108.50834,228.19197 90.282834,208.57398 84.476417,173.73548 L 103.15738,175.42939 C 125.65731,177.46962 142.64532,172.49605 151.46236,161.28728 C 159.74765,150.75419 159.5685,146.68046 150.34841,135.96157 C 137.04396,120.49428 113.15511,124.41248 64.786577,149.99522 L 40.381632,109.08518 L 50.613137,101.2812 C 76.253387,81.724339 120.77357,71.947329 146.11011,80.309169 C 169.18841,87.925649 186.12724,118.14755 181.60247,143.63298 C 178.54327,160.86286 164.72752,184.99524 154.05369,191.75339 L 144.84862,197.58162 L 157.56351,203.31522 C 179.17018,213.05833 192.36061,205.61034 208.12001,174.76849 C 229.92949,132.0869 244.0745,121.0378 276.96658,120.99051 C 292.28176,120.96847 297.73268,122.57499 308.90312,130.4031 C 336.78213,149.94016 351.9622,190.39693 348.62804,236.27272 C 344.40474,294.37435 316.88374,329.61601 275.73415,329.61601 C 253.15086,329.61601 238.59451,321.69526 227.00729,303.10156 C 216.82976,286.76927 212.24334,254.42288 218.08805,240.19369 C 220.89208,233.36732 221.39892,233.13578 221.58223,238.59686 C 221.91916,248.63689 233.34159,264.95549 243.82827,270.37835 C 269.55794,283.68369 306.49479,266.96693 321.10832,235.4032 C 332.20339,211.4394 326.25105,165.21656 311.02084,157.06552 C 307.83453,155.36024 299.96089,153.96502 293.5244,153.96502 C 279.84214,153.96502 269.09709,163.80155 254.03263,190.11774 C 248.82442,199.21613 240.05943,210.97175 234.55486,216.24128 C 225.61134,224.80312 222.41769,225.82225 204.53067,225.82225 L 184.51412,225.82225 L 190.98415,240.19369 C 200.2451,260.76437 199.80694,294.18704 190.00976,314.53347 C 181.35272,332.51252 161.33618,350.71469 145.33374,355.16013 C 129.75572,359.4876 104.38789,358.9281 90.456847,353.9498 z",
  "M 165.8338,75.923739 C 156.97908,60.814399 151.52974,32.606158 157.46546,32.606158 C 164.43775,47.732319 178.73037,61.227101 194.03409,70.643259 C 221.52091,83.949329 249.39257,78.578529 279.84247,54.108239 C 292,44 308,45.5 315.5,57 C 322.5,69 316,84.5 303,93.5 C 294,100 284,105.5 274.01214,109.15007 C 226.38264,122.8706 193.96598,117.44304 165.8338,75.923739 z",
  "M 189.83603,40.997228 L 220.84514,6.6137488 L 255.30593,38.514418 C 243.51876,48.222549 235.00994,63.289118 221.54391,70.930009 C 210.90372,63.086273 195.02308,53.837816 189.83603,40.997228 z",
];
/** Rounded orange tile (radius 34%) with the white Om at 60%, as in the apps. */
export const omTile = (size) => {
  const s = 60 / 367, x = 50 - (356 * s) / 2, y = 20;
  return raw(`<svg class="tile" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="34" fill="#FF6B35"/><g transform="translate(${x.toFixed(2)} ${y}) scale(${s.toFixed(5)})" fill="#fff">${OM.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`);
};
export const omPath = OM;

/**
 * A photograph. `sizes` tells the browser how wide it will be shown.
 * `nth` takes the second or third picture of the same subject. `tall` allows an
 * upright version of it on phones. Pictures that do not exist yet leave a calm
 * coloured panel, never a broken image. Lamps in the picture (images/flames.json)
 * burn when the visitor's browser allows movement: see scripts/lib/flames.js.
 */
export function photo(ctx, subject, { sizes = "(min-width: 900px) 50vw, 100vw", cls = "", eager = false, alt, nth = 0, tall = false } = {}) {
  const id = ctx.photosOf(subject)[nth], img = ctx.images[id], upright = tall && ctx.images[`${id}-tall`];
  if (!img) { ctx.unseen.add(subject); return html`<div class="ph ph-empty ${cls}"></div>`; }
  const set = (x) => x.files.map((f) => `${f.url} ${f.w}w`).join(", ");
  const image = html`<img${attrs({
    src: img.files[Math.min(1, img.files.length - 1)].url, srcset: set(img), sizes,
    width: img.w, height: img.h, alt: alt ?? ctx.content.alt?.[id] ?? "", "data-flames": img.flames,
    loading: eager ? false : "lazy", decoding: eager ? false : "async", fetchpriority: eager ? "high" : false,
  })}>`;
  return html`<div class="ph ${eager ? "top-photo" : ""} ${cls}">${upright
    ? html`<picture><source${attrs({ media: "(max-width: 559px), (max-width: 859px) and (max-aspect-ratio: 6/5)", srcset: set(upright), sizes: "100vw", width: upright.w, height: upright.h, "data-flames": upright.flames })}>${image}</picture>` : image}</div>`;
}

export const button = (href, label, { kind = "line", icon: ic, cls = "" } = {}) =>
  html`<a class="btn btn-${kind} ${cls}" href="${href}">${ic ? icon(ic) : ""}<span>${label}</span></a>`;
/** A text with an arrow behind it. The arrow never stands alone in the next line. */
export const withArrow = (label, size = 18) => { const cut = String(label).lastIndexOf(" ") + 1; return html`${label.slice(0, cut)}<span class="nowrap">${label.slice(cut)}${icon("arrow", size)}</span>`; };
export const more = (href, label) => html`<a class="more" href="${href}">${withArrow(label)}</a>`;
/** "Ready now" or "Coming soon", always with a word next to the dot. */
export const status = (ctx, ready) => html`<span class="status ${ready ? "is-ready" : "is-soon"}">${ctx.t(ready ? "status.ready" : "status.soon")}</span>`;

export const crumbs = (ctx, trail) => html`<nav class="crumbs" aria-label="${ctx.t("nav.crumbs")}"><ol>${[[ctx.t("nav.home"), "/"], ...trail].map(([label, path], i, all) =>
  html`<li>${path && i < all.length - 1 ? html`<a href="${ctx.url(path)}">${label}</a>` : html`<span aria-current="page">${label}</span>`}</li>`)}</ol></nav>`;

export const faq = (items, { open = 0 } = {}) => html`<div class="faq">${items.map((f, i) =>
  html`<details${attrs({ open: i < open })}><summary><span>${f.q}</span>${icon("plus", 22)}</summary><p>${f.a}</p></details>`)}</div>`;

/** The painted threshold of a Telugu house: turmeric yellow with kumkum dots. */
export const gadapa = (cls = "") => html`<div class="gadapa ${cls}" aria-hidden="true"></div>`;

/** The typed content blocks used by articles, guides and the legal pages. */
/** @param heading the level for "h" blocks: h2 right under a page title, h3 inside a section */
export function blocks(ctx, list, heading = "h3") {
  const link = (h) => (h.startsWith("/") ? ctx.url(h) : h);
  return list.map((b) => {
    switch (b.type) {
      case "p": return html`<p>${b.text}</p>`;
      case "h": return heading === "h2" ? html`<h2>${b.text}</h2>` : html`<h3>${b.text}</h3>`;
      case "list": return html`<ul class="dots">${b.items.map((x) => html`<li>${x}</li>`)}</ul>`;
      case "check": return html`<ul class="checks">${b.items.map((x) => html`<li>${icon("check", 18)}<span>${x}</span></li>`)}</ul>`;
      case "steps": return html`<ol class="steps">${b.items.map((x) => html`<li><b class="step-name">${x.title}</b><p>${x.text}</p></li>`)}</ol>`;
      case "note": return html`<p class="note">${b.text}</p>`;
      case "mantra": return html`<figure class="mantra">${b.title ? html`<figcaption>${b.title}</figcaption>` : ""}<p lang="te">${b.te}</p><p lang="sa" class="sa">${b.sa}</p><p class="roman">${b.roman}</p><p class="meaning">${b.meaning}</p></figure>`;
      case "faq": return faq(b.items);
      case "link": { const year = (s) => s.replaceAll("{year}", ctx.config.calendarYears.at(-1)); return html`<p>${more(link(year(b.href)), year(b.text))}</p>`; }
      case "table": return html`<div class="scroll"><table><thead><tr>${b.head.map((x) => html`<th scope="col">${x}</th>`)}</tr></thead><tbody>${b.rows.map((r) => html`<tr>${r.map((x, i) => (i ? html`<td>${x}</td>` : html`<th scope="row">${x}</th>`))}</tr>`)}</tbody></table></div>`;
      default: throw new Error(`Unknown block "${b.type}"`);
    }
  });
}
