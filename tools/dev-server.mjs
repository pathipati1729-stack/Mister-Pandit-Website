/**
 * Shows dist/ the way Cloudflare Pages does: addresses without .html, _headers, _redirects,
 * 404.html and the functions.
 *   node tools/dev-server.mjs [port]            requests are closed (no database)
 *   node tools/dev-server.mjs [port] --open     requests go into a small in-memory database
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliCompressSync, constants } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const port = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? process.env.PORT ?? 4173);
const open = process.argv.includes("--open");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".webmanifest": "application/manifest+json" };

function rules() {
  const list = [];
  if (!existsSync(join(dist, "_headers"))) return list;
  for (const line of readFileSync(join(dist, "_headers"), "utf8").split("\n")) {
    if (/^\S/.test(line)) list.push({ path: line.trim(), headers: {} });
    else if (line.trim()) { const [name, ...rest] = line.trim().split(":"); list.at(-1).headers[name] = rest.join(":").trim(); }
  }
  return list.filter((r) => r.path.startsWith("/"));
}
const redirects = () => (existsSync(join(dist, "_redirects")) ? readFileSync(join(dist, "_redirects"), "utf8").split("\n").filter(Boolean).map((l) => l.trim().split(/\s+/)) : []);
const matches = (pattern, path) => (pattern.endsWith("*") ? path.startsWith(pattern.slice(0, -1)) : pattern === path);
const file = (p) => existsSync(p) && statSync(p).isFile();

/** Just enough of Cloudflare D1 for the enquiry function. */
const rows = [];
const db = { prepare: (sql) => ({ bind: (...v) => ({
  async run() { rows.push(v); console.log("saved", sql.slice(0, 40), v); return { success: true }; },
  async first() { return { n: rows.filter((r) => r.includes(v[0])).length }; },
}) }) };

/** Text goes over the line in the same small form as from Cloudflare, so that measured loading times are true. */
const packed = new Map();
function small(name, body) {
  const key = `${name}|${existsSync(name) ? statSync(name).mtimeMs : 0}`;
  if (!packed.has(key)) packed.set(key, brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }));
  return packed.get(key);
}

createServer(async (req, res) => {
  const { pathname, search } = new URL(req.url, "http://localhost");
  let path = decodeURIComponent(pathname);
  if (path.startsWith("/api/")) {
    const fn = join(root, "functions", `${path.slice(1)}.js`);
    if (!file(fn)) { res.writeHead(404).end(); return; }
    const chunks = []; for await (const x of req) chunks.push(x);
    const mod = await import(`file://${fn.replace(/\\/g, "/")}?t=${statSync(fn).mtimeMs}`);
    const request = new Request(`http://localhost:${port}${path}${search}`, { method: req.method, headers: { ...req.headers, "CF-Connecting-IP": "127.0.0.1" }, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const handler = mod[`onRequest${req.method[0]}${req.method.slice(1).toLowerCase()}`] ?? mod.onRequest;
    const answer = handler ? await handler({ request, env: open ? { DB: db } : {} }) : new Response(null, { status: 405 });
    res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
    return;
  }
  if (path.startsWith("/a/") && !path.startsWith(`/a/${JSON.parse(readFileSync(join(dist, "version.json"), "utf8")).version}/`)) {
    const { onRequestGet } = await import("../functions/a/[[path]].js");
    const ASSETS = { fetch: async (url) => { const p = join(dist, decodeURIComponent(new URL(url).pathname)); return p.startsWith(dist) && file(p) ? new Response(readFileSync(p), { headers: { "Content-Type": TYPES[extname(p)] ?? "application/octet-stream" } }) : new Response(null, { status: 404 }); } };
    const answer = await onRequestGet({ request: new Request(`http://localhost:${port}${path}`), params: { path: path.slice(3).split("/") }, env: { ASSETS } });
    res.writeHead(answer.status, Object.fromEntries(answer.headers)).end(Buffer.from(await answer.arrayBuffer()));
    return;
  }
  const to = redirects().find(([from]) => matches(from, path));
  if (to) { res.writeHead(Number(to[2] ?? 302), { Location: to[1] }).end(); return; }
  if (path.length > 1 && path.endsWith("/")) { res.writeHead(308, { Location: path.slice(0, -1) + search }).end(); return; }
  const target = normalize(join(dist, path));
  const found = [target, `${target}.html`, join(target, "index.html")].find((p) => p.startsWith(dist) && file(p));
  const headers = Object.assign({}, ...rules().filter((r) => matches(r.path, path)).map((r) => r.headers));
  delete headers["Strict-Transport-Security"];
  const send = found ?? join(dist, "404.html");
  Object.assign(headers, { "Content-Type": TYPES[extname(send)] ?? "application/octet-stream", ...headers });
  let body = file(send) ? readFileSync(send) : "Not found";
  if (/text|json|javascript|svg/.test(headers["Content-Type"]) && /\bbr\b/.test(req.headers["accept-encoding"] ?? "")) { body = small(send, body); headers["Content-Encoding"] = "br"; }
  res.writeHead(found ? 200 : 404, headers).end(body);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}  ${open ? "(requests open)" : "(requests closed)"}`));
