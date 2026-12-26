/**
 * Calendar pages that are worked out while the site is built, so that they can be
 * read, printed and found without JavaScript: the Telugu calendar of a year, each
 * of its months, one page for every main festival, and Rahu Kalam.
 * The browser adds what depends on the visitor: their town and today's date.
 */
import { attrs, fill, html, json } from "../html.mjs";
import { button, crumbs, faq, icon, more, photo } from "../parts.mjs";
import { festivalPhoto } from "./home.mjs";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** The picture on top of each month's calendar. */
const MONTH_PHOTO = [["sankranti"], ["ratha-saptami", "balcony-sunrise"], ["shivaratri"], ["ugadi"], ["avakaya", "real-jasmine"], ["first-rain", "real-lotus"], ["bonalu", "guru-purnima", "service-ask"], ["varalakshmi-vratam"], ["vinayaka-chavithi"], ["deepavali"], ["karthika"], ["drawing-muggu", "real-muggu"]];
/** A second picture for a festival page: something of the day itself, a thing used or a food. */
const SECOND_PHOTO = {
  bhogi: "drawing-muggu", "makara-sankranti": "real-muggu", "vasanta-panchami": "aksharabhyasam", "ratha-saptami": "real-river-sunrise", "maha-shivaratri": "real-rudraksha", ugadi: "mango-leaves", "sri-rama-navami": "prasadam",
  "akshaya-tritiya": "real-lotus", "hanuman-jayanti": "real-betel-coconut", "tholi-ekadashi": "temple-walk", "guru-purnima": "veda-aseervachanam", "naga-panchami": "real-jasmine", "varalakshmi-vratam": "real-bangles",
  "raksha-bandhan": "real-prasadam", "krishna-ashtami": "japa-outside", "vinayaka-chavithi": "real-ganesha-clay", "mahalaya-amavasya": "swayampakam", bathukamma: "flower-market", navaratri: "real-spices", "durga-ashtami": "chandi-homam",
  maharnavami: "vahana-puja", "vijaya-dashami": "dasara", "atla-taddi": "real-moon", "dhana-trayodashi": "evening-lakshmi-puja", "naraka-chaturdashi": "real-diyas", deepavali: "festival-door", "nagula-chavithi": "real-puja-plate",
  "karthika-purnima": "real-steps-lamps",
};
const MOON_DAYS = /^(purnima|amavasya)$/, FAST = /ekadashi|pradosham|masa-shivaratri|sankashta|purnima|amavasya/;

/** Named first in the description of a month. */
const BIG = ["ugadi", "deepavali", "makara-sankranti", "vijaya-dashami", "vinayaka-chavithi", "maha-shivaratri", "varalakshmi-vratam", "sri-rama-navami", "krishna-ashtami", "bathukamma", "raksha-bandhan", "holi", "karthika-purnima", "tholi-ekadashi", "akshaya-tritiya", "ratha-saptami"];


