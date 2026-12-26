/**
 * Vimshottari dasha: 120 years shared by the nine grahas, starting from the
 * nakshatra the Moon was in at birth.
 *
 * Year length used: 365.25 days. Old texts allow a 360-day year as well, but
 * printed jatakams and most software use the solar year.
 */
import { NAKSHATRA_ARC, norm360 } from "./core.js";

export const DASHA_YEAR_DAYS = 365.25;
const YEAR = DASHA_YEAR_DAYS * 86400e3;

/** Order of the lords and their years. Ashwini belongs to the first, Bharani to the second and so on. */
export const DASHA_ORDER = ["ketu", "venus", "sun", "moon", "mars", "rahu", "jupiter", "saturn", "mercury"];
export const DASHA_YEARS = { ketu: 7, venus: 20, sun: 6, moon: 10, mars: 7, rahu: 18, jupiter: 16, saturn: 19, mercury: 17 };
const TOTAL = 120;

/** Lord of a nakshatra (0 to 26). */
export const nakshatraLord = (nakshatra) => DASHA_ORDER[nakshatra % 9];

/**
 * Cuts the period of `lord` into nine parts, its own part first. Parts that
 * ended before birth are left out, and the part running at birth starts at
 * birth; `fullStart` then keeps the moment it really began.
 */
function split(lord, startMs, years, birthMs, makeChildren) {
  const first = DASHA_ORDER.indexOf(lord);
  const parts = [];
  let done = 0;
  for (let i = 0; i < 9; i++) {
    const own = DASHA_ORDER[(first + i) % 9];
    const partYears = (years * DASHA_YEARS[own]) / TOTAL;
    const from = startMs + done * YEAR, to = startMs + (done + partYears) * YEAR;
    done += partYears;
    if (to > birthMs) parts.push(period(own, from, to, partYears, birthMs, makeChildren));
  }
  return parts;
}

function period(lord, from, to, years, birthMs, makeChildren) {
  const node = { lord, start: new Date(Math.round(Math.max(from, birthMs))), end: new Date(Math.round(to)), years };
  if (from < birthMs) node.fullStart = new Date(Math.round(from));
  if (makeChildren) makeChildren(node, from);
  return node;
}

/**
 * The dasha tree of a birth.
 *
 *   tree.mahas[i]                 { lord, start, end, years, antars }
 *   tree.mahas[i].antars[j]       { lord, start, end, years, pratyantars }
 *   ....antars[j].pratyantars[k]  { lord, start, end, years }, worked out on first use
 *
 * `balance` is what was left of the first maha dasha at birth.
 */
export function vimshottari(moonLon, birthDate) {
  const birth = birthDate.getTime();
  const position = norm360(moonLon) / NAKSHATRA_ARC;
  const nakshatra = Math.floor(position) % 27;
  const elapsed = position - Math.floor(position);
  const first = nakshatra % 9;
  const firstYears = DASHA_YEARS[DASHA_ORDER[first]];

  const withPratyantars = (antar, from) => {
    let list;
    Object.defineProperty(antar, "pratyantars", {
      enumerable: true,
      get: () => (list ??= split(antar.lord, from, antar.years, birth)),
    });
  };
  const withAntars = (maha, from) => { maha.antars = split(maha.lord, from, maha.years, birth, withPratyantars); };

  const start = birth - elapsed * firstYears * YEAR;
  const mahas = [];
  let done = 0;
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_ORDER[(first + i) % 9];
    const years = DASHA_YEARS[lord];
    mahas.push(period(lord, start + done * YEAR, start + (done + years) * YEAR, years, birth, withAntars));
    done += years;
  }
  return { yearDays: DASHA_YEAR_DAYS, balance: balanceOf(DASHA_ORDER[first], (1 - elapsed) * firstYears), mahas };
}

/** Years left, also as years, months of 30 days and days, the way a jatakam prints them. */
function balanceOf(lord, years) {
  const days = Math.round(years * 360);
  return { lord, years, y: Math.floor(days / 360), m: Math.floor((days % 360) / 30), d: days % 30 };
}

/** The maha, antar and pratyantar dasha running at `date`, or null outside the 120 years. */
export function runningDasha(tree, date) {
  const at = date.getTime();
  if (at < tree.mahas[0].start.getTime() || at >= tree.mahas.at(-1).end.getTime()) return null;
  // The first part that has not ended; the last one when rounding leaves a gap of a millisecond.
  const inside = (list) => list.find((p) => at < p.end.getTime()) ?? list.at(-1);
  const maha = inside(tree.mahas), antar = inside(maha.antars);
  return { maha, antar, pratyantar: inside(antar.pratyantars) };
}
