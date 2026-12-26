/** The services overview and one page for each service. */
import { html } from "../html.mjs";
import { button, crumbs, faq, gadapa, icon, more, withArrow, photo, status } from "../parts.mjs";

export default function servicePages(ctx) {
  const { url, t } = ctx;
  const c = ctx.content.services, w = c.text;
  const overview = {
    path: "/services", kind: "services", title: c.pageTitle, description: c.description, crumbs: [[c.title, "/services"]],
    body: html`<section class="wrap plain-head">${crumbs(ctx, [[c.title]])}<h1>${c.title}</h1><p class="lede">${c.intro}</p></section>
<section class="wrap rows">${c.items.map((s) => html`<a class="row-link" href="${url(`/services/${s.slug}`)}">${photo(ctx, s.image, { sizes: "(min-width: 900px) 420px, 100vw", alt: "" })}<div>${status(ctx, s.ready)}<h2>${withArrow(s.name, 24)}</h2><p class="lede">${s.title}</p><p>${s.today}</p></div></a>`)}
<a class="row-link" href="${url("/talk-to-an-astrologer")}">${photo(ctx, "consultation", { sizes: "(min-width: 900px) 420px, 100vw", alt: "" })}<div>${status(ctx, false)}<h2>${withArrow(ctx.content.plain.astrologer.name, 24)}</h2><p class="lede">${ctx.content.plain.astrologer.title}</p><p>${ctx.content.plain.astrologer.card}</p></div></a></section>`,
  };
  const one = (s) => ({
    path: `/services/${s.slug}`, kind: "service", title: s.pageTitle, description: s.description ?? `${s.card} ${s.today}`, image: s.image, crumbs: [[c.title, "/services"], [s.name, `/services/${s.slug}`]],
    service: { name: s.name, description: s.card }, questions: s.faq,
    body: html`<section class="service-top">${photo(ctx, s.image, { sizes: "100vw", eager: true })}${gadapa()}
<div class="wrap"><div class="service-card">${crumbs(ctx, [[c.title, "/services"], [s.name]])}${status(ctx, s.ready)}<h1>${s.title}</h1><p class="lede">${s.intro}</p></div></div></section>
<section class="wrap service-now ${ctx.photosOf(s.image)[1] ? "has-photo" : ""}"><div><h2>${w.todayTitle}</h2><p class="lede">${s.today}</p><div class="btns">${button(url(s.action.href), s.action.text, { kind: "main" })}${button(url(s.second.href), s.second.text)}</div></div>${ctx.photosOf(s.image)[1] ? photo(ctx, s.image, { nth: 1, sizes: "(min-width: 900px) 520px, 100vw" }) : ""}</section>
<section class="band tint"><div class="wrap service-flow"><h2>${s.ready ? w.flowReady : w.flow}</h2><ol class="steps">${s.flow.map((x) => html`<li><h3>${x.title}</h3><p>${x.text}</p></li>`)}</ol></div></section>
<section class="band"><div class="wrap two-lists"><div><h2>${w.for}</h2><ul class="dots">${s.for.map((x) => html`<li>${x}</li>`)}</ul></div><div><h2>${w.ready}</h2><ul class="checks">${s.ready_list.map((x) => html`<li>${icon("check", 18)}<span>${x}</span></li>`)}</ul></div></div></section>
<section class="band"><div class="wrap ask-grid"><div><h2>${w.faq}</h2><ul class="link-list">${s.links.map((k) => html`<li>${more(url(w.links[k][1]), w.links[k][0])}</li>`)}</ul></div>${faq(s.faq, { open: 1 })}</div></section>
<section class="band"><div class="wrap"><h2 class="mb">${w.others}</h2><ul class="mini">${c.items.filter((o) => o !== s).map((o) => html`<li><a href="${url(`/services/${o.slug}`)}">${photo(ctx, o.image, { sizes: "120px", cls: "tile-photo", alt: "" })}<span><b>${o.name}</b>${status(ctx, o.ready)}</span></a></li>`)}</ul></div></section>`,
  });
  return [overview, ...c.items.map(one)];
}
