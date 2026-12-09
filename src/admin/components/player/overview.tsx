"use client";

import { Copy, Info, MonitorSmartphone, Network, Pencil, Shield, ShieldCheck, Target, UserRound, UserX, Users } from "lucide-react";
import Link from "@/admin/components/link";
import { useState } from "react";
import { FOREVER, nowSecs } from "@/admin/lib/format";
import { parseDoublesRatings } from "@/admin/lib/modes";
import { RULES, recordOf } from "@/admin/lib/rules";
import type { DoublesRecord, RulesId, User, UserDetail } from "@/admin/lib/types";
import { usePlayerActions } from "../player-dialogs";
import { PlatformBadge, platformIcon, usePlatformWords } from "../platform";
import { useLocale } from "../providers/locale";
import {
  AdminOnly, Badge, Btn, Card, CardHead, Country, Empty, HealthRow, Kpi, PersonLink, RulesBadge, RulesMark, TimeAgo, playerHref, useRoleLabel, useRulesNames,
} from "../ui/bits";
import { useCopy } from "./copy";
import { NETWORK_ID } from "./header";
import { IpValue } from "./ip";
import "@/admin/styles/modes.css";

/** A player's standing under one of the rules: the rating, their league
 * (the one of the peak; marked while the provisional games hold it back),
 * the peak, and the record; their doubles rating under the same rules
 * below it. `now` marks the rules they play right now. */
function RulesStanding({ u, r, now, doubles }: { u: User; r: RulesId; now: boolean; doubles: DoublesRecord }) {
  const { t, tn, fmtNum, fmtPct } = useLocale();
  const { rulesName } = useRulesNames();
  const x = recordOf(u, r);
  return (
    <section className={"card rules-card " + r + (x.games ? "" : " unplayed")} aria-label={rulesName(r)}>
      <div className="rc-head">
        <span className="rc-title"><RulesMark rules={r} />{rulesName(r)}</span>
        {now ? <Badge kind="success dot">{t("Playing these now")}</Badge> : null}
      </div>
      <div className="rc-main">
        <span className="rc-rating">{fmtNum(x.rating)}</span>
        {x.tier ? <span className="rc-tier">{t(x.tier)}</span> : null}
        {x.tier && x.provisional && x.games ? (
          <Badge kind="outline" title={t("In the first 10 rated games under these rules the league goes no higher than Amateur II.")}>{t("provisional")}</Badge>
        ) : null}
        <span className="rc-peak faint">{tn(x.peak_rating, "peak {n}", "peak {n}")}</span>
      </div>
      {x.games ? (
        <div className="rc-stats">
          <span><b>{fmtNum(x.games)}</b> {tn(x.games, "rated game", "rated games")}</span>
          <span><b>{fmtNum(x.wins)}</b> {tn(x.wins, "win", "wins")}</span>
          <span><b>{fmtPct((x.wins * 100) / x.games, 1)}</b> {t("won")}</span>
        </div>
      ) : (
        <div className="rc-stats faint">{t("No rated game under these rules yet.")}</div>
      )}
      <div className="rc-doubles">
        <span className="rc-d-label"><Users className="icon" aria-hidden />{t("Doubles")}</span>
        <span className="rc-d-rating">{fmtNum(doubles.rating)}</span>
        {doubles.games ? (
          <>
            <span>{tn(doubles.peak_rating, "peak {n}", "peak {n}")}</span>
            <span><b>{fmtNum(doubles.games)}</b> {tn(doubles.games, "rated game", "rated games")}</span>
            <span><b>{fmtNum(doubles.wins)}</b> {tn(doubles.wins, "win", "wins")}</span>
            <span><b>{fmtPct((doubles.wins * 100) / doubles.games, 1)}</b> {t("won")}</span>
          </>
        ) : (
          <span className="faint">{t("no rated doubles game")}</span>
        )}
        <Link className="rc-d-link" href={playerHref(u.username, "doubles")}>{t("Doubles games")}</Link>
      </div>
    </section>
  );
}

