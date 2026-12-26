/** Puja guide: the samagri ticks stay on this phone. */
import { $, $$ } from "../lib/dom.js";
import { memory, share } from "../lib/app.js";

const box = $("[data-samagri]"), key = `samagri.${box.dataset.samagri}`, ticks = $$("input", box), kept = new Set(memory.get(key, []));
for (const x of ticks) {
  x.checked = kept.has(x.value);
  x.addEventListener("change", () => { x.checked ? kept.add(x.value) : kept.delete(x.value); memory.set(key, [...kept]); });
}
$("[data-share]", box).addEventListener("click", async (e) => {
  const label = $("span", e.currentTarget), before = label.textContent;
  const left = ticks.filter((x) => !x.checked).map((x) => `- ${x.nextElementSibling.textContent}`);
  const how = await share(document.title, `${$("h1").textContent}\n${$("h2", box).textContent}:\n${left.join("\n")}`, location.href.split("#")[0]);
  if (how === "copied") { label.textContent = e.currentTarget?.dataset?.copied ?? $("[data-share]", box).dataset.copied; setTimeout(() => { label.textContent = before; }, 1800); }
});
