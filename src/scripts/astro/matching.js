/**
 * Ashtakoota matching (36 points) and the side by side comparison of two charts.
 *
 * Tables were compared across the marriage chapters of Muhurta Chintamani and
 * Dharmasindhu and a dozen printed or online tables. Where they differ the
 * version found in most places is used and the choice is noted beside the table.
 */
import { NAKSHATRA_ARC, norm360 } from "./core.js";
import { varga } from "./vargas.js";
import { RASHI_LORDS, countFrom, relation } from "./yogas.js";

/* ---------- what the Moon's place at birth gives ---------- */

export const VARNAS = ["brahmin", "kshatriya", "vaishya", "shudra"];
/** Fire rashis kshatriya, earth vaishya, air shudra, water brahmin. */
const VARNA_OF_RASHI = [1, 2, 3, 0];

export const VASHYAS = ["chatushpada", "manava", "jalachara", "vanachara", "keeta"];
/** Dhanu changes from manava to chatushpada, and Makara from chatushpada to jalachara, at 15 degrees. */
function vashyaOf(rashi, degree) {
  if (rashi === 8) return degree < 15 ? 1 : 0;
  if (rashi === 9) return degree < 15 ? 0 : 2;
  return [0, 0, 1, 2, 3, 1, 1, 4, 0, 0, 1, 2][rashi];
}

export const YONIS = ["horse", "elephant", "sheep", "serpent", "dog", "cat", "rat", "cow", "buffalo", "tiger", "deer", "monkey", "mongoose", "lion"];
/** Yoni of each nakshatra, Ashwini first. */
const YONI_OF_STAR = [0, 1, 2, 3, 3, 4, 5, 2, 5, 6, 6, 7, 8, 9, 8, 9, 10, 10, 4, 11, 12, 11, 13, 0, 13, 7, 1];
/** Nakshatras of the male animal; the others are female. */
const MALE_STARS = [0, 1, 3, 7, 8, 9, 11, 14, 15, 17, 18, 19, 20, 24];

export const GANAS = ["deva", "manushya", "rakshasa"];
const GANA_OF_STAR = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0];

export const NADIS = ["adi", "madhya", "antya"];
/** The nadis run forward and back: adi, madhya, antya, antya, madhya, adi. */
const nadiOf = (star) => [0, 1, 2, 2, 1, 0][star % 6];

/** The traditional details (avakahada) of a Moon longitude. `letter` (0 to 107) points into `letters` in kundali.json. */
export function janmaDetails(moonLon) {
  const lon = norm360(moonLon), rashi = Math.floor(lon / 30) % 12, star = Math.floor(lon / NAKSHATRA_ARC) % 27;
  const pada = Math.floor((lon - star * NAKSHATRA_ARC) / (NAKSHATRA_ARC / 4)) + 1;
  return {
    rashi, nakshatra: star, pada,
    rashiLord: RASHI_LORDS[rashi],
    navamshaLord: RASHI_LORDS[varga(lon, 9)],
    varna: VARNAS[VARNA_OF_RASHI[rashi % 4]],
    vashya: VASHYAS[vashyaOf(rashi, lon - rashi * 30)],
    yoni: YONIS[YONI_OF_STAR[star]],
    yoniMale: MALE_STARS.includes(star),
    gana: GANAS[GANA_OF_STAR[star]],
    nadi: NADIS[nadiOf(star)],
    letter: star * 4 + pada - 1,
  };
}

/* ---------- the eight tables ---------- */

/**
 * Vashya, 2 points, in the order of VASHYAS on both sides. The old scale is
 * 2, 1, half and 0; tables that print 1.5 are later. Chatushpada with
 * vanachara is given 0 (four of six tables) and jalachara with vanachara 1.
 */
export const VASHYA_POINTS = [
  [2, 1, 1, 0, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

/**
 * Yoni, 4 points, in the order of YONIS on both sides. The seven pairs of
 * sworn enemies (0) are those of Muhurta Chintamani. Two cells differ between
 * tables: horse with deer is 3 here (1 in some), buffalo with lion 1 (2 in some).
 */
export const YONI_POINTS = [
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2],
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1],
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1],
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1],
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2],
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4],
];

/** Graha maitri, 5 points, from the natural friendship of the two rashi lords, looked at from both sides. */
const MAITRI_POINTS = {
  "friend friend": 5, "friend neutral": 4, "neutral neutral": 3, "enemy friend": 1, "enemy neutral": 0.5, "enemy enemy": 0,
};
export const maitriPoints = (a, b) => (a === b ? 5 : MAITRI_POINTS[[relation(a, b), relation(b, a)].sort().join(" ")]);

