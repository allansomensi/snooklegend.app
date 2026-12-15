<script lang="ts" module>
  import type { LucideIcon } from "@lucide/svelte";
  import { msg } from "#lib/i18n/index.ts";

  interface Item {
    key: string;
    group: string;
    icon?: LucideIcon;
    /** A player: their picture, name and badges, ratings at the side. */
    user?: UserRow;
    text: string;
    sub?: string;
    side?: string;
    run: () => void;
  }

  /** Places inside pages worth going straight to (a tab, a filter). */
  const DEEP: { id: string; href: string; label: string; words: string }[] = [
    { id: "reports", href: "/reports?status=open", label: msg("Open reports"), words: "pending waiting" },
    { id: "players", href: "/players?filter=online", label: msg("Players online"), words: "now connected" },
    { id: "players", href: "/players?filter=banned", label: msg("Banned players"), words: "ban" },
    { id: "players", href: "/players?filter=muted", label: msg("Muted players"), words: "mute" },
    { id: "players", href: "/players?filter=staff", label: msg("The staff"), words: "moderators administrators" },
    { id: "analytics", href: "/analytics?tab=countries", label: msg("Players by country"), words: "world map countries where" },
    { id: "analytics", href: "/analytics?tab=platforms", label: msg("Platforms"), words: "windows android mac linux" },
    { id: "analytics", href: "/analytics?tab=platforms#who-plays-where", label: msg("Who plays where"), words: "platforms players list windows android phone installed" },
    { id: "analytics", href: "/analytics?tab=platforms&multi_platform=1#who-plays-where", label: msg("Players on more than one platform"), words: "both two several multi windows android phone" },
    { id: "analytics", href: "/analytics?tab=active", label: msg("The most active players"), words: "active top most games played days hours online engaged" },
    { id: "analytics", href: "/analytics?tab=hours", label: msg("Peak hours"), words: "when" },
    { id: "analytics", href: "/analytics?tab=sellers", label: msg("Best and worst sellers"), words: "shop items" },
    { id: "analytics", href: "/analytics?tab=vip", label: msg("VIP members"), words: "subscribers" },
  ];

  /** Lower case, without accents: "Denúncias" finds "denuncias". */
  const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  /** Whether every word of `q` is in one of `texts`; a score (lower is
   * better: a text that starts with the words first). */
  function match(q: string, texts: string[]): number | null {
    const words = fold(q).split(/\s+/).filter(Boolean);
    if (!words.length) return 0;
    const hay = texts.map(fold);
    if (!words.every((w) => hay.some((h) => h.includes(w)))) return null;
    return hay.some((h) => h.startsWith(words[0] ?? "")) ? 0 : 1;
  }
</script>

