// The colours of the pool balls, as the game paints them.

export const BALL_COLORS = {
  0: "#f4f1e8",
  1: "#f2b705",
  2: "#1f4fd1",
  3: "#d42a24",
  4: "#5b2a91",
  5: "#f06a12",
  6: "#138a43",
  7: "#7a1d1d",
  8: "#121212",
} as const;

type Solid = keyof typeof BALL_COLORS;

/** A ball's colour: a stripe (9–15) has its solid's (n − 8). */
export function ballColor(n: number): string {
  const solid = (n > 8 ? n - 8 : n) as Solid;
  return BALL_COLORS[solid] ?? BALL_COLORS[0];
}
