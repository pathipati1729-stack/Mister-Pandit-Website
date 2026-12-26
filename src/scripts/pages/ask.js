/** Finds the closest written answers. Nothing is sent anywhere. */
import { $, h, withArrow, put } from "../lib/dom.js";
import { link, text } from "../lib/app.js";

const form = $("[data-ask]"), out = $("[data-ask-results]"), input = $("input", form), answers = await text("answers");
const SMALL = new Set("a an the is are was be do does did can could we i you my our your me us it its in on at of for to from with and or if what when which who how why should will would have has had this that there any some need want please tell about".split(" "));
const SAME = { flat: "apartment", home: "house", warming: "gruhapravesam", housewarming: "gruhapravesam", griha: "gruhapravesam", pravesh: "gruhapravesam", wedding: "marriage", shaadi: "marriage", kid: "child", infant: "baby", newborn: "baby", naming: "namakaranam", items: "samagri", things: "samagri", list: "samagri", fire: "homam", havan: "homam", hawan: "homam", death: "remembrance", shraddham: "aabdhikam", horoscope: "kundali", jatakam: "kundali", janam: "kundali", priest: "pandit", purohit: "pandit", pujari: "pandit", cost: "price", fee: "price", dakshina: "price", date: "muhurtham", auspicious: "muhurtham" };
const root = (x) => x.replace(/(ies)$/, "y").replace(/(ing|ed|es|s)$/, "").replace(/(.)\1$/, "$1");
const words = (x) => x.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((y) => y && !SMALL.has(y)).flatMap((y) => (SAME[y] ? [root(y), root(SAME[y])] : [root(y)]));
const index = answers.map((a) => ({ a, q: new Set(words(a.q)), body: new Set(words(`${a.a} ${a.topic.replace("-", " ")}`)) }));
const rare = new Map();
for (const { q, body } of index) for (const x of new Set([...q, ...body])) rare.set(x, (rare.get(x) ?? 0) + 1);

function find(question) {
  const list = [...new Set(words(question))];
  return index.map(({ a, q, body }) => ({ a, score: list.reduce((n, x) => {
    const weight = Math.log(1 + answers.length / (rare.get(x) ?? answers.length));
    const near = (set) => set.has(x) || (x.length > 4 && [...set].some((y) => y.startsWith(x) || (y.length > 4 && x.startsWith(y))));
    return n + (near(q) ? 3 * weight : near(body) ? weight : 0);
  }, 0) })).filter((x) => x.score > 1.6).sort((x, y) => y.score - x.score).slice(0, 3);
}
function show() {
  const found = find(input.value);
  if (!input.value.trim()) { put(out); return; }
  put(out, h("div", { class: "ask-results" }, h("h2", null, found.length ? form.dataset.best : form.dataset.none), found.map(({ a }, i) => h("article", { class: i ? "answer" : "answer answer-first" }, h("h3", null, a.q), h("p", null, a.a),
    a.links?.length > 0 && h("p", { class: "faq-links" }, a.links.map((l) => h("a", { class: "more", href: link(l.href) }, withArrow(l.text))))))));
}
form.addEventListener("submit", (e) => { e.preventDefault(); show(); });
