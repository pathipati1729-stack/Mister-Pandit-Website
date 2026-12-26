/** The Moon as it looks on a given evening. */
import { s } from "./dom.js";

/** @param angle how far the Moon is ahead of the Sun, 0 to 360 degrees: 0 is Amavasya, 180 is Purnima */
export function moonShape(angle, size = 34) {
  const growing = angle < 180, bulge = Math.cos((angle * Math.PI) / 180) * 14, thin = bulge > 0;
  const shape = `M0-14A14 14 0 0 ${growing ? 1 : 0} 0 14A${Math.abs(bulge).toFixed(2)} 14 0 0 ${growing === thin ? 0 : 1} 0-14Z`;
  return s("svg", { class: "moon", width: size, height: size, viewBox: "-16 -16 32 32", "aria-hidden": "true" }, s("circle", { r: 15 }), s("path", { d: shape }));
}
