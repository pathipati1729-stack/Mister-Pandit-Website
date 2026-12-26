/** Tiny helpers for building page parts. Text is always set as text, never as HTML. */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function fill(el, props, kids) {
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "on") for (const [name, fn] of Object.entries(v)) el.addEventListener(name, fn);
    else if (k === "css") for (const [name, value] of Object.entries(v)) el.style.setProperty(name, value);
    else if (k === "value" || k === "checked" || k === "disabled" || k === "hidden" || k === "open") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...kids.flat(Infinity).filter((x) => x !== undefined && x !== null && x !== false));
  return el;
}
/** Replaces what is inside an element. Leaves out everything that is false or missing. */
export const put = (el, ...kids) => { el.replaceChildren(); return fill(el, null, kids); };
export const h = (tag, props, ...kids) => fill(document.createElement(tag), props, kids);
export const s = (tag, props, ...kids) => fill(document.createElementNS("http://www.w3.org/2000/svg", tag), props, kids);

const ICONS = {
  pin: ["M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0", "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6"],
  close: ["M18 6 6 18", "m6 6 12 12"], left: ["m15 18-6-6 6-6"], right: ["m9 18 6-6-6-6"], check: ["M20 6 9 17l-5-5"], plus: ["M5 12h14", "M12 5v14"], arrow: ["M5 12h14", "m12 5 7 7-7 7"],
};
export const icon = (name, size = 20) => s("svg", { class: "i", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 1.75, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }, ICONS[name].map((d) => s("path", { d })));
/** A text with an arrow behind it. The arrow never stands alone in the next line. */
export const withArrow = (text) => { const cut = text.lastIndexOf(" ") + 1; return [text.slice(0, cut), h("span", { class: "nowrap" }, text.slice(cut), icon("arrow", 18))]; };

/** Lets the browser paint before a long calculation starts. A tab in the background never paints, so we do not wait longer than a moment. */
export const breathe = () => new Promise((done) => { const late = setTimeout(done, 120); requestAnimationFrame(() => { clearTimeout(late); setTimeout(done, 0); }); });
/** Starts something shortly before it comes into view. */
export const whenNear = (el, start) => { if (!el) return; const look = new IntersectionObserver((list) => { if (list.some((x) => x.isIntersecting)) { look.disconnect(); start(); } }, { rootMargin: "600px 0px" }); look.observe(el); };
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
