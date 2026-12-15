// The world map's outlines (world-map.json, made by scripts/make-world-map.mjs):
// a file of its own in the build, read on the first map shown.

/** [path, x, y, small] by ISO code. */
export interface WorldData {
  width: number;
  height: number;
  countries: Record<string, [string, number, number, number]>;
}

let loading: Promise<WorldData> | null = null;

export function loadWorld(): Promise<WorldData> {
  loading ??= import("../../world-map.json").then((m) => m.default as unknown as WorldData);
  return loading;
}

/** The step of shade (0–5) of `v` against the largest: by its square root,
 * so a few large countries don't leave every other one blank. */
export function shadeLevel(v: number, max: number): number {
  if (!(v > 0) || !(max > 0)) return 0;
  return Math.min(5, Math.max(1, Math.ceil(Math.sqrt(v / max) * 5)));
}
