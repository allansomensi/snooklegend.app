// The portal left open with nobody at it: its pages stop refreshing by
// themselves, so a dashboard forgotten on a screen doesn't keep asking the
// game's server for reports all day. They refresh as soon as someone is back.

import { focusManager, type QueryClient } from "@tanstack/svelte-query";

/** No key, click, scroll or mouse movement for this long: nobody is there. */
export const IDLE_MS = 10 * 60_000;

/** When someone last used the page, and whether it is idle now. */
export class IdleClock {
  private last: number;
  private asleep = false;

  constructor(now: number) {
    this.last = now;
  }

  /** Someone used the page: true when it was asleep until now. */
  touch(now: number): boolean {
    const woke = this.asleep;
    this.last = now;
    this.asleep = false;
    return woke;
  }

  /** True the first time the page is found idle (it falls asleep). */
  check(now: number): boolean {
    if (this.asleep || now - this.last < IDLE_MS) return false;
    this.asleep = true;
    return true;
  }
}

const INPUT = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

/** Pauses every page's refreshes while nobody is at the portal (the query
 * client's "focus": refreshes already wait while the tab is hidden), and
 * reloads what is on screen when someone is back. For the app's lifetime. */
export function pauseWhenIdle(client: QueryClient) {
  focusManager.setEventListener((refocus) => {
    const clock = new IdleClock(Date.now());
    const wake = () => {
      if (clock.touch(Date.now())) {
        // Back to the browser's own answer (the tab shown or not).
        focusManager.setFocused(undefined);
        void client.refetchQueries({ type: "active" });
      }
    };
    // The default listener's job: the tab shown or hidden (showing it is
    // someone being back).
    const shown = () => {
      if (document.visibilityState !== "hidden") wake();
      refocus();
    };
    const timer = window.setInterval(() => {
      if (clock.check(Date.now())) focusManager.setFocused(false);
    }, 30_000);
    for (const e of INPUT) window.addEventListener(e, wake, { passive: true, capture: true });
    window.addEventListener("visibilitychange", shown, false);
    return () => {
      window.clearInterval(timer);
      for (const e of INPUT) window.removeEventListener(e, wake, { capture: true });
      window.removeEventListener("visibilitychange", shown);
      focusManager.setFocused(undefined);
    };
  });
}
