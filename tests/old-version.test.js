/** A page of another version still gets its files. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequestGet } from "../functions/a/[[path]].js";

const files = { "/version.json": ['{"version":"aaaaaaaaaa"}', "application/json"], "/a/aaaaaaaaaa/scripts/site.js": ["live()", "text/javascript"] };
const ASSETS = { fetch: async (url) => { const f = files[new URL(url).pathname]; return f ? new Response(f[0], { headers: { "Content-Type": f[1], "Cache-Control": "public, max-age=31536000, immutable" } }) : new Response("no", { status: 404 }); } };
const get = (path) => onRequestGet({ request: new Request(`https://misterpandit.com/a/${path}`), params: { path: path.split("/") }, env: { ASSETS } });

test("gives the same file from the live version, and does not let it be stored", async () => {
  const r = await get("bbbbbbbbbb/scripts/site.js");
  assert.equal(r.status, 200);
  assert.equal(await r.text(), "live()");
  assert.equal(r.headers.get("Content-Type"), "text/javascript");
  assert.equal(r.headers.get("Cache-Control"), "no-store");
});

test("says not found for a file that is gone, and for an address that is not ours", async () => {
  for (const path of ["bbbbbbbbbb/scripts/gone.js", "bbbbbbbbbb", "wp-admin/setup.php", "../version.json"]) {
    const r = await get(path);
    assert.equal(r.status, 404, path);
    assert.equal(r.headers.get("Cache-Control"), "no-store");
  }
});
