/** Home page. */
import { attrs, fill, html, json } from "../html.mjs";
import { button, faq, gadapa, icon, more, photo, status } from "../parts.mjs";

/**
 * A page of the wall calendar. It is built with the day on which the site was built, but that day is not shown:
 * it only keeps the place, so that nothing moves when scripts/lib/day-sheet.js writes today for the visitor's town.
 */
export function daySheet(ctx) {
  const t = (k) => ctx.content.home.almanac[k], w = ctx.content.panchang, words = ctx.content.tools.panchangam, ymd = ctx.today, home = ctx.config.defaultPlace, p = ctx.astro.panchangam(ymd, home);
  const until = (d) => html` <span class="nowrap">${fill(words.until, { time: ctx.clockOn(d, ymd) })}</span>`;
  const pieces = (list, name) => list.map((x, i) => html`<span class="${i ? "then" : "first"}"><b>${name(x)}</b>${i && i === list.length - 1 ? "" : until(x.end)}</span>`);
  const named = (name, x) => html`<span class="first"><b>${name}</b> ${ctx.clock(x.start)}\u00a0– ${ctx.clock(x.end)}</span>`;
  const day = {
    place: home.name, month: ctx.dayText(ymd, { month: "long", year: "numeric" }), number: ymd.day, weekday: ctx.dayText(ymd, { weekday: "long" }), lunar: `${w.months[p.month.index]}, ${w.pakshas[p.paksha]}`,
    tithi: pieces(p.tithi, (x) => ctx.tithiName(x)), nakshatra: pieces(p.nakshatra, (x) => w.nakshatras[x.index]), yoga: pieces(p.yoga, (x) => w.yogas[x.index]), karana: pieces(p.karana, (x) => w.karanas[x.index]),
    sunrise: ctx.clock(p.sunrise), sunset: ctx.clock(p.sunset), good: named(words.brahma, p.brahmaMuhurtham), avoid: [named(words.rahu, p.rahuKalam), named(words.yama, p.yamagandam)],
  };
  const row = (key, ic) => html`<div><dt>${ic ? icon(ic, 18) : ""}${t(key)}</dt><dd data-day="${key}">${day[key]}</dd></div>`;
  return html`<div class="pad needs-js"><div class="day-sheet is-waiting" data-day-sheet>
<div class="day-top"><p data-day="month">${day.month}</p><button type="button" class="place-button" data-place-button>${icon("pin", 18)}<span data-day="place">${day.place}</span><span class="u">${t("change")}</span></button></div>
<div class="day-main">
<div class="day-date"><p class="day-number num" data-day="number">${day.number}</p><p data-day="weekday">${day.weekday}</p><p class="quiet" data-day="lunar">${day.lunar}</p></div>
<dl class="day-list num">${row("tithi")}${row("nakshatra")}${row("yoga")}${row("karana")}</dl>
<dl class="day-list num">${row("sunrise", "sunrise")}${row("sunset", "sunset")}${row("good")}${row("avoid")}</dl>
</div>
<div class="day-line" data-day-line></div>
</div></div>
<p class="without-js note">${t("off")}</p>`;
}

/** Which photograph goes with a festival. Festivals that are not named here use the picture of a puja plate. */
const FESTIVAL_PHOTO = {
  "makara-sankranti": "sankranti", "maha-shivaratri": "shivaratri", "sri-rama-navami": "rama-navami", "guru-purnima": "guru-purnima", "mahalaya-amavasya": "aabdhikam", navaratri: "dasara", "durga-ashtami": "durga-sahasranama-puja",
  maharnavami: "ayudha-puja", "vijaya-dashami": "dasara-jammi", "karthika-purnima": "karthika", "ksheerabdi-dwadashi": "karthika",
};
/** Until a festival has its own picture, one of these stands in. */
const FESTIVAL_NEAR = {
  kanuma: "sankranti", "vasanta-panchami": "aksharabhyasam", "ratha-saptami": "balcony-sunrise", "akshaya-tritiya": "friday-lakshmi-puja", "hanuman-jayanti": "daily-ganesha-puja", "tholi-ekadashi": "japa-mala", "guru-purnima": "service-ask",
  "naga-panchami": "karthika", maharnavami: "vahana-puja", "vijaya-dashami": "dasara", "atla-taddi": "bathukamma", "dhana-trayodashi": "evening-lakshmi-puja", "naraka-chaturdashi": "deepavali", "nagula-chavithi": "karthika",
};
/** The subject that shows a festival best among the pictures there are. */
export const festivalPhoto = (ctx, id) => [FESTIVAL_PHOTO[id] ?? id, FESTIVAL_NEAR[id], "puja-plate", "festival-door"].find((x) => x && ctx.photosOf(x).length) ?? "puja-plate";

