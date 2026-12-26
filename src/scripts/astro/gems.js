/**
 * Gemstones by tradition, from the lagna alone: the stones of the lords of the
 * 1st, 5th and 9th houses are the ones worn, the stones of the 6th, 8th and
 * 12th lords are the ones left aside. No weights, no mantras and no promises.
 */
import { RASHI_LORDS } from "./yogas.js";

/**
 * Stone, metal, finger and weekday (0 is Sunday) for each graha. Writers agree
 * on the stones and mostly on the days. For diamond some name the ring finger
 * and platinum, for cat's eye some name Tuesday.
 */
export const GEMS = {
  sun: { gem: "ruby", metal: "gold", finger: "ring", day: 0 },
  moon: { gem: "pearl", metal: "silver", finger: "little", day: 1 },
  mars: { gem: "coral", metal: "gold", finger: "ring", day: 2 },
  mercury: { gem: "emerald", metal: "gold", finger: "little", day: 3 },
  jupiter: { gem: "yellow-sapphire", metal: "gold", finger: "index", day: 4 },
  venus: { gem: "diamond", metal: "silver", finger: "middle", day: 5 },
  saturn: { gem: "blue-sapphire", metal: "silver", finger: "middle", day: 6 },
  rahu: { gem: "hessonite", metal: "silver", finger: "middle", day: 6 },
  ketu: { gem: "cats-eye", metal: "silver", finger: "middle", day: 4 },
};

const ROLES = [["life", 1], ["benefic", 5], ["lucky", 9]];

/**
 * @returns {{ stones: {role, house, graha, gem, metal, finger, day}[], avoid: {graha, gem}[], askFirst: {graha, gem}[] }}
 *   `askFirst` holds the stones of Rahu and Ketu, which own no rashi: tradition gives them only after a full look at the chart.
 */
export function gemsFor(lagnaRashi) {
  const lordOf = (house) => RASHI_LORDS[(lagnaRashi + house - 1) % 12];
  const stones = ROLES.map(([role, house]) => ({ role, house, graha: lordOf(house), ...GEMS[lordOf(house)] }));
  const worn = stones.map((s) => s.graha), named = (graha) => ({ graha, gem: GEMS[graha].gem });
  // A lord of the 6th, 8th or 12th that also owns the 1st, 5th or 9th is not avoided.
  const avoid = [...new Set([6, 8, 12].map(lordOf))].filter((p) => !worn.includes(p));
  return { stones, avoid: avoid.map(named), askFirst: ["rahu", "ketu"].map(named) };
}
