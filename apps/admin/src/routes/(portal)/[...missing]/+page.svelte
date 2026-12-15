<script lang="ts">
  import { ArrowLeft, Compass, LayoutDashboard, Search } from "@lucide/svelte";
  import { page } from "$app/state";
  import { command, modKey } from "#lib/command.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { navItemsFor, sectionHref, type NavItem } from "#lib/nav.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/modes.css";

  /** The sections offered as a way on, in this order (those the role sees). */
  const WAYS = ["players", "reports", "live", "doubles", "settings", "system"];

  const { t } = locale;
  const mod = modKey();
  const ways = $derived.by(() => {
    const items = navItemsFor(session.me?.role);
    return WAYS.map((id) => items.find((n) => n.id === id)).filter((n): n is NavItem => !!n);
  });
</script>

<!-- An address the portal doesn't have (inside the portal's frame). -->
<div class="adm-missing">
  <section class="card adm-missing-card" aria-labelledby="missing-title">
    <span class="adm-missing-icon" aria-hidden="true"><Compass class="icon" /></span>
    <span class="adm-missing-code" aria-hidden="true">404</span>
    <h1 id="missing-title">{t("Nothing here")}</h1>
    <p class="adm-missing-text">{t("That page doesn't exist.")}</p>
    <code class="adm-missing-path" title={page.url.pathname}>{page.url.pathname}</code>
    <div class="adm-missing-actions">
      <a class="btn primary" href="/dashboard"><LayoutDashboard class="icon" aria-hidden="true" />{t("Dashboard")}</a>
      <button type="button" class="btn" onclick={() => history.back()}><ArrowLeft class="icon" aria-hidden="true" />{t("Back")}</button>
    </div>
    <button type="button" class="adm-missing-search" onclick={() => command.open()}>
      <Search class="icon" aria-hidden="true" />
      <span>{t("Find a player, a game or a page")}</span>
      <span class="adm-missing-keys" aria-hidden="true"><kbd>{mod}</kbd><kbd>K</kbd></span>
    </button>
  </section>
  {#if ways.length}
    <nav class="adm-missing-ways" aria-label={t("Sections")}>
      {#each ways as n (n.id)}
        <a href={sectionHref(n.id)} class="card adm-way">
          <span class="adm-way-icon" aria-hidden="true"><n.icon class="icon" /></span>
          <span>{t(n.label)}</span>
        </a>
      {/each}
    </nav>
  {/if}
</div>
