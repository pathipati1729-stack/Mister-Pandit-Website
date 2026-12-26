/** Long guide: marks the part you are reading in the list on the left. */
import { $$ } from "../lib/dom.js";
const links = new Map($$(".toc a").map((a) => [a.hash.slice(1), a]));
const seen = new Set();
const watch = new IntersectionObserver((list) => {
  for (const e of list) e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id);
  const now = [...links.keys()].find((id) => seen.has(id));
  if (now) for (const [id, a] of links) id === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
}, { rootMargin: "-20% 0px -60% 0px" });
for (const id of links.keys()) { const el = document.getElementById(id); if (el) watch.observe(el); }
