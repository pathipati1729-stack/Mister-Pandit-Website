/** A thoranam: a rope of marigolds with one mango leaf for every day that is left. On a Sunday a short string of flowers hangs there. */
import { h, put } from "./dom.js";
import { LEAVES, MARIGOLDS, artUrl, sheet, stamp, steady } from "./art.js";

/** @param days [{ sunday, label }] one for each day, today first */
export async function thoranam(box, days, label) {
  const [flowers] = await Promise.all([sheet("marigolds"), sheet("leaves")]);
  const cell = (name, cells, i) => ({ "background-image": `url("${artUrl(name)}")`, "background-size": `${cells * 100}% 100%`, "background-position": `${(i / (cells - 1)) * 100}% 0` });
  let done = 0;
  const draw = () => {
    const w = box.clientWidth;
    if (!w || w === done) return;
    done = w;
    const next = steady(11), n = days.length, bud = Math.max(19, Math.min(34, w / 40)), gap = Math.min(96, (w - bud) / n), start = (w - gap * (n - 1)) / 2;
    const leaf = Math.max(26, Math.min(74, gap * 1.25)), sag = Math.min(46, w * 0.034) + 6, tall = leaf * 2.73;
    const rope = (x) => bud * 0.62 + sag * (1 - ((2 * x) / w - 1) ** 2), high = Math.ceil(bud * 0.62 + sag + tall + 8);

    const ratio = Math.min(2, devicePixelRatio || 1), canvas = h("canvas", { width: Math.round(w * ratio), height: Math.round((sag + bud * 1.9) * ratio), css: { width: `${w}px`, height: `${sag + bud * 1.9}px` } }), pen = canvas.getContext("2d");
    pen.scale(ratio, ratio); pen.shadowColor = "rgb(60 30 0 / .3)"; pen.shadowBlur = 5 * ratio; pen.shadowOffsetY = 3 * ratio;
    const heads = Math.ceil(w / (bud * 0.62)) + 1;
    /* Every second flower first, then the others over them, as on a real string. */
    for (const odd of [0, 1]) for (let i = odd; i <= heads; i += 2) { const x = (i / heads) * w; stamp(pen, flowers, MARIGOLDS, Math.floor(next() * MARIGOLDS), x, rope(x) + (next() - 0.5) * bud * 0.12, bud * (0.94 + next() * 0.2), next() * 6.3); }

    const hung = days.map((d, i) => {
      const x = start + gap * i, css = { left: `${x.toFixed(1)}px`, top: `${rope(x).toFixed(1)}px`, "--late": `${(-next() * 6).toFixed(2)}s`, "--lean": `${((next() - 0.5) * 5).toFixed(1)}deg` };
      if (!d.sunday) return h("i", { class: "sway", title: d.label, css: { ...css, ...cell("leaves", LEAVES, (i * 7 + Math.floor(next() * 3)) % LEAVES), width: `${leaf}px`, height: `${tall}px`, "margin-left": `${-leaf / 2}px` } });
      const size = Math.min(bud, leaf * 0.9);
      return h("i", { class: "sway string", title: d.label, css }, [1, 0.96, 0.9, 0.8, 0.66].map((k, j) => h("i", { css: { ...cell("marigolds", MARIGOLDS, Math.floor(next() * MARIGOLDS)), width: `${size * k}px`, height: `${size * k}px`, "margin-top": `${j ? -size * 0.2 : size * 0.3}px`, rotate: `${Math.floor(next() * 360)}deg` } })));
    });
    box.style.height = `${high}px`; box.setAttribute("role", "img"); box.setAttribute("aria-label", label);
    put(box, hung, canvas);
  };
  /* The observer also calls once at the start, when the browser knows the width anyway. */
  new ResizeObserver(draw).observe(box);
}
