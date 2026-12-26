/** Birth charts as SVG, in the South Indian and the North Indian way. Every rashi stays a real shape that can be clicked. */
import { s } from "./dom.js";

const GRAHAS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];

/* South Indian: the rashis never move. Column and row of each, Mesham first. */
const CELLS = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];

/* North Indian: the houses never move. Outline, middle for the names, and where the number of the rashi goes. */
const HOUSES = [
  ["300,0 150,150 300,300 450,150", [300, 138], [300, 272]], ["0,0 300,0 150,150", [150, 46], [150, 132]], ["0,0 150,150 0,300", [50, 146], [130, 156]],
  ["0,300 150,150 300,300 150,450", [138, 300], [270, 306]], ["0,300 150,450 0,600", [50, 446], [130, 456]], ["0,600 150,450 300,600", [150, 556], [150, 482]],
  ["300,600 150,450 300,300 450,450", [300, 462], [300, 342]], ["300,600 450,450 600,600", [450, 556], [450, 482]], ["600,600 450,450 600,300", [550, 446], [470, 456]],
  ["600,300 450,450 300,300 450,150", [462, 300], [330, 306]], ["600,300 450,150 600,0", [550, 146], [470, 156]], ["600,0 450,150 300,0", [450, 46], [450, 132]],
];

/** Names under each other. Many grahas in one house: smaller letters first, then two columns. */
function names(list, [x, y], { size, room }) {
  const cols = list.length > room + 1 ? 2 : 1, rows = Math.ceil(list.length / cols), font = cols === 2 ? size * 0.74 : list.length > room ? size * 0.84 : size, line = font * 1.24;
  return list.map(({ text, kind }, i) => s("text", {
    x: x + (cols === 2 ? (i % 2 ? 1 : -1) * font * 2.1 : 0), y: y - ((rows - 1) * line) / 2 + Math.floor(i / cols) * line + font * 0.36, "font-size": font, class: `chart-${kind}`,
  }, text));
}

/**
 * @param o.lagna    rashi of the lagna, 0 to 11
 * @param o.rashis   { sun: 8, moon: 3, ... } rashi of each graha
 * @param o.retro    grahas that move backwards
 * @param o.words    { rashis: [12], grahas: {...}, lagna, retroMark }
 * @param o.style    "south" or "north"
 * @param o.short    { sun: "Su", ... } for small charts
 * @param o.centre   up to three lines for the middle of a South Indian chart
 * @param o.chosen   house that is open, 1 to 12
 * @param o.onHouse  called with the house that was clicked
 */
export function chart({ lagna, rashis, retro = [], words, style = "south", short, centre = [], label, chosen, onHouse }) {
  const inRashi = (r) => [
    ...(r === lagna ? [{ text: short ? short.lagna : words.lagna, kind: "lagna" }] : []),
    ...GRAHAS.filter((g) => rashis[g] === r).map((g) => ({ text: (short ?? words.grahas)[g] + (retro.includes(g) ? ` ${words.retroMark}` : ""), kind: "graha" })),
  ];
  const size = short ? 30 : 23, parts = [s("title", null, label)];
  const part = (house, shape, ...rest) => s("g", { class: `chart-part${house === 1 ? " is-lagna" : ""}${house === chosen ? " is-open" : ""}`, on: onHouse && { click: () => onHouse(house) } }, shape, rest);

  if (style === "south") {
    CELLS.forEach(([c, r], i) => {
      const house = ((i - lagna + 12) % 12) + 1, x = c * 150, y = r * 150;
      parts.push(part(house, s("rect", { x, y, width: 150, height: 150 }),
        house === 1 && s("path", { class: "chart-mark", d: `M${x} ${y + 34}L${x + 34} ${y}` }),
        !short && s("text", { x: x + 141, y: y + 139, class: "chart-rashi", "text-anchor": "end" }, words.rashis[i]),
        names(inRashi(i), [x + 75, y + (short ? 75 : 62)], { size, room: 4 })));
    });
    centre.filter(Boolean).forEach((line, i, all) => parts.push(s("text", { x: 300, y: 300 + (i - (all.length - 1) / 2) * (short ? 44 : 34) + 8, class: i ? "chart-centre-small" : "chart-centre", "font-size": short ? (i ? 28 : 38) : undefined }, line)));
  } else {
    HOUSES.forEach(([points, middle, corner], i) => {
      const r = (lagna + i) % 12, wide = [1, 5, 7, 11].includes(i);
      parts.push(part(i + 1, s("polygon", { points }), s("text", { x: corner[0], y: corner[1] + 5, class: "chart-number", "font-size": short ? 26 : undefined }, r + 1), names(inRashi(r), middle, { size: short ? 27 : 21, room: wide ? 2 : 4 })));
    });
  }
  return s("svg", { viewBox: "-2 -2 604 604", role: "img", class: `chart chart-${style}${short ? " chart-small" : ""}${onHouse ? " chart-live" : ""}` }, parts);
}
