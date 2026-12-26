/**
 * Sheets of cut-out pictures (src/art). Every sheet is one row of equal cells.
 *   leaves     10 mango leaves, hanging from the top of the cell
 *   marigolds  8 flower heads
 *   grahas     8 bodies; the ball is half as wide as its cell, so that the rings of Shani fit
 *   rashis     12 signs in gold
 */
export const LEAVES = 10, MARIGOLDS = 8;
export const BODIES = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "earth"];
export const artUrl = (name) => new URL(`../../art/${name}.webp`, import.meta.url).href;

const sheets = new Map();
/** The picture, ready to be drawn. The same promise for everybody who asks. */
export function sheet(name) {
  if (!sheets.has(name)) { const img = new Image(); img.src = artUrl(name); sheets.set(name, img.decode().then(() => img)); }
  return sheets.get(name);
}
/** Draws cell `i` of a sheet with its middle at x, y. */
export function stamp(pen, img, cells, i, x, y, wide, turn = 0) {
  const w = img.naturalWidth / cells, tall = (wide * img.naturalHeight) / w;
  if (!turn) { pen.drawImage(img, i * w, 0, w, img.naturalHeight, x - wide / 2, y - tall / 2, wide, tall); return; }
  pen.save(); pen.translate(x, y); pen.rotate(turn); pen.drawImage(img, i * w, 0, w, img.naturalHeight, -wide / 2, -tall / 2, wide, tall); pen.restore();
}
/** The same numbers every time, so that a drawing looks the same on every visit. */
export const steady = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
