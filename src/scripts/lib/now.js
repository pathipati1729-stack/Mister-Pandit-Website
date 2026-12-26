/** What is running at this moment, and what comes next. Times to avoid are named before good times. */
export function rightNow(p, now = new Date()) {
  const list = [
    ["rahu", "bad", p.rahuKalam], ["yama", "bad", p.yamagandam], ...p.durmuhurtham.map((x) => ["dur", "bad", x]), ...p.varjyam.map((x) => ["varjyam", "bad", x]),
    ["gulika", "mid", p.gulika], ["abhijit", "good", p.abhijit], ...p.amritaKalam.map((x) => ["amrita", "good", x]), ["brahma", "good", p.brahmaMuhurtham],
  ].filter(([, , x]) => x).map(([name, kind, x]) => ({ name, kind, start: x.start, end: x.end }));
  const running = list.find((x) => x.start <= now && now < x.end);
  if (running) return running;
  const next = list.filter((x) => x.kind === "bad" && x.start > now).sort((a, b) => a.start - b.start)[0];
  return next ? { ...next, kind: "next" } : { kind: "free" };
}
