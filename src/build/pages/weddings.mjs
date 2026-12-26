/** Wedding dates of a year: the first-choice days of the muhurtham finder, worked out while the site is built and set like wedding cards. */
import { attrs, fill, html } from "../html.mjs";
import { button, crumbs, faq, icon, more, photo } from "../parts.mjs";
import { firstChoiceDays, localDay as dayAt } from "../good-days.mjs";

const MINUTE = 60e3;

export default function weddingPages(ctx) {
  const { url, t, astro, iso, dayText, config } = ctx, c = ctx.content.weddings, w = ctx.content.panchang;
  if (!c || !astro) return [];
  const home = config.defaultPlace, localDay = (ms) => dayAt(astro, ms, home);

  /** The good hours of a year with the star and the tithi in words, and the months that have only second-choice days. */
  const weddingDays = (year) => {
    const { days, others } = firstChoiceDays(astro, "marriage", year, home);
    return { others, days: days.map((d) => {
      const seen = (kind, arc) => [...new Set(d.spans.flatMap((x) => [x.start + MINUTE, x.end - MINUTE]).map((ms) => Math.floor(astro.angleAt(astro.ANGLE[kind], ms) / arc)))];
      return { ...d, stars: seen("moon", 360 / 27).map((i) => w.nakshatras[i]), tithis: seen("tithi", 12).map(astro.tithiParts).map((x, i, all) => `${x.paksha === all[i - 1]?.paksha ? "" : `${w.pakshas[x.paksha].split(" ")[0]} `}${ctx.tithiName(x)}`), moon: astro.panchangam(d.ymd, home) };
    }) };
  };
  /** "3:05 am – 6:44 am, Thu": the weekday stands once, after the last hour that is on another date. */
  const hours = ({ start, end }, ymd) => `${iso(localDay(start)) === iso(localDay(end)) ? ctx.clock(new Date(start)) : ctx.clockOn(new Date(start), ymd)}\u00a0– ${ctx.clockOn(new Date(end), ymd)}`;

  /** The Telugu months that touch the year, with their dates. */
  const lunarMonths = (year) => {
    const list = [];
    for (let m = 1; m <= 12; m++) for (const d of astro.monthDays({ year, month: m }, home)) {
      const last = list.at(-1);
      if (last && last.index === d.month.index && last.adhika === d.month.adhika) last.to = d.ymd; else list.push({ index: d.month.index, adhika: d.month.adhika, from: d.ymd, to: d.ymd });
    }
    return list;
  };

  return config.calendarYears.map((year) => {
    const { days, others } = weddingDays(year), path = `/muhurtham/marriage-${year}`, vars = { year, place: home.name, n: days.length, list: days.map((d) => dayText(d.ymd, { day: "numeric", month: "long" })).join(", ") };
    const trail = [[t("nav.panchangam"), "/panchangam"], [t("nav.muhurtham"), "/muhurtham"], [fill(c.crumb, vars), path]], questions = c.faq.map(({ q, a }) => ({ q: fill(q, vars), a: fill(a, vars) }));
    const months = Array.from({ length: 12 }, (_, i) => ({ i, name: dayText({ year, month: i + 1, day: 1 }, { month: "long" }), days: days.filter((d) => d.ymd.month === i + 1) }));
    const [first, second] = astro.monthsFor("marriage"), use = (m) => (m.adhika ? "none" : first.includes(m.index) ? "first" : second.includes(m.index) ? "second" : "none"), short = (ymd) => dayText(ymd, { day: "numeric", month: "short" });
    const card = (d) => html`<li class="wedding-card"><p class="wedding-day"><b class="num">${d.ymd.day}</b><span>${d.night ? fill(c.night, { day: dayText(d.ymd, { weekday: "long" }) }) : dayText(d.ymd, { weekday: "long" })}<span>${dayText(d.ymd, { month: "long", year: "numeric" })}</span></span></p>
<p class="wedding-star">${d.stars.join(", ")}<span>${w.months[d.moon.month.index]}, ${d.tithis.join(", ")}</span></p>
<ul class="num">${d.spans.map((x) => html`<li>${hours(x, d.ymd)}</li>`)}</ul>
<p class="no-print">${more(`${url("/panchangam")}?date=${iso(d.ymd)}`, c.seeDay)}</p></li>`;
    return {
      path, kind: "weddings", under: "/panchangam", type: "article", image: "real-wedding-hands", title: fill(c.title, vars), description: fill(c.description, vars), crumbs: trail, questions, fresh: true,
      body: html`<section class="wrap wedding-top"><div class="wedding-front"><p class="wedding-words" lang="te"><span>శ్రీరస్తు</span><span>శుభమస్తు</span><span>అవిఘ్నమస్తు</span></p><h1>${fill(c.h1, vars)}</h1><p class="lede">${fill(c.lede, vars)}</p><p class="wedding-count">${fill(c.count, vars)}</p>
<div class="btns">${button(`${url("/muhurtham")}?for=marriage`, c.find, { kind: "main" })}<button type="button" class="btn btn-line needs-js no-phone" data-print>${icon("print")}<span>${c.print}</span></button></div></div>${photo(ctx, "real-wedding-hands", { sizes: "(min-width: 900px) 520px, 100vw", eager: true })}</section>
<section class="wrap">${crumbs(ctx, trail.map(([name, to], i) => (i === trail.length - 1 ? [name] : [name, to])))}
<h2 class="sr">${fill(c.strip, vars)}</h2><ol class="wedding-strip no-print">${months.map((m) => html`<li>${m.days.length ? html`<a href="#m${m.i + 1}"><b>${m.name.slice(0, 3)}</b><span>${m.days.length === 1 ? c.day : fill(c.days, { n: m.days.length })}</span></a>` : others.has(m.i + 1) ? html`<a class="is-second" rel="nofollow" href="${url("/muhurtham")}?for=marriage&from=${year}-${String(m.i + 1).padStart(2, "0")}-01&to=${iso(astro.addDays({ year: m.i === 11 ? year + 1 : year, month: ((m.i + 1) % 12) + 1, day: 1 }, -1))}"><b>${m.name.slice(0, 3)}</b><span>${c.months.second}</span></a>` : html`<span class="is-none"><b>${m.name.slice(0, 3)}</b><span>${c.noDays}</span></span>`}</li>`)}</ol></section>
${months.filter((m) => m.days.length).map((m) => html`<section class="wrap wedding-month" id="m${m.i + 1}"><h2>${m.name}<span>${[...new Set(m.days.map((d) => w.months[d.moon.month.index]))].join(", ")}</span></h2><ul class="wedding-cards">${m.days.map(card)}</ul></section>`)}
<p class="wrap small quiet wedding-note">${c.nightNote}</p>
<section class="band tint"><div class="wrap ask-grid"><div><h2>${c.more.title}</h2></div><div class="prose">${c.more.text.map((p) => html`<p>${p}</p>`)}<p>${more(`${url("/muhurtham")}?for=marriage`, c.more.link)}</p></div></div></section>
<section class="band"><div class="wrap wedding-two"><div><h2>${c.months.title}</h2><table><thead><tr><th scope="col">${c.months.month}</th><th scope="col">${fill(c.months.dates, vars)}</th><th scope="col">${c.months.use}</th></tr></thead><tbody>${lunarMonths(year).map((m, i, all) => html`<tr><th scope="row">${m.adhika ? `${w.adhika} ` : ""}${w.months[m.index]}</th><td class="num">${i === 0 ? fill(c.months.until, { day: short(m.to) }) : i === all.length - 1 ? fill(c.months.from, { day: short(m.from) }) : `${short(m.from)}\u00a0– ${short(m.to)}`}</td><td><span class="use is-${use(m)}">${c.months[use(m)]}</span></td></tr>`)}</tbody></table><p class="small quiet">${c.months.note}</p></div>
<div><h2>${c.next.title}</h2><ol class="steps">${c.next.steps.map((s) => html`<li><h3>${s.title}</h3><p>${s.text}</p></li>`)}</ol></div></div></section>
<section class="band no-print"><div class="wrap ask-grid"><div><h2>${c.questions}</h2></div>${faq(questions, { open: 1 })}</div></section>
<section class="band no-print"><div class="wrap"><h2 class="mb">${c.linksTitle}</h2><ul class="month-strip">${c.links.map(([name, to]) => html`<li><a${attrs({ href: url(to) })}>${name}</a></li>`)}</ul></div></section>`,
    };
  });
}
