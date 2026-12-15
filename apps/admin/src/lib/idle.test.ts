import { describe, expect, it } from "vitest";
import { IDLE_MS, IdleClock } from "./idle.ts";

describe("the portal left open with nobody at it", () => {
  it("falls asleep once after a while without input, and wakes on the next", () => {
    const c = new IdleClock(0);
    expect(c.check(IDLE_MS - 1)).toBe(false);
    expect(c.check(IDLE_MS)).toBe(true);
    // Asleep already: said once.
    expect(c.check(IDLE_MS * 2)).toBe(false);
    expect(c.touch(IDLE_MS * 2)).toBe(true);
    expect(c.touch(IDLE_MS * 2 + 5)).toBe(false);
  });

  it("stays awake while someone uses it", () => {
    const c = new IdleClock(0);
    for (let t = 0; t < IDLE_MS * 3; t += IDLE_MS / 2) {
      expect(c.touch(t)).toBe(false);
      expect(c.check(t + IDLE_MS / 2 - 1)).toBe(false);
    }
  });
});
