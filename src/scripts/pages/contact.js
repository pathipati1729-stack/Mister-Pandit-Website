/** Contact form. It appears only when the site is ready to receive messages. */
import { $, $$ } from "../lib/dom.js";
import { isOpen, sendRequest } from "../lib/requests.js";

const form = $("[data-contact]"), note = $(".form-note", form);
if (await isOpen()) { form.hidden = false; for (const x of $$("[data-closed]")) x.hidden = true; }
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  for (const el of form.querySelectorAll("[required]")) el.setAttribute("aria-invalid", String(!el.value.trim()));
  const wrong = form.querySelector('[aria-invalid="true"]');
  if (wrong) { wrong.focus(); return; }
  const button = $("button", form), d = new FormData(form);
  button.disabled = true;
  const ok = await sendRequest({ kind: "message", name: d.get("name"), reach: d.get("reach"), topic: d.get("topic"), message: d.get("message"), website: d.get("website") });
  button.disabled = false;
  note.textContent = ok ? note.dataset.sent : note.dataset.failed;
  if (ok) form.reset();
});
