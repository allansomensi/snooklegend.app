<script lang="ts">
  import type { Snippet } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { command } from "#lib/command.svelte.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { layoutPrefs } from "#lib/layout-prefs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { NAV_ITEMS, navItemsFor, sectionHref, sectionOf } from "#lib/nav.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { Me } from "#lib/types.ts";
  import { viewer } from "#lib/viewer.svelte.ts";
  import CommandPalette from "./CommandPalette.svelte";
  import ShortcutsDialog from "./ShortcutsDialog.svelte";
  import Sidebar from "./Sidebar.svelte";
  import TabBar from "./TabBar.svelte";
  import Topbar from "./Topbar.svelte";

  /** The portal around a page: the sidebar of sections, the top bar, the
   * bar of a phone, the search, the keyboard shortcuts. */
  let { me, children }: { me: Me; children: Snippet } = $props();

  const { t } = locale;
  const pathname = $derived(page.url.pathname);
  const section = $derived(sectionOf(pathname));
  let navOpen = $state(false);
  // The button that opened the menu gets the keyboard back when it closes.
  let opener: HTMLElement | null = null;

  const showShortcuts = () => dialogs.open(ShortcutsDialog, {});

  // The viewer's code comes the first time it opens. If it can't come (the
  // portal was updated since this tab loaded it), say so and close it, so the
  // shortcuts don't stay off behind a viewer that never shows.
  async function loadViewer() {
    try {
      return (await import("#lib/components/viewer/ReplayViewer.svelte")).default;
    } catch {
      viewer.close();
      toast(t("The game couldn't be opened"), "error");
      return null;
    }
  }

  function toggleNav() {
    if (!navOpen) opener = document.activeElement as HTMLElement | null;
    navOpen = !navOpen;
  }

  // The menu folds away when the page changes (phones).
  $effect.pre(() => {
    void pathname;
    navOpen = false;
  });

  $effect(() => {
    if (!navOpen) return;
    // Into the menu: the page shown, else its first link.
    const nav = document.getElementById("sections");
    (nav?.querySelector<HTMLElement>("[aria-current=page]") || nav?.querySelector<HTMLElement>("a"))?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      navOpen = false;
      opener?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  // The page's name in the tab.
  $effect(() => {
    const item = NAV_ITEMS.find((n) => n.id === section);
    document.title = (item ? t(item.label) + " · " : "") + "Snook Legend · " + t("Staff");
  });

  // The players whose page is opened (the search offers them first).
  $effect(() => {
    const m = pathname.match(/^\/players\/([^/]+)/);
    if (!m?.[1]) return;
    try {
      layoutPrefs.visited(decodeURIComponent(m[1]));
    } catch {
      /* a malformed address */
    }
  });

  // Ctrl+K or ⌘K opens the search; "/" searches, "?" lists the shortcuts,
  // "[" folds the sidebar, "g" then a letter goes to a page.
  let pendingG = 0;
  function onkeydown(e: KeyboardEvent) {
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey) && !e.altKey) {
      e.preventDefault();
      command.toggle();
      return;
    }
    if (viewer.isOpen || dialogs.count || command.isOpen || document.querySelector("[role=dialog], [role=menu]")) return;
    const a = document.activeElement;
    const typing = !!a && (["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName) || (a as HTMLElement).isContentEditable);
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "/") {
      e.preventDefault();
      command.open();
    } else if (e.key === "?") {
      e.preventDefault();
      showShortcuts();
    } else if (e.key === "[") {
      e.preventDefault();
      layoutPrefs.set({ rail: !layoutPrefs.rail });
    } else if (e.key === "g") {
      pendingG = Date.now();
    } else if (Date.now() - pendingG < 1200) {
      pendingG = 0;
      const n = navItemsFor(me.role).find((x) => x.key === e.key.toLowerCase());
      if (n) {
        e.preventDefault();
        void goto(sectionHref(n.id));
      }
    }
  }
</script>

<svelte:document {onkeydown} />

<div class={["shell", navOpen && "nav-open", layoutPrefs.rail && "rail"]}>
  <a class="skip-link" href="#main">{t("Skip to the page")}</a>
  <Sidebar {section} onClose={() => (navOpen = false)} />
  <div class="scrim" aria-hidden="true" onclick={() => (navOpen = false)}></div>
  <div class="workspace">
    <Topbar {me} onMenu={toggleNav} menuOpen={navOpen} {section} {pathname} />
    <main id="main" class="main" tabindex="-1">{@render children()}</main>
  </div>
  <TabBar {section} menuOpen={navOpen} onMenu={toggleNav} />
</div>

{#if command.isOpen}<CommandPalette onShortcuts={showShortcuts} />{/if}

{#if viewer.game}
  {#await loadViewer() then ReplayViewer}
    {#if ReplayViewer}
      {#key viewer.game.key}
        <ReplayViewer path={viewer.game.path} fallback={viewer.game.fallback} onClose={viewer.close} />
      {/key}
    {/if}
  {/await}
{/if}