<script lang="ts">
  import { ArrowRight, CornerDownLeft, Globe, History, Keyboard, ListOrdered, LogOut, Monitor, Moon, Network, Play, Search, ShieldCheck, Sun, User, UsersRound } from "@lucide/svelte";
  import { createQuery } from "@tanstack/svelte-query";
  import { Dialog } from "bits-ui";
  import { tick } from "svelte";
  import { goto } from "$app/navigation";
  import { api, signOutHere } from "#lib/api.ts";
  import { command } from "#lib/command.svelte.ts";
  import { isIp } from "#lib/format.ts";
  import { LANGS } from "#lib/i18n/index.ts";
  import { layoutPrefs } from "#lib/layout-prefs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { NAV, navFor, sectionHref, type NavItem } from "#lib/nav.ts";
  import { debounced } from "#lib/params.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import type { UserRow, UsersPage } from "#lib/types.ts";
  import { viewer } from "#lib/viewer.svelte.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import RatingPair from "#lib/ui/RatingPair.svelte";
  import UserBadges from "#lib/ui/UserBadges.svelte";
  import { playerHref } from "#lib/words.ts";

  let { onShortcuts }: { onShortcuts: () => void } = $props();

  const { t, tf, fmtNum, setLang, setTheme } = locale;
  let q = $state(command.initial);
  let sel = $state(0);
  let list: HTMLDivElement | undefined = $state();
  let input: HTMLInputElement | undefined = $state();

  const admin = $derived(session.isAdmin);
  const text = $derived(q.trim());
  const term = debounced(() => text, 160);
  const game = $derived(text.match(/^#(\d{1,18})$/));
  // An address, told from a name the way the server does (administrators).
  const ip = $derived(admin && isIp(text) ? text : null);
  const searching = $derived(!!term.current && !game && !ip);
  const found = createQuery(() => ({
    queryKey: ["search", term.current],
    queryFn: ({ signal }) => api<UsersPage>("/users?q=" + encodeURIComponent(term.current) + "&sort=last_seen", { signal }),
    enabled: searching,
    staleTime: 10_000,
  }));
  const go = (href: string) => () => void goto(href);

  const items = $derived.by((): Item[] => {
    const out: Item[] = [];
    if (game) {
      const id = game[1] ?? "";
      out.push(
        { key: "g-watch", group: t("Games"), icon: Play, text: tf("Watch game #{id}", { id }), run: () => viewer.open("/replay/" + id + "/view", "/live/" + id + "/view") },
        { key: "g-shots", group: t("Games"), icon: ListOrdered, text: tf("Game #{id}, shot by shot", { id }), run: go("/matches/" + id) },
        { key: "g-doubles", group: t("Games"), icon: UsersRound, text: tf("Doubles game #{id}", { id }), run: go("/doubles/" + id) },
      );
    }
    if (ip) {
      out.push({
        key: "ip", group: t("Addresses"), icon: Network, text: tf("Accounts from {ip}", { ip }), sub: t("Made from this address or connected from it now"),
        run: go("/players?q=" + encodeURIComponent(ip)),
      });
    }
    const data = searching && term.current === text ? found.data : undefined;
    for (const u of data?.users.slice(0, 6) || []) {
      out.push({ key: "u" + u.id, group: t("Players"), user: u, text: u.username, run: go(playerHref(u.username)) });
    }
    if (data && data.total > 6) {
      out.push({ key: "u-all", group: t("Players"), icon: Search, text: tf("All {n} results", { n: fmtNum(data.total) }), run: go("/players?q=" + encodeURIComponent(text)) });
    }
    if (!text) {
      for (const name of layoutPrefs.recent.slice(0, 5)) {
        out.push({ key: "r-" + name, group: t("Recent players"), icon: History, text: name, run: go(playerHref(name)) });
      }
    }
    // Pages: the sections this staff member can open, with their group.
    let group = "";
    const pages: (Item & { score: number })[] = [];
    for (const n of navFor(session.me?.role)) {
      if ("group" in n) {
        group = n.group;
        continue;
      }
      const score = match(text, [t(n.label), n.label, t(group), n.id]);
      if (score === null) continue;
      pages.push({ key: "p-" + n.id, group: t("Pages"), icon: n.icon, text: t(n.label), sub: t(group), side: "g " + n.key, run: go(sectionHref(n.id)), score });
    }
    if (text) {
      for (const d of DEEP) {
        const nav = NAV.find((n): n is NavItem => "id" in n && n.id === d.id);
        if (!nav || (nav.admin && !admin) || (d.href.includes("tab=vip") && !admin)) continue;
        const score = match(text, [t(d.label), d.label, d.words, t(nav.label)]);
        if (score === null) continue;
        pages.push({ key: "d-" + d.href, group: t("Pages"), icon: nav.icon, text: t(d.label), sub: t(nav.label), run: go(d.href), score: score + 0.5 });
      }
    }
    pages.sort((a, b) => a.score - b.score);
    out.push(...(text ? pages.slice(0, 8) : pages));
    // Actions.
    const dark = locale.theme === "dark";
    const actions: Item[] = [
      { key: "a-theme", group: t("Actions"), icon: dark ? Sun : Moon, text: dark ? t("Light theme") : t("Dark theme"), run: () => setTheme(dark ? "light" : "dark") },
      ...LANGS.filter(([c]) => c !== locale.lang).map(([c, name]): Item => ({ key: "a-lang-" + c, group: t("Actions"), icon: Globe, text: tf("Language: {name}", { name }), run: () => setLang(c) })),
      { key: "a-keys", group: t("Actions"), icon: Keyboard, text: t("Keyboard shortcuts"), side: "?", run: onShortcuts },
      { key: "a-account", group: t("Actions"), icon: ShieldCheck, text: t("Your account"), run: go("/account") },
      { key: "a-me", group: t("Actions"), icon: User, text: t("My player page"), run: go(playerHref(session.me?.username ?? "")) },
      { key: "a-out", group: t("Actions"), icon: LogOut, text: t("Sign out"), run: () => void signOutHere() },
    ];
    for (const a of actions) {
      if (match(text, [a.text, a.key.replace("a-", "")]) !== null) out.push(a);
    }
    return out;
  });

  const at = $derived(Math.min(sel, Math.max(0, items.length - 1)));

  $effect(() => {
    void at;
    void q;
    void tick().then(() => list?.querySelector<HTMLElement>("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }));
  });

  function choose(k: number) {
    const it = items[k];
    if (!it) return;
    command.close();
    it.run();
  }

  function onkeydown(e: KeyboardEvent) {
    const count = Math.max(1, items.length);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      sel = (at + 1) % count;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      sel = (at - 1 + count) % count;
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(at);
    }
  }
</script>

<Dialog.Root open onOpenChange={(o) => !o && command.close()}>
  <Dialog.Portal>
    <Dialog.Overlay class="cmdk-scrim">
      <!-- The search box gets the keyboard (bits-ui's event has no target). -->
      <Dialog.Content class="cmdk" onOpenAutoFocus={(e) => { e.preventDefault(); input?.focus(); }}>
        <Dialog.Title class="sr-only">{t("Search or jump to…")}</Dialog.Title>
        <div class="cmdk-input">
          <Search class="icon" aria-hidden="true" />
          <input
            bind:this={input}
            bind:value={q}
            oninput={() => (sel = 0)}
            {onkeydown}
            placeholder={admin ? t("Players, pages, #game or an IP address…") : t("Players, pages or #game…")}
            aria-label={t("Search or jump to…")}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={items[at] ? "cmdk-" + items[at].key : undefined}
            autocomplete="off"
            spellcheck={false}
          />
          <kbd>Esc</kbd>
        </div>
        <div class="cmdk-list" id="cmdk-list" role="listbox" bind:this={list} aria-label={t("Results")}>
          {#each items as it, k (it.key)}
            {#if k === 0 || items[k - 1]?.group !== it.group}<div class="cmdk-group" role="presentation">{it.group}</div>{/if}
            <button type="button" id={"cmdk-" + it.key} role="option" aria-selected={k === at} tabindex={-1}
              class={["cmdk-item", k === at && "sel"]} onmousemove={() => k !== at && (sel = k)} onclick={() => choose(k)}>
              {#if it.user}
                <Avatar name={it.user.username} size="sm" code={it.user.avatar} />
              {:else if it.icon}
                <span class="cmdk-icon"><it.icon class="icon" aria-hidden="true" /></span>
              {/if}
              <span class="cmdk-main">
                {#if it.user}
                  <span class="ellipsis"><span class="person-name"><b>{it.user.username}</b><UserBadges u={it.user} /></span></span>
                {:else}
                  <span class="ellipsis">{it.text}</span>
                {/if}
                {#if it.sub}<small>{it.sub}</small>{/if}
              </span>
              {#if it.user}
                <span class="cmdk-side"><RatingPair p={it.user} /></span>
              {:else if it.side}
                <span class="cmdk-side"><kbd>{it.side}</kbd></span>
              {:else if k === at}
                <ArrowRight class="icon faint" aria-hidden="true" />
              {/if}
            </button>
          {/each}
          {#if !items.length}
            <div class="cmdk-empty">{searching && (found.isFetching || term.current !== text) ? t("Searching…") : t("Nothing found. Try a player's name, a page or #123.")}</div>
          {:else if searching && found.isFetching}
            <div class="cmdk-empty">{t("Searching…")}</div>
          {/if}
        </div>
        <div class="cmdk-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd>{t("to move")}</span>
          <span><kbd><CornerDownLeft class="icon cmdk-enter" /></kbd>{t("to open")}</span>
          <span><kbd>Esc</kbd>{t("to close")}</span>
          <span class="cmdk-tip"><Monitor class="icon" /> {t("Every page has its own address: bookmark it or send it.")}</span>
        </div>
      </Dialog.Content>
    </Dialog.Overlay>
  </Dialog.Portal>
</Dialog.Root>