export function PlayerOverview({ d }: { d: UserDetail }) {
  const { t, tf, fmtNum, fmtPct } = useLocale();
  const u = d.user;
  const c = d.career || {};
  const pot = c.shots ? fmtPct(((c.potting_shots || 0) * 100) / c.shots) : "—";
  const doubles = parseDoublesRatings(d.doubles_ratings);
  return (
    <div className="stack">
      <div className="grid-2">
        {RULES.map((r) => <RulesStanding key={r} u={u} r={r} now={d.presence?.rules === r} doubles={doubles[r]} />)}
      </div>
      <div className="kpis cols-4">
        <Kpi label={t("Casual games")} value={fmtNum(u.casual_games)} sub={t("not rated")} icon={Users} />
        <Kpi label={t("Potting")} value={pot} sub={c.best_run ? tf("best run {n}", { n: c.best_run }) : t("no shot kept yet")} icon={Target} />
        <Kpi label={t("Games left unfinished")} value={fmtNum(u.abandons)} sub={u.abandons > 3 ? t("more than usual") : t("within the usual")} icon={UserX}
          tone={u.abandons > 3 ? "danger" : ""} />
        <Kpi label={t("Name changes")} value={tf("{n} of {max}", { n: u.name_changes, max: 3 })} sub={t("their own, in the game")} icon={Pencil} />
      </div>
      <div className="pl-overview-cols">
        <div className="stack">
          <AccountCard d={d} />
          <PlatformsCard d={d} />
        </div>
        <div className="stack">
          <StandingCard d={d} />
          <NetworkCard d={d} />
        </div>
      </div>
    </div>
  );
}

/** Who the account is: its name, role, e-mails, dates and game. */
function AccountCard({ d }: { d: UserDetail }) {
  const { t, fmtDate } = useLocale();
  const roleLabel = useRoleLabel();
  const actions = usePlayerActions();
  const copy = useCopy();
  const u = d.user;
  const none = <span className="faint">{t("none")}</span>;
  const presence = d.presence
    ? ({ available: t("In the lounge"), waiting: t("At a table, waiting"), playing: t("Playing") } as Record<string, string>)[d.presence.status] || d.presence.status
    : null;
  return (
    <Card>
      <CardHead title={t("Account")} icon={UserRound} />
      <div className="card-body pl-kv-body">
        <dl className="kv pl-kv">
          <dt>{t("Username")}</dt>
          <dd>
            <b>{u.username}</b>
            <Btn label={t("Copy the name")} kind="sm ghost" icon={Copy} iconOnly onClick={() => copy(u.username)} />
          </dd>
          <dt>{t("Role")}</dt>
          <dd>{roleLabel(u.role)}</dd>
          <dt>{t("Profile country")}</dt>
          <dd><Country code={u.country} /></dd>
          <dt>{t("Recovery e-mail")}</dt>
          <dd>
            {u.recovery_email ? (
              <>
                <span className="ellipsis">{u.recovery_email}</span>
                {d.recovery_email_confirmed === undefined ? null : d.recovery_email_confirmed ? (
                  <Badge kind="success" icon={ShieldCheck}>{t("confirmed")}</Badge>
                ) : (
                  <Badge kind="warning">{t("not confirmed yet")}</Badge>
                )}
              </>
            ) : d.private_hidden ? <AdminOnly /> : none}
          </dd>
          <dt>{t("Payment e-mail")}</dt>
          <dd>{d.payment_email || (d.private_hidden ? <AdminOnly /> : none)}</dd>
          <dt>{t("Created")}</dt>
          <dd>{fmtDate(u.created_at)}</dd>
          <dt>{t("Last seen")}</dt>
          <dd>{u.online ? <Badge kind="success dot">{t("Online now")}</Badge> : fmtDate(u.last_seen)}</dd>
          <dt>{t("Plays on")}</dt>
          <dd>
            {d.client ? (
              <>
                <PlatformBadge client={d.client} />
                {d.client.version ? <span className="faint">{d.client.version}{d.client.arch ? " · " + d.client.arch : ""}</span> : null}
              </>
            ) : (
              <span className="faint">{t("Not known yet (an older version of the game)")}</span>
            )}
          </dd>
          {presence && d.presence ? (
            <>
              <dt>{t("Right now")}</dt>
              <dd>{presence}<RulesBadge rules={d.presence.rules} long /></dd>
            </>
          ) : null}
          <dt>{t("Status message")}</dt>
          <dd>
            {u.status_message ? (
              <>
                <span className="pl-status">“{u.status_message}”</span>
                <Btn label={t("Clear")} kind="sm" onClick={() => void actions.quick(u, "clear-status", {}, t("Status message cleared."))} />
              </>
            ) : none}
          </dd>
        </dl>
      </div>
    </Card>
  );
}

