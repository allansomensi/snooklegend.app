"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown, ChevronRight, Flag, Globe, Keyboard, LogOut, Menu as MenuIcon, Moon, PanelLeftClose, PanelLeftOpen, Search, ShieldCheck, Sun,
  User as UserIcon, X,
} from "lucide-react";
import Link from "@/admin/components/link";
import { usePathname, useRouter } from "@/admin/lib/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { LANGS } from "@/admin/i18n";
import { api, ApiError, signOutHere } from "@/admin/lib/api";
import { useMe } from "@/admin/lib/hooks";
import { layoutPrefs, useLayoutPrefs } from "@/admin/lib/layout-prefs";
import { NAV_ITEMS, navFor, navItemsFor, sectionOf, type NavItem } from "@/admin/lib/nav";
import type { Overview } from "@/admin/lib/types";
import { useDialogs } from "../providers/dialogs";
import { useLocale } from "../providers/locale";
import { useViewer } from "../providers/viewer";
import { Avatar, Btn, DropMenu, playerHref, useRoleLabel } from "../ui/bits";
import { Modal } from "../ui/modal";
import { CommandProvider, useCommand, useRememberPlayer } from "./command";

export function BrandMark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx={16} cy={16} r={15} fill="#141414" />
      <circle cx={16} cy={16} r={7.5} fill="#f8f3e6" />
      <text x={16} y={20} fontSize={10.5} fontWeight={800} textAnchor="middle" fill="#141414" fontFamily="Arial, sans-serif">
        8
      </text>
    </svg>
  );
}

/** Who is online and the open reports, for the bars: every minute. */
function useCounts() {
  return useQuery({
    queryKey: ["/overview"],
    queryFn: ({ signal }) => api<Overview>("/overview", { signal }),
    refetchInterval: 60000,
  });
}

/** Signs out of the portal on this device (a device kept signed in is
 * signed out too). */
export function signOut() {
  void signOutHere();
}

