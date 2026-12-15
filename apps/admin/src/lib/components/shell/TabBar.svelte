<script lang="ts">
  import { Menu, X } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { NAV_ITEMS, sectionHref, type NavItem } from "#lib/nav.ts";
  import { overviewQuery } from "#lib/overview.svelte.ts";

  /** The sections a phone keeps at hand, at the bottom of the screen; the
   * others are under "More". */
  const TAB_BAR = ["dashboard", "players", "reports", "chat"];

  let { section, menuOpen, onMenu }: { section: string; menuOpen: boolean; onMenu: () => void } = $props();
  const { t, tn, fmtNum } = locale;
  const counts = overviewQuery();
  const reports = $derived(counts.data?.stored.open_reports || 0);
  const items = TAB_BAR.map((id) => NAV_ITEMS.find((n) => n.id === id)).filter((n): n is NavItem => !!n);
  const elsewhere = $derived(!items.some((n) => n.id === section));
</script>

<nav class="tabbar" aria-label={t("Main sections")}>
  {#each items as n (n.id)}
    {@const c = n.count === "reports" ? reports : 0}
    <a class={["tab-link", section === n.id && !menuOpen && "on"]} href={sectionHref(n.id)} aria-current={section === n.id ? "page" : undefined}>
      <span class="tab-icon">
        <n.icon class="icon" aria-hidden="true" />
        {#if c}<span class="nav-count" title={tn(c, "{n} open report", "{n} open reports")}>{c > 99 ? "99+" : fmtNum(c)}</span>{/if}
      </span>
      <span class="tab-label">{n.id === "chat" ? t("Chat") : t(n.label)}</span>
    </a>
  {/each}
  <button type="button" class={["tab-link", (menuOpen || elsewhere) && "on"]} aria-expanded={menuOpen} aria-controls="sections" onclick={onMenu}>
    <span class="tab-icon">{#if menuOpen}<X class="icon" aria-hidden="true" />{:else}<Menu class="icon" aria-hidden="true" />{/if}</span>
    <span class="tab-label">{t("More")}</span>
  </button>
</nav>
