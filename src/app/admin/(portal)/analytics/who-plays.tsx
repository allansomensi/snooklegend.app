"use client";

import { ChevronLeft, ChevronRight, CircleHelp, Combine, FilterX, MonitorSmartphone, PackagePlus, Search, ServerCog, UserSearch, Users } from "lucide-react";
import Link from "@/admin/components/link";
import { useRouter } from "@/admin/lib/navigation";
import { useEffect, useRef } from "react";
import { CHANNELS, ClientBadges, PLATFORMS, platformIcon, usePlatformWords } from "@/admin/components/platform";
import { useLocale } from "@/admin/components/providers/locale";
import { Badge, Btn, Card, DataTable, Empty, ErrorPage, Flag, Kpi, TimeAgo, Updated, clickable, playerHref } from "@/admin/components/ui/bits";
import { msg } from "@/admin/i18n";
import { ApiError } from "@/admin/lib/api";
import { useApi, useDebouncedParam, useQueryParams } from "@/admin/lib/hooks";
import type { ChannelId, PlatformId, PlatformPlayer, PlatformPlayersPage } from "@/admin/lib/types";
import { TabHead } from "./parts";
import "@/admin/styles/players.css";

const SORTS: [string, string][] = [
  ["last_seen", msg("Seen most recently")], ["platforms", msg("Most platforms")], ["sign_ins", msg("Most sign-ins")], ["name", msg("Name")],
];
/** The platforms a game can say (every one but "unknown": such a game is not kept). */
const KNOWN = PLATFORMS.filter((p) => p !== "unknown");
/** Where the section starts (the command palette goes straight to it). */
export const WHO_ID = "who-plays-where";
/** How many sets of platforms the tile lists. */
const TOP_SETS = 3;

/**
 * Who plays where: every account with each platform and way of installing
 * it has signed in with (not only the last), how many play in more than
 * one place, and on which platforms together. The search, the filters, the
 * order and the page are in the address. `settled`: what is above it on the
 * page has its height (an address that asks for this part goes to it then).
 */
export function WhoPlaysWhere({ settled = true }: { settled?: boolean }) {
  const { t } = useLocale();
  const words = usePlatformWords();
  const { get, set } = useQueryParams();
  const [search, setSearch] = useDebouncedParam("q", 350);
  const section = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);
  // An address that ends in #who-plays-where (the command palette's) shows
  // this part, once.
  const shown = useRef(false);
  useEffect(() => {
    if (!settled || shown.current) return;
    shown.current = true;
    if (location.hash === "#" + WHO_ID) section.current?.scrollIntoView({ block: "start" });
  }, [settled]);
  const q = get("q");
  const platform = (KNOWN as string[]).includes(get("platform")) ? (get("platform") as PlatformId) : "";
  const channel = (CHANNELS as string[]).includes(get("channel")) ? (get("channel") as ChannelId) : "";
  const multiPlatform = get("multi_platform") === "1";
  const multiChannel = get("multi_channel") === "1";
  const sort = SORTS.some(([v]) => v === get("sort")) ? get("sort") : "last_seen";
  const asked = Math.floor(Number(get("page")));
  const pageNo = Number.isFinite(asked) && asked > 0 ? asked : 0;
  const params = new URLSearchParams({ q, sort, page: String(pageNo) });
  if (platform) params.set("platform", platform);
  if (channel) params.set("channel", channel);
  if (multiPlatform) params.set("multi_platform", "1");
  if (multiChannel) params.set("multi_channel", "1");
  const list = useApi<PlatformPlayersPage>("/analytics/platforms/players?" + params, { placeholderData: (prev) => prev, refetchInterval: 60000 });
  const filtered = !!(platform || channel || multiPlatform || multiChannel);
  const clear = () => {
    setSearch("");
    set({ q: null, platform: null, channel: null, multi_platform: null, multi_channel: null, page: null });
  };
  const toPage = (p: number) => {
    set({ page: p || null });
    // The next page from its top (the pager is at the list's foot).
    top.current?.scrollIntoView({ block: "start" });
  };
  // A game server before 0.14.4 keeps only each account's last game.
  const older = list.data === undefined && list.error instanceof ApiError && list.error.status === 404;
  return (
    <section className="stack geo-who" id={WHO_ID} ref={section} aria-labelledby={WHO_ID + "-title"}>
      <TabHead title={<span id={WHO_ID + "-title"}>{t("Who plays where")}</span>}
        sub={t("Every platform and way of installing each account has signed in with, and who plays in more than one place")}>
        {list.data ? <Updated at={list.dataUpdatedAt} onRefresh={() => void list.refetch()} /> : null}
      </TabHead>
      {older ? (
        <Card>
          <Empty icon={ServerCog} title={t("The game server doesn't keep this yet")}
            text={t("It comes with version 0.14.4 of the server: until then, only the platform each account signed in with last is known.")} />
        </Card>
      ) : (
        <>
          {list.data ? <Totals d={list.data} /> : list.isError ? null : <div className="kpis cols-4" aria-hidden>{[0, 1, 2, 3].map((k) => <div key={k} className="skeleton block" />)}</div>}
          <div className="toolbar pl-toolbar geo-who-toolbar" ref={top}>
            <label className="pl-search">
              <Search className="icon" aria-hidden />
              <input className="input" type="search" placeholder={t("Name")} aria-label={t("Search players")}
                value={search} onChange={(e) => setSearch(e.target.value)} spellCheck={false} autoComplete="off" />
            </label>
            <select className="select" aria-label={t("Platform")} value={platform} onChange={(e) => set({ platform: e.target.value || null, page: null })}>
              <option value="">{t("Every platform")}</option>
              {KNOWN.map((p) => <option key={p} value={p}>{words.platform(p)}</option>)}
            </select>
            <select className="select" aria-label={t("Installed from")} value={channel} onChange={(e) => set({ channel: e.target.value || null, page: null })}>
              <option value="">{t("Every way of installing")}</option>
              {CHANNELS.map((c) => <option key={c} value={c}>{words.channel(c)}</option>)}
            </select>
            <div className="chips" role="group" aria-label={t("In more than one place")}>
              <button type="button" className={"chip" + (multiPlatform ? " on" : "")} aria-pressed={multiPlatform}
                onClick={() => set({ multi_platform: multiPlatform ? null : 1, page: null })}>
                <MonitorSmartphone className="icon" aria-hidden />{t("More than one platform")}
              </button>
              <button type="button" className={"chip" + (multiChannel ? " on" : "")} aria-pressed={multiChannel}
                title={t("Two ways or more: the Microsoft Store and the installer (.msi), for example")}
                onClick={() => set({ multi_channel: multiChannel ? null : 1, page: null })}>
                <PackagePlus className="icon" aria-hidden />{t("Installed more than one way")}
              </button>
            </div>
          </div>
          {list.data ? (
            <PlayerList d={list.data} q={q} filtered={filtered} pageNo={pageNo} stale={list.isPlaceholderData} onPage={toPage} onClear={clear}
              sort={sort} onSort={(v) => set({ sort: v === "last_seen" ? null : v, page: null })} />
          ) : list.isError ? (
            <Card><ErrorPage error={list.error} onRetry={() => void list.refetch()} /></Card>
          ) : (
            <div className="skeleton tall" aria-busy="true" aria-label={t("Loading…")} />
          )}
        </>
      )}
    </section>
  );
}

