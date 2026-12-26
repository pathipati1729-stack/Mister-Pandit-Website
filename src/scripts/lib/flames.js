/**
 * Lamps that burn. A photograph names its flames in data-flames: middle, wick,
 * width and height, in percent of the picture. The pixels of each flame sway a
 * little, as a real flame does, and a soft light breathes with it. Everything
 * else stays a photograph.
 */
import { h } from "./dom.js";

const sway = (t, seed) => Math.sin(t * 2.1 + seed) * 0.45 + Math.sin(t * 4.7 + seed * 2.1) * 0.33 + Math.sin(t * 10.3 + seed * 4.7) * 0.22;
const live = new Set();
let running = false, last = 0;

function frame(now) {
  running = live.size > 0 && !document.hidden;
  if (!running) return;
  requestAnimationFrame(frame);
  if (now - last < 32) return; // thirty pictures a second are enough for a flame
  last = now;
  for (const draw of live) draw(now / 1000);
}
const wake = () => { if (!running && live.size && !document.hidden) { running = true; requestAnimationFrame(frame); } };
document.addEventListener("visibilitychange", wake);

const seen = new IntersectionObserver((list) => {
  for (const { target, isIntersecting } of list) { if (isIntersecting && target.burn) live.add(target.burn); else live.delete(target.burn); }
  wake();
}, { rootMargin: "80px" });

/** One flame: a small canvas over the photograph, fading out at its edges. */
function flame(picture, [x, y, w, tall], { k, left, top }, seed) {
  const W = picture.naturalWidth, H = picture.naturalHeight, ratio = Math.min(2, devicePixelRatio || 1);
  const fw = (w * W) / 100, fh = (tall * H) / 100;
  const sx = (x * W) / 100 - fw * 1.5, sw = fw * 3, sy = (y * H) / 100 - fh * 1.5, sh = fh * 1.8;
  const cols = Math.max(2, Math.round(sw * k * ratio)), rows = Math.max(2, Math.round(sh * k * ratio));
  const canvas = h("canvas", { width: cols, height: rows, css: { left: `${left + sx * k}px`, top: `${top + sy * k}px`, width: `${sw * k}px`, height: `${sh * k}px` } });
  const mask = h("canvas", { width: cols, height: rows }), m = mask.getContext("2d"), soft = (m.setTransform(cols / 2, 0, 0, rows / 2, cols / 2, rows / 2), m.createRadialGradient(0, 0, 0.55, 0, 0, 1));
  soft.addColorStop(0, "#000"); soft.addColorStop(1, "rgb(0 0 0 / 0)"); m.fillStyle = soft; m.fillRect(-1, -1, 2, 2);
  const pen = canvas.getContext("2d"), wick = (rows * 1.5) / 1.8, high = rows / 1.8, step = sh / rows, reach = (cols / 3) * 0.42;
  return { canvas, draw(t) {
    const grow = 1 + 0.08 * sway(t * 0.9, seed + 3);
    pen.globalCompositeOperation = "source-over"; pen.clearRect(0, 0, cols, rows);
    for (let j = 0; j < rows; j++) {
      const up = (wick - j) / high; // 0 at the wick, 1 at the tip
      const from = up > 0 ? wick - (up / grow) * high : j, bend = up > 0 ? reach * Math.min(up, 1.3) ** 1.5 * sway(t - up * 0.24, seed) : 0;
      pen.drawImage(picture, sx, sy + from * step, sw, step, bend, j, cols, 1);
    }
    pen.globalCompositeOperation = "destination-in"; pen.drawImage(mask, 0, 0);
  } };
}

export function light(img) {
  const box = img.closest(".ph"), layer = h("div", { class: "flames", "aria-hidden": "true" });
  let picture, from = "", turn = 0;
  const lay = async () => {
    const mine = ++turn;
    if (!box.clientWidth) return;
    if (!img.complete || !img.currentSrc) { img.addEventListener("load", lay, { once: true }); return; }
    if (img.currentSrc !== from) {
      const next = new Image(); next.src = img.currentSrc;
      try { await next.decode(); } catch { return; }
      if (mine !== turn) return;
      picture = next; from = img.currentSrc;
    }
    const other = [...box.querySelectorAll("source")].find((x) => matchMedia(x.media).matches);
    const list = ((other ?? img).dataset.flames ?? "").split(";").filter(Boolean).map((f) => f.trim().split(/\s+/).map(Number));
    const W = picture.naturalWidth, H = picture.naturalHeight, w = box.clientWidth, high = box.clientHeight, k = Math.max(w / W, high / H);
    const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100), at = { k, left: (w - W * k) * px, top: (high - H * k) * py };
    seen.unobserve(box); live.delete(box.burn); layer.replaceChildren();
    /* On a very small picture the movement could not be seen. */
    const big = list.filter((f) => (f[3] * H * k) / 100 > 7);
    if (!big.length) { box.burn = null; return; }
    const flames = big.map((f, i) => flame(picture, f, at, 1 + i * 2.7));
    const middle = (n) => big.reduce((sum, f) => sum + f[n], 0) / big.length, size = Math.min(Math.max(...big.map((f) => (f[3] * H * k) / 100)) * 13, high * 0.75); // the light of a big flame stays inside the picture
    const glow = h("i", { css: { left: `${at.left + (middle(0) * W * k) / 100}px`, top: `${at.top + ((middle(1) - middle(3) / 2) * H * k) / 100}px`, width: `${size}px`, height: `${size}px` } });
    layer.append(glow, ...flames.map((f) => f.canvas));
    box.burn = (t) => { for (const f of flames) f.draw(t); glow.style.opacity = (0.74 + 0.26 * sway(t * 0.8, 1)).toFixed(3); };
    seen.observe(box);
  };
  box.append(layer);
  new ResizeObserver(lay).observe(box);
}
