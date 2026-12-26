/** Runs on every page: the menu, lamps in photographs, and photographs that grow into the next page. */
import { $, $$, calm } from "./lib/dom.js";
import { memory } from "./lib/app.js";

const button = $(".menu-button"), sheet = $("#menu");
if (button && sheet) {
  const set = (open) => {
    button.setAttribute("aria-expanded", String(open));
    sheet.hidden = !open;
    document.body.style.overflow = open ? "hidden" : "";
  };
  button.addEventListener("click", () => set(sheet.hidden));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) { set(false); button.focus(); } });
  sheet.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
  matchMedia("(min-width: 1081px)").addEventListener("change", (e) => e.matches && set(false));
}
for (const a of $$("[data-lang]")) a.addEventListener("click", () => memory.set("language", a.dataset.lang));

for (const b of $$("[data-print]")) b.addEventListener("click", () => { const only = b.dataset.print, root = document.documentElement; if (only) { root.classList.add(only); addEventListener("afterprint", () => root.classList.remove(only), { once: true }); } window.print(); });

/* Lamps in photographs burn. */
if ($("[data-flames]") && !calm()) import("./lib/flames.js").then(({ light }) => { for (const img of $$("img[data-flames]")) light(img); });

/* A photograph that is tapped grows into the big photograph of the next page. Browsers that cannot do this just open the page. */
const names = (list, name) => { for (const el of list) el.style.viewTransitionName = name; };
document.addEventListener("click", (e) => {
  const ph = e.target.closest("a[href]")?.querySelector(".ph");
  if (ph && !e.ctrlKey && !e.metaKey && !e.shiftKey) { names($$(".top-photo"), "none"); names([ph], "photo"); }
});
addEventListener("pageshow", (e) => { if (e.persisted) names($$(".ph"), ""); });