/** Quiet pictures that may stand in when all photographs of a subject are already on the page. */
const SPARE = ["festival-door", "real-kalasham", "real-puja-plate", "real-jasmine", "real-brass-lamp", "puja-plate", "planning-table"];

export default function home(ctx) {
  const { url } = ctx;
  const c = ctx.content.home, w = ctx.content.panchang;
  const pujas = ctx.content.pujas ?? [], occasions = ctx.content.occasions ?? [], services = ctx.content.services.items, articles = ctx.content.articles ?? [];
  const bySlug = (list, slugs) => slugs.map((s) => list.find((p) => p.slug === s)).filter(Boolean);
  const featured = bySlug(pujas, c.gallery.slugs), read = bySlug(articles, c.guides.slugs);
  const evening = ctx.photosOf("home-hero-night").length > 0;
  /* No photograph is shown twice on this page: a subject that comes back gets its next picture. */
  const shown = new Set();
  const picture = (subject, o) => {
    const free = (x) => ctx.photosOf(x).findIndex((id) => !shown.has(id));
    const chosen = [subject, ...SPARE].find((x) => free(x) >= 0) ?? subject, nth = Math.max(0, free(chosen));
    shown.add(ctx.photosOf(chosen)[nth]);
    return photo(ctx, chosen, { alt: "", ...o, nth });
  };

  /* The page is built now and then, but read every day: the list is long enough for a year, and the browser shows the days that are still to come. */
  const built = ctx.iso(ctx.today), coming = Object.values(ctx.festivalYears ?? {}).flat().filter((x) => ctx.festivalGroup(x.id) === "main" && w?.festivals[x.id] && ctx.iso(x.ymd) >= built).slice(0, 44);

  return html`
<section class="hero" data-hero>
<div class="hero-view"><div class="scene">${photo(ctx, "home-hero", { sizes: "(min-width: 860px) 92vw, 100vw", eager: true, tall: true })}</div>
${evening ? html`<div class="scene scene-night" data-night hidden>${photo(ctx, "home-hero-night", { sizes: "(min-width: 860px) 92vw, 100vw", tall: true, alt: "" })}</div>` : ""}</div>
<div class="hero-title wrap"><p class="hero-now needs-js" data-greeting>&nbsp;</p><h1>${c.hero.title}</h1></div>
<div class="hero-more wrap"><p class="lede">${c.hero.text}</p>
<div class="btns">${button(url("/pujas"), c.hero.find, { kind: "main" })}${button(url("/panchangam"), c.hero.today)}</div>
<p class="small hero-note">${c.hero.note}</p></div>
${evening ? html`<button type="button" class="lamp-switch needs-js" data-lamp data-on="${c.hero.day}" data-off="${c.hero.light}">${icon("flame", 20)}<span>${c.hero.light}</span></button>` : ""}
${gadapa()}
</section>

<section class="band almanac"><div class="wrap">
<button type="button" class="bell needs-js" data-bell aria-label="${c.bell}" title="${c.bell}"><img src="/bell.webp" width="360" height="704" alt=""></button>
<div class="almanac-head"><h2>${c.almanac.title}</h2><p class="now needs-js" data-now>&nbsp;</p></div>
<div class="moon-week needs-js" data-week role="group" aria-label="${c.almanac.week}"></div>
${daySheet(ctx)}
<p class="links">${more(url("/panchangam"), c.almanac.open)}${more(url("/panchangam/calendar"), c.almanac.calendar)}</p>
</div></section>

${coming.length ? html`<section class="band next-fest"><div class="thoranam needs-js" data-thoranam></div><div class="wrap">
<div class="fest-head"><h2>${c.festival.title}</h2><p class="small quiet needs-js">${c.festival.leaves}</p></div>
<ol class="fest-cards" data-coming>${coming.map((x, i) => html`<li${attrs({ "data-date": ctx.iso(x.ymd), hidden: i > 4 })}>
${picture(festivalPhoto(ctx, x.id), { sizes: "(min-width: 1000px) 640px, 100vw" })}
<div class="fest-text"><p class="fest-left needs-js" data-left></p><h3>${w.festivals[x.id].name}</h3><p class="fest-date">${ctx.dayText(x.ymd, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p><p class="fest-line">${w.festivals[x.id].line}</p>
<p class="links">${more(ctx.festivalPage?.(x.id) ?? `${url("/panchangam")}?date=${ctx.iso(x.ymd)}`, c.festival.day)}</p></div></li>`)}</ol>
<p class="fest-all">${more(url("/festivals"), c.festival.all)}</p>
</div></section>` : ""}

<section class="band"><div class="wrap">
<div class="head"><div><h2>${c.occasions.title}</h2><p>${c.occasions.text}</p></div>
<form class="find" action="${url("/pujas")}" method="get" role="search"><label class="sr" for="find">${c.occasions.searchLabel}</label>${icon("search", 22)}<input id="find" name="q" type="search" placeholder="${c.occasions.search}" autocomplete="off"><button class="btn btn-ink btn-small">${c.occasions.go}</button></form></div>
<div class="stage" data-stage data-label="${c.occasions.choose}">${occasions.map((o) => html`<article class="stage-panel" id="occasion-${o.slug}" data-name="${o.name}">${picture(o.image, { sizes: "(min-width: 1000px) 760px, 100vw" })}
<div class="stage-text"><h3>${o.name}</h3><p>${o.card}</p><ul>${bySlug(pujas, o.pujas).slice(0, 6).map((p) => html`<li><a href="${url(`/pujas/${p.slug}`)}">${p.name}${icon("arrow", 18)}</a></li>`)}</ul><p>${more(url(`/occasions/${o.slug}`), c.occasions.open)}</p></div></article>`)}</div>
</div></section>

<section class="band"><div class="wrap">
<div class="head"><div><h2>${c.gallery.title}</h2></div>${more(url("/pujas"), c.gallery.link)}</div>
<ul class="gallery">${featured.map((p, i) => html`<li><a href="${url(`/pujas/${p.slug}`)}">${picture(p.image, { sizes: i < 2 ? "(min-width: 800px) 600px, 100vw" : "(min-width: 800px) 390px, 50vw" })}<h3>${p.name}</h3><p>${p.also || p.card}</p></a></li>`)}</ul>
</div></section>

<section class="night sky" data-sky-home><canvas class="sky-canvas needs-js" data-sky-canvas tabindex="0" role="img" aria-label="${c.sky.title}"></canvas>
<div class="wrap sky-grid"><div class="sky-gap" data-sky-gap></div><div class="sky-words"><h2>${c.sky.title}</h2><p class="lede">${c.sky.text}</p><p class="sky-now needs-js" data-sky-now aria-live="polite">&nbsp;</p></div>
<form class="birth-short" data-birth-short action="${url("/kundali")}"><h3>${c.sky.formTitle}</h3><p>${c.sky.formText}</p><div data-birth-fields></div></form>
<p class="links">${more(url("/sky-map"), c.sky.map)}</p>
</div></section>

<section class="band"><div class="wrap inside">
<figure class="inside-chart needs-js"><div data-chart-now></div><figcaption class="small quiet" data-chart-name>&nbsp;</figcaption></figure>
<div><h2>${c.inside.title}</h2>
<ul class="checks">${c.inside.items.map((x) => html`<li>${icon("check", 20)}<span>${x}</span></li>`)}</ul>
<div class="btns">${button(url("/kundali"), c.inside.make, { kind: "main" })}${button(url("/kundali/sample"), c.inside.sample)}</div></div>
</div></section>

${w ? html`<section class="band"><div class="wrap">
<div class="head"><div><h2>${c.rashifal.title}</h2><p>${c.rashifal.text}</p></div>${more(url("/rashifal"), c.rashifal.link)}</div>
<ul class="signs" data-signs>${w.rashis.map((name, i) => html`<li><a href="${url(`/rashifal/${ctx.signSlugs[i]}`)}" data-sign="${i}"><span class="sign-icon">${icon(`z${i}`, 34)}</span><b>${name}</b><span>${w.rashisEnglish[i] ?? ""}</span></a></li>`)}</ul>
<div class="sign-reading" data-reading data-open="${c.rashifal.open}" aria-live="polite" hidden></div>
</div></section>` : ""}

<section class="band tint"><div class="wrap">
<div class="story-head"><h2>${c.story.title}</h2><p>${c.story.text}</p></div>
<ol class="story">${c.story.steps.map((s) => html`<li>${picture(s.image, { sizes: "(min-width: 900px) 560px, 100vw" })}<div class="story-text"><div><p class="story-when">${s.when}</p><h3>${s.title}</h3><p>${s.text}</p></div></div></li>`)}</ol>
<p class="after">${button(url("/book"), c.story.link, { kind: "ink" })}</p>
</div></section>

<section class="band"><div class="wrap">
<div class="head"><div><h2>${c.services.title}</h2><p>${c.services.text}</p></div>${more(url("/services"), c.services.link)}</div>
<div class="six">${services.map((s, i) => html`<a class="six-item ${i ? "" : "six-first"}" href="${url(`/services/${s.slug}`)}">${picture(s.image, { sizes: i ? "120px" : "(min-width: 900px) 480px, 100vw", cls: i ? "tile-photo" : "" })}<div><h3>${s.name}</h3><p>${s.card}</p>${status(ctx, s.ready)}</div></a>`)}</div>
</div></section>

<section class="band"><div class="wrap">
<div class="head"><div><h2>${c.status.title}</h2></div></div>
<div class="ledger">${[["now", true], ["soon", false]].map(([k, ready]) => html`<div><h3>${status(ctx, ready)}</h3><ul>${c.status[k].map((x) => html`<li><a href="${url(x.href)}">${x.text}</a></li>`)}</ul></div>`)}</div>
</div></section>

${read.length ? html`<section class="band"><div class="wrap">
<div class="head"><div><h2>${c.guides.title}</h2></div>${more(url("/guides"), c.guides.link)}</div>
<div class="reads">${read.map((a, i) => html`<a class="${i ? "read" : "read read-big"}" href="${url(`/guides/${a.slug}`)}">${picture(a.image, { sizes: i ? "160px" : "(min-width: 900px) 620px, 100vw" })}<div><h3>${a.title}</h3><p>${a.card}</p><p class="small quiet">${ctx.t("common.minutes", { n: a.minutes })}</p></div></a>`)}</div>
</div></section>` : ""}

<section class="band"><div class="wrap two-doors">
<a class="door" href="${url("/for-pandits")}">${picture("for-pandits", { sizes: "(min-width: 900px) 580px, 100vw" })}<div><h2>${c.pandits.title}</h2><p>${c.pandits.text}</p><span class="more">${c.pandits.link}${icon("arrow", 18)}</span></div></a>
<a class="door" href="${url("/app")}">${picture("service-online", { sizes: "(min-width: 900px) 580px, 100vw" })}<div><h2>${c.app.title}</h2><p>${c.app.text}</p><span class="more">${c.app.link}${icon("arrow", 18)}</span></div></a>
</div></section>

<section class="band"><div class="wrap ask-grid">
<div><h2>${c.faq.title}</h2><p>${more(url("/ask"), c.faq.link)}</p></div>
${faq(c.faq.items, { open: 1 })}
</div></section>
<script type="application/json" data-home-words>${json({ now: c.hero.now, festival: c.festival, sky: c.sky, chartNow: c.inside.chartNow, chartMine: c.inside.chartMine, special: c.almanac.special })}</script>`;
}