/** Every platform and way of installing the account has signed in with
 * (the latest first, and marked): the version and the processor it had
 * the last time, when it first and last signed in, and how many times. */
function PlatformsCard({ d }: { d: UserDetail }) {
  const { t, tn, fmtDateOnly, fmtDate, fmtNum } = useLocale();
  const words = usePlatformWords();
  const clients = d.clients;
  // An older server keeps only the last one (the account's "Plays on").
  if (!clients) return null;
  const platforms = new Set(clients.map((c) => c.platform)).size;
  const unknown = <span className="faint">—</span>;
  return (
    <Card className="pl-plat-card">
      <CardHead title={t("Platforms")} icon={MonitorSmartphone} sub={t("Where this account has signed in, the latest first")}>
        {platforms > 1 ? (
          <Badge kind="accent" icon={MonitorSmartphone}>{tn(platforms, "{n} platform", "{n} platforms")}</Badge>
        ) : clients.length > 1 ? (
          <Badge kind="info">{tn(clients.length, "installed {n} way", "installed {n} ways")}</Badge>
        ) : null}
      </CardHead>
      {clients.length ? (
        <ul className="pl-plats">
          {clients.map((c, k) => {
            const Icon = platformIcon(c.platform);
            return (
              <li key={c.platform + "/" + c.channel} className={k === 0 ? "latest" : ""}>
                <span className="pl-plat-icon" aria-hidden><Icon className="icon" /></span>
                <div className="pl-plat-main">
                  <div className="pl-plat-name">
                    <b>{words.platform(c.platform)}</b>
                    {c.channel !== "unknown" ? <span title={words.channelHint(c.channel)}>{words.channel(c.channel)}</span> : null}
                    {k === 0 ? <Badge kind="info">{t("Used last")}</Badge> : null}
                  </div>
                  <dl className="pl-plat-facts">
                    <div><dt>{t("First seen")}</dt><dd title={fmtDate(c.first_seen)}>{fmtDateOnly(c.first_seen)}</dd></div>
                    <div><dt>{t("Last seen")}</dt><dd>{k === 0 && d.user.online ? <Badge kind="success dot">{t("Online now")}</Badge> : <TimeAgo at={c.last_seen} />}</dd></div>
                    <div><dt>{t("Sign-ins")}</dt><dd className="num">{fmtNum(c.sign_ins)}</dd></div>
                    <div><dt>{t("Version")}</dt><dd>{c.version || unknown}</dd></div>
                    <div><dt>{t("Processor")}</dt><dd>{c.arch || unknown}</dd></div>
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty compact icon={MonitorSmartphone} title={t("Not known yet")}
          text={t("This account has only signed in with versions of the game that don't say what they run on.")} />
      )}
      <div className="pl-net-hint">
        <Info className="icon" aria-hidden />
        <span>{t("The server keeps every platform an account signs in with since its version 0.14.4: an account seen only before that has the one it used last.")}</span>
      </div>
    </Card>
  );
}

/** Whether they are in trouble: bans, mutes, reports, warnings, games left. */
function StandingCard({ d }: { d: UserDetail }) {
  const { t, tf, tn, fmtDate } = useLocale();
  const u = d.user;
  const now = nowSecs();
  const banned = !!u.banned_until && u.banned_until > now;
  const muted = !!u.muted_until && u.muted_until > now;
  const openReports = d.reports.filter((r) => r.status === 0).length;
  const warnings = d.notes.filter((n) => n.kind === "warning").length;
  return (
    <Card>
      <CardHead title={t("Standing")} icon={Shield}>
        <Link className="btn sm ghost" href={playerHref(u.username, "moderation")}>{t("Open the moderation history")}</Link>
      </CardHead>
      <div className="card-body">
        <div className="health">
          <HealthRow ok={!banned}
            text={banned ? (u.banned_until! >= FOREVER ? t("Banned for good") : tf("Banned until {when}", { when: fmtDate(u.banned_until) })) : t("Not banned")} />
          <HealthRow ok={!muted} warnOnly text={muted ? tf("Muted until {when}", { when: fmtDate(u.muted_until) }) : t("Not muted")} />
          <HealthRow ok={openReports === 0} warnOnly text={tn(openReports, "{n} open report about them", "{n} open reports about them")}
            side={tn(d.reports.length, "{n} in all", "{n} in all")} />
          <HealthRow ok={warnings === 0} warnOnly text={tn(warnings, "{n} warning", "{n} warnings")} />
          <HealthRow ok={u.abandons <= 3} warnOnly text={tn(u.abandons, "{n} game left unfinished", "{n} games left unfinished")} />
        </div>
      </div>
    </Card>
  );
}

const SHORT_LIST = 5;

/** The addresses (IP) the account was made from and is connected from
 * (administrators), and the other accounts made from the same address
 * (every staff member). Only addresses: never a place. */
function NetworkCard({ d }: { d: UserDetail }) {
  const { t, tf, fmtNum, ago, fmtDate } = useLocale();
  const [all, setAll] = useState(false);
  const linked = d.linked_accounts || [];
  const shown = all ? linked : linked.slice(0, SHORT_LIST);
  // null: a moderator's (the server leaves them out); undefined: an older server.
  const hidden = d.addresses === null;
  const a = d.addresses || null;
  const unknown = <span className="faint">{t("Not recorded")}</span>;
  const same = !!a?.current && a.current === a.register;
  return (
    <section className="card" id={NETWORK_ID} aria-labelledby={NETWORK_ID + "-title"}>
      <CardHead title={<span id={NETWORK_ID + "-title"}>{t("Network")}</span>} icon={Network}
        sub={hidden ? null : t("The addresses (IP) the server keeps for this account")} />
      <div className="pl-net">
        {hidden ? (
          <div className="pl-net-row">
            <span className="pl-net-label">{t("Addresses")}<small>{t("at sign-up and now")}</small></span>
            <span className="pl-net-value"><AdminOnly /></span>
          </div>
        ) : (
          <>
            <div className="pl-net-row">
              <span className="pl-net-label">{t("Made from")}<small>{t("when the account was created")}</small></span>
              <span className="pl-net-value">{a?.register ? <IpValue ip={a.register} /> : unknown}</span>
            </div>
            <div className="pl-net-row">
              <span className="pl-net-label">{t("Connected from")}<small>{t("right now")}</small></span>
              <span className="pl-net-value">
                {a?.current ? (
                  <>
                    <IpValue ip={a.current} link={!same} />
                    {same ? <span className="faint">{t("the same one it was made from")}</span> : null}
                  </>
                ) : d.user.online && !a ? unknown : <span className="faint">{t("Not connected")}</span>}
              </span>
            </div>
          </>
        )}
        <div className="pl-net-sub">
          <h4>
            {t("Other accounts made from the same address")}
            <Badge kind={linked.length ? "warning" : ""}>{fmtNum(linked.length)}</Badge>
          </h4>
        </div>
        {linked.length ? (
          <>
            <div className="mini-list">
              {shown.map((x) => (
                <div key={x.id} className="mi">
                  <span className="mi-main"><PersonLink name={x.username} /></span>
                  <span className="mi-side" title={fmtDate(x.created_at)}>{tf("made {when}", { when: ago(x.created_at) })}</span>
                </div>
              ))}
            </div>
            {linked.length > SHORT_LIST ? (
              <div className="pl-net-more">
                <Btn label={all ? t("Show fewer") : tf("Show all {n} accounts", { n: fmtNum(linked.length) })} kind="sm ghost" onClick={() => setAll(!all)} />
              </div>
            ) : null}
          </>
        ) : (
          <Empty compact icon={Users} title={t("None")} text={t("No other account was made from the address this one was made from.")} />
        )}
      </div>
      <div className="pl-net-hint">
        <Info className="icon" aria-hidden />
        <span>{t("An IPv6 address stands for its /64 network.")} {t("No place is ever worked out from an address.")}</span>
      </div>
    </section>
  );
}
