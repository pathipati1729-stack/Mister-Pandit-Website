/** The frame around every page: <head>, header, footer. */
import { pageData } from "./data.mjs";
import { attrs, esc, html, json, raw } from "./html.mjs";
import { gadapa, icon, omTile } from "./parts.mjs";

/** The menu. Every group title is itself a page, so the menu also works without JavaScript. */
export function menu(ctx) {
  const { t } = ctx, year = ctx.config.calendarYears.at(-1);
  const occasions = (ctx.content.occasions ?? []).map((o) => [o.name, `/occasions/${o.slug}`]);
  const services = (ctx.content.services?.items ?? []).map((s) => [s.name, `/services/${s.slug}`]);
  return [
    { label: t("nav.services"), path: "/services", links: [...services, [t("nav.app"), "/app"], [t("nav.features"), "/features"]] },
    { label: t("nav.pujas"), path: "/pujas", links: [[t("nav.allPujas"), "/pujas"], ...occasions, [t("nav.homeGuide"), "/guides/how-to-do-puja-at-home"]] },
    { label: t("nav.panchangam"), path: "/panchangam", links: [
      [t("nav.today"), "/panchangam"], [t("nav.telugu", { year }), `/telugu-calendar/${year}`], [t("nav.month"), "/panchangam/calendar"], [t("nav.festivals"), "/festivals"],
      [t("nav.muhurtham"), "/muhurtham"], [t("nav.weddings", { year }), `/muhurtham/marriage-${year}`], [t("nav.rahu"), "/panchangam/rahu-kalam"], [t("nav.daily"), "/today"], [t("nav.reminders"), "/reminders"], [t("nav.japa"), "/japa"],
    ] },
    { label: t("nav.kundali"), path: "/kundali", links: [
      [t("nav.freeKundali"), "/kundali"], [t("nav.matching"), "/kundali/matching"], [t("nav.compare"), "/kundali/compare"], [t("nav.sample"), "/kundali/sample"],
      [t("nav.stars"), "/nakshatram"], [t("nav.rashifal"), "/rashifal"], [t("nav.prashna"), "/prashna"], [t("nav.sky"), "/sky-map"],
    ] },
    { label: t("nav.guides"), path: "/guides", links: [
      [t("nav.articles"), "/guides"], [t("nav.homeGuide"), "/guides/how-to-do-puja-at-home"], [t("nav.ask"), "/ask"], [t("nav.about"), "/about"], [t("nav.contact"), "/contact"],
    ] },
  ];
}

const LANGUAGES = { en: "English", te: "తెలుగు", hi: "हिन्दी" };

function languageLinks(ctx, path) {
  const { config, locale } = ctx;
  if (config.locales.length < 2) return "";
  return config.locales.map((l) => {
    const prefix = l === config.defaultLocale ? "" : `/${l}`;
    return html`<a${attrs({ href: path === "/" ? prefix || "/" : prefix + path, lang: l, hreflang: l, "aria-current": l === locale ? "true" : false, "data-lang": l })}>${LANGUAGES[l]}</a>`;
  });
}

function header(ctx, page) {
  const { t, url } = ctx;
  const groups = menu(ctx);
  /* A page can belong to a menu group without having its address: page.under names the group. */
  const here = (path) => page.path === path || page.under === path || (path !== "/" && page.path.startsWith(`${path}/`));
  const langs = languageLinks(ctx, page.path);
  return html`<header class="top"><div class="wrap top-row">
<a class="brand" href="${url("/")}" aria-label="${t("nav.brand")}">${omTile(40)}<span lang="en">Mister Pandit</span></a>
<nav class="main-nav" aria-label="${t("nav.main")}"><ul>${groups.map((g) => html`<li><a${attrs({ href: url(g.path), "aria-current": here(g.path) ? "true" : false })}>${g.label}</a><div class="drop"><ul>${g.links.map(([label, path]) => html`<li><a${attrs({ href: url(path), "aria-current": page.path === path ? "page" : false })}>${label}</a></li>`)}</ul></div></li>`)}</ul></nav>
<div class="top-end">${langs ? html`<div class="langs">${langs}</div>` : ""}<a class="btn btn-ink btn-small to-plan" href="${url("/book")}">${t("nav.plan")}</a>
<a class="btn btn-line btn-small menu-link without-js" href="#links">${t("nav.menu")}</a>
<button class="menu-button" type="button" aria-expanded="false" aria-controls="menu"><span class="when-closed">${icon("menu", 22)}${t("nav.menu")}</span><span class="when-open">${icon("close", 22)}${t("nav.close")}</span></button></div>
</div>
<div class="sheet" id="menu" hidden><div class="wrap">${groups.map((g) => html`<section><h2><a href="${url(g.path)}">${g.label}</a></h2><ul>${g.links.filter(([, p]) => p !== g.path).map(([label, path]) => html`<li><a href="${url(path)}">${label}</a></li>`)}</ul></section>`)}
<div class="sheet-end"><a class="btn btn-main" href="${url("/book")}">${t("nav.plan")}</a>${langs ? html`<div class="langs">${langs}</div>` : ""}</div></div></div>
</header>`;
}

/** The name of the site is never broken over two lines of a heading. */
const whole = (body) => body.replace(/(<h[123][^>]*>)([^<]*)/g, (_, tag, text) => tag + text.replaceAll("Mister Pandit", "Mister\u00a0Pandit"));

