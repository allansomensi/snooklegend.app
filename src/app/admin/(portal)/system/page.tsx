"use client";

import {
  Activity, CalendarClock, CircleCheck, CircleX, Clock, HeartPulse, MemoryStick, Plug, Server, Settings2, Shield, SlidersHorizontal, TriangleAlert,
} from "lucide-react";
import Link from "@/admin/components/link";
import type { ReactNode } from "react";
import { useLocale } from "@/admin/components/providers/locale";
import {
  Badge, Card, CardHead, Empty, Kpi, PageHead, PersonLink, RoleBadge, RulesBadge, TimeAgo, Updated, usePerRules,
} from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi } from "@/admin/lib/hooks";
import { offsetLabel } from "@/admin/lib/ops";
import type { System, UsersPage } from "@/admin/lib/types";
import "@/admin/styles/modes.css";

export default function SystemPage() {
  const system = useApi<System>("/system", { refetchInterval: 30000 });
  const staff = useApi<UsersPage>("/users?filter=staff&sort=name", { refetchInterval: 30000 });
  return (
    <Loaded queries={[system, staff]}>
      {(s, st) => <SystemView s={s} staff={st} at={updatedAt(system, staff)} onRefresh={() => [system, staff].forEach((q) => void q.refetch())} />}
    </Loaded>
  );
}

type Tone = "ok" | "warn" | "bad";

/** A row of the health check: a light (green, amber, red, each with its
 * own mark), what is checked, how it is, and a detail on the right. */
function Light({ tone, label, text, side }: { tone: Tone; label: string; text: ReactNode; side?: ReactNode }) {
  const { t } = useLocale();
  const Icon = tone === "ok" ? CircleCheck : tone === "warn" ? TriangleAlert : CircleX;
  const word = tone === "ok" ? t("Fine") : tone === "warn" ? t("Worth a look") : t("Needs action");
  return (
    <li className={"adm-light " + tone}>
      <span className="adm-light-mark" title={word}>
        <Icon className="icon" aria-hidden />
        <span className="sr-only">{word}</span>
      </span>
      <div className="adm-light-main">
        <b>{label}</b>
        <span>{text}</span>
      </div>
      {side ? <span className="adm-light-side">{side}</span> : null}
    </li>
  );
}

interface Check {
  key: string;
  tone: Tone;
  label: string;
  text: ReactNode;
  side?: ReactNode;
}

/** The server's health, each part a light: worst first in the summary. */
function useChecks(s: System): Check[] {
  const { t, tn, tf } = useLocale();
  const oneAddress = s.online >= 4 && s.addresses === 1;
  const checks: Check[] = [
    {
      key: "db", label: t("Storage"), tone: s.persistent ? "ok" : "bad",
      text: s.persistent ? t("Accounts and games are saved in PostgreSQL") : t("Everything is kept in memory: nothing is saved"),
    },
    { key: "games", label: t("New games"), tone: s.draining ? "bad" : "ok", text: s.draining ? t("Restarting: no new games") : t("Taking new games") },
    {
      key: "writes", label: t("Writes to the database"), tone: s.pending_writes > 50 ? "warn" : "ok",
      text: tn(s.pending_writes, "{n} write waiting", "{n} writes waiting"),
    },
    {
      key: "addresses", label: t("Players' addresses"), tone: oneAddress ? "warn" : "ok",
      text: oneAddress ? t("Every player comes from one address: set SNOOK_LEGEND_CLIENT_IP_HEADER") : t("Players' addresses are told apart"),
    },
    {
      key: "versions", label: t("Game versions"), tone: "ok",
      text: tf("Only version {p} of the game is let in", { p: s.oldest_protocol === s.protocol ? s.protocol : s.oldest_protocol + "–" + s.protocol }),
    },
  ];

  // Card payments: off, in Stripe's test mode (nothing is charged), or on.
  if (!s.stripe) checks.push({ key: "stripe", label: t("Card payments"), tone: "warn", text: t("Card payments (Stripe) are off") });
  else if (s.stripe_test) {
    checks.push({ key: "stripe", label: t("Card payments"), tone: "warn", text: t("Card payments (Stripe) are in test mode: no card is really charged"), side: t("test key (sk_test_)") });
  } else checks.push({ key: "stripe", label: t("Card payments"), tone: "ok", text: t("Card payments (Stripe) are on") });

  // Purchases in the Microsoft Store: the Store's game decides whether it
  // sells (its package, built with MSSTORE_PURCHASES on or off); the server
  // only needs its settings to credit them. Both are shown.
  const game = s.msstore_game;
  const seen = game ? <>{t("Store game seen")} <TimeAgo at={game.seen_at} /></> : null;
  const store = (tone: Tone, text: string, side: ReactNode) => checks.push({ key: "store", label: t("Microsoft Store"), tone, text, side });
  if (game && !game.sales) {
    store("warn", s.msstore
      ? t("Microsoft Store purchases are off: the Store's game sells nothing (the server is ready for them)")
      : t("Microsoft Store purchases are off: the Store's game sells nothing"), seen);
  } else if (game && game.sales) {
    if (s.msstore) store("ok", t("Microsoft Store purchases are on"), seen);
    else store("bad", t("The Store's game sells add-ons, but the server has no Store settings: purchases are not credited"), seen);
  } else {
    // No Store game since the server started (or one older than 0.11.1,
    // which doesn't say): only the server's side is known.
    store("warn", s.msstore
      ? t("The server is ready for Microsoft Store purchases; whether the Store's game sells is not known yet")
      : t("Microsoft Store purchases are off"), t("no Store game since the restart"));
  }
  return checks;
}

