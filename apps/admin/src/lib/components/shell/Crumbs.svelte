<script lang="ts">
  import { ChevronRight, ShieldCheck } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { navFor, sectionHref, type NavItem } from "#lib/nav.ts";
  import { session } from "#lib/session.svelte.ts";

  /** Where the page is: its group, its section and, deeper, the player or
   * the game. */
  let { section, pathname }: { section: string; pathname: string } = $props();
  const { t } = locale;

  const decode = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };

  const found = $derived.by(() => {
    let group = "";
    // A game shot by shot is under the players.
    const target = section === "matches" ? "players" : section;
    for (const n of navFor(session.me?.role)) {
      if ("group" in n) group = n.group;
      else if (n.id === target) return { group, item: n as NavItem };
    }
    return null;
  });
  const deeper = $derived.by(() => {
    const part = pathname.split("/").filter(Boolean)[1];
    if (!part) return "";
    const d = decode(part);
    return section === "matches" || section === "doubles" ? "#" + d : d;
  });
</script>

<nav class="topcrumbs" aria-label={t("You are here")}>
  {#if found}
    {@const Icon = found.item.icon}
    <span class="hide-sm">{t(found.group)}</span>
    <ChevronRight class="icon sep" aria-hidden="true" />
    {#if deeper}
      <a href={sectionHref(found.item.id)} class="row crumb-link"><Icon class="icon" aria-hidden="true" />{t(found.item.label)}</a>
      <ChevronRight class="icon sep" aria-hidden="true" />
      <b>{deeper}</b>
    {:else}
      <b class="row crumb-here"><Icon class="icon" aria-hidden="true" />{t(found.item.label)}</b>
    {/if}
  {:else if section === "account"}
    <b class="row crumb-here"><ShieldCheck class="icon" aria-hidden="true" />{t("Your account")}</b>
  {/if}
</nav>