export default function calendarPages(ctx) {
  const { url, t, astro, iso, dayText, config } = ctx;
  const c = ctx.content.calendar, w = ctx.content.panchang;
  if (!c || !astro) return [];
  const home = config.defaultPlace, pan = [t("nav.panchangam"), "/panchangam"];
  const nameOf = (id) => w.festivals[id]?.name ?? id;
  const festivalPages = ctx.content["festival-pages"] ?? [], pageOf = new Map(festivalPages.map((f) => [f.id, `/festivals/${f.slug}`]));
  ctx.festivalPage = (id) => pageOf.get(id);
  const main = (list) => list.filter((x) => ctx.festivalGroup(x.id) === "main");
  const shortDay = (ymd) => dayText(ymd, { weekday: "long", day: "numeric", month: "long" });
  const joined = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} ${c.wall.and} ${list.at(-1)}`);
  const lunarName = (m) => (m.adhika ? `${w.adhika} ${w.months[m.index]}` : w.months[m.index]);
  const out = [], monthPhoto = MONTH_PHOTO.map((list) => list.find((x) => ctx.photosOf(x).length) ?? "puja-plate");

  /* ---------- the Telugu calendar ---------- */

  const moonDot = (ids) => (ids.includes("purnima") ? html`<i class="moon-dot is-full" title="${nameOf("purnima")}"></i>` : ids.includes("amavasya") ? html`<i class="moon-dot is-new" title="${nameOf("amavasya")}"></i>` : "");
  const until = (end, ymd) => fill(c.wall.until, { time: ctx.clockOn(end, ymd) });

  for (const year of config.calendarYears) {
    const months = MONTHS.map((slug, i) => ({ slug, month: i + 1, name: dayText({ year, month: i + 1, day: 1 }, { month: "long" }), days: astro.monthDays({ year, month: i + 1 }, home) }));
    const yearCrumb = [fill(c.wall.yearName, { year }), `/telugu-calendar/${year}`];
    const isRed = (d) => d.weekday === 0 || d.observances.some((id) => ctx.festivalGroup(id) === "main");
    const mini = (m, href) => html`<div class="mini-grid num" aria-hidden="true">${w.weekdays.map((d) => html`<b>${d[0]}</b>`)}${Array.from({ length: m.days[0].weekday }, () => html`<i></i>`)}${m.days.map((d) => html`<a${attrs({ href: `${href}#d${d.ymd.day}`, tabindex: "-1", class: [isRed(d) ? "red" : "", d.observances.includes("purnima") ? "is-full" : "", d.observances.includes("amavasya") ? "is-new" : ""].filter(Boolean).join(" ") || false })}>${d.ymd.day}</a>`)}</div>`;

    /* one page for the year */
    const ugadi = ctx.festivalYears[year]?.find((x) => x.id === "ugadi")?.ymd, first = astro.panchangam({ year, month: 1, day: 1 }, home), last = astro.panchangam({ year, month: 12, day: 31 }, home);
    const all = main(months.flatMap((m) => m.days.flatMap((d) => d.observances.map((id) => ({ id, ymd: d.ymd })))));
    out.push({
      path: `/telugu-calendar/${year}`, kind: "year", title: fill(c.wall.yearTitle, { year }), description: fill(c.wall.yearDescription, { year }), under: "/panchangam", image: "real-muggu", crumbs: [pan, yearCrumb], items: months.map((m) => [`${m.name} ${year}`, `/telugu-calendar/${year}/${m.slug}`]),
      body: html`<section class="wrap tool-head">${crumbs(ctx, [pan, yearCrumb])}<div class="tool-title"><div><h1>${fill(c.wall.yearName, { year })}</h1><p class="lede">${c.wall.yearLede}</p>
<p class="quiet">${fill(c.wall.yearSamvatsaram, { ugadi: dayText(ugadi, { day: "numeric", month: "long" }), before: dayText(astro.addDays(ugadi, -1), { day: "numeric", month: "long" }), old: w.samvatsaras[first.samvatsara], new: w.samvatsaras[last.samvatsara] })}</p></div>
<button type="button" class="btn btn-line btn-small needs-js no-phone" data-print>${c.wall.print}</button></div></section>
<div class="wrap mb-s"><ul class="year-key" aria-hidden="true"><li><i></i>${c.wall.keyFull}</li><li class="is-new"><i></i>${c.wall.keyNew}</li><li><b class="num">7</b>${c.wall.keyRed}</li></ul></div>
<section class="wrap minis">${months.map((m) => html`<section class="mini-month"><h2><a href="${url(`/telugu-calendar/${year}/${m.slug}`)}">${m.name}</a></h2>${mini(m, url(`/telugu-calendar/${year}/${m.slug}`))}
<ul>${main(m.days.flatMap((d) => d.observances.map((id) => ({ id, ymd: d.ymd })))).map((x) => html`<li><b class="num">${x.ymd.day}</b> ${nameOf(x.id)}</li>`)}</ul></section>`)}</section>
<section class="band"><div class="wrap"><h2 class="mb">${fill(c.wall.yearList, { year })}</h2><div class="scroll"><table class="year-table"><tbody>${all.map((x) => html`<tr><th scope="row">${pageOf.has(x.id) ? html`<a href="${url(pageOf.get(x.id))}">${nameOf(x.id)}</a>` : nameOf(x.id)}</th><td class="num">${dayText(x.ymd, { day: "numeric", month: "long" })}</td><td>${dayText(x.ymd, { weekday: "long" })}</td></tr>`)}</tbody></table></div>
<p class="mt links">${more(url("/festivals"), c.festival.all)}${more(url("/panchangam/calendar"), c.wall.town)}</p></div></section>`,
    });

    /* one page for each month */
    months.forEach((m, i) => {
      const { days } = m, vars = { month: m.name, year, place: home.name }, path = `/telugu-calendar/${year}/${m.slug}`;
      const listed = days.flatMap((d) => d.observances.map((id) => ({ id, ymd: d.ymd }))), feasts = main(listed), fasts = listed.filter((x) => FAST.test(x.id) && ctx.festivalGroup(x.id) !== "main");
      const lead = days[0].weekday, tail = (7 - ((lead + days.length) % 7)) % 7;
      /* the Telugu months that touch this month, with the day on which each one begins */
      const lunar = days.filter((d, k) => k === 0 || lunarName(d.month) !== lunarName(days[k - 1].month)).map((d) => ({ name: lunarName(d.month), index: d.month.index, from: d.ymd }));
      const lunarText = lunar.map((x, k) => (k === 0 ? (lunar.length > 1 ? fill(c.wall.lunarUntil, { month: x.name, day: dayText(astro.addDays(lunar[1].from, -1), { day: "numeric", month: "long" }) }) : x.name) : fill(c.wall.lunarFrom, { month: x.name, day: dayText(x.from, { day: "numeric", month: "long" }) }))).join(", ");
      const sam = w.samvatsaras[astro.panchangam({ year, month: i + 1, day: 1 }, home).samvatsara], samEnd = w.samvatsaras[astro.panchangam(days.at(-1).ymd, home).samvatsara];
      const te = ctx.other("te").panchang, teMonths = te ? lunar.map((x) => te.months[x.index]).join(" – ") : "";
      const on = (list, id = "") => joined(list.map((x) => shortDay(x.ymd) + (id ? ` (${nameOf(x.id)})` : "")));
      const ekadashi = fasts.filter((x) => /ekadashi/.test(x.id)), full = fasts.filter((x) => x.id === "purnima"), dark = fasts.filter((x) => x.id === "amavasya");
      const questions = [
        { q: fill(c.wall.qFeasts, vars), a: feasts.length ? fill(c.wall.aFeasts, { list: joined(feasts.map((x) => fill(c.wall.feastIn, { name: nameOf(x.id), day: shortDay(x.ymd) }))) }) : fill(c.wall.aNoFeasts, vars) },
        ekadashi.length && { q: fill(c.wall.qEkadashi, vars), a: fill(c.wall.aEkadashi, { list: on(ekadashi, true) }) },
        full.length && dark.length && { q: fill(c.wall.qMoon, vars), a: fill(c.wall.aMoon, { full: on(full), new: on(dark) }) },
        { q: fill(c.wall.qLunar, vars), a: fill(c.wall.aLunar, { list: lunarText }) },
      ].filter(Boolean);
      const rank = (x) => (BIG.indexOf(x.id) + 99) % 99, bigFeasts = feasts.toSorted((a, b) => rank(a) - rank(b)).slice(0, 2).sort((a, b) => a.ymd.day - b.ymd.day);
      const suns = [1, 8, 15, 22, days.length].map((d) => ({ ymd: { year, month: i + 1, day: d }, p: astro.sunTimes({ year, month: i + 1, day: d }, home) }));
      const week = w.weekdays.map((name, wd) => { const d = days.find((x) => x.ymd.day >= 12 && x.weekday === wd).ymd; return { name, p: astro.panchangam(d, home) }; });
      const span = (x) => `${ctx.clock(x.start)} – ${ctx.clock(x.end)}`;
      const near = [months[i - 1] && [c.wall.before, months[i - 1]], months[i + 1] && [c.wall.after, months[i + 1]]];
      out.push({
        path, kind: "wall", under: "/panchangam", image: monthPhoto[i], crumbs: [pan, yearCrumb, [m.name, path]], questions, scripts: ["pages/wall.js"],
        title: fill(c.wall.monthTitle, vars),
        description: fill(c.wall.monthDescription, { ...vars, feasts: feasts.length ? `${joined(bigFeasts.map((x) => fill(c.wall.feastIn, { name: nameOf(x.id), day: dayText(x.ymd, { day: "numeric" }) })))}.` : "" }).replace(/ +/g, " "),
        body: html`<section class="wrap tool-head no-print">${crumbs(ctx, [pan, yearCrumb, [m.name]])}<div class="tool-title"><div><h1>${fill(c.wall.monthName, vars)}</h1><p class="lede">${fill(c.wall.lunar, { list: lunarText, year: sam === samEnd ? sam : `${sam} – ${samEnd}` })}</p></div>
<div class="btns"><button type="button" class="btn btn-line btn-small needs-js no-phone" data-print>${c.wall.print}</button><a class="btn btn-line btn-small" href="${url("/panchangam/calendar")}?month=${year}-${String(i + 1).padStart(2, "0")}" rel="nofollow">${c.wall.town}</a></div></div></section>
<section class="wrap wall-wrap"><div class="wall" data-wall="${year}-${String(i + 1).padStart(2, "0")}">
<span class="wall-nail" aria-hidden="true"></span>
<div class="wall-top">${photo(ctx, monthPhoto[i], { sizes: "(min-width: 1200px) 700px, (min-width: 760px) 58vw, 100vw", eager: true, alt: "" })}<div class="wall-panel"><p class="wall-name">${m.name} <span class="num">${year}</span></p><p class="wall-te" lang="te">${new Intl.DateTimeFormat("te-IN", { month: "long", timeZone: "UTC" }).format(Date.UTC(year, i, 1))}${teMonths ? html`<span>${teMonths}</span>` : ""}</p>${feasts.length ? html`<ul class="wall-feasts">${feasts.map((x) => html`<li><b class="num">${x.ymd.day}</b> ${nameOf(x.id)}</li>`)}</ul>` : ""}</div></div>
<div class="wall-mini">${mini(m, "")}<ul class="year-key" aria-hidden="true"><li><i></i>${c.wall.keyFull}</li><li class="is-new"><i></i>${c.wall.keyNew}</li><li><b class="num">7</b>${c.wall.keyRed}</li></ul></div>
<div class="month-grid">${w.weekdays.map((d) => html`<div class="week">${d}</div>`)}${Array.from({ length: lead }, () => html`<div class="blank"></div>`)}${days.map((d) => html`<a${attrs({ href: `${url("/panchangam")}?date=${iso(d.ymd)}`, rel: "nofollow", id: `d${d.ymd.day}`, class: isRed(d) ? "red" : false })}><span class="n num">${d.ymd.day}${moonDot(d.observances)}</span><span class="wd">${w.weekdays[d.weekday]}</span><span>${ctx.tithiName(d.tithi)} <small class="num">${until(d.tithi.end, d.ymd)}</small></span><span>${w.nakshatras[d.nakshatra.index]} <small class="num">${until(d.nakshatra.end, d.ymd)}</small></span>${d.observances.filter((id) => !MOON_DAYS.test(id) && ctx.festivalGroup(id) !== "sankranti").map((id) => html`<span class="${ctx.festivalGroup(id) === "main" ? "feast" : "fast"}">${nameOf(id)}</span>`)}</a>`)}${Array.from({ length: tail }, () => html`<div class="blank"></div>`)}</div>
</div><p class="small quiet wall-note">${fill(c.wall.note, vars)} <span class="no-print">${c.wall.tapDay}</span></p>
<nav class="wall-turn no-print">${near.filter(Boolean).map(([label, x]) => html`<a href="${url(`/telugu-calendar/${year}/${x.slug}`)}"><span>${label}</span><b>${x.name}</b></a>`)}</nav></section>
${feasts.length ? html`<section class="band"><div class="wrap"><h2 class="mb">${fill(c.wall.feasts, vars)}</h2><ul class="month-feasts">${feasts.map((x) => html`<li>${photo(ctx, festivalPhoto(ctx, x.id), { sizes: "(min-width: 700px) 220px, 34vw", alt: "" })}<div><p class="fest-when num">${shortDay(x.ymd)}</p><h3>${nameOf(x.id)}</h3><p>${w.festivals[x.id].line}</p>${pageOf.has(x.id) ? html`<p>${more(url(pageOf.get(x.id)), c.wall.festivalPage)}</p>` : ""}</div></li>`)}</ul></div></section>` : ""}
<section class="band"><div class="wrap month-more"><div><h2>${c.wall.fasts}</h2><p class="small quiet">${c.wall.fastsText}</p><table><tbody>${fasts.map((x) => html`<tr><th scope="row">${nameOf(x.id)}</th><td class="num">${dayText(x.ymd, { weekday: "short", day: "numeric", month: "short" })}</td></tr>`)}</tbody></table></div>
<div><h2>${fill(c.wall.rahu, vars)}</h2><p class="small quiet">${fill(c.wall.rahuText, vars)}</p><table><tbody>${week.map((x) => html`<tr><th scope="row">${x.name}</th><td class="num">${span(x.p.rahuKalam)}</td></tr>`)}</tbody></table>
<h2 class="mt">${c.wall.suns}</h2><p class="small quiet">${fill(c.wall.sunsText, vars)}</p><table><thead><tr><th scope="col">${c.wall.day}</th><th scope="col">${c.festival.sunrise}</th><th scope="col">${c.festival.sunset}</th></tr></thead><tbody>${suns.map((x) => html`<tr><th scope="row" class="num">${dayText(x.ymd, { day: "numeric", month: "short" })}</th><td class="num">${ctx.clock(x.p.sunrise)}</td><td class="num">${ctx.clock(x.p.sunset)}</td></tr>`)}</tbody></table></div></div></section>
<section class="band tint no-print"><div class="wrap ask-grid"><div><h2>${fill(c.wall.questions, vars)}</h2></div>${faq(questions, { open: 1 })}</div></section>
<section class="band no-print"><div class="wrap"><h2 class="mb">${fill(c.wall.all, vars)}</h2><ul class="month-strip">${months.map((x) => html`<li><a${attrs({ href: url(`/telugu-calendar/${year}/${x.slug}`), "aria-current": x === m ? "page" : false })}>${x.name}</a></li>`)}</ul></div></section>`,
      });
    });
  }

  /* ---------- a page for every main festival ---------- */

  const f = c.festival, built = iso(ctx.today), fest = [f.crumb, "/festivals"];
  const pujas = new Map((ctx.content.pujas ?? []).map((p) => [p.slug, p])), articles = new Map((ctx.content.articles ?? []).map((a) => [a.slug, a]));
  const datesOf = (id) => Object.values(ctx.festivalYears).flat().filter((x) => x.id === id).map((x) => x.ymd);
  const nextOf = (id) => { const list = datesOf(id); return list.find((d) => iso(d) >= built) ?? list.at(-1); };
  ctx.festivalLabel = (id, key) => f.own[id]?.[key] ?? f.labels[key];
  /** Rows of the table of hours: [label, text, strong]. The browser makes the same rows for another town (scripts/pages/festival.js). */
  const hours = (id, ymd) => {
    const x = astro.festivalTimes(id, ymd, home), when = (d) => ctx.clockOn(d, ymd);
    if (!x) return [];
    const tithi = x.tithi && ctx.tithiName(astro.tithiParts(x.tithi.index));
    return [
      ...x.times.map((p) => [ctx.festivalLabel(id, p.key), p.end ? `${when(p.start)} – ${when(p.end)}` : when(p.start), true]),
      ...(tithi ? [[fill(f.begins, { tithi }), when(x.tithi.start)], [fill(f.ends, { tithi }), when(x.tithi.end)]] : []),
      [f.sunrise, when(x.sunrise)], [f.sunset, when(x.sunset)],
    ];
  };
  const inOrder = festivalPages.map((x) => ({ ...x, next: nextOf(x.id) })).filter((x) => x.next).sort((a, b) => (iso(a.next) < iso(b.next) ? -1 : 1));
  inOrder.forEach((x, i) => {
    const path = `/festivals/${x.slug}`, ymd = x.next, vars = { year: ymd.year, date: dayText(ymd, { weekday: "long", day: "numeric", month: "long" }).replace(/^(\w+) /, "$1, ") };
    const trail = [pan, fest, [x.name, path]], guide = pujas.get(x.puja), article = articles.get(x.article), subject = festivalPhoto(ctx, x.id), second = ctx.photosOf(SECOND_PHOTO[x.id] ?? "").length ? SECOND_PHOTO[x.id] : null;
    const near = [[f.before, inOrder.at(i - 1)], [f.after, inOrder[(i + 1) % inOrder.length]]];
    const dates = datesOf(x.id);
    out.push({
      path, kind: "festival", under: "/panchangam", title: fill(x.title, vars), description: fill(x.description, vars), image: subject, crumbs: trail, questions: x.faq, fresh: true, type: "article", scripts: ["pages/festival.js"],
      body: html`<div data-festival="${x.id}" data-date="${iso(ymd)}" data-name="${x.name}"><section class="fest-top"><div class="wrap">
<div class="fest-photo">${photo(ctx, subject, { sizes: "(min-width: 1000px) 720px, 100vw", eager: true })}</div>
<div class="fest-sheet" data-sheet><span class="wall-nail" aria-hidden="true"></span><p class="fest-month" data-month-name>${dayText(ymd, { month: "long", year: "numeric" })}</p><p class="fest-number num" data-day-number>${ymd.day}</p><p class="fest-weekday" data-weekday>${dayText(ymd, { weekday: "long" })}</p><p class="fest-togo needs-js" data-togo>&nbsp;</p></div>
<div class="fest-words">${crumbs(ctx, [pan, fest, [x.name]])}<h1>${x.name}</h1>${x.also ? html`<p class="puja-also">${x.also}</p>` : ""}<p class="lede">${x.intro}</p>
<div class="btns needs-js"><button type="button" class="btn btn-ink" data-save>${icon("calendar")}<span>${f.save}</span></button><button type="button" class="btn btn-line" data-share>${f.share}</button></div></div>
</div></section>
<section class="band tint"><div class="wrap fest-times"><div><h2 data-times-title>${fill(f.times, { place: home.name })}</h2><p class="small" data-times-note data-text="${f.timesNote}">${fill(f.timesNote, { place: home.name })}</p><button type="button" class="text-button needs-js" data-place>${f.change}</button></div>
<dl class="day-list num" data-hours>${hours(x.id, ymd).map(([label, text, strong]) => html`<div${attrs({ class: strong ? "is-main" : false })}><dt>${label}</dt><dd>${text}</dd></div>`)}</dl></div></section>
<section class="band"><div class="wrap fest-why"><div><h2>${f.meaning}</h2>${x.meaning.map((p) => html`<p>${p}</p>`)}</div><aside><div><h2>${f.when}</h2><p>${x.when}</p></div>${second ? photo(ctx, second, { sizes: "(min-width: 1000px) 480px, 100vw" }) : ""}</aside></div></section>
<section class="band fest-day-band"><div class="wrap"><h2 class="mb">${f.home}</h2><ol class="fest-steps">${x.day.map((s) => html`<li><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol></div></section>
<section class="band"><div class="wrap fest-lists"><div><h2>${f.ready}</h2><ul class="tick-list">${x.ready.map((r) => html`<li><label><input type="checkbox"><span>${r}</span></label></li>`)}</ul></div>
<div>${x.food.length ? html`<h2>${f.food}</h2><dl class="fest-food">${x.food.map((d) => html`<div><dt>${d.name}</dt><dd>${d.text}</dd></div>`)}</dl>` : ""}<div class="note fest-flat"><h2>${f.flat}</h2><p>${x.flat}</p></div></div></div></section>
${guide || article ? html`<section class="band"><div class="wrap fest-guides">${guide ? html`<a href="${url(`/pujas/${guide.slug}`)}">${photo(ctx, guide.slug, { sizes: "(min-width: 900px) 580px, 100vw", alt: "" })}<span><b>${guide.name}</b><span>${f.guideText}</span></span></a>` : ""}${article ? html`<a href="${url(`/guides/${article.slug}`)}">${photo(ctx, article.image, { sizes: "(min-width: 900px) 580px, 100vw", alt: "" })}<span><b>${article.title}</b><span>${article.card ?? article.description}</span></span></a>` : ""}</div></section>` : ""}
<section class="band tint"><div class="wrap ask-grid"><div><h2>${f.questions}</h2></div>${faq(x.faq, { open: 1 })}</div></section>
<section class="band"><div class="wrap fest-end"><div><h2>${fill(f.years, { name: x.name })}</h2><table><tbody data-years>${dates.map((d) => html`<tr${attrs({ "data-date": iso(d) })}><th scope="row" class="num">${d.year}</th><td class="num">${dayText(d, { day: "numeric", month: "long" })}</td><td>${dayText(d, { weekday: "long" })}</td></tr>`)}</tbody></table><p>${more(url("/festivals"), f.all)}</p></div>
<nav class="fest-near">${near.map(([label, y]) => html`<a href="${url(`/festivals/${y.slug}`)}">${photo(ctx, festivalPhoto(ctx, y.id), { sizes: "200px", alt: "" })}<span>${label}</span><b>${y.name}</b><small class="num">${dayText(y.next, { day: "numeric", month: "long" })}</small></a>`)}</nav></div></section></div>
<script type="application/json" data-festival-words>${json({ days: f.days, tomorrow: f.tomorrow, today: f.today, over: f.over, shared: f.shared, times: f.times, begins: f.begins, ends: f.ends, sunrise: f.sunrise, sunset: f.sunset, labels: { ...f.labels, ...f.own[x.id] }, line: x.card })}</script>`,
    });
  });

  /* ---------- Rahu Kalam ---------- */

  const r = c.rahu, rahuTrail = [pan, [r.title, "/panchangam/rahu-kalam"]];
  const weekFrom = astro.addDays(ctx.today, -astro.weekdayOf(ctx.today)), table = w.weekdays.map((name, i) => ({ name, p: astro.panchangam(astro.addDays(weekFrom, i), home) }));
  const range = (x) => `${ctx.clock(x.start)}\u00a0– ${ctx.clock(x.end)}`;
  out.push({
    path: "/panchangam/rahu-kalam", kind: "rahu", title: r.head, description: r.description, image: "real-city-morning", crumbs: rahuTrail, questions: r.faq, fresh: true, tool: true, scripts: ["pages/rahu.js"],
    body: html`<div data-rahu><section class="wrap rahu-top"><div>${crumbs(ctx, [pan, [r.title]])}<h1>${r.title}</h1><p class="lede">${r.lede}</p><p class="rahu-time num needs-js" data-rahu-time>&nbsp;</p><p class="now needs-js" data-rahu-now>&nbsp;</p><button type="button" class="place-button needs-js" data-place>${icon("pin", 18)}<span data-place-name>${home.name}</span><span class="u">${r.change}</span></button></div>
<div class="rahu-dial needs-js" data-dial></div></section>
<section class="band"><div class="wrap"><h2>${r.tableTitle}</h2><p class="quiet mb" data-table-note data-text="${r.tableText}">${fill(r.tableText, { place: home.name })}</p><div class="scroll"><table class="rahu-table"><thead><tr><th scope="col"><span class="full-name">${r.weekday}</span><span class="short-name">${r.day}</span></th><th scope="col">${r.rahu}</th><th scope="col">${r.yama}</th><th scope="col">${r.gulika}</th></tr></thead><tbody data-rows>${table.map(({ name, p }, i) => html`<tr><th scope="row"><span class="full-name">${name}</span><span class="short-name">${dayText(astro.addDays(weekFrom, i), { weekday: "short" })}</span></th><td class="num">${range(p.rahuKalam)}</td><td class="num">${range(p.yamagandam)}</td><td class="num">${range(p.gulika)}</td></tr>`)}</tbody></table></div></div></section>
<section class="band tint"><div class="wrap ask-grid"><div><h2>${r.howTitle}</h2>${photo(ctx, "real-city-morning", { sizes: "(min-width: 900px) 420px, 100vw", cls: "side-photo" })}</div><div class="prose">${r.howText.map((p) => html`<p>${p}</p>`)}</div></div></section>
<section class="band"><div class="wrap ask-grid"><div><h2>${f.questions}</h2></div>${faq(r.faq, { open: 1 })}</div></section>
<script type="application/json" data-rahu-words>${json({ now: r.now, later: r.later, over: r.over, rahu: r.rahu, yama: r.yama, gulika: r.gulika })}</script></div>`,
  });
  return out;
}
