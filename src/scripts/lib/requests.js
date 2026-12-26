/** Talks to /api/enquiry. When it is not connected to a database it says so, and the pages show "opens soon". */
import { locale } from "./app.js";
export async function isOpen() {
  try { const r = await fetch("/api/enquiry", { headers: { Accept: "application/json" } }); return r.ok && (await r.json()).open === true; } catch { return false; }
}
/** @returns the request number, or null when it was not saved */
export async function sendRequest(data) {
  try {
    const r = await fetch("/api/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, locale }) });
    return r.ok ? (await r.json()).id : null;
  } catch { return null; }
}
