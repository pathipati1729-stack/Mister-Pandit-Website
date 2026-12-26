/** The request form's server part, against a real SQLite database with our own schema. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { onRequestGet, onRequestPost, readRequest } from "../functions/api/enquiry.js";

/** The few calls of Cloudflare D1 that we use, on top of node:sqlite. */
function database() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  const prepare = (sql) => {
    let values = {};
    const statement = { bind: (...v) => { values = Object.fromEntries(v.map((x, i) => [String(i + 1), x])); return statement; }, run: async () => db.prepare(sql).run(values), first: async () => db.prepare(sql).get(values) ?? null };
    return statement;
  };
  return { prepare, all: () => db.prepare("SELECT * FROM enquiries ORDER BY created_at").all(), age: (hours) => db.prepare("UPDATE enquiries SET created_at = ?").run(new Date(Date.now() - hours * 3600000).toISOString()) };
}
const puja = { kind: "puja", name: "Test Family", reach: "+91 90000 00000", puja: "gruhapravesam", date: "2027-02-14", pincode: "500032", language: "Telugu", agree: true, locale: "en" };
const post = (DB, body, { ip = "192.0.2.1", headers = {}, raw } = {}) => onRequestPost({ env: { DB }, request: new Request("https://misterpandit.com/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip, ...headers }, body: raw ?? JSON.stringify(body) }) });

test("says that requests are closed when there is no database", async () => {
  assert.deepEqual(await onRequestGet({ env: {} }).json(), { open: false });
  assert.deepEqual(await onRequestGet({ env: { DB: {} } }).json(), { open: true });
  const r = await post(undefined, puja);
  assert.equal(r.status, 503);
});
test("saves a puja request and gives its number", async () => {
  const DB = database(), r = await post(DB, puja), { id } = await r.json(), [row] = DB.all();
  assert.equal(r.status, 201);
  assert.match(id, /^MP-[2-9A-HJ-NP-Z]{6}$/);
  assert.equal(r.headers.get("Cache-Control"), "no-store");
  assert.deepEqual({ id: row.id, kind: row.kind, name: row.name, reach: row.reach, status: row.status, locale: row.locale }, { id, kind: "puja", name: "Test Family", reach: "+919000000000", status: "new", locale: "en" });
  assert.deepEqual(JSON.parse(row.details), { puja: "gruhapravesam", date: "2027-02-14", pincode: "500032", language: "Telugu" });
});
test("never stores the internet address, and wipes the visitor code after an hour", async () => {
  const DB = database();
  await post(DB, puja);
  assert.ok(!JSON.stringify(DB.all()).includes("192.0.2.1"));
  assert.match(DB.all()[0].visitor, /^[0-9a-f]{24}$/);
  DB.age(2);
  await post(DB, { ...puja, name: "Another Family" }, { ip: "192.0.2.2" });
  assert.deepEqual(DB.all().map((x) => x.visitor !== ""), [false, true]);
});
test("allows five requests an hour from one visitor", async () => {
  const DB = database(), codes = [];
  for (let i = 0; i < 6; i++) codes.push((await post(DB, puja)).status);
  assert.deepEqual(codes, [201, 201, 201, 201, 201, 429]);
  assert.equal((await post(DB, puja, { ip: "192.0.2.9" })).status, 201);
  DB.age(2);
  assert.equal((await post(DB, puja)).status, 201);
});
test("refuses what is incomplete or wrong, field by field", () => {
  const error = (change) => readRequest({ ...puja, ...change }).error;
  assert.equal(error({ kind: "other" }), "kind");
  assert.equal(error({ name: "   " }), "name");
  assert.equal(error({ reach: "12345" }), "reach");
  assert.equal(error({ reach: "someone@example.com" }), "reach");
  assert.equal(error({ pincode: "50003" }), "pincode");
  assert.equal(error({ date: "14-02-2027" }), "date");
  assert.equal(error({ agree: false }), "agree");
  assert.equal(readRequest({ kind: "message", name: "A", reach: "someone@example.com", message: "" }).error, "message");
  assert.equal(readRequest({ kind: "message", name: "A", reach: "someone@example.com", message: "Hello" }).error, undefined);
  for (const bad of [null, [], "text", 4]) assert.equal(readRequest(bad).error, "format");
});
test("cuts long text and drops unknown fields and control characters", () => {
  const r = readRequest({ ...puja, notes: "x".repeat(5000), admin: "yes", name: "A\u0000B" });
  assert.equal(r.rest.notes.length, 1000);
  assert.equal(r.rest.admin, undefined);
  assert.equal(r.name, "AB");
});
test("a filled hidden field means a robot: it gets an answer but nothing is saved", async () => {
  const DB = database(), r = await post(DB, { ...puja, website: "https://spam.example" });
  assert.equal(r.status, 200);
  assert.equal(DB.all().length, 0);
});
test("refuses other websites, other formats and very large requests", async () => {
  const DB = database();
  assert.equal((await post(DB, puja, { headers: { Origin: "https://other.example" } })).status, 403);
  assert.equal((await post(DB, puja, { headers: { Origin: "https://misterpandit.com" } })).status, 201);
  assert.equal((await post(DB, puja, { headers: { Origin: "null" } })).status, 403);
  assert.equal((await post(DB, puja, { headers: { "Content-Type": "text/plain" } })).status, 415);
  assert.equal((await post(DB, null, { raw: "{not json" })).status, 400);
  assert.equal((await post(DB, null, { raw: JSON.stringify({ ...puja, notes: "x".repeat(13000) }) })).status, 413);
  assert.equal(DB.all().length, 1);
});
test("text that looks like SQL is only text", async () => {
  const DB = database();
  await post(DB, { ...puja, name: "x'); DROP TABLE enquiries;--" });
  assert.equal(DB.all()[0].name, "x'); DROP TABLE enquiries;--");
});
test("a database fault gives a clear error and no false number", async () => {
  const broken = { prepare: () => ({ bind: () => ({ run: async () => { throw new Error("down"); }, first: async () => { throw new Error("down"); } }) }) };
  const log = console.error; console.error = () => {};
  const r = await post(broken, puja); console.error = log;
  assert.equal(r.status, 500);
  assert.deepEqual(await r.json(), { error: "server" });
});
