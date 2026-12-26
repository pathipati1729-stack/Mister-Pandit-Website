/** Birth stars: one page to find your own, and a page for each of the 27. */
import { attrs, esc, fill, html, json, raw } from "../html.mjs";
import { button, crumbs, faq, more, photo } from "../parts.mjs";

const R = Math.PI / 180;
const point = (angle, r) => `${(Math.cos(angle * R) * r).toFixed(1)} ${(-Math.sin(angle * R) * r).toFixed(1)}`;
/** A piece of a ring between two angles, counted against the clock from three o'clock as the zodiac is drawn. */
const wedge = (from, to, inner, outer) => `M${point(from, outer)}A${outer} ${outer} 0 0 0 ${point(to, outer)}L${point(to, inner)}A${inner} ${inner} 0 0 1 ${point(from, inner)}Z`;

export default function starPages(ctx) {
  const { url, t, astro } = ctx;
  const c = ctx.content.calendar?.stars, w = ctx.content.panchang, k = ctx.content.kundali, data = ctx.content.stars;
  if (!c || !data) return [];
  const te = ctx.other("te").panchang?.nakshatras, { stars } = data, ARC = 360 / 27;
  const name = (i) => w.nakshatras[i], page = (i) => url(`/nakshatram/${stars[i].slug}`), trail = [c.title, "/nakshatram"];
  const kundali = [t("nav.kundali"), "/kundali"];
  /** The middle of a pada, 0 to 107, in degrees. */
  const middle = (pada) => (pada + 0.5) * (ARC / 4);

  /** The 27 stars and the 12 rashis as two rings. With `at`, one star is lit; without it every star is a link. */
  const ring = (at = -1) => {
    const text = (angle, r, label, cls) => { const turn = 90 - angle, flip = angle > 180 && angle < 360; return `<text class="${cls}" transform="translate(${point(angle, r)}) rotate(${(flip ? turn + 180 : turn).toFixed(1)})">${esc(label)}</text>`; };
    const along = (angle, r, label, cls) => { const left = angle > 90 && angle < 270; return `<text class="${cls}" transform="translate(${point(angle, r)}) rotate(${(left ? 180 - angle : -angle).toFixed(1)})">${esc(label)}</text>`; };
    const parts = w.rashis.map((r, i) => `<path class="ring-rashi" d="${wedge(i * 30, i * 30 + 30, 98, 120)}"/>${text(i * 30 + 15, 109, r, "ring-name")}`);
    stars.forEach((s, i) => {
      const body = `<path class="ring-star${i === at ? " is-on" : ""}" d="${wedge(i * ARC, (i + 1) * ARC, 122, 198)}"/>${along((i + 0.5) * ARC, 160, name(i), `ring-label${i === at ? " is-on" : ""}`)}`;
      parts.push(at < 0 ? `<a href="${esc(page(i))}">${body}</a>` : body);
    });
    const middle = at < 0 ? `<text class="ring-now" y="-14" data-ring-note>${esc(c.moonNow)}</text><text class="ring-now-star" y="16" data-ring-now></text>` : `<text class="ring-now" y="${te ? -22 : -6}">${esc(fill(c.number, { n: at + 1 }))}</text>${te ? `<text class="ring-now-te" lang="te" y="22">${esc(te[at])}</text>` : ""}`;
    return raw(`<svg class="star-ring" viewBox="-200 -200 400 400" role="${at < 0 ? "group" : "img"}" aria-label="${esc(at < 0 ? c.all : name(at))}">${parts.join("")}<g data-ring-moon></g>${middle}</svg>`);
  };

  /* Which partner stars score best, as the matching page counts them: the average over the padas of both stars. */
  const details = Array.from({ length: 108 }, (_, p) => astro.janmaDetails(middle(p)));
  const score = (bride, groom) => { let sum = 0; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) sum += astro.ashtakoota(details[bride * 4 + a], details[groom * 4 + b]).total; return sum / 16; };
  const best = (own, asBride) => stars.map((_, i) => ({ i, n: asBride ? score(own, i) : score(i, own) })).sort((a, b) => b.n - a.n).slice(0, 6);
  const half = (n) => { const x = Math.round(n * 2) / 2; return Number.isInteger(x) ? String(x) : `${Math.floor(x)}½`; };

  const out = [{
    path: "/nakshatram", kind: "stars", under: "/kundali", title: c.head, description: c.description, image: "real-stars", crumbs: [kundali, trail], questions: data.common.faq, tool: true, items: stars.map((s, i) => [name(i), `/nakshatram/${s.slug}`]), scripts: ["pages/stars.js"],
    body: html`<section class="night stars-top" data-stars><div class="wrap"><div class="stars-words">${crumbs(ctx, [kundali, [c.title]])}<h1>${c.title}</h1><p class="lede">${c.lede}</p><form class="sky-card needs-js" data-form novalidate><h2>${c.find}</h2></form><div data-found aria-live="polite"></div></div><div class="stars-ring">${ring()}</div></div></section>
<section class="band"><div class="wrap"><h2>${c.all}</h2><p class="quiet mb">${c.allText}</p><ol class="star-list">${stars.map((s, i) => html`<li><a href="${page(i)}"><b>${name(i)}</b>${te ? html`<span lang="te">${te[i]}</span>` : ""}<small>${s.symbol}</small></a></li>`)}</ol></div></section>
<section class="band tint"><div class="wrap ask-grid"><div><h2>${c.questions}</h2></div>${faq(data.common.faq, { open: 1 })}</div></section>
<script type="application/json" data-star-words>${json({ find: c.find, result: c.result, resultText: c.resultText, resultEdge: c.resultEdge, about: c.aboutStar, chart: c.fullChart, yours: c.yours, slugs: stars.map((s) => s.slug) })}</script>`,
  }];

  stars.forEach((s, i) => {
    const star = name(i), path = `/nakshatram/${s.slug}`, own = details[i * 4], vars = { star };
    const padas = [0, 1, 2, 3].map((p) => ({ rashi: details[i * 4 + p].rashi, letter: k.letters[i * 4 + p], names: s.names[p] }));
    const rashis = [...new Set(padas.map((p) => p.rashi))].map((r) => w.rashis[r]).join(", ");
    const near = [[c.before, (i + 26) % 27], [c.after, (i + 1) % 27]];
    const [roman, script] = [0, 1].map((n) => padas.map((p) => p.letter.split(" (")[n]?.replace(")", "") ?? ""));
    const fact = (label, value) => html`<div><dt>${label}</dt><dd>${value}</dd></div>`;
    out.push({
      path, kind: "star", under: "/kundali", title: fill(c.pageTitle, vars), description: s.description, image: "real-stars", crumbs: [kundali, trail, [star, path]], type: "article", scripts: ["pages/star.js"],
      body: html`<section class="night star-top" data-star="${i}"><div class="wrap"><div>${crumbs(ctx, [kundali, trail, [star]])}<h1>${star}${te ? html` <span lang="te">${te[i]}</span>` : ""}</h1><p class="star-moon needs-js" data-moon-now hidden>${fill(c.mooncheck, vars)}</p>
<dl class="star-facts">${fact(c.rashi, rashis)}${fact(c.lord, w.grahas[astro.nakshatraLord(i)])}${fact(c.deity, s.deity.name)}${fact(c.symbol, s.symbol)}${fact(c.gana, k.ganas[own.gana])}${fact(c.yoni, k.yonis[own.yoni])}${fact(c.nadi, k.nadis[own.nadi])}${s.tree?.name ? fact(c.tree, s.tree.name) : ""}</dl></div><div class="stars-ring">${ring(i)}</div></div></section>
<section class="band"><div class="wrap"><h2>${c.names}</h2><p class="mb star-intro">${c.namesText}</p><ol class="padas">${padas.map((p, n) => html`<li><p class="pada-letter"><b lang="te">${script[n]}</b><span>${roman[n]}</span></p><div><h3>${fill(c.pada, { n: n + 1 })}</h3><p class="quiet small">${w.rashis[p.rashi]}</p></div><dl><div><dt>${c.girls}</dt><dd>${p.names.girls.join(", ")}</dd></div><div><dt>${c.boys}</dt><dd>${p.names.boys.join(", ")}</dd></div></dl></li>`)}</ol>${s.note ? html`<p class="small quiet mt">${s.note}</p>` : ""}<p class="mt">${more(url("/pujas/namakaranam"), c.naming)}</p></div></section>
<section class="band"><div class="wrap star-about"><div class="prose"><h2>${c.about}</h2>${s.about.map((x) => html`<p>${x}</p>`)}<h2>${c.kept}</h2><p>${s.kept}</p></div>
<aside><h2>${c.sky}</h2><p>${s.sky}</p><p>${s.deity.text}</p>${s.tree?.text ? html`<p>${s.tree.text}</p>` : ""}</aside></div></section>
<section class="band tint needs-js"><div class="wrap ask-grid"><div><h2>${fill(c.next, vars)}</h2><p>${c.nextText}</p></div><ol class="moon-days num" data-next data-line="${c.nextLine}"></ol></div></section>
<section class="band"><div class="wrap"><h2>${fill(c.match, vars)}</h2><p class="mb star-intro">${c.matchText}</p><div class="star-match">${[[c.matchBride, true], [c.matchGroom, false]].map(([title, asBride]) => html`<div><h3>${fill(title, vars)}</h3><ol>${best(i, asBride).map((x) => html`<li><a href="${page(x.i)}">${name(x.i)}</a><span class="num">${fill(c.points, { n: half(x.n) })}</span></li>`)}</ol></div>`)}</div>
<div class="btns mt">${button(url("/kundali/matching"), c.matching, { kind: "ink" })}${button(url("/nakshatram"), c.find)}</div>
<nav class="wall-turn star-turn">${near.map(([label, n]) => html`<a href="${page(n)}"><span>${label}</span><b>${name(n)}</b></a>`)}</nav></div></section>`,
    });
  });
  return out;
}
