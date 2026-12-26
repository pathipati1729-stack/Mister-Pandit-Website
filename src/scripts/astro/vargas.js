/**
 * Divisional charts (vargas). A rashi is cut into n parts and each part is
 * given to a rashi by a counting rule.
 *
 * The sixteen rules are those of Brihat Parashara Hora Shastra, chapter 6.
 * They were read there and compared with two other published lists.
 * Rashis are numbered from 0 (Mesha), so an even index is an "odd" rashi.
 */
import { norm360 } from "./core.js";

/** The sixteen vargas in order. The text for each is under vargas.d1 ... vargas.d60 in kundali.json. */
export const VARGAS = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];

const MESHA = 0, KARKA = 3, SIMHA = 4, TULA = 6, DHANU = 8;

const isOdd = (rashi) => rashi % 2 === 0;
/** 0 movable (Mesha, Karka, Tula, Makara), 1 fixed, 2 dual. */
const quality = (rashi) => rashi % 3;

/** Trimshamsha: [up to this degree, rashi]. Five unequal parts, no part for the Sun or the Moon. */
const D30_ODD = [[5, 0], [10, 10], [18, 8], [25, 2], [30, 6]]; // Mars, Saturn, Jupiter, Mercury, Venus
const D30_EVEN = [[5, 1], [12, 5], [20, 11], [25, 9], [30, 7]]; // Venus, Mercury, Jupiter, Saturn, Mars

/** Each rule takes the rashi, the part (from 0) and the degree in the rashi. */
const RULES = {
  // D1: the birth chart itself.
  1: (r) => r,
  // D2 (Parashara hora): odd rashi gives Simha then Karka, even rashi Karka then Simha.
  2: (r, k) => (isOdd(r) === (k === 0) ? SIMHA : KARKA),
  // D3: the same rashi, then the 5th, then the 9th.
  3: (r, k) => r + 4 * k,
  // D4: the same rashi, then the 4th, 7th and 10th.
  4: (r, k) => r + 3 * k,
  // D7: odd rashi counts from itself, even rashi from the 7th.
  7: (r, k) => r + (isOdd(r) ? 0 : 6) + k,
  // D9: movable from itself, fixed from the 9th, dual from the 5th.
  9: (r, k) => r + [0, 8, 4][quality(r)] + k,
  // D10: odd rashi counts from itself, even rashi from the 9th.
  10: (r, k) => r + (isOdd(r) ? 0 : 8) + k,
  // D12: always from the rashi itself.
  12: (r, k) => r + k,
  // D16: movable from Mesha, fixed from Simha, dual from Dhanu.
  16: (r, k) => [MESHA, SIMHA, DHANU][quality(r)] + k,
  // D20: movable from Mesha, fixed from Dhanu, dual from Simha.
  20: (r, k) => [MESHA, DHANU, SIMHA][quality(r)] + k,
  // D24: odd rashi from Simha, even rashi from Karka.
  24: (r, k) => (isOdd(r) ? SIMHA : KARKA) + k,
  // D27: fire rashis from Mesha, earth from Karka, air from Tula, water from Makara.
  27: (r, k) => 3 * (r % 4) + k,
  // D30: unequal parts, see the two lists above.
  30: (r, k, degree) => (isOdd(r) ? D30_ODD : D30_EVEN).find(([end]) => degree < end)[1],
  // D40: odd rashi from Mesha, even rashi from Tula.
  40: (r, k) => (isOdd(r) ? MESHA : TULA) + k,
  // D45: movable from Mesha, fixed from Simha, dual from Dhanu.
  45: (r, k) => [MESHA, SIMHA, DHANU][quality(r)] + k,
  // D60: from the rashi itself, one rashi for every half degree. (Some writers start even
  // rashis from the 7th; Parashara's own worked rule does not.)
  60: (r, k) => r + k,
};

/** The rashi (0 to 11) a sidereal longitude falls in, in the chart with n parts. */
export function varga(lon, n) {
  const l = norm360(lon);
  const rashi = Math.min(11, Math.floor(l / 30));
  const degree = l - rashi * 30;
  const part = Math.min(n - 1, Math.floor((degree * n) / 30));
  return RULES[n](rashi, part, degree) % 12;
}