/**
 * Gana, 6 points, [groom][bride] in the order of GANAS. This is the direction
 * given in Dharmasindhu; some websites print it the other way round, which
 * changes a deva and manushya pair, or a deva and rakshasa pair, by one point.
 */
export const GANA_POINTS = [
  [6, 6, 0],
  [5, 6, 0],
  [1, 0, 6],
];

/** Tara, 3 points: count to the other's nakshatra; 3, 5 and 7 of every nine are avoided. 1.5 for each good direction. */
export const taraFrom = (own, other) => ((other - own + 27) % 27) % 9;
export const TARAS = ["janma", "sampat", "vipat", "kshema", "pratyak", "sadhana", "naidhana", "mitra", "parama-mitra"];
const taraIsGood = (tara) => ![2, 4, 6].includes(tara);

/** Bhakoot, 7 points: none when the rashis are 2nd and 12th, 5th and 9th, or 6th and 8th to each other. */
const bhakootIsGood = (count) => ![2, 12, 5, 9, 6, 8].includes(count);

/** For the varna exception: Jupiter and Venus brahmin, Sun and Mars kshatriya, Moon vaishya, Mercury shudra, Saturn last. */
const LORD_VARNA = { jupiter: 0, venus: 0, sun: 1, mars: 1, moon: 2, mercury: 3, saturn: 4 };

const MAX = { varna: 1, vashya: 2, tara: 3, yoni: 4, maitri: 5, gana: 6, bhakoot: 7, nadi: 8 };
export const KUTA_IDS = Object.keys(MAX);

/* ---------- matching ---------- */

/**
 * The eight kutas for a bride and a groom, each a janmaDetails() result.
 * Exceptions name the old reasons for which a low score is not held against
 * the pair. They never change the points.
 */
export function ashtakoota(bride, groom) {
  const mutual = (a, b) => [relation(a, b), relation(b, a)];
  const friendly = (a, b) => a !== b && !mutual(a, b).includes("enemy") && mutual(a, b).includes("friend");
  const sameLord = bride.rashiLord === groom.rashiLord;
  const friendLords = friendly(bride.rashiLord, groom.rashiLord);
  const partLords = bride.navamshaLord === groom.navamshaLord || friendly(bride.navamshaLord, groom.navamshaLord);

  const toGroom = taraFrom(bride.nakshatra, groom.nakshatra), toBride = taraFrom(groom.nakshatra, bride.nakshatra);
  const groomCount = countFrom(bride.rashi, groom.rashi), brideCount = countFrom(groom.rashi, bride.rashi);
  const sameStar = bride.nakshatra === groom.nakshatra, sameRashi = bride.rashi === groom.rashi;

  const at = (list, id) => list.indexOf(id);
  const points = {
    varna: at(VARNAS, groom.varna) <= at(VARNAS, bride.varna) ? 1 : 0,
    vashya: VASHYA_POINTS[at(VASHYAS, bride.vashya)][at(VASHYAS, groom.vashya)],
    tara: 1.5 * (taraIsGood(toGroom) + taraIsGood(toBride)),
    yoni: YONI_POINTS[at(YONIS, bride.yoni)][at(YONIS, groom.yoni)],
    maitri: maitriPoints(bride.rashiLord, groom.rashiLord),
    gana: GANA_POINTS[at(GANAS, groom.gana)][at(GANAS, bride.gana)],
    bhakoot: bhakootIsGood(groomCount) ? 7 : 0,
    nadi: bride.nadi === groom.nadi ? 0 : 8,
  };

  const goodVashya = points.vashya >= 1, goodBhakoot = points.bhakoot > 0, goodTara = points.tara === 3;
  const only = (id, reasons) => (id ? reasons.filter(Boolean) : []);
  const exceptions = {
    varna: only(points.varna === 0, [LORD_VARNA[groom.rashiLord] < LORD_VARNA[bride.rashiLord] && "groom-lord-higher"]),
    vashya: only(points.vashya < 1, [sameLord && "same-lord", friendLords && "lords-friends"]),
    tara: [],
    yoni: only(points.yoni === 0, [goodVashya && "good-vashya"]),
    maitri: only(points.maitri <= 1, [goodBhakoot && "good-bhakoot", partLords && "navamsha-lords-friends"]),
    gana: only(points.gana <= 1, [sameLord && "same-lord", friendLords && "lords-friends", partLords && "navamsha-lords-friends", goodBhakoot && "good-bhakoot"]),
    // Muhurta Chintamani 6.32 asks for different nadis before any of these help.
    bhakoot: only(points.bhakoot === 0 && points.nadi > 0, [
      sameLord && "same-lord", friendLords && "lords-friends", partLords && "navamsha-lords-friends", goodTara && goodVashya && "good-tara",
    ]),
    nadi: only(points.nadi === 0, [
      sameRashi && !sameStar && "same-rashi-different-star",
      sameStar && !sameRashi && "same-star-different-rashi",
      sameStar && bride.pada !== groom.pada && "same-star-different-pada",
    ]),
  };

  const sides = {
    varna: [bride.varna, groom.varna], vashya: [bride.vashya, groom.vashya],
    // Tara of the other person counted from each one's own nakshatra.
    tara: [TARAS[toGroom], TARAS[toBride]],
    yoni: [bride.yoni, groom.yoni], maitri: [bride.rashiLord, groom.rashiLord], gana: [bride.gana, groom.gana],
    // Place of the other person's rashi counted from each one's own.
    bhakoot: [groomCount, brideCount],
    nadi: [bride.nadi, groom.nadi],
  };
  const kutas = KUTA_IDS.map((id) => ({ id, score: points[id], max: MAX[id], bride: sides[id][0], groom: sides[id][1], exceptions: exceptions[id] }));
  return { total: kutas.reduce((sum, k) => sum + k.score, 0), kutas };
}

