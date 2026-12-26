/** The list of every page on the site. */
import home from "./home.mjs";
import pujaPages from "./pujas.mjs";
import servicePages from "./services.mjs";
import readingPages from "./reading.mjs";
import toolPages from "./tools.mjs";
import plainPages from "./plain.mjs";
import calendarPages from "./calendar.mjs";
import starPages from "./stars.mjs";
import weddingPages from "./weddings.mjs";

/** Address names of the twelve rashis, the same in every language. */
export const SIGN_SLUGS = ["mesha", "vrishabha", "mithuna", "karkataka", "simha", "kanya", "tula", "vrischika", "dhanus", "makara", "kumbha", "meena"];

export default async function pages(ctx) {
  ctx.signSlugs = SIGN_SLUGS;
  const c = ctx.content.home;
  /* These come first: the home page and the festival list link to them. */
  const calendar = calendarPages(ctx), stars = starPages(ctx);
  return [
    { path: "/", kind: "home", title: c.title, description: c.description, body: home(ctx), fresh: true, scripts: ["pages/home.js"] },
    ...servicePages(ctx), ...pujaPages(ctx), ...toolPages(ctx), ...calendar, ...stars, ...weddingPages(ctx), ...readingPages(ctx), ...plainPages(ctx),
  ];
}
