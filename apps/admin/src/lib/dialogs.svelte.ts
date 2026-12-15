// The windows open over the page: any component that takes `onClose`, put
// on a stack (the last one on top) by `dialogs.open`, and the question
// "are you sure?" (`dialogs.confirm`). DialogHost.svelte draws them.
import type { LucideIcon } from "@lucide/svelte";
import type { Component, Snippet } from "svelte";
import ConfirmDialog from "./ui/ConfirmDialog.svelte";
import type { Tone } from "./ui/Modal.svelte";

export interface ConfirmOptions {
  title: string;
  text?: string;
  /** The button's word ("Confirm" by default). */
  confirm?: string;
  /** "danger" (the default) puts the keyboard on "Cancel". */
  tone?: Tone;
  icon?: LucideIcon;
  /** What is about to change, quoted in a box (a note, a chat line). */
  quote?: { lead?: string; text: string };
  /** Anything else to show under the question. */
  details?: Snippet;
}

interface Entry {
  id: number;
  // The props are checked by `open`'s signature; the stack holds any window.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: Component<any>;
  props: Record<string, unknown>;
}

class Dialogs {
  stack = $state.raw<Entry[]>([]);
  #next = 0;

  /** Opens `component` with `props` and an `onClose` that closes it. */
  open = <P extends { onClose: () => void }>(component: Component<P>, props: Omit<P, "onClose">): (() => void) => {
    const id = ++this.#next;
    const close = () => {
      this.stack = this.stack.filter((d) => d.id !== id);
    };
    this.stack = [...this.stack, { id, component, props: { ...props, onClose: close } }];
    return close;
  };

  /** Asks first: true if the staff member confirmed. */
  confirm = (o: ConfirmOptions): Promise<boolean> =>
    new Promise((resolve) => {
      const close = this.open(ConfirmDialog, {
        ...o,
        onAnswer: (yes: boolean) => {
          close();
          resolve(yes);
        },
      });
    });

  /** How many windows are open. */
  get count(): number {
    return this.stack.length;
  }
}

export const dialogs = new Dialogs();