const bandOf = (total) => (total < 18 ? "below-18" : total < 25 ? "18-24" : total < 33 ? "25-32" : "33-36");

/** Matches two kundali() results. */
export function matchKundali(bride, groom) {
  const { total, kutas } = ashtakoota(janmaDetails(bride.grahas.moon.lon), janmaDetails(groom.grahas.moon.lon));
  const levelOf = (k) => k.doshas.find((d) => d.id === "manglik").level;
  return { total, max: 36, kutas, manglik: manglikPair(levelOf(bride), levelOf(groom)), band: bandOf(total) };
}

/**
 * Two Manglik levels side by side. `mild` is the light form: only from the Moon
 * or Venus, or cancelled. Families let it pass, so only a chart with the full
 * form next to one without it is called not balanced.
 *   state: neither | light | both | one
 */
export function manglikPair(bride, groom) {
  const full = [bride, groom].filter((x) => x === "moderate" || x === "strong").length;
  const state = full === 2 ? "both" : full === 1 ? "one" : bride === "none" && groom === "none" ? "neither" : "light";
  return { bride, groom, balanced: state !== "one", state };
}

/* ---------- two charts side by side ---------- */

const POINTS = ["lagna", "sun", "moon", "venus", "mars"];

/** How the second rashi stands from the first: same, seventh, or the pair of places between them. */
export function rashiRelation(a, b) {
  const n = countFrom(a, b);
  if (n === 1) return "same";
  if (n === 7) return "seventh";
  if (n === 5 || n === 9) return "trine";
  if (n === 4 || n === 10) return "square";
  if (n === 3 || n === 11) return "three-eleven";
  return n === 2 || n === 12 ? "two-twelve" : "six-eight";
}

/**
 * Compares two kundali() results. `placements` sets like against like,
 * `crossings` lists only pairs that share a rashi or face each other, and
 * `overlays` gives the house each person's grahas fill in the other's chart.
 */
export function compareCharts(a, b) {
  const rashiOf = (k, p) => (p === "lagna" ? k.lagna.rashi : k.grahas[p].rashi);
  const overlay = (from, to) =>
    Object.fromEntries(Object.keys(from.grahas).map((p) => [p, countFrom(to.lagna.rashi, from.grahas[p].rashi)]));

  const placements = POINTS.map((id) => ({ id, a: rashiOf(a, id), b: rashiOf(b, id), relation: rashiRelation(rashiOf(a, id), rashiOf(b, id)) }));
  const crossings = [];
  for (const p of POINTS) {
    for (const q of POINTS) {
      const link = rashiRelation(rashiOf(a, p), rashiOf(b, q));
      if (p !== q && (link === "same" || link === "seventh")) crossings.push({ a: p, b: q, relation: link });
    }
  }

  const [mineLord, theirLord] = [a.running?.maha.lord, b.running?.maha.lord];
  const known = (lord) => lord && lord !== "rahu" && lord !== "ketu";
  return {
    placements,
    crossings,
    overlays: { aInB: overlay(a, b), bInA: overlay(b, a) },
    running: {
      a: a.running, b: b.running,
      // Rahu and Ketu have no agreed friends, so their pairs are left open.
      lords: !mineLord || !theirLord ? null : mineLord === theirLord ? "same"
        : !known(mineLord) || !known(theirLord) ? "open"
        : maitriPoints(mineLord, theirLord) >= 4 ? "friends" : maitriPoints(mineLord, theirLord) >= 1 ? "mixed" : "apart",
    },
  };
}
