<script lang="ts">
  import { Info, Search, SlidersHorizontal, X } from "@lucide/svelte";
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { locale } from "#lib/locale.svelte.ts";
  import { DebouncedParam, param, setParams } from "#lib/params.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { Setting } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import SettingRow from "./SettingRow.svelte";
  import { GROUPS, groupLook, settingWords } from "./words.ts";

  /** The settings by group, with an index of the groups (the one in view
   * marked), a search and "changed only" (both in the address). */
  let { settings }: { settings: Setting[] } = $props();

  const { t, tf, tn, fmtNum } = locale;
  const search = new DebouncedParam("q", 200);
  const term = $derived(param("q").trim().toLowerCase());
  const changedOnly = $derived(param("only") === "changed");
  const changed = $derived(settings.filter((s) => s.source !== "default"));
  const shown = $derived(
    settings.filter((s) => {
      if (changedOnly && s.source === "default") return false;
      if (!term) return true;
      const [name, text] = settingWords(s);
      return (s.key + " " + name + " " + text).toLowerCase().includes(term);
    }),
  );
  // The groups this portal knows, in order, then any other the server has.
  const groups = $derived([...GROUPS.map((g) => g[0]), ...new Set(settings.map((s) => s.group).filter((g) => !GROUPS.some((x) => x[0] === g)))]);
  const visible = $derived(groups.filter((g) => shown.some((s) => s.group === g)));
  let current = $state<string | null>(null);
  let searchBox: HTMLInputElement | null = $state(null);

  // The group in view is marked in the index (the one nearest the top).
  $effect(() => {
    const els = visible.map((g) => document.getElementById("group-" + g)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const seen: Record<string, boolean> = {};
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen[e.target.id] = e.isIntersecting;
        const first = els.find((el) => seen[el.id]);
        if (first) current = first.id.slice("group-".length);
      },
      { rootMargin: "-72px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  });

  // A link to a group (#group-economy) works once the groups are drawn.
  onMount(() => {
    const id = decodeURIComponent(page.url.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" });
  });

  function clear() {
    search.set("");
    void setParams({ q: null, only: null });
    searchBox?.focus();
  }
</script>

<div class="adm-settings">
  <aside class="adm-set-side" aria-label={t("Groups")}>
    <div class="adm-set-search">
      <Search class="icon" aria-hidden="true" />
      <input bind:this={searchBox} class="input" type="search" placeholder={t("Find a setting")} aria-label={t("Find a setting")} value={search.value}
        oninput={(e) => search.set(e.currentTarget.value)} />
    </div>
    <Segmented name={t("Filter")} value={changedOnly ? "changed" : "all"} onChange={(v) => setParams({ only: v === "all" ? null : v })}
      options={[["all", t("All"), settings.length], ["changed", t("Changed"), changed.length]]} />
    <nav class="adm-set-index">
      {#each groups as g (g)}
        {@const look = groupLook(g)}
        {@const Icon = look.icon ?? SlidersHorizontal}
        {@const n = shown.filter((s) => s.group === g).length}
        {@const mine = settings.filter((s) => s.group === g && s.source !== "default").length}
        <a href={"#group-" + g} class={["adm-set-link", current === g && "on", !n && "off"]} aria-current={current === g ? "location" : undefined}
          aria-disabled={n ? undefined : true} tabindex={n ? undefined : -1} onclick={() => (current = g)}>
          <Icon class="icon" aria-hidden="true" />
          <span class="grow ellipsis">{look.name}</span>
          {#if mine}<i class="adm-set-dot" title={tn(mine, "{n} setting changed", "{n} settings changed")}></i>{/if}
          <span class="adm-set-count">{fmtNum(n)}</span>
        </a>
      {/each}
    </nav>
    <p class="adm-set-legend">
      <Info class="icon" aria-hidden="true" />
      <span>{t("A value without a mark is built in; a mark says when it comes from the server's environment or was set here.")}</span>
    </p>
  </aside>

  <div class="stack adm-set-main">
    {#if !session.isAdmin}<AlertBox tone="info" title={t("Only administrators change the settings")} text={t("You see them as they are now.")} />{/if}
    {#if term || changedOnly}
      <div class="adm-set-found" role="status">
        <span>{tf("{n} of {all} settings", { n: fmtNum(shown.length), all: fmtNum(settings.length) })}</span>
        <Btn label={t("Clear the search")} kind="sm ghost" icon={X} onclick={clear} />
      </div>
    {/if}
    {#if !shown.length}
      <section class="card">
        <Empty icon={Search} title={t("No setting matches")} text={changedOnly && !term ? t("Every setting has its built-in value.") : t("Try another word, or clear the search.")} />
      </section>
    {/if}
    {#each visible as g (g)}
      {@const look = groupLook(g)}
      {@const Icon = look.icon ?? SlidersHorizontal}
      <section id={"group-" + g} class="card adm-set-group" aria-labelledby={"group-title-" + g}>
        <div class="card-head">
          <div class="card-title">
            <span class="card-icon" aria-hidden="true"><Icon class="icon" /></span>
            <div>
              <h3 id={"group-title-" + g}>{look.name}</h3>
              {#if look.about}<div class="sub">{look.about}</div>{/if}
            </div>
          </div>
        </div>
        <div class="adm-set-list">
          {#each shown.filter((s) => s.group === g) as s (s.key)}<SettingRow {s} />{/each}
        </div>
      </section>
    {/each}
  </div>
</div>