const subscribeNothing = () => () => {};
/** "⌘K" on a Mac, "Ctrl K" elsewhere. */
export function useModKey() {
  return useSyncExternalStore(subscribeNothing, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"), () => "Ctrl");
}

export function Shell({ children }: { children: ReactNode }) {
  const dialogs = useDialogs();
  return (
    <CommandProvider onShortcuts={() => dialogs.open((close) => <ShortcutsDialog onClose={close} />)}>
      <Frame>{children}</Frame>
    </CommandProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLocale();
  const { rail } = useLayoutPrefs();
  // The button that opened the menu gets the keyboard back when it closes.
  const opener = useRef<HTMLElement | null>(null);
  // The menu folds away when the page changes (phones).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setNavOpen(false);
  }
  const toggleNav = () => {
    if (!navOpen) opener.current = document.activeElement as HTMLElement | null;
    setNavOpen((o) => !o);
  };
  useEffect(() => {
    if (!navOpen) return;
    // Into the menu: the page shown, else its first link.
    const nav = document.getElementById("sections");
    (nav?.querySelector<HTMLElement>("[aria-current=page]") || nav?.querySelector<HTMLElement>("a"))?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setNavOpen(false);
      opener.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navOpen]);
  useShortcuts();
  useRememberPlayer(pathname);
  const section = sectionOf(pathname);
  const item = NAV_ITEMS.find((n) => n.id === section);
  useEffect(() => {
    document.title = (item ? t(item.label) + " · " : "") + "Snook Legend · " + t("Staff");
  }, [item, t]);
  return (
    <div className={"shell" + (navOpen ? " nav-open" : "") + (rail ? " rail" : "")}>
      <a className="skip-link" href="#main">{t("Skip to the page")}</a>
      <Sidebar section={section} onClose={() => setNavOpen(false)} rail={rail} />
      <div className="scrim" aria-hidden onClick={() => setNavOpen(false)} />
      <div className="workspace">
        <Topbar onMenu={toggleNav} menuOpen={navOpen} section={section} pathname={pathname} />
        <main id="main" className="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <TabBar section={section} menuOpen={navOpen} onMenu={toggleNav} />
    </div>
  );
}

/** The sections a phone keeps at hand, at the bottom of the screen; the
 * others are under "More". */
const TAB_BAR = ["dashboard", "players", "reports", "chat"];

function TabBar({ section, menuOpen, onMenu }: { section: string; menuOpen: boolean; onMenu: () => void }) {
  const { t, tn, fmtNum } = useLocale();
  const reports = useCounts().data?.stored.open_reports || 0;
  const items = TAB_BAR.map((id) => NAV_ITEMS.find((n) => n.id === id)).filter((n): n is NavItem => !!n);
  const elsewhere = !items.some((n) => n.id === section);
  return (
    <nav className="tabbar" aria-label={t("Main sections")}>
      {items.map((n) => {
        const Icon = n.icon;
        const on = section === n.id && !menuOpen;
        const c = n.count === "reports" ? reports : 0;
        return (
          <Link key={n.id} className={"tab-link" + (on ? " on" : "")} href={"/admin/" + n.id} aria-current={section === n.id ? "page" : undefined}>
            <span className="tab-icon">
              <Icon className="icon" aria-hidden />
              {c ? <span className="nav-count" title={tn(c, "{n} open report", "{n} open reports")}>{c > 99 ? "99+" : fmtNum(c)}</span> : null}
            </span>
            <span className="tab-label">{n.id === "chat" ? t("Chat") : t(n.label)}</span>
          </Link>
        );
      })}
      <button type="button" className={"tab-link" + (menuOpen || elsewhere ? " on" : "")} aria-expanded={menuOpen} aria-controls="sections" onClick={onMenu}>
        <span className="tab-icon">{menuOpen ? <X className="icon" aria-hidden /> : <MenuIcon className="icon" aria-hidden />}</span>
        <span className="tab-label">{t("More")}</span>
      </button>
    </nav>
  );
}

function Sidebar({ section, onClose, rail }: { section: string; onClose: () => void; rail: boolean }) {
  const { t, tn, tf, fmtNum, fmtDuration } = useLocale();
  const me = useMe();
  const counts = useCounts();
  const { folded } = useLayoutPrefs();
  const reachable = !(counts.error instanceof ApiError && counts.error.status === 0);
  const o = counts.data;
  const reports = o?.stored.open_reports || 0;
  // The groups, each with its sections.
  const groups: { name: string; items: NavItem[] }[] = [];
  for (const n of navFor(me.role)) {
    if ("group" in n) groups.push({ name: n.group, items: [] });
    else groups[groups.length - 1]?.items.push(n);
  }
  const toggle = (name: string) => {
    const set = new Set(folded);
    if (set.has(name)) set.delete(name);
    else set.add(name);
    layoutPrefs.set({ folded: [...set] });
  };
  return (
    <aside className="sidebar" id="sections" aria-label={t("Sections")}>
      <div className="sidebar-top">
        <Link className="brand" href="/admin/dashboard" title={rail ? "Snook Legend · " + t("Staff portal") : undefined}>
          <BrandMark />
          <span className="brand-text">
            <b>Snook Legend</b>
            <span>{t("Staff portal")}</span>
          </span>
        </Link>
        <Btn label={t("Close")} kind="ghost sidebar-close" icon={X} iconOnly onClick={onClose} />
      </div>
      <nav>
        {groups.map((g) => {
          // The group of the page shown never hides it.
          const open = !folded.includes(g.name) || g.items.some((n) => n.id === section);
          const id = "nav-" + g.name.toLowerCase().replace(/\W+/g, "-");
          return (
            <div key={g.name}>
              <button type="button" className="nav-group" aria-expanded={open} aria-controls={id} onClick={() => toggle(g.name)}>
                {t(g.name)}
                <ChevronDown className="icon" aria-hidden />
              </button>
              <div className="nav-items" id={id} hidden={!open}>
                {g.items.map((n) => {
                  const c = n.count === "reports" ? reports : 0;
                  const Icon = n.icon;
                  const on = section === n.id;
                  return (
                    <Link key={n.id} className={"nav-link" + (on ? " on" : "")} href={"/admin/" + n.id} aria-current={on ? "page" : undefined}
                      title={rail ? t(n.label) + (c ? " · " + tn(c, "{n} open report", "{n} open reports") : "") : undefined}>
                      <Icon className="icon" aria-hidden />
                      <span className="grow ellipsis">{t(n.label)}</span>
                      {c ? (
                        <span className="nav-count" title={tn(c, "{n} open report", "{n} open reports")}>
                          {c > 99 ? "99+" : fmtNum(c)}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="sidebar-foot">
        <div className="server-card" title={o ? tf("Server {version}", { version: o.version }) : undefined}>
          <span className={"live-dot" + (reachable ? "" : " off")}>
            {reachable ? (o ? tn(o.online, "{n} player online", "{n} players online") : t("Connected")) : t("Server unreachable")}
          </span>
          {o?.version ? (
            <span className="server-more">
              {tf("Server {version}", { version: o.version })} · {tf("up for {time}", { time: fmtDuration(o.uptime_secs) })}
            </span>
          ) : null}
        </div>
        <Btn label={rail ? t("Expand the sidebar") : t("Collapse the sidebar")} kind="ghost sm rail-toggle" icon={rail ? PanelLeftOpen : PanelLeftClose} iconOnly
          onClick={() => layoutPrefs.set({ rail: !rail })} />
      </div>
    </aside>
  );
}

/** Where the page is: its group, its section and, deeper, the player or
 * the game. */
function Crumbs({ section, pathname }: { section: string; pathname: string }) {
  const { t } = useLocale();
  const me = useMe();
  let group = "";
  let item: NavItem | undefined;
  const target = section === "matches" ? "players" : section;
  for (const n of navFor(me.role)) {
    if ("group" in n) group = n.group;
    else if (n.id === target) {
      item = n;
      break;
    }
  }
  // A game shot by shot is under the players (above); the account page is its own.
  if (!item && section === "account") {
    return (
      <nav className="topcrumbs" aria-label={t("You are here")}>
        <b className="row" style={{ gap: 6 }}>
          <ShieldCheck className="icon" aria-hidden />
          {t("Your account")}
        </b>
      </nav>
    );
  }
  if (!item) return <nav className="topcrumbs" aria-label={t("You are here")} />;
  const parts = pathname.split("/").filter(Boolean);
  let deeper = parts[2] ? decodeURIComponentSafe(parts[2]) : "";
  if (deeper && (section === "matches" || section === "doubles")) deeper = "#" + deeper;
  const Icon = item.icon;
  return (
    <nav className="topcrumbs" aria-label={t("You are here")}>
      <span className="hide-sm">{t(group)}</span>
      <ChevronRight className="icon sep" aria-hidden />
      {deeper ? (
        <>
          <Link href={"/admin/" + item.id} className="row" style={{ gap: 6, color: "inherit" }}>
            <Icon className="icon" aria-hidden />
            {t(item.label)}
          </Link>
          <ChevronRight className="icon sep" aria-hidden />
          <b>{deeper}</b>
        </>
      ) : (
        <b className="row" style={{ gap: 6 }}>
          <Icon className="icon" aria-hidden />
          {t(item.label)}
        </b>
      )}
    </nav>
  );
}

function decodeURIComponentSafe(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function Topbar({ onMenu, menuOpen, section, pathname }: { onMenu: () => void; menuOpen: boolean; section: string; pathname: string }) {
  const { t, tn, fmtNum, lang, setLang, theme, setTheme } = useLocale();
  const me = useMe();
  const router = useRouter();
  const dialogs = useDialogs();
  const command = useCommand();
  const roleLabel = useRoleLabel();
  const mod = useModKey();
  const counts = useCounts().data;
  const reports = counts?.stored.open_reports || 0;
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");
  const themeLabel = theme === "dark" ? t("Light theme") : t("Dark theme");
  return (
    <header className="topbar">
      <Btn label={t("Menu")} kind="ghost menu-btn" icon={MenuIcon} iconOnly aria-expanded={menuOpen} aria-controls="sections" onClick={onMenu} />
      <Crumbs section={section} pathname={pathname} />
      <button type="button" className="search-trigger" onClick={() => command.open()} aria-label={t("Search or jump to…") + " (" + mod + "+K)"} aria-haspopup="dialog">
        <Search className="icon" aria-hidden />
        <span>{t("Search or jump to…")}</span>
        <span className="keys" aria-hidden><kbd>{mod}</kbd><kbd>K</kbd></span>
      </button>
      <div className="topbar-actions">
        {counts ? (
          <Link href="/admin/live" className="top-pill hide-md" title={t("Live")}>
            <span className="live-dot" aria-hidden />
            <b>{fmtNum(counts.online)}</b>
            {t("online")}
          </Link>
        ) : null}
        <span className="bell">
          <Btn label={reports ? tn(reports, "{n} open report", "{n} open reports") : t("No open reports")} kind="ghost" icon={Flag} iconOnly
            onClick={() => router.push("/admin/reports?status=open")} />
          {reports ? <span className="bell-count" aria-hidden>{reports > 99 ? "99+" : fmtNum(reports)}</span> : null}
        </span>
        <Btn label={themeLabel} kind="ghost" icon={theme === "dark" ? Sun : Moon} iconOnly onClick={toggleTheme} />
        <DropMenu
          trigger={
            <button className="btn ghost me-chip" type="button" aria-label={t("Account")}>
              <Avatar name={me.username} size="sm" code={me.avatar} />
              <span className="who">
                <b>{me.username}</b>
                <span className={me.role === "admin" ? "admin" : ""}>{roleLabel(me.role)}</span>
              </span>
              <ChevronDown className="icon faint" aria-hidden />
            </button>
          }
          items={[
            { group: me.username + " · " + roleLabel(me.role) },
            { label: t("Your account"), icon: ShieldCheck, onSelect: () => router.push("/admin/account") },
            { label: t("My player page"), icon: UserIcon, onSelect: () => router.push(playerHref(me.username)) },
            { label: themeLabel, icon: theme === "dark" ? Sun : Moon, onSelect: toggleTheme },
            { label: t("Keyboard shortcuts"), icon: Keyboard, onSelect: () => dialogs.open((close) => <ShortcutsDialog onClose={close} />) },
            { group: t("Language") },
            ...LANGS.map(([c, name]) => ({ label: name + (c === lang ? " ✓" : ""), icon: Globe, onSelect: () => setLang(c) })),
            "-",
            { label: t("Sign out"), icon: LogOut, danger: true, onSelect: signOut },
          ]}
        />
      </div>
    </header>
  );
}

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const { t, tf } = useLocale();
  const me = useMe();
  const mod = useModKey();
  const row = (label: string, ...keys: string[]) => (
    <div className="sc" key={label}>
      <span>{label}</span>
      <span>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>
    </div>
  );
  return (
    <Modal title={t("Keyboard shortcuts")} icon={Keyboard} onClose={onClose}
      footer={<button type="button" data-primary className="btn primary" onClick={onClose}>{t("Close")}</button>}>
      <div className="shortcuts">
        {row(t("Search or jump to…"), mod, "K")}
        {row(t("Search players"), "/")}
        {row(t("This list"), "?")}
        {row(t("Close a dialog or the replay"), "Esc")}
        {row(t("Fold or unfold the sidebar"), "[")}
        {navItemsFor(me.role).map((n) => row(tf("Go to {page}", { page: t(n.label) }), "g", n.key))}
        {row(t("Replay: play or pause"), t("Space"))}
        {row(t("Replay: previous or next stroke"), "←", "→")}
        {row(t("Replay: one frame back or forward"), ",", ".")}
      </div>
    </Modal>
  );
}

/** "/" searches, "?" lists the shortcuts, "[" folds the sidebar, "g" then
 * a letter goes to a page. */
function useShortcuts() {
  const router = useRouter();
  const me = useMe();
  const dialogs = useDialogs();
  const viewer = useViewer();
  const command = useCommand();
  const pendingG = useRef(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (viewer.isOpen || dialogs.count || command.isOpen || document.querySelector("[role=dialog], [role=menu]")) return;
      const a = document.activeElement;
      const typing = !!a && (["INPUT", "TEXTAREA", "SELECT"].includes(a.tagName) || (a as HTMLElement).isContentEditable);
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "/") { e.preventDefault(); command.open(); return; }
      if (e.key === "?") { e.preventDefault(); dialogs.open((close) => <ShortcutsDialog onClose={close} />); return; }
      if (e.key === "[") { e.preventDefault(); layoutPrefs.set({ rail: !layoutPrefs.get().rail }); return; }
      if (e.key === "g") { pendingG.current = Date.now(); return; }
      if (Date.now() - pendingG.current < 1200) {
        pendingG.current = 0;
        const n = navItemsFor(me.role).find((x) => x.key === e.key.toLowerCase());
        if (n) { e.preventDefault(); router.push("/admin/" + n.id); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, dialogs, viewer.isOpen, me.role, command]);
}
