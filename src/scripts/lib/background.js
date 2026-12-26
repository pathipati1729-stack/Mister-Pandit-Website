/** Festivals and months take many sums. A worker does them, so that the page can still be scrolled and tapped. */
const open = new Map();
let worker, count = 0;

/** For browsers that have no module workers. */
const here = async (job, values) => (await import("../astro/calendar.js"))[job](...values);
function start() {
  const w = new Worker(new URL("../astro/worker.js", import.meta.url), { type: "module" });
  w.onmessage = ({ data: [id, result, fault] }) => { const x = open.get(id); open.delete(id); if (fault) x.no(new Error(fault)); else x.yes(result); };
  w.onerror = () => { worker = null; const waiting = [...open.values()]; open.clear(); for (const x of waiting) here(x.job, x.values).then(x.yes, x.no); };
  return w;
}
/** @param job "festivals", "monthDays" or "observancesBetween", with the values that this function of astro/calendar.js takes */
export function work(job, ...values) {
  if (worker === undefined) try { worker = start(); } catch { worker = null; }
  if (!worker) return here(job, values);
  return new Promise((yes, no) => { open.set(++count, { yes, no, job, values }); worker.postMessage([count, job, values]); });
}