/** The whole picture, whatever is searched for: the accounts with a known
 * game, those in more than one place, and the platforms played together. */
function Totals({ d }: { d: PlatformPlayersPage }) {
  const { t, tf, fmtNum, fmtPct } = useLocale();
  const words = usePlatformWords();
  const { accounts, multi_platform, multi_channel, combinations } = d.totals;
  const share = (n: number) => (accounts ? tf("{share} of these accounts", { share: fmtPct((n * 100) / accounts, 1) }) : t("Nobody yet"));
  const setName = (platforms: PlatformId[]) => platforms.map(words.platform).join(" + ");
  const rest = combinations.slice(TOP_SETS);
  return (
    <div className="kpis cols-4">
      <Kpi label={t("Accounts with a known platform")} value={fmtNum(accounts)} icon={Users} tone="info"
        sub={t("Signed in with a version that says what it runs on")} />
      <Kpi label={t("On more than one platform")} value={fmtNum(multi_platform)} sub={share(multi_platform)} icon={MonitorSmartphone}
        tone={multi_platform ? "accent" : ""} title={t("Accounts that have signed in on two platforms or more")} />
      <Kpi label={t("Installed more than one way")} value={fmtNum(multi_channel)} sub={share(multi_channel)} icon={PackagePlus}
        title={t("Two ways or more: the Microsoft Store and the installer (.msi), for example")} />
      <div className="card kpi geo-sets">
        <div className="kpi-top">
          <span>{t("Platform combinations")}</span>
          <span className="kpi-icon"><Combine className="icon" aria-hidden /></span>
        </div>
        {combinations.length ? (
          <ol className="geo-set-list">
            {combinations.slice(0, TOP_SETS).map((c) => (
              <li key={c.platforms.join("+")}>
                <span className="geo-set">
                  <span className="geo-set-icons" aria-hidden>
                    {c.platforms.map((p) => {
                      const Icon = platformIcon(p);
                      return <Icon key={p} className="icon" />;
                    })}
                  </span>
                  <span className="ellipsis">{setName(c.platforms)}</span>
                </span>
                <b>{fmtNum(c.accounts)}</b>
              </li>
            ))}
          </ol>
        ) : (
          <div className="kpi-sub">{t("Nobody on more than one platform yet")}</div>
        )}
        {rest.length ? (
          <div className="kpi-sub" title={rest.map((c) => setName(c.platforms) + ": " + fmtNum(c.accounts)).join("\n")}>
            {tf("and {n} more", { n: fmtNum(rest.length) })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function PlayerList({ d, q, filtered, pageNo, stale, onPage, onClear, sort, onSort }: {
  d: PlatformPlayersPage;
  q: string;
  filtered: boolean;
  pageNo: number;
  stale: boolean;
  onPage: (p: number) => void;
  onClear: () => void;
  sort: string;
  onSort: (v: string) => void;
}) {
  const { t, tf, tn, fmtNum } = useLocale();
  const pages = Math.max(1, Math.ceil(d.total / d.per_page));
  const from = d.total ? pageNo * d.per_page + 1 : 0;
  const to = Math.min(d.total, (pageNo + 1) * d.per_page);
  const count = q ? tn(d.total, "{n} account matches “{q}”", "{n} accounts match “{q}”").replace("{q}", () => q) : tn(d.total, "{n} account", "{n} accounts");
  const range = tf("{from}–{to} of {total}", { from: fmtNum(from), to: fmtNum(to), total: fmtNum(d.total) });
  return (
    <Card className={"pl-list" + (stale ? " is-stale" : "")}>
      <div className="pl-results" aria-live="polite">
        <b className="pl-count">{count}</b>
        <span className="row">
          {d.total > d.per_page ? <span className="faint num">{range}</span> : null}
          {q || filtered ? <Btn label={t("Clear the filters")} kind="sm ghost" icon={FilterX} onClick={onClear} /> : null}
          <select className="select geo-who-sort" aria-label={t("Order")} value={sort} onChange={(e) => onSort(e.target.value)}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
          </select>
        </span>
      </div>
      {d.players.length ? (
        <DataTable className="geo-who-table"
          headers={[t("Player"), t("Plays on"), t("First seen"), t("Last seen"), { label: t("Sign-ins"), cls: "num" }]}>
          {d.players.map((p) => <PlayerRow key={p.username} p={p} />)}
        </DataTable>
      ) : !d.totals.accounts ? (
        <Empty icon={MonitorSmartphone} title={t("Nobody yet")}
          text={t("An account shows up here once it signs in with a version of the game that says what it runs on (0.14.0 or later).")} />
      ) : (
        <Empty icon={UserSearch} title={t("No players found")} text={q ? t("Try another name, or another filter.") : t("Nobody matches these filters.")} />
      )}
      {d.total > d.per_page ? (
        <nav className="pager" aria-label={tf("Page {n} of {total}", { n: pageNo + 1, total: pages })}>
          <span className="num">{range}</span>
          <div className="row">
            <Btn label={t("Previous")} kind="sm" icon={ChevronLeft} disabled={pageNo === 0} onClick={() => onPage(pageNo - 1)} />
            <span className="muted num">{tf("Page {n} of {total}", { n: pageNo + 1, total: pages })}</span>
            <button type="button" className="btn sm" disabled={pageNo + 1 >= pages} onClick={() => onPage(pageNo + 1)}>
              {t("Next")}
              <ChevronRight className="icon" aria-hidden />
            </button>
          </div>
        </nav>
      ) : null}
      <div className="card-foot geo-note">
        <CircleHelp className="icon" aria-hidden />
        {t("The server keeps every platform an account signs in with since its version 0.14.4: an account seen only before that has the one it used last.")}
      </div>
    </Card>
  );
}

/** An account: its flag and name (to its page), a badge for each game it
 * has signed in with, when it was first and last seen with any of them. */
function PlayerRow({ p }: { p: PlatformPlayer }) {
  const { t, fmtNum, countryName } = useLocale();
  const router = useRouter();
  const href = playerHref(p.username);
  return (
    <tr className="click" {...clickable(() => router.push(href))}>
      <td>
        <span className="person geo-who-name">
          {p.country ? <span className="geo-who-flag" title={countryName(p.country)}><Flag code={p.country} /></span> : <span className="geo-who-flag" aria-hidden />}
          <Link className="name" href={href} onClick={(e) => e.stopPropagation()}>{p.username}</Link>
        </span>
      </td>
      <td className="full"><ClientBadges clients={p.clients} /></td>
      <td className="nowrap"><TimeAgo at={p.first_seen} /></td>
      <td className="nowrap">{p.online ? <Badge kind="success dot">{t("Online now")}</Badge> : <TimeAgo at={p.last_seen} />}</td>
      <td className="num">{fmtNum(p.sign_ins)}</td>
    </tr>
  );
}
