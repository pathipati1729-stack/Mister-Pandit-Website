/** The sky as a ring: twelve rashis with the nine grahas at their real places, drawn on a canvas that can be turned and tilted. */
import { calm } from "./dom.js";
import { GRAHAS, positions } from "../astro/core.js";
import { GRAHA_COLOURS } from "./graha-colours.js";
import { BODIES, sheet, stamp, steady } from "./art.js";

const DAY = 86400000;
export const FIRST = Date.UTC(1800, 0, 2), LAST = Date.UTC(2199, 11, 30);
/* Order of the old astronomers, from the Moon outwards. Rahu and Ketu have no body, so they sit on the ring itself. */
const ORBIT = { moon: 0.25, mercury: 0.34, venus: 0.43, sun: 0.53, mars: 0.63, jupiter: 0.73, saturn: 0.83, rahu: 0.92, ketu: 0.92 };
const SIZE = { sun: 0.088, moon: 0.055, mercury: 0.032, venus: 0.045, mars: 0.041, jupiter: 0.07, saturn: 0.054, earth: 0.062, rahu: 0.036, ketu: 0.036 };
/* The ring: inner edge, the line under the degree marks, outer edge. */
const INNER = 1, MARKS = 1.035, OUTER = 1.34;
/* Degrees a day, on average, and the most whole turns that are shown on a journey through time. */
const PACE = { sun: [0.9856, 4], moon: [13.176, 7], mars: [0.524, 3], mercury: [0.9856, 5], jupiter: [0.0831, 3], venus: [0.9856, 4], saturn: [0.0335, 3], rahu: [-0.053, 3], ketu: [-0.053, 3] };
const smooth = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

/**
 * @param o.names  { rashis: [12], grahas: {}, earth }
 * @param o.place  (width, height) => { x, y, unit }: the middle of the ring and its radius in pixels
 * @param o.stars  how many stars are drawn
 * @param o.drift  true when the ring should turn slowly by itself
 * @param o.lean   how far the ring is tilted at first: 0 is a full circle seen from above
 */
