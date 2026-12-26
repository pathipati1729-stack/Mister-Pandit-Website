/**
 * Files of another version (Cloudflare Pages Function).
 *
 * Styles, scripts, data and fonts live in /a/<version>/. After a new version is published, a page
 * that is still open asks for files of the old one, and for about a minute some Cloudflare servers
 * still have the old version while others have the new one. In both cases this function gives the
 * file with the same name from the version that this server has.
 *
 * Files of the version that is live never come here: dist/_routes.json leaves them to the file server.
 */
const missing = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" } });

export async function onRequestGet({ request, params, env }) {
  const [asked, ...rest] = params.path ?? [];
  if (!/^[0-9a-f]{10}$/.test(asked ?? "") || !rest.length) return missing();
  const live = await env.ASSETS.fetch(new URL("/version.json", request.url));
  if (!live.ok) return missing();
  const { version } = await live.json(), file = await env.ASSETS.fetch(new URL(`/a/${version}/${rest.map(encodeURIComponent).join("/")}`, request.url));
  if (!file.ok) return missing();
  /* Not stored, because the address belongs to another version. */
  const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  if (file.headers.has("Content-Type")) headers.set("Content-Type", file.headers.get("Content-Type"));
  return new Response(file.body, { headers });
}
