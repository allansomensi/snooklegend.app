// The replay viewer: a game drawn on the table, stroke by stroke, over the
// page (components/viewer). Its code is loaded the first time it opens.

export interface ViewerGame {
  /** `/replay/7/view` or `/live/3/view`. */
  path: string;
  /** Tried when `path` has no such game (a number typed in the search may be a live room). */
  fallback?: string | undefined;
  key: number;
}

class Viewer {
  game = $state.raw<ViewerGame | null>(null);

  open = (path: string, fallback?: string) => {
    this.game = { path, fallback, key: (this.game?.key || 0) + 1 };
  };

  close = () => {
    this.game = null;
  };

  get isOpen(): boolean {
    return this.game !== null;
  }
}

export const viewer = new Viewer();
