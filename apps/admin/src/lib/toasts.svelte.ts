// The notes at the corner of the screen ("Saved.", an error): four at most,
// each gone after a few seconds (an error stays a little longer).

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: number;
  text: string;
  kind: ToastKind;
  out: boolean;
}

class Toasts {
  list = $state<Toast[]>([]);
  #next = 0;

  toast = (text: string, kind: ToastKind = "success") => {
    const id = ++this.#next;
    this.list = [...this.list, { id, text, kind, out: false }].slice(-4);
    setTimeout(() => this.remove(id), kind === "error" ? 7000 : 4200);
  };

  remove = (id: number) => {
    const t = this.list.find((x) => x.id === id);
    if (!t || t.out) return;
    t.out = true;
    setTimeout(() => (this.list = this.list.filter((x) => x.id !== id)), 200);
  };

  /** Runs an action: a toast for its outcome, true if it worked. */
  attempt = async (fn: () => Promise<unknown>, done?: string): Promise<boolean> => {
    try {
      await fn();
      if (done) this.toast(done, "success");
      return true;
    } catch (e) {
      this.toast(e instanceof Error ? e.message : String(e), "error");
      return false;
    }
  };
}

export const toasts = new Toasts();

/** A toast; an action with a toast for its outcome (see Toasts). */
export const { toast, attempt } = toasts;
