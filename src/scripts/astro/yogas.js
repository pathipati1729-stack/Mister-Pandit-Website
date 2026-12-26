/**
 * Rules about the grahas that every chart tool needs (lords, friendship,
 * dignity, drishti), and the well known yogas built on them.
 *
 * Definitions follow Phaladeepika (chapters 6 and 7) and Brihat Parashara Hora
 * Shastra. Where books differ the narrower form is used, so that a yoga is
 * named only when most astrologers would agree it is there. Nothing here
 * depends on a language: results carry ids, the words are in kundali.json.
 */

/* ---------- lords, friendship, dignity, drishti ---------- */

/** Lord of each rashi, Mesha first. */
export const RASHI_LORDS = ["mars", "venus", "mercury", "moon", "sun", "mercury", "venus", "mars", "jupiter", "saturn", "saturn", "jupiter"];

/** Natural friends and enemies (Parashara). Whoever is in neither list is neutral. */
const FRIENDS = {
  sun: ["moon", "mars", "jupiter"], moon: ["sun", "mercury"], mars: ["sun", "moon", "jupiter"], mercury: ["sun", "venus"],
  jupiter: ["sun", "moon", "mars"], venus: ["mercury", "saturn"], saturn: ["mercury", "venus"],
};
const ENEMIES = {
  sun: ["venus", "saturn"], moon: [], mars: ["mercury"], mercury: ["moon"],
  jupiter: ["mercury", "venus"], venus: ["sun", "moon"], saturn: ["sun", "moon", "mars"],
};

/** How graha `a` looks at graha `b`: own (the same graha), friend, neutral or enemy. */
export const relation = (a, b) =>
  a === b ? "own" : FRIENDS[a].includes(b) ? "friend" : ENEMIES[a].includes(b) ? "enemy" : "neutral";

/** Rashi of exaltation; the 7th from it is the rashi of debilitation. */
const EXALTED = { sun: 0, moon: 1, mars: 9, mercury: 5, jupiter: 3, venus: 11, saturn: 6 };
/** Moolatrikona: [rashi, up to this degree]. The rest of the rashi counts as own. */
const MOOLATRIKONA = { sun: [4, 20], mars: [0, 12], jupiter: [8, 10], venus: [6, 15], saturn: [10, 20] };

/**
 * Dignity of a graha in a rashi. The whole rashi of exaltation counts as
 * exalted, as families and printed jatakams say it; Parashara also marks parts
 * of Vrishabha (Moon) and Kanya (Mercury) as moolatrikona, which matters only
 * for strength sums. Rahu and Ketu get null: the old books do not agree on
 * rashis for them.
 */
export function dignityOf(graha, rashi, degree) {
  if (!(graha in EXALTED)) return null;
  if (rashi === EXALTED[graha]) return "exalted";
  if (rashi === (EXALTED[graha] + 6) % 12) return "debilitated";
  const [home, upTo] = MOOLATRIKONA[graha] ?? [];
  if (rashi === home && degree < upTo) return "moolatrikona";
  return relation(graha, RASHI_LORDS[rashi]);
}

/** Houses a graha sees, counted from its own place. All see the 7th; three see more. Rahu and Ketu are given no drishti. */
const SPECIAL = { mars: [4, 8], jupiter: [5, 9], saturn: [3, 10] };
export const drishtiOf = (graha) => (graha === "rahu" || graha === "ketu" ? [] : [7, ...(SPECIAL[graha] ?? [])].sort((a, b) => a - b));

/** Place of rashi `to` counted from rashi `from`, 1 to 12. */
export const countFrom = (from, to) => ((to - from + 12) % 12) + 1;

const KENDRA = [1, 4, 7, 10], TRIKONA = [1, 5, 9], DUSTHANA = [6, 8, 12], UPACHAYA = [3, 6, 10, 11];
const GOOD = [1, 4, 5, 7, 9, 10];
const STRONG = ["exalted", "moolatrikona", "own"];
/** Always helpful by nature. The Moon is left out because it depends on the paksha. */
const BENEFICS = ["mercury", "jupiter", "venus"];
const MALEFICS = ["sun", "mars", "saturn", "rahu", "ketu"];
/** The five that make the yogas around the Sun and the Moon. */
const TARA_GRAHAS = ["mars", "mercury", "jupiter", "venus", "saturn"];

