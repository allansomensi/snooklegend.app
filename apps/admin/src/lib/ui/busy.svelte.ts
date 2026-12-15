/**
 * Runs an action with its button off, so a second click doesn't send it
 * twice:
 *
 *     const save = new Busy();
 *     <Btn busy={save.busy} onclick={() => save.run(() => api(…))} />
 */
export class Busy {
  busy = $state(false);

  run = async <T>(fn: () => Promise<T>): Promise<T | undefined> => {
    if (this.busy) return undefined;
    this.busy = true;
    try {
      return await fn();
    } finally {
      this.busy = false;
    }
  };
}
