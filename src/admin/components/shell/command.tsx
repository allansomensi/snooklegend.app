"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight, CornerDownLeft, Globe, History, Keyboard, ListOrdered, LogOut, Monitor, Moon, Network, Play, Search, ShieldCheck, Sun, User as UserIcon,
  UsersRound, type LucideIcon,
} from "lucide-react";
import { useRouter } from "@/admin/lib/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LANGS, msg } from "@/admin/i18n";
import { api, signOutHere } from "@/admin/lib/api";
import { isIp } from "@/admin/lib/format";
import { useDebounced, useIsAdmin, useMe } from "@/admin/lib/hooks";
import { layoutPrefs, useLayoutPrefs } from "@/admin/lib/layout-prefs";
import { NAV, navFor, type NavItem } from "@/admin/lib/nav";
import type { UsersPage } from "@/admin/lib/types";
import { useLocale } from "../providers/locale";
import { useViewer } from "../providers/viewer";
import { Avatar, RatingPair, UserBadges, playerHref } from "../ui/bits";

interface CommandApi {
  open: (q?: string) => void;
  isOpen: boolean;
}

const CommandContext = createContext<CommandApi>({ open: () => {}, isOpen: false });

/** The command palette (Ctrl+K or ⌘K, and "/"): players, games, pages and
 * actions, by typing. */
export const useCommand = () => useContext(CommandContext);

