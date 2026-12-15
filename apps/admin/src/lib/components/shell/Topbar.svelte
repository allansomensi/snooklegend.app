<script lang="ts">
  import { ChevronDown, Flag, Globe, Keyboard, LogOut, Menu, Moon, Search, ShieldCheck, Sun, User } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { signOutHere } from "#lib/api.ts";
  import { command, modKey } from "#lib/command.svelte.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { LANGS } from "#lib/i18n/index.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { overviewQuery } from "#lib/overview.svelte.ts";
  import type { Me } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import DropMenu from "#lib/ui/DropMenu.svelte";
  import { playerHref, roleLabel } from "#lib/words.ts";
  import Crumbs from "./Crumbs.svelte";
  import ShortcutsDialog from "./ShortcutsDialog.svelte";

  let { me, onMenu, menuOpen, section, pathname }: { me: Me; onMenu: () => void; menuOpen: boolean; section: string; pathname: string } = $props();

  const { t, tn, fmtNum, setLang, setTheme } = locale;
  const mod = modKey();
  const counts = overviewQuery();
  const reports = $derived(counts.data?.stored.open_reports || 0);
  const dark = $derived(locale.theme === "dark");
  const themeLabel = $derived(dark ? t("Light theme") : t("Dark theme"));
  const toggleTheme = () => setTheme(dark ? "light" : "dark");
</script>

<header class="topbar">
  <Btn label={t("Menu")} kind="ghost menu-btn" icon={Menu} iconOnly aria-expanded={menuOpen} aria-controls="sections" onclick={onMenu} />
  <Crumbs {section} {pathname} />
  <button type="button" class="search-trigger" onclick={() => command.open()} aria-label={t("Search or jump to…") + " (" + mod + "+K)"} aria-haspopup="dialog">
    <Search class="icon" aria-hidden="true" />
    <span>{t("Search or jump to…")}</span>
    <span class="keys" aria-hidden="true"><kbd>{mod}</kbd><kbd>K</kbd></span>
  </button>
  <div class="topbar-actions">
    {#if counts.data}
      <a href="/live" class="top-pill hide-md" title={t("Live")}>
        <span class="live-dot" aria-hidden="true"></span>
        <b>{fmtNum(counts.data.online)}</b>
        {t("online")}
      </a>
    {/if}
    <span class="bell">
      <Btn label={reports ? tn(reports, "{n} open report", "{n} open reports") : t("No open reports")} kind="ghost" icon={Flag} iconOnly
        onclick={() => goto("/reports?status=open")} />
      {#if reports}<span class="bell-count" aria-hidden="true">{reports > 99 ? "99+" : fmtNum(reports)}</span>{/if}
    </span>
    <Btn label={themeLabel} kind="ghost" icon={dark ? Sun : Moon} iconOnly onclick={toggleTheme} />
    <DropMenu
      items={[
        { group: me.username + " · " + roleLabel(me.role) },
        { label: t("Your account"), icon: ShieldCheck, onSelect: () => goto("/account") },
        { label: t("My player page"), icon: User, onSelect: () => goto(playerHref(me.username)) },
        { label: themeLabel, icon: dark ? Sun : Moon, onSelect: toggleTheme },
        { label: t("Keyboard shortcuts"), icon: Keyboard, onSelect: () => dialogs.open(ShortcutsDialog, {}) },
        { group: t("Language") },
        ...LANGS.map(([c, name]) => ({ label: name + (c === locale.lang ? " ✓" : ""), icon: Globe, onSelect: () => setLang(c) })),
        "-",
        { label: t("Sign out"), icon: LogOut, danger: true, onSelect: () => void signOutHere() },
      ]}
    >
      {#snippet trigger(props)}
        <button {...props} class="btn ghost me-chip" type="button" aria-label={t("Account")}>
          <Avatar name={me.username} size="sm" code={me.avatar} />
          <span class="who">
            <b>{me.username}</b>
            <span class={{ admin: me.role === "admin" }}>{roleLabel(me.role)}</span>
          </span>
          <ChevronDown class="icon faint" aria-hidden="true" />
        </button>
      {/snippet}
    </DropMenu>
  </div>
</header>
