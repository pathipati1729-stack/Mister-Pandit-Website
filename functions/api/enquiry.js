/**
 * Puja requests and messages from the website (Cloudflare Pages Function).
 *
 *   GET  /api/enquiry   { "open": true } only when the D1 database is connected
 *   POST /api/enquiry   saves one request, answers { "id": "MP-7K3QW9" }
 *
 * Needs a D1 binding called DB with the table in db/schema.sql. Without it the
 * website shows "requests open soon"; it never pretends that something was sent.
 */
const PER_HOUR = 5;
const LIMITS = { name: 80, reach: 120, topic: 60, message: 2000, website: 200, locale: 5, puja: 60, date: 10, time: 5, venue: 20, pincode: 6, language: 20, people: 5, samagri: 30, notes: 1000 };

const answer = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const clean = (value, max) => String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);

/** Keeps only the fields we know, each cut to its longest allowed length. */
export function readRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "format" };
  const kind = body.kind === "puja" || body.kind === "message" ? body.kind : null;
  if (!kind) return { error: "kind" };
  const data = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, clean(body[k], max)]).filter(([, v]) => v));
  if (data.website) return { robot: true };
  if (!data.name) return { error: "name" };
  const phone = (data.reach ?? "").replace(/[\s()-]/g, "");
  const isPhone = /^\+?\d{8,15}$/.test(phone), isMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.reach ?? "");
  if (!(isPhone || (kind === "message" && isMail))) return { error: "reach" };
  if (kind === "message" && !data.message) return { error: "message" };
  if (data.pincode && !/^\d{6}$/.test(data.pincode)) return { error: "pincode" };
  if (data.date && !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) return { error: "date" };
  if (kind === "puja" && body.agree !== true) return { error: "agree" };
  const { name, reach, locale = "en", ...rest } = data;
  return { kind, name, reach: isPhone ? phone : reach, locale, rest };
}

const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const makeId = () => `MP-${[...crypto.getRandomValues(new Uint8Array(6))].map((x) => LETTERS[x % LETTERS.length]).join("")}`;
/**
 * Counts requests from one visitor without keeping the address. A code like this could still be
 * worked back to an address by trying them all, so it is wiped as soon as it is no longer needed.
 */
async function visitorCode(request, now) {
  const bytes = new TextEncoder().encode(`${now.toISOString().slice(0, 10)}|${request.headers.get("CF-Connecting-IP") ?? ""}`);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export const onRequestGet = ({ env }) => answer({ open: Boolean(env.DB) });

export async function onRequestPost({ request, env }) {
  if (!env.DB) return answer({ error: "closed" }, 503);
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return answer({ error: "origin" }, 403);
  if (!/^application\/json/i.test(request.headers.get("Content-Type") ?? "")) return answer({ error: "format" }, 415);
  if (Number(request.headers.get("Content-Length") ?? 0) > 12000) return answer({ error: "size" }, 413);
  let body;
  try { const text = await request.text(); if (text.length > 12000) return answer({ error: "size" }, 413); body = JSON.parse(text); } catch { return answer({ error: "format" }, 400); }

  const r = readRequest(body);
  if (r.robot) return answer({ id: makeId() });
  if (r.error) return answer({ error: r.error }, 400);
  const now = new Date(), code = await visitorCode(request, now);
  try {
    const hourAgo = new Date(now - 3600000).toISOString();
    await env.DB.prepare("UPDATE enquiries SET visitor = '' WHERE visitor <> '' AND created_at <= ?1").bind(hourAgo).run();
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE visitor = ?1 AND created_at > ?2").bind(code, hourAgo).first();
    if ((recent?.n ?? 0) >= PER_HOUR) return answer({ error: "slow" }, 429);
    const id = makeId();
    await env.DB.prepare("INSERT INTO enquiries (id, created_at, kind, name, reach, locale, details, visitor) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)")
      .bind(id, now.toISOString(), r.kind, r.name, r.reach, r.locale, JSON.stringify(r.rest), code).run();
    return answer({ id }, 201);
  } catch (error) {
    console.error("enquiry not saved", error?.message);
    return answer({ error: "server" }, 500);
  }
}
