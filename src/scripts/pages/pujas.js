/** Catalogue: search and occasion filter. Both are kept in the address. */
import { $, $$ } from "../lib/dom.js";
import { say } from "../lib/app.js";

const root = $("[data-catalogue]"), q = $("[data-q]", root), found = $("[data-found]", root), none = $("[data-nothing]", root);
const cards = $$(".cards > li", root), picks = $$("input[name=occasion]", root);
const start = new URLSearchParams(location.search);
q.value = start.get("q") ?? "";
const first = picks.find((p) => p.value === start.get("for")); if (first) first.checked = true;

/* Many Telugu words are spelled in several ways in English. Both sides are brought to one spelling. */
const simple = (x) => x.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]/g, "").replace(/pooja|puja/g, "puja").replace(/grih?a|gruha|gruh/g, "gruha").replace(/th/g, "t").replace(/sh/g, "s").replace(/ee/g, "i").replace(/oo/g, "u").replace(/v/g, "w").replace(/(.)\1/g, "$1").replace(/(am|a|e|ha)\b/g, "");
for (const c of cards) c.words = simple(c.dataset.words);

function filter() {
  const words = simple(q.value).split(" ").filter(Boolean), at = picks.find((p) => p.checked)?.value ?? "";
  let n = 0;
  for (const c of cards) { const ok = words.every((x) => c.words.includes(x)) && (!at || c.dataset.in.split(" ").includes(at)); c.hidden = !ok; if (ok) n++; }
  found.textContent = n === 1 ? found.dataset.one : say(found.dataset.many, { n });
  none.hidden = n > 0;
  const next = new URLSearchParams(); if (q.value.trim()) next.set("q", q.value.trim()); if (at) next.set("for", at);
  history.replaceState(null, "", next.size ? `?${next}` : location.pathname);
}
q.addEventListener("input", filter);
for (const p of picks) p.addEventListener("change", filter);
if (q.value || first) filter();