export function skyView(canvas, { names, place, stars: count = 170, drift = false, lean = 0.98 }) {
  const pen = canvas.getContext("2d");
  let at = new Date(), sky = positions(at), turn = -0.5, tilt = lean, wide = 0, high = 0, ratio = 1, queued = false, journey = 0, grab = null, seen = false, last = 0, rested = 0;

  const art = {};
  for (const name of ["grahas", "rashis"]) sheet(name).then((img) => { art[name] = img; later(); }, () => {});

  const next = steady(7);
  const stars = Array.from({ length: count }, () => ({ x: next(), y: next(), r: 0.4 + next() * 1.1, a: 0.18 + next() * 0.5, beat: next() * 6.3 }));

  let mid = { x: 0, y: 0, unit: 1 };
  /** A point of the flat ring, seen from the chosen side. The near edge looks bigger. */
  function see(lon, r) {
    const a = (-lon * Math.PI) / 180 + turn, x = Math.cos(a) * r, z = Math.sin(a) * r, depth = z * Math.sin(tilt), k = 3.4 / (3.4 - depth);
    return { x: mid.x + x * k * mid.unit, y: mid.y + z * Math.cos(tilt) * k * mid.unit, k, depth };
  }
  function ring(from, to, r1, r2) {
    pen.beginPath();
    for (let i = 0; i <= 10; i++) { const p = see(from + ((to - from) * i) / 10, r1); i ? pen.lineTo(p.x, p.y) : pen.moveTo(p.x, p.y); }
    for (let i = 10; i >= 0; i--) { const p = see(from + ((to - from) * i) / 10, r2); pen.lineTo(p.x, p.y); }
    pen.closePath();
  }
  function circle(r) { pen.beginPath(); for (let d = 0; d <= 360; d += 5) { const p = see(d, r); d ? pen.lineTo(p.x, p.y) : pen.moveTo(p.x, p.y); } }
  /** The twelve rashis as the engraved ring of an old astronomer's instrument, with a mark for every five degrees. */
  function ringOfSigns(home, small, family) {
    for (let i = 0; i < 12; i++) {
      ring(i * 30, i * 30 + 30, INNER, OUTER);
      pen.fillStyle = i === home ? "rgb(74 62 78 / .92)" : i % 2 ? "rgb(17 25 66 / .82)" : "rgb(26 36 86 / .82)"; pen.fill();
    }
    pen.strokeStyle = "#c79a4b"; pen.lineWidth = 0.8; pen.beginPath();
    for (let d = 0; d < 360; d += 5) { const a = see(d, INNER), b = see(d, d % 30 ? MARKS : OUTER); pen.moveTo(a.x, a.y); pen.lineTo(b.x, b.y); }
    pen.stroke();
    for (const [r, w] of [[INNER, 1.6], [MARKS, 0.7], [OUTER - 0.012, 0.7], [OUTER, 2]]) { circle(r); pen.lineWidth = w; pen.stroke(); }
    pen.textAlign = "center"; pen.textBaseline = "middle"; pen.strokeStyle = "rgb(14 21 58 / .9)"; pen.lineWidth = small ? 2.5 : 3.5; pen.lineJoin = "round"; signs.length = 0;
    for (let i = 0; i < 12; i++) {
      /* On the far side the ring looks narrow, so the emblem and the name become smaller there. */
      const at = i * 30 + 15, p = see(at, (MARKS + OUTER) / 2), a = see(at, MARKS), b = see(at, OUTER), full = 0.2 * mid.unit * p.k, name = (small ? 10 : 13) * p.k;
      const fit = Math.min(1, (Math.hypot(a.x - b.x, a.y - b.y) * 0.94) / (full + name)), size = full * fit, tall = Math.max(small ? 9.5 : 11, name * Math.sqrt(fit)), y = p.y + size * 0.5 - tall * 0.05;
      if (art.rashis) { pen.globalAlpha = i === home ? 1 : 0.86; stamp(pen, art.rashis, 12, i, p.x, p.y - tall * 0.52, size); pen.globalAlpha = 1; }
      pen.font = `500 ${tall.toFixed(1)}px ${family}`; pen.fillStyle = i === home ? "#ffe9bd" : "#e6d3a8"; pen.strokeText(names.rashis[i], p.x, y); pen.fillText(names.rashis[i], p.x, y);
      const half = pen.measureText(names.rashis[i]).width / 2; signs.push([p.x - half, y - tall * 0.5, p.x + half, y + tall * 0.5]);
    }
  }
  function halo(x, y, from, to, colour, strong) {
    const light = pen.createRadialGradient(x, y, from, x, y, to); light.addColorStop(0, `rgb(${colour} / ${strong})`); light.addColorStop(0.4, `rgb(${colour} / ${strong * 0.28})`); light.addColorStop(1, `rgb(${colour} / 0)`);
    pen.fillStyle = light; pen.beginPath(); pen.arc(x, y, to, 0, 7); pen.fill();
  }
  /** Rahu and Ketu have no body. They are the places where eclipses happen, so each one is a dark disc with a rim of light. */
  function shadow(x, y, r, colour) {
    halo(x, y, r * 0.8, r * 2.3, colour, 0.75);
    pen.fillStyle = "#05070f"; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill();
    pen.strokeStyle = `rgb(${colour} / .95)`; pen.lineWidth = Math.max(1, r * 0.14); pen.beginPath(); pen.arc(x, y, r, 2.4, 5.6); pen.stroke();
  }
  function draw() {
    queued = false;
    if (!wide) return;
    canvas.classList.add("is-drawn");
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, wide, high);
    const beat = performance.now() / 900;
    for (const x of stars) { pen.globalAlpha = x.a * (drift ? 0.8 + 0.2 * Math.sin(beat + x.beat) : 1); pen.fillStyle = "#dfe6ff"; pen.beginPath(); pen.arc(x.x * wide, x.y * high, x.r, 0, 7); pen.fill(); }
    pen.globalAlpha = 1;
    const home = Math.floor(sky.moon.lon / 30) % 12, small = mid.unit < 175, family = getComputedStyle(document.body).fontFamily;
    ringOfSigns(home, small, family);
    pen.strokeStyle = "rgb(226 190 120 / .2)"; pen.lineWidth = 1;
    for (const r of new Set(Object.values(ORBIT))) { circle(r); pen.stroke(); }

    const items = [{ earth: true, ...see(0, 0) }, ...Object.values(sky).map((g) => ({ g, ...see(g.lon, ORBIT[g.graha]) }))].sort((a, b) => a.depth - b.depth), balls = [];
    const radius = ({ g, earth, k }) => SIZE[earth ? "earth" : g.graha] * mid.unit * k;
    for (const item of items) {
      const { g, x, y } = item, id = g?.graha ?? "earth", r = radius(item);
      if (g) { const e = see(g.lon, INNER); pen.strokeStyle = "rgb(236 205 140 / .4)"; pen.lineWidth = 1; pen.setLineDash([1.5, 4]); pen.beginPath(); pen.moveTo(x, y); pen.lineTo(e.x, e.y); pen.stroke(); pen.setLineDash([]); }
      if (id === "sun") { pen.globalCompositeOperation = "lighter"; halo(x, y, r * 0.7, r * 4.4, "255 176 64", 0.42); halo(x, y, r * 0.8, r * 1.9, "255 214 130", 0.6); pen.globalCompositeOperation = "source-over"; }
      if (id === "rahu" || id === "ketu") shadow(x, y, r, id === "rahu" ? "255 150 90" : "150 190 255");
      else if (art.grahas) stamp(pen, art.grahas, BODIES.length, BODIES.indexOf(id), x, y, r * 4);
      else { pen.fillStyle = GRAHA_COLOURS[id] ?? "#4d8fd6"; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); }
      balls.push([x - r, y - r, x + r, y + r]);
    }
    /* Each name goes below its graha, or above, right or left when that place is taken. The nearest graha chooses first. */
    const tall = small ? 11.5 : 15, taken = [...signs];
    pen.font = `600 ${tall}px ${family}`; pen.lineWidth = 4; pen.strokeStyle = "rgb(8 12 34 / .85)"; pen.lineJoin = "round"; pen.fillStyle = "#fff";
    for (const [i, item] of [...items.entries()].reverse()) {
      const { g, earth, x, y } = item, r = radius(item), name = earth ? names.earth : names.grahas[g.graha], half = pen.measureText(name).width / 2, gap = r + tall * 0.75;
      const places = [[x, y + gap], [x, y - gap], [x + r + half + 6, y], [x - r - half - 6, y], [x + r + half + 4, y + gap], [x - r - half - 4, y - gap], [x + r + half + 4, y - gap], [x - r - half - 4, y + gap]];
      const box = ([cx, cy]) => [cx - half - 2, cy - tall * 0.55, cx + half + 2, cy + tall * 0.55];
      const hits = (a) => [...taken, ...balls.filter((_, j) => j !== i)].filter((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]).length;
      /* While the ring turns, a name keeps the side it had, so that names do not jump about. */
      const key = earth ? "earth" : g.graha, scores = places.map((c) => hits(box(c))), old = side.get(key) ?? 0;
      const pick = scores[old] <= Math.min(...scores) ? old : scores.indexOf(Math.min(...scores));
      side.set(key, pick); taken.push(box(places[pick])); pen.strokeText(name, ...places[pick]); pen.fillText(name, ...places[pick]);
    }
  }
  const side = new Map(), signs = [];
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  /* Slow turning, only while somebody can see it and nobody holds it. */
  function float(now) {
    if (!seen || document.hidden) { last = 0; return; }
    requestAnimationFrame(float);
    const passed = last ? Math.min(60, now - last) : 0;
    if (passed && passed < 30) return;
    last = now;
    if (!grab && !journey && now - rested > 1600) turn += passed * 0.000045;
    if (!grab) draw();
  }
  if (drift && !calm()) {
    const start = () => { if (seen && !document.hidden && !last) requestAnimationFrame(float); };
    new IntersectionObserver(([x]) => { seen = x.isIntersecting; start(); }).observe(canvas);
    document.addEventListener("visibilitychange", start);
  }

  canvas.addEventListener("pointerdown", (e) => { grab = { x: e.clientX, y: e.clientY, turn, tilt }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => { if (!grab) return; turn = grab.turn - (e.clientX - grab.x) / 180; tilt = Math.min(1.35, Math.max(0, grab.tilt - (e.clientY - grab.y) / 220)); later(); });
  for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, () => { grab = null; rested = performance.now(); });
  canvas.addEventListener("keydown", (e) => { const move = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (!move) return; e.preventDefault(); turn += move[0]; tilt = Math.min(1.35, Math.max(0, tilt + move[1])); rested = performance.now(); later(); });
  new ResizeObserver(() => {
    wide = canvas.clientWidth; high = canvas.clientHeight; ratio = Math.min(2, devicePixelRatio || 1); mid = place(wide, high);
    canvas.width = Math.round(wide * ratio); canvas.height = Math.round(high * ratio); draw();
  }).observe(canvas);

  const show = (date) => { cancelAnimationFrame(journey); journey = 0; at = new Date(Math.min(LAST, Math.max(FIRST, date.getTime()))); sky = positions(at); later(); return sky; };
  /** Runs the sky to another moment. `onDate` gets the date on the way, `done` the sky of the end. */
  function travel(to, { onDate, done } = {}) {
    const start = performance.now(), from = at, before = sky, after = positions(to), days = (to - from) / DAY;
    if (calm() || Math.abs(days) < 0.01) { show(to); onDate?.(to); done?.(after); return; }
    cancelAnimationFrame(journey);
    const long = Math.min(4600, 1500 + Math.abs(days) * 0.32);
    const way = GRAHAS.map((g) => { const [pace, most] = PACE[g], turns = Math.max(-most, Math.min(most, (pace * days) / 360)), rest = after[g].lon - before[g].lon; return [g, before[g].lon, Math.round((turns * 360 - rest) / 360) * 360 + rest]; });
    const step = (now) => {
      const p = Math.min(1, (now - start) / long), e = smooth(p);
      if (p === 1) { journey = 0; show(to); onDate?.(to); done?.(after); return; }
      sky = Object.fromEntries(way.map(([g, lon, all]) => [g, { ...before[g], lon: (((lon + all * e) % 360) + 360) % 360 }]));
      onDate?.(new Date(from.getTime() + (to - from) * e)); draw();
      journey = requestAnimationFrame(step);
    };
    journey = requestAnimationFrame(step);
  }
  return {
    show, travel,
    /** A slow first turn shows that the ring can be moved. */
    greet() { if (calm()) return; const start = performance.now(), from = turn, go = (now) => { const p = Math.min(1, (now - start) / 1600); if (grab) return; turn = from + 0.5 * (1 - (1 - p) ** 3); later(); if (p < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); },
    get date() { return at; },
  };
}