function Kv({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="kv adm-kv">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function SystemView({ s, staff, at, onRefresh }: { s: System; staff: UsersPage; at: number; onRefresh: () => void }) {
  const { t, tf, tn, lang, fmtNum, fmtDate, fmtDuration, fmtMinutes, fmtBytes } = useLocale();
  const perRules = usePerRules();
  const checks = useChecks(s);
  const r = s.settings;
  const weekday = (d: number) => {
    const w = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + d)));
    return w.charAt(0).toLocaleUpperCase(lang) + w.slice(1);
  };
  /** A length of time as the live settings show it: "45 s", "1 min 30 s", "2 min", "1 hour". */
  const secs = (n: number) =>
    n < 60 ? tf("{s} s", { s: fmtNum(n) })
      : n % 60 ? tf("{m} min {s} s", { m: fmtNum(Math.floor(n / 60)), s: fmtNum(n % 60) })
        : n % 3600 === 0 ? fmtMinutes(n / 60)
          : fmtDuration(n);
  const bad = checks.filter((c) => c.tone === "bad").length;
  const warn = checks.filter((c) => c.tone === "warn").length;
  // The worst first, then the order above.
  const order: Record<Tone, number> = { bad: 0, warn: 1, ok: 2 };
  const sorted = [...checks].sort((a, b) => order[a.tone] - order[b.tone]);
  const summary = bad
    ? <Badge kind="danger" icon={CircleX}>{tn(bad, "{n} needs action", "{n} need action")}</Badge>
    : warn
      ? <Badge kind="warning" icon={TriangleAlert}>{tn(warn, "{n} worth a look", "{n} worth a look")}</Badge>
      : <Badge kind="success" icon={CircleCheck}>{t("All fine")}</Badge>;

  return (
    <div className="stack">
      <PageHead title={t("Server")} sub={t("What runs, how it is set up, how busy it is")}>
        <Updated at={at} onRefresh={onRefresh} />
      </PageHead>

      <Card className={"adm-health" + (bad ? " bad" : warn ? " warn" : " ok")}>
        <CardHead title={t("Health")} icon={HeartPulse}
          sub={tf("{ok} of {all} checks fine · checked every 30 seconds", { ok: fmtNum(checks.length - bad - warn), all: fmtNum(checks.length) })}>
          {summary}
        </CardHead>
        <ul className="adm-lights">
          {sorted.map((c) => <Light key={c.key} tone={c.tone} label={c.label} text={c.text} side={c.side} />)}
        </ul>
      </Card>

      <div className="kpis cols-4">
        <Kpi label={t("Version")} value={s.version} icon={Server}
          sub={tf("protocol {p}", { p: s.protocol }) + (s.oldest_protocol !== s.protocol ? " · " + tf("lets in {from}–{to}", { from: s.oldest_protocol, to: s.protocol }) : "")} />
        <Kpi label={t("Up for")} value={fmtDuration(s.uptime_secs)} sub={tf("since {when}", { when: fmtDate(s.now - s.uptime_secs) })} icon={Clock} tone="success" />
        <Kpi label={t("Memory")} value={fmtBytes(s.memory_bytes)} sub={t("used by the server now")} icon={MemoryStick} tone="info" />
        <Kpi label={t("Connections")} value={fmtNum(s.online)} sub={tn(s.addresses, "{n} address", "{n} addresses") + " · " + perRules(s.online_by_rules)} icon={Plug}
          href="/admin/live" />
      </div>

      <Card>
        <CardHead title={t("Right now")} icon={Activity} sub={t("How busy the server is")}>
          <Link className="btn sm ghost" href="/admin/live">{t("Live")}</Link>
        </CardHead>
        <div className="stats-row adm-busy">
          <div><b>{fmtNum(s.games)}</b><span>{t("Games now")}</span></div>
          <div><b>{fmtNum(s.tables)}</b><span>{t("Open tables")}</span></div>
          <div><b>{fmtNum(s.queue)}</b><span>{t("In the queue")}</span></div>
          <div><b>{fmtNum(s.tournaments)}</b><span>{t("Tournaments")}</span></div>
          <div className={s.pending_writes > 50 ? "adm-busy-warn" : ""} title={t("results, saves and payments on their way to the database")}>
            <b>{fmtNum(s.pending_writes)}</b><span>{t("Writes waiting")}</span>
          </div>
        </div>
      </Card>

      <div className="grid-2 adm-sys-grid">
        <Card>
          <CardHead title={t("Configuration")} icon={Settings2} sub={t("As the server runs now")}>
            <Link className="btn sm" href="/admin/settings">
              <SlidersHorizontal className="icon" aria-hidden />
              {t("Live settings")}
            </Link>
          </CardHead>
          <div className="card-body">
            <Kv rows={[
              [t("Shot clock"), secs(r.shot_clock_secs)],
              [t("Time to come back after a drop"), secs(r.reconnect_grace_secs)],
              [t("Lounge chat kept"), tn(r.chat_history, "{n} line", "{n} lines")],
              [t("Connections per address"), fmtNum(r.max_connections_per_ip)],
              [t("Tournament no-show"), secs(r.tournament_no_show_secs)],
              [t("Open tournaments at most"), fmtNum(r.max_open_tournaments)],
              [t("“Looking for a game” notes last"), secs(r.seek_lifetime_secs)],
              [t("Local network server"), r.lan ? <Badge key="lan" kind="info">{t("Yes")}</Badge> : t("No")],
            ]} />
          </div>
        </Card>
        <div className="stack">
          <Card>
            <CardHead title={t("Weekly cup")} icon={CalendarClock}>
              {r.cup ? <Badge kind="success dot">{t("On")}</Badge> : <Badge kind="dot">{t("Off")}</Badge>}
            </CardHead>
            <div className="card-body">
              {r.cup ? (
                <Kv rows={[
                  [t("Name"), r.cup.name],
                  [t("When"), tf("{day} at {time} ({offset})", {
                    day: weekday(r.cup.weekday),
                    time: String(r.cup.hour).padStart(2, "0") + ":" + String(r.cup.minute).padStart(2, "0"),
                    offset: offsetLabel(r.cup.utc_offset),
                  })],
                  [t("Lasts"), fmtMinutes(r.cup.minutes)],
                  [t("Entry"), r.cup.entry_fee ? tf("{n} coins", { n: fmtNum(r.cup.entry_fee) }) : t("free")],
                  [t("Rules"), <RulesBadge key="rules" rules={r.cup.rules} long />],
                ]} />
              ) : (
                <p className="muted adm-sys-note">
                  {t("No weekly cup is set up (SNOOK_LEGEND_CUP).")}{" "}
                  <Link href="/admin/settings#group-weekly_cup">{t("Set it up in the live settings")}</Link>
                </p>
              )}
            </div>
          </Card>
          <Card>
            <CardHead title={t("Staff")} icon={Shield} sub={tn(staff.total, "{n} member", "{n} members")} />
            {staff.users.length ? (
              <ul className="mini-list adm-staff">
                {staff.users.map((u) => (
                  <li key={u.id} className="mi">
                    <div className="mi-main">
                      <PersonLink name={u.username} code={u.avatar} />
                    </div>
                    <RoleBadge role={u.role} />
                    <span className="mi-side adm-staff-seen">
                      {u.online ? <Badge kind="success dot">{t("Online")}</Badge> : <TimeAgo at={u.last_seen} />}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Shield} title={t("No staff yet")} compact />
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