/** Handy questions about a chart. `chart` needs lagna.rashi and grahas with rashi, house, dignity, combust. */
export function reader(chart) {
  const g = chart.grahas, lagna = chart.lagna.rashi;
  const lordOf = (house) => RASHI_LORDS[(lagna + house - 1) % 12];
  const from = (base, graha) => countFrom(base === "lagna" ? lagna : g[base].rashi, g[graha].rashi);
  const sees = (a, b) => drishtiOf(a).includes(from(a, b));
  const together = (a, b) => g[a].rashi === g[b].rashi;
  const exchange = (a, b) => a !== b && RASHI_LORDS[g[a].rashi] === b && RASHI_LORDS[g[b].rashi] === a;
  const isStrong = (a) => STRONG.includes(g[a].dignity);
  return { g, lagna, lordOf, from, sees, together, exchange, isStrong };
}

/** Kemadruma: no graha on either side of the Moon, and what cancels it. Used here and in doshas.js. */
export function kemadruma(chart) {
  const { g, from, sees } = reader(chart);
  const near = TARA_GRAHAS.filter((p) => [2, 12].includes(from("moon", p)));
  // Phaladeepika 6.5 gives the first three; Jupiter's drishti is accepted almost everywhere.
  const cancelled = [
    KENDRA.includes(g.moon.house) && "moon-in-kendra",
    TARA_GRAHAS.some((p) => from("moon", p) === 1) && "moon-with-graha",
    TARA_GRAHAS.some((p) => [4, 7, 10].includes(from("moon", p))) && "graha-in-kendra-from-moon",
    sees("jupiter", "moon") && "jupiter-sees-moon",
  ].filter(Boolean);
  return { present: near.length === 0, cancelled };
}

/* ---------- the yogas ---------- */

const RANK = { strong: 0, moderate: 1, mild: 2 };
const atMost = (limit, s) => (RANK[s] < RANK[limit] ? limit : s);

/** How strong the grahas of a yoga are, from their dignity, house and closeness to the Sun. */
function strengthOf(g, grahas) {
  let score = 0;
  for (const p of grahas) {
    const { dignity, combust, house } = g[p];
    if (STRONG.includes(dignity)) score += 1;
    if (dignity === "debilitated") score -= 2;
    if (combust) score -= 1;
    if (GOOD.includes(house)) score += 1;
    if (DUSTHANA.includes(house)) score -= 1;
  }
  const mean = score / grahas.length;
  return mean >= 1.5 ? "strong" : mean >= 0.5 ? "moderate" : "mild";
}

const MAHAPURUSHA = { mars: "ruchaka", mercury: "bhadra", jupiter: "hamsa", venus: "malavya", saturn: "shasha" };

/**
 * All yogas of a chart, strongest first. Every id appears once; when several
 * pairs make the same yoga the best one is given and the rest are in `more`.
 *
 *   { id, group: raja|dhana|moon|sun|mahapurusha|other, strength: strong|moderate|mild, grahas, houses, more? }
 */
