"use client";

import { ChevronLeft, ChevronRight, Copy, Network, Search, Users, X } from "lucide-react";
import { useRouter } from "@/admin/lib/navigation";
import { useCopy } from "@/admin/components/player/copy";
import { isIp, rich } from "@/admin/components/player/ip";
import { useLocale } from "@/admin/components/providers/locale";
import {
  Avatar, Badge, Btn, Card, Country, DataTable, Empty, Level, PageHead, RulesMark, Segmented, TimeAgo, UserBadges, clickable, playerHref,
  useRulesNames, type Header,
} from "@/admin/components/ui/bits";
import { Loaded } from "@/admin/components/ui/loaded";
import { msg } from "@/admin/i18n";
import { useApi, useDebouncedParam, useIsAdmin, useQueryParams } from "@/admin/lib/hooks";
import { RULES, recordOf } from "@/admin/lib/rules";
import type { RulesId, UserRow, UsersPage } from "@/admin/lib/types";
import "@/admin/styles/players.css";

const FILTERS: [string, string][] = [
  ["all", msg("All")], ["online", msg("Online")], ["staff", msg("Staff")], ["banned", msg("Banned")], ["muted", msg("Muted")], ["deleted", msg("Deleted")],
];
const SORTS: [string, string][] = [
  ["newest", msg("Newest accounts")], ["last_seen", msg("Seen most recently")], ["rating-brazilian", msg("Highest rating, Brazilian rules")],
  ["rating-official", msg("Highest rating, official rules")], ["name", msg("Name")],
];

export default function PlayersPage() {
  const { t } = useLocale();
  const admin = useIsAdmin();
  const { get, set } = useQueryParams();
  const [search, setSearch] = useDebouncedParam("q", 350);
  const q = get("q");
  const filter = get("filter", "all");
  const sort = get("sort", "newest");
  const pageNo = Math.max(0, Number(get("page")) || 0);
  // An address finds every account made from it or connected from it now:
  // the server leaves the filter and the order out then.
  const ip = admin && isIp(q);
  const users = useApi<UsersPage>("/users?" + new URLSearchParams({ q, filter, sort, page: String(pageNo) }), { placeholderData: (prev) => prev });
  return (
    <div>
      <PageHead
        title={t("Players")}
        sub={admin
          ? t("Every account. Find one by its name, its recovery e-mail or an IP address it used; filter and sort the list.")
          : t("Every account. Find one by its name; filter and sort the list.")}
      />
      <div className="toolbar pl-toolbar">
        <label className="pl-search">
          <Search className="icon" aria-hidden />
          <input className="input" type="search" placeholder={admin ? t("Name, e-mail or IP address") : t("Name")} aria-label={t("Search players")}
            value={search} onChange={(e) => setSearch(e.target.value)} spellCheck={false} autoComplete="off" />
        </label>
        <fieldset className="pl-filters" disabled={ip}>
          {ip ? <legend className="sr-only">{t("the filter and the order don't apply")}</legend> : null}
          <Segmented options={FILTERS.map(([v, l]) => [v, t(l)] as [string, string])} value={filter} onChange={(v) => set({ filter: v === "all" ? null : v, page: null })} name={t("Filter")} />
          <select className="select pl-sort" aria-label={t("Order")} value={sort} onChange={(e) => set({ sort: e.target.value === "newest" ? null : e.target.value, page: null })}>
            {SORTS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}
          </select>
        </fieldset>
      </div>
      <Loaded queries={[users]}>
        {(d) => (
          <PlayerList d={d} q={q} ip={ip} filtered={filter !== "all"} pageNo={pageNo} stale={users.isPlaceholderData}
            onPage={(p) => set({ page: p || null })} onClear={() => setSearch("")} />
        )}
      </Loaded>
    </div>
  );
}

