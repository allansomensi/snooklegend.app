// The rules guide's animated tables move by CSS animations: the keyframes of
// each scene (src/lib/scenes.ts), written once at build time. The page puts
// each scene's style sheet inside its SVG, and the Content Security Policy
// allows it by its hash (src/layouts/Base.astro).

import { createHash } from "node:crypto";
import { placeAt, SCENES, type Key, type Scene, type SceneKey } from "./scenes";

const EASE = "cubic-bezier(0.2, 0.7, 0.3, 1)";
const pct = (t: number) => `${Math.round(t * 10000) / 100}%`;

/** The moment shown, still, when motion is reduced (or before the animations run). */
export const STILL_AT = 0.97;

/** Keyframes for a moving thing, from its keys (the first and last held to 0% and 100%). */
function keyframes(name: string, keys: readonly Key[]): string {
  const all = [...keys];
  const first = all[0];
  if (first && first[0] > 0) all.unshift([0, first[1], first[2], first[3] ?? 1]);
  const last = all.at(-1);
  if (last && last[0] < 1) all.push([1, last[1], last[2], last[3] ?? 1]);
  const frames = all.map(([t, x, y, o]) => `${pct(t)}{transform:translate(${x}px,${y}px);opacity:${o ?? 1};animation-timing-function:${EASE}}`);
  return `@keyframes ${name}{${frames.join("")}}`;
}

/** Keyframes that show something from `from` to `to`. */
function showFrames(name: string, from: number, to: number): string {
  const a = Math.max(0, from - 0.001);
  const fadeIn = Math.min(from + 0.03, to);
  const fadeOut = Math.min(1, to + 0.03);
  return `@keyframes ${name}{0%{opacity:0}${pct(a)}{opacity:0}${pct(fadeIn)}{opacity:1}${pct(to)}{opacity:1}${to < 1 ? `${pct(fadeOut)}{opacity:0}100%{opacity:0}` : "100%{opacity:1}"}}`;
}

/** The class and the id prefix of a scene's SVG. */
export const sceneId = (key: SceneKey) => `sc-${key}`;

/** A scene's style sheet. */
export function sceneCss(key: SceneKey): string {
  const s: Scene = SCENES[key];
  const id = sceneId(key);
  const css: string[] = [
    `@keyframes ${id}-stage{0%{opacity:0}3%{opacity:1}95%{opacity:1}100%{opacity:0}}`,
    `.${id} .anim{animation-duration:${s.duration}s;animation-iteration-count:infinite;animation-fill-mode:both}`,
    `.${id} .stage{animation-name:${id}-stage;animation-timing-function:linear}`,
    `@media (prefers-reduced-motion: reduce){.${id} .anim{animation:none!important}}`,
  ];
  s.balls.forEach((b) => css.push(keyframes(`${id}-b${b.n}`, b.keys)));
  if (s.hand) css.push(keyframes(`${id}-hand`, s.hand));
  s.labels?.forEach((l, i) => css.push(showFrames(`${id}-l${i}`, l.from, l.to)));
  s.pockets?.forEach((p, i) => css.push(showFrames(`${id}-p${i}`, p.from, p.to)));
  s.sparks?.forEach((sp, i) => css.push(showFrames(`${id}-s${i}`, sp.at, Math.min(1, sp.at + 0.08))));
  if (s.cue) {
    const { from, strike } = s.cue;
    const back = Math.max(from + 0.01, strike - 0.07);
    css.push(
      `@keyframes ${id}-cue{0%{opacity:0;transform:translateX(-5px)}${pct(Math.max(0, from - 0.001))}{opacity:0;transform:translateX(-5px)}${pct(from + 0.02)}{opacity:1;transform:translateX(-6px)}${pct(back)}{opacity:1;transform:translateX(-20px);animation-timing-function:cubic-bezier(.6,0,.9,.4)}${pct(strike)}{opacity:1;transform:translateX(-1px)}${pct(Math.min(1, strike + 0.06))}{opacity:0;transform:translateX(-1px)}100%{opacity:0}}`,
    );
  }
  return css.join("\n");
}

/** Where a moving thing stands, still, at the scene's last moment (its inline style before the animation runs). */
export function stillStyle(keys: readonly Key[]): string {
  const [, x, y, o] = placeAt(keys, STILL_AT);
  return `transform:translate(${x}px,${y}px);opacity:${o ?? 1}`;
}

/** Whether something shown from `from` to `to` is on at the last moment. */
export const visibleAtEnd = (from: number, to: number) => (from <= STILL_AT && to >= STILL_AT ? 1 : 0);

/** A style sheet's hash for the Content Security Policy (`'sha256-…'` without the quotes). */
export function cspHash(text: string): `sha256-${string}` {
  return `sha256-${createHash("sha256").update(text).digest("base64")}`;
}
