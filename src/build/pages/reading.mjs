/** Articles, the home puja guide, feature pages, and questions and answers. */
import { attrs, html } from "../html.mjs";
import { blocks, button, crumbs, faq, icon, more, withArrow, photo, status } from "../parts.mjs";

export default function readingPages(ctx) {
  const { url, t } = ctx;
  const { articles = [], features = [], answers = [], pujas = [], reading: c } = ctx.content;
  const guide = ctx.content["guide-home-puja"];
  const out = [];
  const g = c.guides;

  if (articles.length || guide) {
    const topics = Object.keys(g.topics).filter((k) => articles.some((a) => a.topic === k));
    out.push({ path: "/guides", kind: "guides", title: g.pageTitle ?? g.title, description: g.description, crumbs: [[g.title, "/guides"]], items: articles.map((a) => [a.title, `/guides/${a.slug}`]),
      body: html`<section class="wrap plain-head">${crumbs(ctx, [[g.title]])}<h1>${g.title}</h1><p class="lede">${g.lede}</p></section>
${guide ? html`<section class="wrap"><a class="big-guide" href="${url("/guides/how-to-do-puja-at-home")}">${photo(ctx, "puja-plate", { sizes: "(min-width: 900px) 700px, 100vw", eager: true, alt: "" })}<div><h2>${g.bigTitle}</h2><p>${g.bigText}</p><span class="more">${g.bigLink}${icon("arrow", 18)}</span></div></a></section>` : ""}
<section class="band"><div class="wrap topics">${topics.map((k) => html`<div class="topic"><h2>${g.topics[k]}</h2><div>${articles.filter((a) => a.topic === k).map((a) => html`<a class="read" href="${url(`/guides/${a.slug}`)}">${photo(ctx, a.image, { sizes: "160px", alt: "" })}<div><h3>${a.title}</h3><p>${a.card}</p><p class="small quiet">${t("common.minutes", { n: a.minutes })}</p></div></a>`)}</div></div>`)}</div></section>` });
  }

  if (guide) {
    const trail = [[g.title, "/guides"], [guide.title, "/guides/how-to-do-puja-at-home"]];
    out.push({ path: "/guides/how-to-do-puja-at-home", kind: "long-guide", type: "article", title: guide.title, description: guide.description ?? g.bigText, image: "puja-plate", crumbs: trail, scripts: ["pages/guide.js"],
      body: html`<section class="wrap split-head">${crumbs(ctx, trail)}<h1>${guide.title}</h1><p class="lede big">${guide.intro}</p></section>
<section class="wrap wide-photo">${photo(ctx, "puja-plate", { sizes: "(min-width: 1280px) 1200px, 100vw", eager: true })}</section>
<div class="wrap long"><nav class="toc" aria-label="${t("common.onThisPage")}"><p>${t("common.onThisPage")}</p><ol>${guide.sections.map((s) => html`<li><a href="#${s.id}">${s.title}</a></li>`)}</ol></nav>
<article class="prose">${guide.sections.map((s) => html`<section id="${s.id}"><h2>${s.title}</h2>${s.photo ? photo(ctx, s.photo, { sizes: "(min-width: 1000px) 720px, 100vw", cls: "inside-photo" }) : ""}${blocks(ctx, s.blocks)}</section>`)}</article></div>` });
  }

  /** The text of an article with its pictures: [[2, "prasadam"]] puts that one in front of the third heading. */
  const withPhotos = (a) => {
    const heads = a.blocks.flatMap((b, i) => (b.type === "h" ? [i] : [])), at = new Map((a.photos ?? []).map(([n, subject, nth]) => [heads[n], [subject, nth]]));
    return a.blocks.map((b, i) => html`${at.has(i) ? photo(ctx, at.get(i)[0], { nth: at.get(i)[1], sizes: "(min-width: 1000px) 720px, 100vw", cls: "inside-photo" }) : ""}${blocks(ctx, [b], "h2")}`);
  };
  for (const a of articles) {
    const trail = [[g.title, "/guides"], [a.title, `/guides/${a.slug}`]];
    const next = a.related.map((s) => articles.find((x) => x.slug === s)).filter(Boolean);
    const linked = (a.pujas ?? []).map((s) => pujas.find((x) => x.slug === s)).filter(Boolean);
    out.push({ path: `/guides/${a.slug}`, kind: "article", type: "article", title: a.title, description: a.card, image: a.image, crumbs: trail,
      body: html`<article class="wrap article"><header>${crumbs(ctx, [trail[0], [g.topics[a.topic]]])}<h1>${a.title}</h1><p class="lede">${a.card}</p><p class="small quiet">${t("common.minutes", { n: a.minutes })}</p></header>${photo(ctx, a.image, { sizes: "(min-width: 1000px) 920px, 100vw", eager: true })}<div class="prose">${withPhotos(a)}</div>
${linked.length ? html`<aside class="linked"><h2>${g.pujas}</h2><ul class="mini">${linked.map((p) => html`<li><a href="${url(`/pujas/${p.slug}`)}">${photo(ctx, p.image, { sizes: "120px", cls: "tile-photo", alt: "" })}<span><b>${p.name}</b><span>${p.also}</span></span></a></li>`)}</ul></aside>` : ""}</article>
<section class="band tint"><div class="wrap"><h2 class="mb">${g.next}</h2><div class="reads-row">${next.map((n) => html`<a class="read" href="${url(`/guides/${n.slug}`)}">${photo(ctx, n.image, { sizes: "160px", alt: "" })}<div><h3>${n.title}</h3><p class="small quiet">${t("common.minutes", { n: n.minutes })}</p></div></a>`)}</div></div></section>` });
  }

  if (features.length) {
    const f = c.features;
    const groups = Object.keys(f.groups).filter((k) => features.some((x) => x.group === k));
    out.push({ path: "/features", kind: "features", title: f.title, description: f.description, crumbs: [[t("nav.features"), "/features"]],
      body: html`<section class="wrap plain-head">${crumbs(ctx, [[t("nav.features")]])}<h1>${f.title}</h1><p class="lede">${f.lede}</p></section>
<section class="wrap feature-groups">${groups.map((k) => html`<div class="topic"><h2>${f.groups[k]}</h2><ul class="feature-list">${features.filter((x) => x.group === k).map((x) => html`<li><a href="${url(`/features/${x.slug}`)}"><b>${withArrow(x.name)}</b><span>${x.card}</span>${status(ctx, x.status === "web")}</a></li>`)}</ul></div>`)}</section>` });
    for (const x of features) {
      const ready = x.status === "web";
      const trail = [[t("nav.features"), "/features"], [x.name, `/features/${x.slug}`]];
      out.push({ path: `/features/${x.slug}`, kind: "feature", title: f.pageTitle.replace("{name}", x.name), description: x.card, crumbs: trail,
        body: html`<section class="wrap feature"><div class="feature-main">${crumbs(ctx, trail)}${status(ctx, ready)}<h1>${x.name}</h1><p class="lede">${x.card}</p>
${ready ? html`<div class="btns">${button(url(x.href), f.open, { kind: "main" })}</div>` : html`<p class="note">${f.soonNote}</p>`}
<h2>${f.when}</h2><p>${x.when}</p><h2>${ready ? f.how : f.howSoon}</h2><ol class="steps tight">${x.how.map((s) => html`<li><p>${s}</p></li>`)}</ol><h2>${f.get}</h2><p>${x.get}</p></div>
<aside><h2>${f.related}</h2><ul class="feature-list">${x.related.map((s) => features.find((y) => y.slug === s)).filter(Boolean).map((y) => html`<li><a href="${url(`/features/${y.slug}`)}"><b>${withArrow(y.name)}</b><span>${y.card}</span>${status(ctx, y.status === "web")}</a></li>`)}</ul><p>${more(url("/features"), f.title)}</p></aside></section>` });
    }
  }

  if (answers.length) {
    const a = c.ask;
    const topics = Object.keys(a.topics).filter((k) => answers.some((x) => x.topic === k));
    out.push({ path: "/ask", kind: "ask", title: a.pageTitle ?? a.title, description: a.description, image: "service-ask", crumbs: [[t("nav.ask"), "/ask"]], scripts: ["pages/ask.js"],
      questions: answers,
      body: html`<section class="ask-top"><div class="wrap narrow-page">${crumbs(ctx, [[t("nav.ask")]])}<h1>${a.title}</h1><p class="lede">${a.lede}</p>
<form class="find ask-form needs-js" role="search" data-ask data-best="${a.best}" data-none="${a.none}"><label class="sr" for="question">${a.label}</label>${icon("search", 22)}<input id="question" type="search" placeholder="${a.placeholder}" autocomplete="off"><button class="btn btn-ink btn-small">${a.button}</button></form>
<p class="small quiet">${a.chat}</p><div data-ask-results aria-live="polite"></div></div></section>
<section class="wrap ask-all"><h2>${a.all}</h2>${topics.map((k) => html`<section id="${k}"><h3>${a.topics[k]}</h3><div class="faq">${answers.filter((x) => x.topic === k).map((x) => html`<details id="q-${x.id}"><summary><span>${x.q}</span>${icon("plus", 22)}</summary><p>${x.a}</p>${x.links?.length ? html`<p class="faq-links">${x.links.map((l) => more(url(l.href), l.text))}</p>` : ""}</details>`)}</div></section>`)}</section>` });
  }
  return out;
}