function PlayerList({ d, q, ip, filtered, pageNo, stale, onPage, onClear }: {
  d: UsersPage;
  q: string;
  ip: boolean;
  filtered: boolean;
  pageNo: number;
  stale: boolean;
  onPage: (p: number) => void;
  onClear: () => void;
}) {
  const { t, tf, tn, fmtNum } = useLocale();
  const router = useRouter();
  const copy = useCopy();
  const { rulesShort } = useRulesNames();
  const pages = Math.max(1, Math.ceil(d.total / d.per_page));
  const from = d.total ? pageNo * d.per_page + 1 : 0;
  const to = Math.min(d.total, (pageNo + 1) * d.per_page);
  const rulesHead = (r: RulesId): Header => ({ label: <span className="th-rules"><RulesMark rules={r} />{rulesShort(r)}</span>, text: rulesShort(r), cls: "num" });
  const count = q && !ip ? tn(d.total, "{n} account matches “{q}”", "{n} accounts match “{q}”").replace("{q}", () => q) : tn(d.total, "{n} account", "{n} accounts");
  const v6 = q.includes(":");
  return (
    <Card className={"pl-list" + (stale ? " is-stale" : "")}>
      <div className="pl-results" aria-live="polite">
        {ip ? (
          <span className="pl-results-ip">
            <span className="pl-results-icon" aria-hidden><Network className="icon" /></span>
            <span>
              <b>{rich(t("Accounts made from {ip} or connected from it now"), { ip: <span className="ip">{q}</span> })}</b>
              <span className="faint">
                {tn(d.total, "{n} account", "{n} accounts")}
                {v6 ? " · " + t("its whole /64 network") : ""}
                {" · " + t("the filter and the order don't apply")}
              </span>
            </span>
          </span>
        ) : (
          <b className="pl-count">{count}</b>
        )}
        <span className="row">
          {d.total > d.per_page ? <span className="faint num">{tf("{from}–{to} of {total}", { from: fmtNum(from), to: fmtNum(to), total: fmtNum(d.total) })}</span> : null}
          {ip ? <Btn label={t("Copy the address")} kind="sm ghost" icon={Copy} onClick={() => copy(q)} /> : null}
          {ip ? <Btn label={t("Clear the search")} kind="sm ghost" icon={X} onClick={onClear} /> : null}
        </span>
      </div>
      {d.users.length ? (
        <DataTable headers={[t("Player"), { label: t("Level"), cls: "num" }, t("Profile country"), ...RULES.map(rulesHead), { label: t("Rated games"), cls: "num" }, t("Last seen"), t("Joined")]}>
          {d.users.map((u) => (
            <tr key={u.id} className={"click" + (u.deleted_at ? " pl-gone" : "")} {...clickable(() => router.push(playerHref(u.username)))}>
              <td>
                <span className="person">
                  <Avatar name={u.username} code={u.avatar} />
                  <span className="person-name"><b className="name">{u.username}</b><UserBadges u={u} online={false} /></span>
                </span>
              </td>
              <td className="num"><Level u={u} /></td>
              <td><Country code={u.country} /></td>
              {RULES.map((r) => <RatingCell key={r} u={u} r={r} />)}
              <GamesCell u={u} />
              <td className="nowrap">{u.online ? <Badge kind="success dot">{t("Online now")}</Badge> : <TimeAgo at={u.last_seen} />}</td>
              <td className="nowrap hide-xs"><JoinedCell at={u.created_at} /></td>
            </tr>
          ))}
        </DataTable>
      ) : ip ? (
        <Empty icon={Network} title={t("No account from this address")}
          text={t("No account was made from it, and nobody is connected from it now.")} />
      ) : (
        <Empty icon={Users} title={t("No players found")} text={q ? t("Try another name, or another filter.") : filtered ? t("Nobody matches this filter.") : null} />
      )}
      {d.total > d.per_page ? (
        <nav className="pager" aria-label={tf("Page {n} of {total}", { n: pageNo + 1, total: pages })}>
          <span className="num">{tf("{from}–{to} of {total}", { from: fmtNum(from), to: fmtNum(to), total: fmtNum(d.total) })}</span>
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
    </Card>
  );
}

/** A rating under one of the rules and its tier (faint when they never
 * played those rules rated); the record as a tip. */
function RatingCell({ u, r }: { u: UserRow; r: RulesId }) {
  const { t, tf, tn, fmtNum, fmtPct } = useLocale();
  const { rulesName } = useRulesNames();
  const x = recordOf(u, r);
  const tip = x.games
    ? rulesName(r) + " · " + tn(x.games, "{n} rated game", "{n} rated games") + " · " + tf("{wins} wins · {rate}", { wins: fmtNum(x.wins), rate: fmtPct((x.wins * 100) / x.games, 0) })
    : rulesName(r) + " · " + t("not played yet");
  return (
    <td className={"num pl-rating" + (x.games ? "" : " unplayed")} title={tip}>
      <b>{fmtNum(x.rating)}</b>
      <span className="pl-tier">{x.games ? t(x.tier) || "—" : t("not played yet")}</span>
    </td>
  );
}

/** Their rated games, both rules together (each in the tip). */
function GamesCell({ u }: { u: UserRow }) {
  const { fmtNum, tf } = useLocale();
  const [b, o] = RULES.map((r) => recordOf(u, r).games);
  return (
    <td className={"num hide-xs" + (b + o ? "" : " faint")} title={tf("{brazilian} Brazilian · {official} official", { brazilian: fmtNum(b), official: fmtNum(o) })}>
      {fmtNum(b + o)}
    </td>
  );
}

function JoinedCell({ at }: { at: number }) {
  const { fmtDateOnly, ago } = useLocale();
  return <time dateTime={new Date(at * 1000).toISOString()} title={ago(at)}>{fmtDateOnly(at)}</time>;
}
