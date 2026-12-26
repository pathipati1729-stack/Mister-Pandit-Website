/** Puja catalogue, one guide per puja, and the occasion pages. */
import { attrs, html } from "../html.mjs";
import { button, crumbs, faq, icon, more, photo } from "../parts.mjs";

export default function pujaPages(ctx) {
  const { url, t } = ctx;
  const pujas = ctx.content.pujas ?? [], occasions = ctx.content.occasions ?? [];
  if (!pujas.length) return [];
  const c = ctx.content.catalogue;
  const find = (slug) => pujas.find((p) => p.slug === slug);
  const occasion = (slug) => occasions.find((o) => o.slug === slug);

  const title = (text, level) => (level === 2 ? html`<h2>${text}</h2>` : html`<h3>${text}</h3>`);
  const card = (p, { sizes = "(min-width: 1000px) 280px, (min-width: 600px) 33vw, 50vw", level = 3 } = {}) => html`<li${attrs({ "data-words": [p.name, p.also, p.search, p.card].join(" ").toLowerCase(), "data-in": p.occasions.join(" "), "data-kind": p.service })}><a href="${url(`/pujas/${p.slug}`)}">${photo(ctx, p.image, { sizes, alt: "" })}${title(p.name, level)}${p.also ? html`<p class="also">${p.also}</p>` : ""}<p class="card-line">${p.card}</p></a></li>`;

  const catalogue = {
    path: "/pujas", kind: "catalogue", title: c.pageTitle ?? c.title, description: c.description, crumbs: [[t("nav.pujas"), "/pujas"]], scripts: ["pages/pujas.js"], items: pujas.map((p) => [p.name, `/pujas/${p.slug}`]),
    body: html`<section class="wrap plain-head">${crumbs(ctx, [[t("nav.pujas")]])}<h1>${c.title}</h1><p class="lede">${c.intro}</p></section>
<section class="wrap catalogue" data-catalogue>
<div class="filters needs-js"><div class="find"><label class="sr" for="q">${c.searchLabel}</label>${icon("search", 22)}<input id="q" type="search" placeholder="${c.search}" autocomplete="off" data-q></div>
<div class="choices" role="group" aria-label="${c.filterLabel}">${[["", c.all], ...occasions.map((o) => [o.slug, o.name])].map(([v, label], i) => html`<label class="choice"><input${attrs({ type: "radio", name: "occasion", value: v, checked: i === 0 })}><span>${label}</span></label>`)}</div></div>
<p class="found" aria-live="polite" data-found data-one="${c.one}" data-many="${c.many}">${c.many.replace("{n}", pujas.length)}</p>
<ul class="cards">${pujas.map((p) => card(p, { level: 2 }))}</ul>
<div class="nothing" data-nothing hidden><h2>${c.nothing}</h2><p>${c.nothingText}</p><p>${more(url("/contact"), c.askUs)}</p></div>
</section>`,
  };

  const guide = (p) => {
    const elders = p.occasions[0] === "remembrance"; // a day of remembrance has a fixed date, not a good one
    const inOcc = p.occasions.map(occasion).filter(Boolean);
    const trail = [[t("nav.pujas"), "/pujas"], [p.name, `/pujas/${p.slug}`]];
    const facts = [["clock", t("common.duration"), p.duration], ["user", t("common.pandits"), p.service === "daily" && !p.pandits ? c.self : p.pandits], ["calendar", t(elders ? "common.whichDay" : "common.when"), p.when]];
    const related = p.related.map(find).filter(Boolean), year = ctx.config.calendarYears.at(-1);
    /* Pages that name the day of this puja: its festivals, and for a wedding the dates of the year. */
    const dates = [p.slug === "vivaham" && [t("nav.weddings", { year }), `/muhurtham/marriage-${year}`], ...(ctx.content["festival-pages"] ?? []).filter((f) => f.puja === p.slug).slice(0, 4).map((f) => [`${f.name} ${year}`, `/festivals/${f.slug}`])].filter(Boolean);
    return {
      path: `/pujas/${p.slug}`, kind: "puja", type: "article", title: (elders ? c.pujaTitleRemembrance : c.pujaTitle).replace("{name}", p.name), description: `${p.card} ${elders ? c.metaTailRemembrance : c.metaTail}`, image: p.image, crumbs: trail, scripts: ["pages/puja.js"],
      questions: p.faq,
      body: html`<section class="puja-top wrap"><div class="puja-title">${crumbs(ctx, trail)}<h1>${p.name}</h1>${p.also ? html`<p class="puja-also">${p.also}</p>` : ""}<p class="lede">${p.intro}</p>
<div class="btns">${button(`${url("/book")}?puja=${p.slug}`, t("common.plan"), { kind: "main" })}${elders ? button(url("/reminders"), t("common.findTithi")) : p.service === "daily" ? button(url("/panchangam"), t("nav.today")) : button(url("/muhurtham"), t("common.findDate"))}</div></div>
${photo(ctx, p.image, { sizes: "(min-width: 1000px) 620px, 100vw", eager: true })}</section>
<section class="wrap"><dl class="facts">${facts.map(([ic, name, value]) => html`<div><dt>${icon(ic, 20)}${name}</dt><dd>${value}</dd></div>`)}</dl>${dates.length ? html`<p class="puja-dates"><b>${t("common.dates")}</b>${dates.map(([name, to]) => html`<a href="${url(to)}">${name}</a>`)}</p>` : ""}</section>
<div class="wrap puja-body">
<article>
<section id="meaning"><h2>${c.meaning}</h2>${p.meaning.map((x) => html`<p>${x}</p>`)}</section>
<section id="steps"><h2>${c.steps}</h2><ol class="steps">${p.steps.map((s) => html`<li><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol></section>
${ctx.photosOf(p.image)[1] ? photo(ctx, p.image, { nth: 1, sizes: "(min-width: 1000px) 700px, 100vw", cls: "inside-photo" }) : ""}
<section id="prepare"><h2>${c.prepare}</h2><ul class="dots">${p.prepare.map((x) => html`<li>${x}</li>`)}</ul></section>
<section id="questions"><h2>${c.questions}</h2>${faq(p.faq, { open: 1 })}</section>
</article>
<aside id="samagri"><div class="samagri" data-samagri="${p.slug}"><h2>${t("common.keepReady")}</h2><p class="small quiet needs-js">${c.tickNote}</p>
<ul>${p.samagri.map((x, i) => html`<li><label><input type="checkbox" value="${i}"><span>${x}</span></label></li>`)}</ul>
<div class="samagri-end needs-js"><button type="button" class="btn btn-line btn-small" data-print="print-list">${icon("print")}<span>${t("common.print")}</span></button><button type="button" class="btn btn-line btn-small" data-share data-copied="${t("common.copied")}">${icon("share")}<span>${t("common.share")}</span></button></div></div>
<p class="small quiet">${c.custom}</p></aside>
</div>
<section class="band tint"><div class="wrap"><div class="head"><div><h2>${t("common.related")}</h2></div>${inOcc[0] ? more(url(`/occasions/${inOcc[0].slug}`), inOcc[0].name) : ""}</div><ul class="cards three even-end">${related.map((r) => card(r, { sizes: "(min-width: 800px) 380px, 100vw" }))}</ul></div></section>`,
    };
  };

  const occasionPage = (o) => {
    const list = o.pujas.map(find).filter(Boolean);
    const [first, ...rest] = list;
    const trail = [[t("nav.pujas"), "/pujas"], [o.name, `/occasions/${o.slug}`]];
    return {
      path: `/occasions/${o.slug}`, kind: "occasion", title: o.pageTitle ?? o.name, description: `${o.card} ${o.slug === "remembrance" ? c.metaTailRemembrance : c.metaTail}`, image: o.image, crumbs: trail, items: list.map((p) => [p.name, `/pujas/${p.slug}`]),
      body: html`<section class="occasion-top"><div class="wrap">${crumbs(ctx, trail)}<h1>${o.name}</h1><p class="lede">${o.intro}</p></div></section>
<section class="wrap occasion-first"><a href="${url(`/pujas/${first.slug}`)}">${photo(ctx, first.image, { sizes: "(min-width: 900px) 760px, 100vw", eager: true, alt: "" })}<div><h2>${first.name}</h2><p>${first.intro}</p><span class="more">${c.readGuide}${icon("arrow", 18)}</span></div></a></section>
${rest.length ? html`<section class="wrap"><ul class="cards even-end">${rest.map((p) => card(p))}</ul></section>` : ""}
<section class="band"><div class="wrap occasion-help ${ctx.photosOf(o.photo).length ? "has-photo" : ""}">${ctx.photosOf(o.photo).length ? photo(ctx, o.photo, { sizes: "(min-width: 1000px) 520px, 100vw" }) : ""}<div><h2>${c.choose}</h2><ul class="dots">${o.help.map((x) => html`<li>${x}</li>`)}</ul></div><div><h2>${c.others}</h2><ul class="link-list">${occasions.filter((x) => x !== o).map((x) => html`<li><a href="${url(`/occasions/${x.slug}`)}">${x.name}</a></li>`)}</ul></div></div></section>`,
    };
  };
  return [catalogue, ...pujas.map(guide), ...occasions.map(occasionPage)];
}
