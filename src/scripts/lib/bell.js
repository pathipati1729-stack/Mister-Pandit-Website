/** A temple bell that hangs from the threshold strip. It moves when the page moves, and rings when somebody taps it. */
import { calm } from "./dom.js";

/* How a brass bell sounds: each tone with its height, loudness and length in seconds. The highest tones fade first. */
const TONES = [[0.5, 0.35, 4.6], [1, 0.6, 4], [1.19, 0.34, 3], [1.5, 0.22, 2.4], [2, 0.42, 2.6], [2.51, 0.16, 1.5], [2.66, 0.14, 1.3], [3.01, 0.18, 1.2], [4.17, 0.12, 0.8], [5.43, 0.07, 0.5]];
let audio;
/** Rings the bell once. `pitch` 2 is the small hand bell of a puja. */
export function ring(force = 1, pitch = 1) {
  audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
  audio.resume();
  const now = audio.currentTime + 0.01, out = audio.createGain();
  out.gain.value = 0.16 * force; out.connect(audio.destination);
  /* Two strings of tones that are not quite the same give the slow wave of a real bell. */
  for (const [ratio, level, long] of TONES) for (const off of [-0.7, 0.9]) {
    const tone = audio.createOscillator(), gain = audio.createGain();
    tone.frequency.value = (587 * ratio + off * ratio) * pitch;
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(level / 2, now + 0.004); gain.gain.exponentialRampToValueAtTime(0.0001, now + long);
    tone.connect(gain).connect(out); tone.start(now); tone.stop(now + long);
  }
}

export function hang(el) {
  let angle = 0, speed = 0, last = 0, running = false, y;
  const step = (now) => {
    const dt = Math.min(0.032, (now - last) / 1000); last = now;
    speed += (-24 * Math.sin(angle) - 0.62 * speed) * dt; angle += speed * dt;
    const rest = Math.abs(angle) + Math.abs(speed) < 0.004;
    if (rest) angle = speed = 0;
    el.style.setProperty("--swing", `${angle.toFixed(4)}rad`);
    running = !rest;
    if (running) requestAnimationFrame(step);
  };
  const push = (force) => {
    if (calm()) return;
    speed = Math.max(-3.2, Math.min(3.2, speed + force));
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  };
  el.addEventListener("click", () => { ring(); push(speed < 0 ? -2.6 : 2.6); navigator.vibrate?.(18); });
  el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") push(0.5); });
  addEventListener("scroll", () => { const now = scrollY, moved = now - (y ?? now); y = now; push(moved * 0.0035); }, { passive: true });
  push(0.8);
}