export function findYogas(chart) {
  const { g, lagna, lordOf, from, sees, together, exchange, isStrong } = reader(chart);
  const found = new Map();
  const add = (id, group, grahas, strength = strengthOf(g, grahas)) => {
    const yoga = { id, group, strength, grahas, houses: [...new Set(grahas.map((p) => g[p].house))].sort((a, b) => a - b) };
    const known = found.get(id);
    if (!known) { found.set(id, [yoga]); return; }
    if (known.some((k) => k.grahas.length === grahas.length && k.grahas.every((p) => grahas.includes(p)))) return;
    known.push(yoga);
  };
  /** Two lords work together when they share a rashi, exchange rashis or face each other. */
  const joined = (a, b) => together(a, b) || exchange(a, b) || from(a, b) === 7;
  const pairStrength = (a, b) => (together(a, b) || exchange(a, b) ? strengthOf(g, [a, b]) : atMost("moderate", strengthOf(g, [a, b])));

  // Gajakesari: Jupiter in the 1st, 4th, 7th or 10th from the Moon.
  if (KENDRA.includes(from("moon", "jupiter"))) add("gajakesari", "moon", ["moon", "jupiter"]);

  // Sunapha, Anapha, Durudhura: a graha other than the Sun in the 2nd, the 12th or both from the Moon.
  // Rahu and Ketu are not counted. Neither side filled is Kemadruma, or its cancelled form.
  const second = TARA_GRAHAS.filter((p) => from("moon", p) === 2), twelfth = TARA_GRAHAS.filter((p) => from("moon", p) === 12);
  if (second.length && twelfth.length) add("durudhura", "moon", [...second, ...twelfth]);
  else if (second.length) add("sunapha", "moon", second);
  else if (twelfth.length) add("anapha", "moon", twelfth);
  else add(kemadruma(chart).cancelled.length ? "kemadruma-bhanga" : "kemadruma", "moon", ["moon"], "mild");

  // Adhi: Mercury, Jupiter and Venus all in the 6th, 7th and 8th from the Moon.
  if (BENEFICS.every((p) => [6, 7, 8].includes(from("moon", p)))) add("adhi", "moon", BENEFICS);

  // Budhaditya: the Sun and Mercury in one rashi. Mercury is often combust here, which makes it mild.
  if (together("sun", "mercury")) add("budhaditya", "sun", ["sun", "mercury"]);

  // Vesi, Vasi, Ubhayachari: a graha other than the Moon in the 2nd, the 12th or both from the Sun.
  const after = TARA_GRAHAS.filter((p) => from("sun", p) === 2), before = TARA_GRAHAS.filter((p) => from("sun", p) === 12);
  if (after.length && before.length) add("ubhayachari", "sun", [...before, ...after], atMost("moderate", strengthOf(g, [...before, ...after])));
  else if (after.length) add("vesi", "sun", after, atMost("moderate", strengthOf(g, after)));
  else if (before.length) add("vasi", "sun", before, atMost("moderate", strengthOf(g, before)));

  // Pancha Mahapurusha: own or exalted rashi, in a kendra from the lagna. (Some also count from the Moon; not used.)
  for (const [p, id] of Object.entries(MAHAPURUSHA)) {
    if (isStrong(p) && KENDRA.includes(g[p].house)) add(id, "mahapurusha", [p], g[p].combust ? "moderate" : "strong");
  }

  // Raja yoga: the lord of a kendra with the lord of a trikona. The 9th and 10th lords have their own name.
  for (const [k, t] of [[10, 9], [1, 9], [1, 5], [10, 5], [7, 9], [4, 9], [7, 5], [4, 5]]) {
    const a = lordOf(k), b = lordOf(t);
    if (a === b || !joined(a, b)) continue;
    add(k === 10 && t === 9 ? "dharma-karmadhipati" : "raja", "raja", [a, b], pairStrength(a, b));
  }

  // Yogakaraka: one graha that owns both a kendra and a trikona, well placed.
  for (const p of ["mars", "venus", "saturn"]) {
    const owns = (houses) => houses.some((h) => lordOf(h) === p);
    const wellPlaced = GOOD.includes(g[p].house) && g[p].dignity !== "debilitated" && !g[p].combust;
    if (owns([4, 7, 10]) && owns([5, 9]) && wellPlaced) add("yogakaraka", "raja", [p]);
  }

  // Neecha Bhanga: a debilitated graha is helped by the lord of that rashi or the lord of its exaltation
  // rashi in a kendra from the lagna or the Moon, or it is seen by the lord of the rashi (Phaladeepika 7.26 to 29).
  for (const p of Object.keys(EXALTED).filter((x) => g[x].dignity === "debilitated")) {
    const host = RASHI_LORDS[g[p].rashi], exaltLord = RASHI_LORDS[EXALTED[p]];
    const inKendra = (x) => KENDRA.includes(g[x].house) || KENDRA.includes(from("moon", x));
    const helps = [inKendra(host), exaltLord !== p && inKendra(exaltLord), sees(host, p) || together(host, p)].filter(Boolean).length;
    if (helps) add("neecha-bhanga", "raja", [p, host], ["mild", "moderate", "strong"][helps - 1]);
  }

  // Vipareeta: the lord of the 6th, 8th or 12th in one of those same houses.
  for (const [h, id] of [[6, "harsha"], [8, "sarala"], [12, "vimala"]]) {
    const p = lordOf(h);
    if (!DUSTHANA.includes(g[p].house)) continue;
    const mixed = GOOD.some((x) => lordOf(x) === p) || GOOD.some((x) => lordOf(x) !== p && together(lordOf(x), p));
    add(id, "raja", [p], mixed ? "mild" : isStrong(p) ? "strong" : "moderate");
  }

  // Dhana: the lord of the 2nd or 11th sharing or exchanging rashis with each other or with the 1st, 5th or 9th lord.
  for (const [x, y] of [[2, 11], [2, 9], [2, 5], [11, 9], [11, 5], [1, 2], [1, 11]]) {
    const a = lordOf(x), b = lordOf(y);
    if (a !== b && (together(a, b) || exchange(a, b))) add("dhana", "dhana", [a, b]);
  }

  // Chandra-Mangala and Guru-Mangala: together, or facing each other.
  if (joined("moon", "mars")) add("chandra-mangala", "dhana", ["moon", "mars"], pairStrength("moon", "mars"));
  if (joined("jupiter", "mars")) add("guru-mangala", "other", ["jupiter", "mars"], pairStrength("jupiter", "mars"));

  // Lakshmi: the 9th lord in own or exalted rashi in a kendra or trikona, with Venus in the same state
  // (Phaladeepika) or with a strong lagna lord (the form most used today).
  const wellSet = (p) => isStrong(p) && [...KENDRA, ...TRIKONA].includes(g[p].house);
  const ninth = lordOf(9), first = lordOf(1);
  const firstIsFit = [...STRONG, "friend"].includes(g[first].dignity) && !DUSTHANA.includes(g[first].house) && !g[first].combust;
  const partner = ninth !== "venus" && wellSet("venus") ? "venus" : firstIsFit && first;
  if (wellSet(ninth) && partner) add("lakshmi", "dhana", [ninth, partner], "strong");

  // Vasumati: Mercury, Jupiter and Venus all in the 3rd, 6th, 10th or 11th from the lagna or from the Moon.
  if (["lagna", "moon"].some((base) => BENEFICS.every((p) => UPACHAYA.includes(from(base, p))))) add("vasumati", "dhana", BENEFICS);

  // Amala: only Mercury, Jupiter or Venus in the 10th from the lagna, or else from the Moon.
  for (const base of ["lagna", "moon"]) {
    const there = Object.keys(g).filter((p) => p !== "moon" && from(base, p) === 10);
    if (!there.length || found.has("amala") || !there.every((p) => BENEFICS.includes(p))) continue;
    add("amala", "other", there, base === "lagna" ? strengthOf(g, there) : atMost("moderate", strengthOf(g, there)));
  }

  // Saraswati: Mercury, Jupiter and Venus in a kendra, a trikona or the 2nd, and Jupiter in an own, exalted or friendly rashi.
  if (BENEFICS.every((p) => [...GOOD, 2].includes(g[p].house)) && [...STRONG, "friend"].includes(g.jupiter.dignity)) add("saraswati", "other", BENEFICS);

  // Shubha Kartari: the lagna has Mercury, Jupiter or Venus on both sides and no harsh graha there.
  const side = (h) => BENEFICS.filter((p) => g[p].house === h);
  if (side(2).length && side(12).length && !MALEFICS.some((p) => [2, 12].includes(g[p].house))) add("shubha-kartari", "other", [...side(12), ...side(2)]);

  // Parivartana: two lords in each other's rashi. Dainya when a 6th, 8th or 12th lord takes part,
  // Khala when the 3rd lord does, Maha for the rest (Phaladeepika 6.32).
  for (let x = 1; x <= 12; x++) {
    for (let y = x + 1; y <= 12; y++) {
      const a = lordOf(x), b = lordOf(y);
      if (g[a].house !== y || g[b].house !== x || a === b) continue;
      const kind = [x, y].some((h) => DUSTHANA.includes(h)) ? "dainya" : x === 3 || y === 3 ? "khala" : "maha";
      add(`parivartana-${kind}`, kind === "maha" ? "raja" : "other", [a, b], kind === "dainya" ? "mild" : strengthOf(g, [a, b]));
    }
  }

  return [...found.values()]
    .map((list) => {
      const [best, ...more] = list.sort((a, b) => RANK[a.strength] - RANK[b.strength]);
      return more.length ? { ...best, more: more.map(({ strength, grahas, houses }) => ({ strength, grahas, houses })) } : best;
    })
    .sort((a, b) => RANK[a.strength] - RANK[b.strength]);
}

/** Every id findYogas can return, so that the texts can be checked against it. */
export const YOGA_IDS = [
  "gajakesari", "sunapha", "anapha", "durudhura", "kemadruma", "kemadruma-bhanga", "adhi",
  "budhaditya", "vesi", "vasi", "ubhayachari",
  "ruchaka", "bhadra", "hamsa", "malavya", "shasha",
  "dharma-karmadhipati", "raja", "yogakaraka", "neecha-bhanga", "harsha", "sarala", "vimala", "parivartana-maha",
  "dhana", "chandra-mangala", "lakshmi", "vasumati",
  "guru-mangala", "amala", "saraswati", "shubha-kartari", "parivartana-khala", "parivartana-dainya",
];