export function CommandProvider({ children, onShortcuts }: { children: ReactNode; onShortcuts: () => void }) {
  const [state, setState] = useState<{ open: boolean; q: string }>({ open: false, q: "" });
  const open = useCallback((q = "") => setState({ open: true, q }), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault();
        setState((s) => ({ open: !s.open, q: "" }));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const value = useMemo(() => ({ open, isOpen: state.open }), [open, state.open]);
  return (
    <CommandContext.Provider value={value}>
      {children}
      {state.open ? <Palette initial={state.q} onClose={() => setState({ open: false, q: "" })} onShortcuts={onShortcuts} /> : null}
    </CommandContext.Provider>
  );
}

/** Lower case, without accents: "Denúncias" finds "denuncias". */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Whether every word of `q` is in one of `texts`; a score (lower is
 * better: a text that starts with the words first). */
function match(q: string, texts: string[]): number | null {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return 0;
  const hay = texts.map(fold);
  if (!words.every((w) => hay.some((h) => h.includes(w)))) return null;
  return hay.some((h) => h.startsWith(words[0])) ? 0 : 1;
}


interface Item {
  key: string;
  group: string;
  icon?: LucideIcon;
  node: ReactNode;
  sub?: ReactNode;
  side?: ReactNode;
  avatar?: ReactNode;
  run: () => void;
}

/** Places inside pages worth going straight to (a tab, a filter). */
const DEEP: { id: string; href: string; label: string; words: string }[] = [
  { id: "reports", href: "/admin/reports?status=open", label: msg("Open reports"), words: "pending waiting" },
  { id: "players", href: "/admin/players?filter=online", label: msg("Players online"), words: "now connected" },
  { id: "players", href: "/admin/players?filter=banned", label: msg("Banned players"), words: "ban" },
  { id: "players", href: "/admin/players?filter=muted", label: msg("Muted players"), words: "mute" },
  { id: "players", href: "/admin/players?filter=staff", label: msg("The staff"), words: "moderators administrators" },
  { id: "analytics", href: "/admin/analytics?tab=countries", label: msg("Players by country"), words: "world map countries where" },
  { id: "analytics", href: "/admin/analytics?tab=platforms", label: msg("Platforms"), words: "windows android mac linux" },
  { id: "analytics", href: "/admin/analytics?tab=platforms#who-plays-where", label: msg("Who plays where"), words: "platforms players list windows android phone installed" },
  { id: "analytics", href: "/admin/analytics?tab=platforms&multi_platform=1#who-plays-where", label: msg("Players on more than one platform"), words: "both two several multi windows android phone" },
  { id: "analytics", href: "/admin/analytics?tab=active", label: msg("The most active players"), words: "active top most games played days hours online engaged" },
  { id: "analytics", href: "/admin/analytics?tab=hours", label: msg("Peak hours"), words: "when" },
  { id: "analytics", href: "/admin/analytics?tab=sellers", label: msg("Best and worst sellers"), words: "shop items" },
  { id: "analytics", href: "/admin/analytics?tab=vip", label: msg("VIP members"), words: "subscribers" },
];

function Palette({ initial, onClose, onShortcuts }: { initial: string; onClose: () => void; onShortcuts: () => void }) {
  const { t, tf, fmtNum, lang, setLang, theme, setTheme } = useLocale();
  const me = useMe();
  const admin = useIsAdmin();
  const router = useRouter();
  const viewer = useViewer();
  const { recent } = useLayoutPrefs();
  const [q, setQ] = useState(initial);
  const [sel, setSel] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const text = q.trim();
  const term = useDebounced(text, 160);
  const game = text.match(/^#(\d{1,18})$/);
  // An address, told from a name the way the server does (administrators).
  const ip = admin && isIp(text) ? text : null;
  const searching = !!term && !game && !ip && term.length >= 1;
  const found = useQuery({
    queryKey: ["search", term],
    queryFn: ({ signal }) => api<UsersPage>("/users?q=" + encodeURIComponent(term) + "&sort=last_seen", { signal }),
    enabled: searching,
    staleTime: 10000,
  });
  const go = (href: string) => () => router.push(href);

  const items: Item[] = [];
  if (game) {
    const id = game[1];
    items.push(
      { key: "g-watch", group: t("Games"), icon: Play, node: tf("Watch game #{id}", { id }), run: () => viewer.open("/replay/" + id + "/view", "/live/" + id + "/view") },
      { key: "g-shots", group: t("Games"), icon: ListOrdered, node: tf("Game #{id}, shot by shot", { id }), run: go("/admin/matches/" + id) },
      { key: "g-doubles", group: t("Games"), icon: UsersRound, node: tf("Doubles game #{id}", { id }), run: go("/admin/doubles/" + id) },
    );
  }
  if (ip) {
    items.push({
      key: "ip", group: t("Addresses"), icon: Network, node: tf("Accounts from {ip}", { ip }), sub: t("Made from this address or connected from it now"),
      run: go("/admin/players?q=" + encodeURIComponent(ip)),
    });
  }
  const data = searching && term === text ? found.data : undefined;
  for (const u of data?.users.slice(0, 6) || []) {
    items.push({
      key: "u" + u.id, group: t("Players"),
      avatar: <Avatar name={u.username} size="sm" code={u.avatar} />,
      node: <span className="person-name"><b>{u.username}</b><UserBadges u={u} /></span>,
      side: <RatingPair p={u} />,
      run: go(playerHref(u.username)),
    });
  }
  if (data && data.total > 6) {
    items.push({ key: "u-all", group: t("Players"), icon: Search, node: tf("All {n} results", { n: fmtNum(data.total) }), run: go("/admin/players?q=" + encodeURIComponent(text)) });
  }
  if (!text) {
    for (const name of recent.slice(0, 5)) {
      items.push({ key: "r-" + name, group: t("Recent players"), icon: History, node: name, run: go(playerHref(name)) });
    }
  }
  // Pages: the sections this staff member can open, with their group.
  let group = "";
  const pages: (Item & { score: number })[] = [];
  for (const n of navFor(me.role)) {
    if ("group" in n) {
      group = n.group;
      continue;
    }
    const nav = n as NavItem;
    const score = match(text, [t(nav.label), nav.label, t(group), nav.id]);
    if (score === null) continue;
    pages.push({ key: "p-" + nav.id, group: t("Pages"), icon: nav.icon, node: t(nav.label), sub: t(group), side: <kbd>g {nav.key}</kbd>, run: go("/admin/" + nav.id), score });
  }
  if (text) {
    for (const d of DEEP) {
      const nav = NAV.find((n): n is NavItem => "id" in n && n.id === d.id);
      if (!nav || (nav.admin && !admin) || (d.href.includes("tab=vip") && !admin)) continue;
      const score = match(text, [t(d.label), d.label, d.words, t(nav.label)]);
      if (score === null) continue;
      pages.push({ key: "d-" + d.href, group: t("Pages"), icon: nav.icon, node: t(d.label), sub: t(nav.label), run: go(d.href), score: score + 0.5 });
    }
  }
  pages.sort((a, b) => a.score - b.score);
  items.push(...(text ? pages.slice(0, 8) : pages));
  // Actions.
  const actions: Item[] = [
    { key: "a-theme", group: t("Actions"), icon: theme === "dark" ? Sun : Moon, node: theme === "dark" ? t("Light theme") : t("Dark theme"), run: () => setTheme(theme === "dark" ? "light" : "dark") },
    ...LANGS.filter(([c]) => c !== lang).map(([c, name]) => ({ key: "a-lang-" + c, group: t("Actions"), icon: Globe, node: tf("Language: {name}", { name }), run: () => setLang(c) })),
    { key: "a-keys", group: t("Actions"), icon: Keyboard, node: t("Keyboard shortcuts"), side: <kbd>?</kbd>, run: onShortcuts },
    { key: "a-account", group: t("Actions"), icon: ShieldCheck, node: t("Your account"), run: go("/admin/account") },
    { key: "a-me", group: t("Actions"), icon: UserIcon, node: t("My player page"), run: go(playerHref(me.username)) },
    { key: "a-out", group: t("Actions"), icon: LogOut, node: t("Sign out"), run: () => void signOutHere() },
  ];
  for (const a of actions) {
    if (match(text, [String(a.node), a.key.replace("a-", "")]) !== null) items.push(a);
  }

  const count = items.length;
  const at = Math.min(sel, Math.max(0, count - 1));
  useEffect(() => {
    list.current?.querySelector<HTMLElement>("[aria-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [at, q]);
  const choose = (k: number) => {
    const it = items[k];
    if (!it) return;
    onClose();
    it.run();
  };
  let last = "";
  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="cmdk-scrim">
          <Dialog.Content className="cmdk" aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement | null)?.querySelector("input")?.focus();
            }}>
            <Dialog.Title className="sr-only">{t("Search or jump to…")}</Dialog.Title>
            <div className="cmdk-input">
              <Search className="icon" aria-hidden />
              <input
                autoFocus
                value={q}
                placeholder={admin ? t("Players, pages, #game or an IP address…") : t("Players, pages or #game…")}
                aria-label={t("Search or jump to…")}
                role="combobox"
                aria-expanded
                aria-controls="cmdk-list"
                aria-activedescendant={items[at] ? "cmdk-" + items[at].key : undefined}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => {
                  setQ(e.target.value);
                  setSel(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((at + 1) % Math.max(1, count));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((at - 1 + count) % Math.max(1, count));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    choose(at);
                  }
                }}
              />
              <kbd>Esc</kbd>
            </div>
            <div className="cmdk-list" id="cmdk-list" role="listbox" ref={list} aria-label={t("Results")}>
              {items.map((it, k) => {
                const head = it.group !== last ? <div className="cmdk-group" role="presentation">{it.group}</div> : null;
                last = it.group;
                const Icon = it.icon;
                return (
                  <div key={it.key}>
                    {head}
                    <button type="button" id={"cmdk-" + it.key} role="option" aria-selected={k === at} tabIndex={-1}
                      className={"cmdk-item" + (k === at ? " sel" : "")} onMouseMove={() => k !== at && setSel(k)} onClick={() => choose(k)}>
                      {it.avatar ?? (Icon ? <span className="cmdk-icon"><Icon className="icon" aria-hidden /></span> : null)}
                      <span className="cmdk-main">
                        <span className="ellipsis">{it.node}</span>
                        {it.sub ? <small>{it.sub}</small> : null}
                      </span>
                      {it.side ? <span className="cmdk-side">{it.side}</span> : k === at ? <ArrowRight className="icon faint" aria-hidden /> : null}
                    </button>
                  </div>
                );
              })}
              {!count ? (
                <div className="cmdk-empty">{searching && (found.isFetching || term !== text) ? t("Searching…") : t("Nothing found. Try a player's name, a page or #123.")}</div>
              ) : null}
              {searching && found.isFetching && count ? <div className="cmdk-empty">{t("Searching…")}</div> : null}
            </div>
            <div className="cmdk-foot" aria-hidden>
              <span><kbd>↑</kbd><kbd>↓</kbd>{t("to move")}</span>
              <span><kbd><CornerDownLeft className="icon" style={{ width: 11, height: 11 }} /></kbd>{t("to open")}</span>
              <span><kbd>Esc</kbd>{t("to close")}</span>
              <span style={{ marginLeft: "auto" }}><Monitor className="icon" style={{ width: 13, height: 13 }} /> {t("Every page has its own address: bookmark it or send it.")}</span>
            </div>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Records the players whose page is opened (the palette offers them). */
export function useRememberPlayer(pathname: string) {
  useEffect(() => {
    const m = pathname.match(/^\/admin\/players\/([^/]+)/);
    if (m) {
      try {
        layoutPrefs.visited(decodeURIComponent(m[1]));
      } catch {
        /* a malformed address */
      }
    }
  }, [pathname]);
}