function footer(ctx) {
  const { t, url, config } = ctx, year = config.calendarYears.at(-1);
  const column = (title, links) => html`<section><h2>${title}</h2><ul>${links.map(([label, path]) => html`<li><a href="${path.startsWith("http") || path.startsWith("mailto") ? path : url(path)}">${label}</a></li>`)}</ul></section>`;
  const services = (ctx.content.services?.items ?? []).map((s) => [s.name, `/services/${s.slug}`]);
  const contact = [
    config.contact.email && [config.contact.email, `mailto:${config.contact.email}`],
    config.contact.whatsapp && ["WhatsApp", `https://wa.me/${config.contact.whatsapp}`],
    ...Object.entries(config.social).filter(([, v]) => v).map(([k, v]) => [k[0].toUpperCase() + k.slice(1), v]),
  ].filter(Boolean);
  return html`<footer class="foot" id="links">${gadapa()}<div class="wrap">
<div class="foot-top"><div class="foot-brand"><a class="brand" href="${url("/")}">${omTile(44)}<span lang="en">Mister Pandit</span></a><p>${t("foot.line")}</p></div>
${column(t("foot.services"), services)}
${column(t("nav.panchangam"), [[t("nav.today"), "/panchangam"], [t("nav.telugu", { year }), `/telugu-calendar/${year}`], [t("nav.festivals"), "/festivals"], [t("nav.muhurtham"), "/muhurtham"], [t("nav.weddings", { year }), `/muhurtham/marriage-${year}`], [t("nav.rahu"), "/panchangam/rahu-kalam"], [t("nav.reminders"), "/reminders"]])}
${column(t("nav.kundali"), [[t("nav.freeKundali"), "/kundali"], [t("nav.matching"), "/kundali/matching"], [t("nav.stars"), "/nakshatram"], [t("nav.rashifal"), "/rashifal"], [t("nav.sky"), "/sky-map"], [t("nav.prashna"), "/prashna"]])}
${column(t("foot.learn"), [[t("nav.allPujas"), "/pujas"], [t("nav.homeGuide"), "/guides/how-to-do-puja-at-home"], [t("nav.articles"), "/guides"], [t("nav.ask"), "/ask"], [t("nav.features"), "/features"], [t("nav.daily"), "/today"], [t("nav.japa"), "/japa"]])}
${column(t("foot.company"), [[t("nav.about"), "/about"], [t("nav.contact"), "/contact"], [t("nav.app"), "/app"], [t("nav.forPandits"), "/for-pandits"], ...contact])}</div>
<div class="foot-end"><p>${t("foot.note")}</p><ul>${[["privacy"], ["terms"], ["shipping"], ["cancellation"], ["method", "how-we-calculate"]].map(([k, path = k]) => html`<li><a href="${url(`/${path}`)}">${t(`nav.${k}`)}</a></li>`)}</ul><p>© 2026 <span lang="en">Mister Pandit</span></p></div>
</div></footer>`;
}

const SPEECH = { en: "en_IN", te: "te_IN", hi: "hi_IN" };

export function document(ctx, page) {
  const { config, locale, t, url, asset } = ctx;
  /* The name of the site goes behind the title only where a search result still has room for it. */
  const title = page.path === "/" || page.title.length + config.name.length > 59 ? page.title : `${page.title} | ${config.name}`;
  const address = config.origin + url(page.path);
  const lead = [ctx.photosOf(page.image)[0], ctx.photosOf("home-hero")[0]].find((id) => ctx.cards[id]), image = config.origin + ctx.cards[lead];
  const alternates = config.locales.length > 1 && !page.noindex ? [...config.locales.map((l) => [l, l === config.defaultLocale ? "" : `/${l}`]), ["x-default", ""]]
    .map(([l, p]) => html`<link rel="alternate" hreflang="${l}" href="${config.origin}${page.path === "/" ? p || "/" : p + page.path}">`) : "";
  const fonts = { en: ["poppins-600", "inter-400"], te: ["baloo-tammudu-700", "baloo-tammudu-400"], hi: ["noto-devanagari-700", "noto-devanagari-400"] }[locale];
  const data = pageData(ctx, page, address, image);
  return html`<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${page.description}">
${page.noindex ? html`<meta name="robots" content="noindex">` : html`<meta name="robots" content="max-image-preview:large"><link rel="canonical" href="${address}">`}${alternates}
<meta property="og:type" content="${page.type ?? "website"}"><meta property="og:site_name" content="${config.name}"><meta property="og:title" content="${page.title}"><meta property="og:description" content="${page.description}"><meta property="og:url" content="${address}"><meta property="og:locale" content="${SPEECH[locale]}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${ctx.content.alt?.[lead] ?? config.name}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
${fonts.map((f) => html`<link rel="preload" href="${asset(`fonts/${f}.woff2`)}" as="font" type="font/woff2" crossorigin>`)}
<link rel="stylesheet" href="${asset("site.css")}">
<script type="module" src="${asset("scripts/site.js")}"></script>${(page.scripts ?? []).map((s) => html`<script type="module" src="${asset(`scripts/${s}`)}"></script>`)}
${data.map((d) => html`<script type="application/ld+json">${json(d)}</script>`)}
</head>
<body class="page-${page.kind ?? "plain"}" data-locale="${locale}" data-prefix="${ctx.prefix}">
<a class="skip" href="#main">${t("nav.skip")}</a>
${header(ctx, page)}
<main id="main">${raw(whole(String(page.body)))}</main>
${footer(ctx)}
</body>
</html>
`;
}
export { esc, raw };
