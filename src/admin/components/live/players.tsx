"use client";

import { ChevronLeft, ChevronRight, Info, Network, Search, Star, TriangleAlert, Users } from "lucide-react";
import Link from "@/admin/components/link";
import { useRouter } from "@/admin/lib/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { PlatformBadge, usePlatformWords } from "@/admin/components/platform";
import { useLocale } from "@/admin/components/providers/locale";
import {
  Avatar, Badge, Btn, Card, Country, DataTable, Empty, Level, RoleBadge, RulesBadge, Segmented, clickable, playerHref,
} from "@/admin/components/ui/bits";
import { useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import { recordOf } from "@/admin/lib/rules";
import type { ClientInfo, Live } from "@/admin/lib/types";
import { activityOf, oneAddress, sharedWith, type Activity, type OnlinePlayer } from "./live-data";
import { Doing } from "./tournament-card";

const PAGE = 50;
type Filter = "all" | Activity;
const FILTERS: Filter[] = ["all", "playing", "looking", "lounge"];

/** Everyone online: what they are doing, their rules and rating, what their
 * game runs on, and (administrators) the address they connect from. The
 * filters live in the address, so the refresh every 10 seconds keeps them. */
export function PlayersPanel({ d }: { d: Live }) {
  const { t, tf, tn, fmtNum } = useLocale();
  const admin = useIsAdmin();
  const router = useRouter();
  const { get, set } = useQueryParams();
  const [who, setWho] = useTextParam("who", 150);
  const raw = get("status", "all") as Filter;
  const status: Filter = FILTERS.includes(raw) ? raw : "all";
  const onlyShared = get("shared") === "1";

  const players = d.players as OnlinePlayer[];
  // Everyone from one address (a proxy): no group is worth a mark.
  const one = oneAddress(d);
  const shared = sharedWith(d);
  const groups = one ? [] : d.shared_addresses || [];
  const ips = admin ? d.addresses || {} : {};

  const counts: Record<Filter, number> = { all: players.length, playing: 0, looking: 0, lounge: 0 };
  for (const p of players) counts[activityOf(p)]++;

  const s = who.trim().toLowerCase();
  const rows = players.filter(
    (p) =>
      (!s || p.username.toLowerCase().includes(s) || (admin && (ips[p.username] || "").toLowerCase().includes(s))) &&
      (status === "all" || activityOf(p) === status) &&
      (!onlyShared || shared.has(p.username)),
  );
  // Those of one address together when that is what is asked.
  if (onlyShared) {
    const group = (n: string) => groups.findIndex((g) => g.includes(n));
    rows.sort((a, b) => group(a.username) - group(b.username) || a.username.localeCompare(b.username));
  }
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(get("page", "1")) || 1));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const filtered = !!s || status !== "all" || onlyShared;
  const clear = () => {
    setWho("", true);
    set({ who: null, status: null, shared: null, page: null });
  };

  return (
    <Card className="live-players">
      <div className="live-toolbar">
        <label className="live-search">
          <Search className="icon" aria-hidden />
          <span className="sr-only">{t("Filter")}</span>
          <input className="input" type="search" placeholder={admin ? t("Filter by name or IP address") : t("Filter by name")} value={who}
            onChange={(e) => setWho(e.target.value)} autoComplete="off" spellCheck={false} />
        </label>
        <Segmented<Filter>
          name={t("What they are doing")}
          value={status}
          onChange={(v) => set({ status: v === "all" ? null : v, page: null })}
          options={[
            ["all", t("Everyone"), counts.all],
            ["playing", t("Playing"), counts.playing],
            ["looking", t("Looking for a game"), counts.looking],
            ["lounge", t("In the lounge"), counts.lounge],
          ]}
        />
        {groups.length || onlyShared ? (
          <button type="button" className={"chip live-shared-chip" + (onlyShared ? " on" : "")} aria-pressed={onlyShared}
            onClick={() => set({ shared: onlyShared ? null : "1", page: null })}
            title={t("Players online from the same IP address as someone else")}>
            <Network className="icon" aria-hidden />
            {t("Shared address")}
            <span className="live-chip-count num">{fmtNum(shared.size)}</span>
          </button>
        ) : null}
      </div>

      {!players.length ? (
        <Empty icon={Users} title={t("Nobody online")} text={t("Players appear here as soon as they connect.")} />
      ) : !rows.length ? (
        <>
          <Empty icon={Users} title={t("No players found")} text={t("Try another name, or another filter.")} />
          {filtered ? (
            <div className="live-empty-action">
              <Btn label={t("Clear the filters")} kind="sm" onClick={clear} />
            </div>
          ) : null}
        </>
      ) : (
        <DataTable className="live-ptable" headers={[
          t("Player"),
          t("Doing"),
          t("Rules"),
          { label: t("Rating"), cls: "num" },
          { label: t("Level"), cls: "num" },
          t("Profile country"),
          t("Plays on"),
          ...(admin ? [t("IP address")] : []),
        ]}>
          {shown.map((p) => {
            const others = shared.get(p.username);
            const ip = ips[p.username];
            const rec = recordOf(p, p.rules);
            return (
              <tr key={p.username} className="click" {...clickable(() => router.push(playerHref(p.username)))}>
                <td>
                  <span className="person">
                    <Avatar name={p.username} code={p.avatar} />
                    <span className="person-name">
                      <b className="ellipsis live-pname" title={p.username}>{p.username}</b>
                      <span className="badges">
                        {p.role && p.role !== "player" ? <RoleBadge role={p.role} /> : null}
                        {p.vip ? <Badge kind="accent" icon={Star}>VIP</Badge> : null}
                        {p.guest ? <Badge>{t("Guest")}</Badge> : null}
                        {others && !admin ? <SharedBadge others={others} /> : null}
                      </span>
                    </span>
                  </span>
                </td>
                <td><Doing p={p} /></td>
                <td><RulesBadge rules={p.rules} /></td>
                <td className="num">
                  {p.guest ? <span className="faint">—</span> : (
                    <span className={rec.games ? "" : "faint"} title={tn(rec.games, "{n} rated game", "{n} rated games")}>{fmtNum(rec.rating)}</span>
                  )}
                </td>
                <td className="num"><Level u={p} /></td>
                <td><Country code={p.country} /></td>
                <td><Platform client={d.clients?.[p.username]} /></td>
                {admin ? <td><Address ip={ip} others={others} /></td> : null}
              </tr>
            );
          })}
        </DataTable>
      )}

      {pages > 1 ? (
        <div className="pager">
          <span className="num">{tf("{from}–{to} of {total}", { from: fmtNum((page - 1) * PAGE + 1), to: fmtNum(Math.min(rows.length, page * PAGE)), total: fmtNum(rows.length) })}</span>
          <span className="row">
            <Btn label={t("Previous")} kind="sm" icon={ChevronLeft} iconOnly disabled={page <= 1} onClick={() => set({ page: page - 1 > 1 ? page - 1 : null })} />
            <span className="num">{tf("Page {n} of {total}", { n: fmtNum(page), total: fmtNum(pages) })}</span>
            <Btn label={t("Next")} kind="sm" icon={ChevronRight} iconOnly disabled={page >= pages} onClick={() => set({ page: page + 1 })} />
          </span>
        </div>
      ) : null}

      {players.length && admin && one ? (
        <p className="live-note warn">
          <TriangleAlert className="icon" aria-hidden />
          <span>{t("Every player comes from one address: set SNOOK_LEGEND_CLIENT_IP_HEADER")}</span>
        </p>
      ) : players.length && (admin || groups.length) ? (
        <p className="live-note">
          <Info className="icon" aria-hidden />
          <span>
            {admin
              ? t("An address shared by more than one player online is highlighted: open it to see the accounts made from it. No place is ever worked out from an address.")
              : t("“Shared address”: online from the same IP address as another player. The addresses are shown to administrators only.")}
          </span>
        </p>
      ) : null}
    </Card>
  );
}

