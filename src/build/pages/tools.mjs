/** Pages of the calculators. The page frame is written here; scripts/pages/*.js fills in the numbers. */
import { attrs, html, json } from "../html.mjs";
import { button, crumbs, faq, gadapa, icon, more, photo } from "../parts.mjs";
import { daySheet } from "./home.mjs";

export default function toolPages(ctx) {
  const { url, t } = ctx;
  const c = ctx.content.tools, w = ctx.content.panchang, k = ctx.content.kundali;
  const pan = [t("nav.panchangam"), "/panchangam"], kun = [t("nav.kundali"), "/kundali"];
  const how = (list, title = c.panchangam.learnTitle, subject) => html`<section class="band"><div class="wrap ask-grid"><div><h2>${title}</h2>${subject && ctx.photosOf(subject).length ? photo(ctx, subject, { sizes: "(min-width: 900px) 420px, 100vw", cls: "side-photo" }) : ""}</div>${faq(list, { open: 1 })}</div></section>`;
  const without = html`<noscript><p class="note">${ctx.content.home.almanac.off}</p></noscript>`;
  const page = (path, x, trail, body, extra = {}) => ({
    path, title: x.pageTitle ?? x.title, description: x.description, crumbs: trail, body,
    tool: true, questions: x.how ?? x.learn, ...extra,
  });
  const askTitle = ctx.content.services.text.faq;
  const out = [];

  /* ---------- Panchangam ---------- */
  const p = c.panchangam;
  const panLinks = [["nav.month", "/panchangam/calendar", "calendar"], ["nav.festivals", "/festivals", "flower"], ["nav.muhurtham", "/muhurtham", "clock"], ["nav.reminders", "/reminders", "bell"], ["nav.daily", "/today", "book"]];
  out.push(page("/panchangam", p, [pan], html`<section class="wrap tool-head">${crumbs(ctx, [pan])}<div class="tool-title"><div><h1>${p.title}</h1><p class="lede">${p.lede}</p></div>
<div class="day-pick needs-js"><button type="button" class="icon-button" data-step="-1" aria-label="${p.before}">${icon("left")}</button><label class="sr" for="day">${p.day}</label><input class="input" id="day" type="date" min="1700-01-01" max="2299-12-31" data-day-input><button type="button" class="icon-button" data-step="1" aria-label="${p.after}">${icon("right")}</button><button type="button" class="btn btn-line btn-small" data-today hidden>${p.today}</button></div></div></section>
<section class="wrap" data-panchangam><p class="now needs-js" data-now hidden></p>${daySheet(ctx)}<div data-special></div>
<div class="day-more" data-more></div></section>
<section class="band tint"><div class="wrap"><h2 class="mb">${p.linksTitle}</h2><ul class="ways">${panLinks.map(([key, href, ic]) => html`<li><a href="${url(href)}">${icon(ic, 26)}<span>${t(key)}</span></a></li>`)}</ul></div></section>
${how(p.learn)}`, { kind: "panchangam", image: "river-sunrise", scripts: ["pages/panchangam.js"] }));

  const cal = c.calendar;
  out.push(page("/panchangam/calendar", cal, [pan, [t("nav.month"), "/panchangam/calendar"]], html`<section class="wrap tool-head">${crumbs(ctx, [pan, [t("nav.month")]])}<h1>${cal.title}</h1><p class="lede">${cal.lede}</p>${without}</section>
<section class="wrap month needs-js" data-month aria-live="polite"></section>`, { kind: "calendar", scripts: ["pages/calendar.js"] }));

  if (ctx.festivalYears) {
    const f = c.festivals;
    out.push(page("/festivals", f, [pan, [t("nav.festivals"), "/festivals"]], html`<section class="wrap tool-head">${crumbs(ctx, [pan, [t("nav.festivals")]])}<h1>${f.title}</h1><p class="lede">${f.lede}</p></section>
<section class="wrap festivals" data-festivals data-years="${Object.keys(ctx.festivalYears).join(",")}">
<div class="fest-bar needs-js"><div class="choices" role="group" aria-label="${f.year}">${Object.keys(ctx.festivalYears).map((y, i) => html`<label class="choice"><input${attrs({ type: "radio", name: "year", value: y, checked: i === 1 })}><span class="num">${y}</span></label>`)}</div>
<div class="choices" role="group" aria-label="${f.show}">${Object.entries(f.groups).map(([g, name], i) => html`<label class="choice"><input${attrs({ type: "radio", name: "group", value: g, checked: i === 0 })}><span>${name}</span></label>`)}</div></div>
<p class="fest-note"><span data-fest-note data-text="${f.note}">${f.note.replace("{place}", ctx.config.defaultPlace.name)}</span> <button type="button" class="text-button needs-js" data-mine>${f.forMyPlace}</button></p>
<script type="application/json" data-fest-pages>${json(Object.fromEntries(Object.keys(w.festivals).filter((id) => ctx.festivalPage?.(id)).map((id) => [id, url(ctx.festivalPage(id))])))}</script><div data-fest-list>${Object.entries(ctx.festivalYears).map(([y, list], i) => html`<div class="fest-year ${i === 1 ? "is-chosen" : ""}" data-year="${y}"><h2 class="num">${y}</h2><ol>${list.filter((x) => ctx.festivalGroup(x.id) === "main").map((x) => html`<li id="${x.id}-${ctx.iso(x.ymd)}"><time datetime="${ctx.iso(x.ymd)}"><b class="num">${x.ymd.day}</b><span>${ctx.dayText(x.ymd, { month: "short" })}</span></time><div><h3>${ctx.festivalPage?.(x.id) ? html`<a href="${url(ctx.festivalPage(x.id))}">${w.festivals[x.id]?.name}</a>` : w.festivals[x.id]?.name ?? x.id}</h3><p>${w.festivals[x.id]?.line ?? ""}</p></div><p class="fest-day">${ctx.dayText(x.ymd, { weekday: "long" })}</p></li>`)}</ol></div>`)}</div>
</section>`, { kind: "festivals", under: "/panchangam", tool: false, fresh: true, items: Object.keys(w.festivals).filter((id) => ctx.festivalPage?.(id)).map((id) => [w.festivals[id].name, ctx.festivalPage(id)]), scripts: ["pages/festivals.js"], image: "festival-door" }));
  }

  const m = c.muhurtham;
  out.push(page("/muhurtham", m, [[t("nav.muhurtham"), "/muhurtham"]], html`<section class="photo-head">${photo(ctx, "muhurtham", { sizes: "(min-width: 1000px) 50vw, 100vw", eager: true })}<div><div>${crumbs(ctx, [[t("nav.muhurtham")]])}<h1>${m.title}</h1><p class="lede">${m.lede}</p></div></div></section>${gadapa()}
<section class="wrap finder">${without}<form class="panel needs-js" data-finder novalidate></form><div data-found aria-live="polite"></div>
<div class="note care"><h2>${m.noteTitle}</h2><p>${m.note}</p><p>${more(url(`/muhurtham/marriage-${ctx.config.calendarYears.at(-1)}`), m.weddings.replace("{year}", ctx.config.calendarYears.at(-1)))}</p></div></section>${how(m.how, askTitle, "clock-door")}`, { kind: "muhurtham", image: "muhurtham", scripts: ["pages/muhurtham.js"] }));

  /* ---------- Kundali ---------- */
  const kd = c.kundali;
  out.push(page("/kundali", kd, [kun], html`<div data-kundali>
<section class="kundali-top" data-start><div class="wrap"><div>${crumbs(ctx, [kun])}<h1>${kd.title}</h1><p class="lede">${kd.lede}</p></div>
<form class="panel needs-js" data-form novalidate><h2>${kd.formTitle}</h2></form>
<div class="kundali-gets"><ul class="checks">${ctx.content.home.inside.items.map((x) => html`<li>${icon("check", 18)}<span>${x}</span></li>`)}</ul><p>${more(url("/kundali/sample"), t("nav.sample"))}</p>${without}</div></div></section>
<div data-result aria-live="polite"></div></div>${how(kd.how, askTitle)}`, { kind: "kundali", image: "service-kundali", scripts: ["pages/kundali.js"] }));
  out.push(page("/kundali/sample", { title: kd.sampleTitle, description: kd.sampleDescription }, [kun, [t("nav.sample"), "/kundali/sample"]], html`<section class="wrap tool-head">${crumbs(ctx, [kun, [t("nav.sample")]])}<h1>${kd.sampleTitle}</h1><p class="lede">${kd.sampleLede}</p><div class="btns">${button(url("/kundali"), kd.makeOwn, { kind: "main" })}</div>${without}</section>
<div data-kundali data-sample><div data-result></div></div>`, { kind: "kundali", tool: false, scripts: ["pages/kundali.js"] }));

  const mt = c.matching;
  out.push(page("/kundali/matching", mt, [kun, [t("nav.matching"), "/kundali/matching"]], html`<section class="matching-top"><div class="wrap">${photo(ctx, "two-garlands", { sizes: "(min-width: 1000px) 460px, 100vw", eager: true })}<div>${crumbs(ctx, [kun, [t("nav.matching")]])}<h1>${mt.title}</h1><p class="lede">${mt.lede}</p>${without}</div></div></section>
<section class="wrap" data-matching><form class="pair needs-js" data-form novalidate></form><div data-result aria-live="polite"></div>
<div class="note care"><h2>${mt.careTitle}</h2><p>${mt.care}</p></div></section>${how(mt.how, askTitle)}`, { kind: "matching", image: "two-garlands", scripts: ["pages/matching.js"] }));

  const cp = c.compare;
  out.push(page("/kundali/compare", cp, [kun, [t("nav.compare"), "/kundali/compare"]], html`<section class="wrap tool-head">${crumbs(ctx, [kun, [t("nav.compare")]])}<h1>${cp.title}</h1><p class="lede">${cp.lede}</p>${without}</section>
<section class="wrap" data-compare><form class="pair needs-js" data-form novalidate></form><div data-result aria-live="polite"></div></section>${how(cp.how, askTitle)}`, { kind: "compare", scripts: ["pages/compare.js"] }));

  const ps = c.prashna;
  out.push(page("/prashna", ps, [[t("nav.prashna"), "/prashna"]], html`<section class="band night prashna"><div class="wrap narrow-page">${crumbs(ctx, [[t("nav.prashna")]])}<h1>${ps.title}</h1><p class="lede">${ps.lede}</p>${without}<form class="needs-js" data-prashna novalidate></form><div data-result aria-live="polite"></div><p class="small">${ps.soon}</p></div></section>${how(ps.how, askTitle)}`, { kind: "prashna", scripts: ["pages/prashna.js"] }));

  /* ---------- Rashifal ---------- */
  const r = c.rashifal, slugs = ctx.signSlugs;
  if (w) {
    const signs = (at = -1) => html`<ul class="signs">${w.rashis.map((name, i) => html`<li><a${attrs({ href: url(`/rashifal/${slugs[i]}`), "aria-current": i === at ? "page" : false })}><span class="sign-icon">${icon(`z${i}`, 34)}</span><b>${name}</b><span>${w.rashisEnglish[i]}</span></a></li>`)}</ul>`;
    const ras = [t("nav.rashifal"), "/rashifal"];
    out.push(page("/rashifal", r, [ras], html`<section class="wrap tool-head">${crumbs(ctx, [ras])}<h1>${r.title}</h1><p class="lede">${r.lede}</p><p class="rashi-help">${r.notSure} <a href="${url("/kundali")}">${r.findOut}</a></p></section>
<section class="wrap"><h2 class="signs-day" data-today-date>${r.today}</h2><ul class="sign-rows">${w.rashis.map((name, i) => html`<li><a href="${url(`/rashifal/${slugs[i]}`)}"><span class="sign-icon">${icon(`z${i}`, 34)}</span><span class="sign-name"><b>${name}</b> <span>${w.rashisEnglish[i]}</span></span><span class="sign-today needs-js" data-sign-today="${i}"></span></a></li>`)}</ul></section>${how(r.how, askTitle)}`, { kind: "rashifal", scripts: ["pages/rashifal.js"] }));
    slugs.forEach((slug, i) => {
      const name = w.rashis[i], vars = (x) => x.replaceAll("{sign}", name).replaceAll("{english}", w.rashisEnglish[i]);
      const about = k?.moonSigns?.[i];
      out.push(page(`/rashifal/${slug}`, { title: vars(r.signTitle), description: vars(r.signDescription) }, [ras, [name, `/rashifal/${slug}`]], html`<section class="wrap sign-top"><span class="sign-big">${icon(`z${i}`, 88)}</span><div>${crumbs(ctx, [ras, [name]])}<h1>${name}</h1><p class="puja-also">${w.rashisEnglish[i]}</p></div></section>
<section class="wrap" data-sign="${i}">${without}<div class="needs-js" data-reading aria-live="polite"></div></section>
${about ? html`<section class="band"><div class="wrap ask-grid"><div><h2>${vars(r.about)}</h2></div><p class="lede">${about}</p></div></section>` : ""}
<section class="band tint"><div class="wrap"><h2 class="mb">${r.all}</h2>${signs(i)}</div></section>`, { kind: "sign", tool: false, scripts: ["pages/sign.js"] }));
    });
  }

  const sk = c.sky;
  out.push(page("/sky-map", sk, [[t("nav.sky"), "/sky-map"]], html`<section class="night sky-page"><div class="wrap"><div class="sky-title">${crumbs(ctx, [[t("nav.sky")]])}<h1>${sk.title}</h1><p>${sk.lede}</p>${without}</div><div class="needs-js" data-sky></div></div></section>${how(sk.how, askTitle)}`, { kind: "sky", scripts: ["pages/sky.js"] }));

  /* ---------- For every day ---------- */
  const rm = c.reminders;
  out.push(page("/reminders", rm, [[t("nav.reminders"), "/reminders"]], html`<section class="wrap tool-head">${crumbs(ctx, [[t("nav.reminders")]])}<h1>${rm.title}</h1><p class="lede">${rm.lede}</p>${without}</section><section class="wrap reminders needs-js" data-reminders></section>${how(rm.how, askTitle)}`, { kind: "reminders", scripts: ["pages/reminders.js"] }));
  const jp = c.japa;
  out.push(page("/japa", jp, [[t("nav.japa"), "/japa"]], html`<section class="japa-top"><div class="wrap narrow-page">${crumbs(ctx, [[t("nav.japa")]])}<h1>${jp.title}</h1><p class="lede">${jp.lede}</p>${without}<div class="needs-js" data-japa></div></div></section>${how(jp.how, askTitle, "japa-mala")}`, { kind: "japa", image: "japa-mala", scripts: ["pages/japa.js"] }));
  const td = c.today;
  if (ctx.content.daily) out.push(page("/today", td, [[t("nav.daily"), "/today"]], html`<section class="wrap tool-head today-head"><div>${crumbs(ctx, [[t("nav.daily")]])}<h1>${td.title}</h1><p class="lede" data-evening-text="${td.ledeEvening}">${td.lede}</p></div><div class="today-photo">${photo(ctx, "real-filter-coffee", { sizes: "(min-width: 900px) 480px, 100vw", eager: true })}${photo(ctx, "real-city-evening", { sizes: "(min-width: 900px) 480px, 100vw" })}</div></section><section class="wrap today" data-today-page aria-live="polite"><noscript>${ctx.content.daily.deities.map((d) => html`<h2>${d.name ?? d.deity}</h2><p>${d.text ?? d.about}</p>`)}</noscript></section>`, { kind: "today", scripts: ["pages/today.js"] }));

  const b = c.book, pujas = ctx.content.pujas ?? [];
  out.push(page("/book", b, [[t("nav.plan"), "/book"]], html`<section class="photo-head">${photo(ctx, "planning-table", { sizes: "(min-width: 1000px) 50vw, 100vw", eager: true })}<div><div>${crumbs(ctx, [[t("nav.plan")]])}<h1>${b.title}</h1><p class="lede">${b.lede}</p></div></div></section>${gadapa()}
<section class="wrap planner" data-planner>${without}<form class="panel needs-js" data-form novalidate></form><div data-plan aria-live="polite"></div></section>
<script type="application/json" data-pujas>${json(pujas.map((x) => ({ slug: x.slug, name: x.name, also: x.also, samagri: x.samagri, duration: x.duration, pandits: x.pandits, daily: x.service === "daily" || undefined })))}</script>`, { kind: "book", image: "planning-table", scripts: ["pages/book.js"] }));
  return out;
}
