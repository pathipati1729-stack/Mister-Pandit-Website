/** The longer calculations, done beside the page so that it never stands still. lib/background.js asks for them. */
import { festivals, monthDays, observancesBetween } from "./calendar.js";

const jobs = { festivals, monthDays, observancesBetween };
onmessage = ({ data: [id, job, values] }) => {
  try { postMessage([id, jobs[job](...values)]); } catch (e) { postMessage([id, null, String(e)]); }
};