/** A text field whose value goes to the address a moment after typing
 * stops (as useDebouncedParam), with the address as it is then: a filter
 * changed meanwhile stays. It follows a change made elsewhere (a figure on
 * top, the back button), never its own arriving while the user types on.
 * `now`: no wait (the caller sets the address). */
function useTextParam(key: string, ms: number) {
  const { get, set } = useQueryParams();
  const url = get(key);
  const [value, setValue] = useState(url);
  const [mine, setMine] = useState(url);
  const [seen, setSeen] = useState(url);
  if (url !== seen) {
    setSeen(url);
    if (url !== mine) {
      setMine(url);
      setValue(url);
    }
  }
  const latest = useRef(set);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    latest.current = set;
  }, [set]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const change = (v: string, now = false) => {
    setValue(v);
    clearTimeout(timer.current);
    if (now) setMine(v.trim());
    else {
      timer.current = setTimeout(() => {
        setMine(v.trim());
        latest.current({ [key]: v.trim(), page: null });
      }, ms);
    }
  };
  return [value, change] as const;
}

/** The mark by a player online from the same address as others, for a
 * moderator (who is not shown addresses): the other names in its tip. */
function SharedBadge({ others }: { others: string[] }) {
  const { t, tf } = useLocale();
  const tip = tf("Online from the same IP address as {names}", { names: others.join(", ") });
  return (
    <span className="live-flag-inline" title={tip}>
      <Badge kind="warning" icon={Network}>{t("Shared address")}</Badge>
      <span className="sr-only">{tip}</span>
    </span>
  );
}

/** What the game runs on: a badge when the server knows, a quiet word when not. */
function Platform({ client }: { client?: ClientInfo | null }) {
  const words = usePlatformWords();
  if (!client || client.platform === "unknown") return <span className="faint">{words.platform("unknown")}</span>;
  return <PlatformBadge client={client} short />;
}

const stop = (e: MouseEvent) => e.stopPropagation();

/** The address a player connects from (administrators): highlighted when
 * other players online share it; it opens the accounts made from it. */
function Address({ ip, others }: { ip?: string; others?: string[] }) {
  const { tf } = useLocale();
  if (!ip) return <span className="faint">—</span>;
  const href = "/admin/players?q=" + encodeURIComponent(ip);
  if (others) {
    const tip = tf("Online from the same IP address as {names}", { names: others.join(", ") }) + " · " + tf("Accounts from {ip}", { ip });
    return (
      <Link className="live-ip shared" href={href} onClick={stop} title={tip}>
        <Network className="icon" aria-hidden />
        <span className="ip">{ip}</span>
        <span className="sr-only">{tip}</span>
      </Link>
    );
  }
  return (
    <Link className="live-ip" href={href} onClick={stop} title={tf("Accounts from {ip}", { ip })}>
      <span className="ip">{ip}</span>
    </Link>
  );
}
