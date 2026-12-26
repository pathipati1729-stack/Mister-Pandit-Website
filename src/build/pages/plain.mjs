/** About, app, for pandits, astrologer, contact, legal pages, our calculation rules and the not-found page. */
import { html } from "../html.mjs";
import { button, crumbs, faq, gadapa, icon, more, photo, status } from "../parts.mjs";

export default function plainPages(ctx) {
  const { url, t } = ctx;
  const c = ctx.content.plain;
  const links = (list) => html`<ul class="link-list">${list.map(([label, href]) => html`<li>${more(url(href), label)}</li>`)}</ul>`;
  const steps = (list) => html`<ol class="steps">${list.map((s) => html`<li><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol>`;
  const checks = (list) => html`<ul class="checks">${list.map((x) => html`<li>${icon("check", 18)}<span>${x}</span></li>`)}</ul>`;
  const pairs = (list) => html`<dl class="pairs">${list.map(([a, b]) => html`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>`;
  const page = (path, x, body, extra = {}) => ({ path, title: x.pageTitle ?? x.title, description: x.description, crumbs: [[x.name ?? x.title, path]], body, ...extra });

  const about = page("/about", c.about, html`<section class="wrap split-head">${crumbs(ctx, [[t("nav.about")]])}<h1>${c.about.title}</h1><p class="lede big">${c.about.lede}</p></section>
<section class="wrap wide-photo">${photo(ctx, "about-family", { sizes: "(min-width: 1280px) 1200px, 100vw", eager: true })}</section>
<section class="band"><div class="wrap story-cols">${c.about.sections.map((s) => html`<div><h2>${s.title}</h2>${s.text.map((p) => html`<p>${p}</p>`)}</div>`)}</div></section>
<section class="band tint"><div class="wrap two-lists"><div><h2>${c.about.promiseTitle}</h2>${photo(ctx, "family-behind", { sizes: "(min-width: 800px) 520px, 100vw", cls: "side-photo" })}</div>${checks(c.about.promises)}</div></section>
<section class="band"><div class="wrap">${links(c.about.links)}</div></section>`, { kind: "about", image: "about-family" });

  const p = c.forPandits;
  const pandits = page("/for-pandits", p, html`<section class="pandit-top"><div class="wrap"><div>${crumbs(ctx, [[p.name]])}<h1>${p.title}</h1><p class="lede">${p.lede}</p><p class="soon-line">${status(ctx, false)}<span>${p.status}</span></p></div>${photo(ctx, "for-pandits", { sizes: "(min-width: 1000px) 560px, 100vw", eager: true })}</div>${gadapa()}</section>
<section class="band"><div class="wrap decide"><div><h2>${p.youTitle}</h2>${photo(ctx, "old-street", { sizes: "(min-width: 800px) 400px, 100vw", cls: "side-photo is-tall" })}</div>${pairs(p.you)}</div></section>
<section class="band tint"><div class="wrap service-flow"><h2>${p.stepsTitle}</h2>${steps(p.steps)}</div></section>
<section class="band"><div class="wrap ask-grid"><div><h2>${p.readyTitle}</h2><div class="mt">${checks(p.ready)}</div></div><div><h2 class="mb-s">${t("nav.ask")}</h2>${faq(p.faq, { open: 1 })}</div></div></section>`, { kind: "pandits", image: "for-pandits" });

  const a = c.app;
  const app = page("/app", a, html`<section class="wrap app-top"><div>${crumbs(ctx, [[t("nav.app")]])}<h1>${a.title}</h1><p class="lede">${a.lede}</p><p class="soon-line">${status(ctx, false)}</p><p class="note">${a.warning}</p></div>${photo(ctx, "service-ask", { sizes: "(min-width: 1000px) 560px, 100vw", eager: true })}</section>
<section class="band"><div class="wrap decide"><h2>${a.willTitle}</h2>${pairs(a.will)}</div></section>
<section class="band tint"><div class="wrap"><div class="head"><div><h2>${a.homeTitle}</h2><p>${a.homeText}</p></div></div><div class="two-lists">${a.home.map(([name, list]) => html`<div><h3>${name}</h3><ol class="steps tight">${list.map((x) => html`<li><p>${x}</p></li>`)}</ol></div>`)}</div></div></section>
<section class="band"><div class="wrap">${links(a.links)}</div></section>`, { kind: "app", image: "service-ask" });

  const s = c.astrologer;
  const astrologer = page("/talk-to-an-astrologer", s, html`<section class="wrap app-top"><div>${crumbs(ctx, [[t("nav.services"), "/services"], [s.name]])}<h1>${s.title}</h1><p class="lede">${s.lede}</p><p class="soon-line">${status(ctx, false)}<span>${s.today}</span></p><div class="btns">${button(url("/kundali"), t("nav.freeKundali"), { kind: "main" })}</div></div>${photo(ctx, "consultation", { sizes: "(min-width: 1000px) 560px, 100vw", eager: true })}</section>
<section class="band"><div class="wrap service-flow"><h2>${s.stepsTitle}</h2>${steps(s.steps)}</div></section>
<section class="band tint"><div class="wrap two-lists"><div><h2>${s.goodTitle}</h2><ul class="dots">${s.good.map((x) => html`<li>${x}</li>`)}</ul></div><div><h2>${s.neverTitle}</h2><ul class="dots">${s.never.map((x) => html`<li>${x}</li>`)}</ul></div></div></section>`, { kind: "astrologer", image: "consultation", crumbs: [[t("nav.services"), "/services"], [s.name, "/talk-to-an-astrologer"]] });

  const k = c.contact;
  const contact = page("/contact", k, html`<section class="wrap contact">
<div>${crumbs(ctx, [[k.title]])}<h1>${k.title}</h1><p class="lede">${k.lede}</p>
<div class="contact-closed" data-closed><h2>${k.closedTitle}</h2><p>${k.closed}</p></div>${links(k.links)}</div>
<div class="contact-photo" data-closed>${photo(ctx, "real-old-paper", { sizes: "(min-width: 900px) 620px, 100vw", eager: true })}</div>
<form class="panel" data-contact hidden novalidate><h2>${k.formTitle}</h2>
<div class="field"><label for="c-name">${k.name}</label><input id="c-name" name="name" autocomplete="name" maxlength="80" required></div>
<div class="field"><label for="c-reach">${k.reach}</label><input id="c-reach" name="reach" autocomplete="tel" maxlength="120" required aria-describedby="c-reach-hint"><small id="c-reach-hint">${k.reachHint}</small></div>
<fieldset class="field"><legend>${k.about}</legend><div class="choices">${k.topics.map((x, i) => html`<label class="choice"><input type="radio" name="topic" value="${x}"${i === k.topics.length - 1 ? html` checked` : ""}><span>${x}</span></label>`)}</div></fieldset>
<div class="field"><label for="c-message">${k.message}</label><textarea id="c-message" name="message" maxlength="2000" required></textarea></div>
<div class="sr" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
<button class="btn btn-main">${k.send}</button><p class="form-note" role="status" data-sent="${k.sent}" data-failed="${k.failed}"></p></form></section>`, { kind: "contact", scripts: ["pages/contact.js"] });

  const legal = Object.entries({ privacy: c.legal.privacy, terms: c.legal.terms, shipping: c.legal.shipping, cancellation: c.legal.cancellation }).map(([slug, x]) => page(`/${slug}`, x, html`<section class="wrap legal">
<nav aria-label="${c.legal.contents}"><p>${c.legal.contents}</p><ul>${x.sections.map((q, i) => html`<li><a href="#s${i + 1}">${q.title}</a></li>`)}</ul></nav>
<article>${crumbs(ctx, [[x.title]])}<h1>${x.title}</h1><p class="quiet">${c.legal.updated}</p><p class="note">${x.short}</p>${x.sections.map((q, i) => html`<h2 id="s${i + 1}">${q.title}</h2>${q.text.map((y) => html`<p>${y}</p>`)}`)}</article></section>`, { kind: "legal" }));

  const r = c.method;
  const method = page("/how-we-calculate", r, html`<section class="wrap narrow-page">${crumbs(ctx, [[r.title]])}<h1>${r.title}</h1><p class="lede">${r.lede}</p>${photo(ctx, "chart-by-hand", { sizes: "(min-width: 900px) 800px, 100vw", cls: "side-photo is-wide", eager: true })}
${pairs(r.items)}<h2>${r.checkTitle}</h2><p>${r.check}</p><h2>${r.differTitle}</h2><p>${r.differ}</p><p class="small quiet">${r.towns}</p></section>`, { kind: "method" });

  const missing = { path: "/404", file: ctx.prefix ? `${ctx.prefix.slice(1)}/404.html` : "404.html", kind: "missing", noindex: true, title: c.missing.title, description: c.missing.text,
    body: html`<section class="wrap missing"><div><h1>${c.missing.title}</h1><p class="lede">${c.missing.text}</p>${links(c.missing.links)}</div>${photo(ctx, "calm-corner", { sizes: "(min-width: 900px) 640px, 100vw", eager: true, alt: "" })}</section>` };
  return [about, pandits, app, astrologer, contact, ...legal, method, missing];
}
