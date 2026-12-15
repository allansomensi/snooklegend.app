// The command palette (Ctrl+K or ⌘K, and "/"): players, games, pages and
// actions, by typing. components/shell/CommandPalette.svelte draws it.

class Command {
  isOpen = $state(false);
  /** What the search starts with. */
  initial = $state("");

  open = (q = "") => {
    this.initial = q;
    this.isOpen = true;
  };

  close = () => {
    this.isOpen = false;
    this.initial = "";
  };

  toggle = () => (this.isOpen ? this.close() : this.open());
}

export const command = new Command();

/** "⌘" on a Mac, "Ctrl" elsewhere. */
export const modKey = (): string => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl");
