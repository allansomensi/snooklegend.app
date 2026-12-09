"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarClock, CalendarDays, Crown, ExternalLink, Radio, Settings2, Trophy, Users, X } from "lucide-react";
import Link from "@/admin/components/link";
import { EventDialog } from "@/admin/components/events/event-dialog";
import { eventWhat } from "@/admin/components/events/event-words";
import { ItemPrize } from "@/admin/components/events/item-prize";
import { useCatalog } from "@/admin/components/items";
import { EmptyCard, OpsIcon, ScheduleCard, Section, StatusBadge, useShortDate, useWhen } from "@/admin/components/ops/schedule";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import {
  AlertBox, Badge, Btn, Card, DataTable, Kpi, Meter, PageHead, PersonLink, RulesBadge, Updated, useBusy,
} from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { api, seg } from "@/admin/lib/api";
import { apiBase } from "@/admin/lib/config";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import { siteHref } from "@/admin/lib/portal";
import type { EventLimits, GameEvent, OfficialLive, Officials } from "@/admin/lib/types";
import { tournamentPath } from "@/lib/routes";
import "@/admin/styles/ops.css";

/** The website's list of finished official tournaments: their champions' names. */
interface PublicTournament {
  id: number;
  champion: string | null;
  runner_up: string | null;
}

export default function TournamentsPage() {
  const { t, tf, fmtNum, ago, fmtDuration } = useLocale();
  const short = useShortDate();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const q = useApi<Officials>("/tournaments/official", { refetchInterval: 30000 });
  const events = useApi<{ limits: EventLimits }>("/events");
  // The public API names the champions (the staff API gives their ids).
  const names = useQuery({
    queryKey: ["public-tournaments"],
    queryFn: async ({ signal }) => {
      const r = await fetch(apiBase() + "/api/tournaments?limit=200", { signal, credentials: "omit" });
      return r.ok ? ((await r.json()) as PublicTournament[]) : [];
    },
    staleTime: 60000,
  });
  return (
    <Loaded queries={[q, events]}>
      {(d, ev) => {
        const champions = new Map((names.data || []).map((x) => [x.id, x]));
        const pools = d.live.reduce((a, x) => a + (x.prize_pool || 0), 0);
        const scheduled = [...d.scheduled].filter((e) => !e.cancelled_at).sort((a, b) => a.starts_at - b.starts_at);
        const schedule = () => dialogs.open((close) => <EventDialog tournament limits={ev.limits} houseCut={d.house_cut_percent} onClose={close} />);
        const scheduleBtn = admin ? <Btn label={t("Schedule a tournament")} kind="primary" icon={Trophy} onClick={schedule} /> : null;
        return (
          <div>
            <PageHead title={t("Official tournaments")} sub={t("The weekly cup and the staff's tournaments: scheduled, open with their prize pool, finished")}>
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
              <Link className="btn" href="/admin/events"><CalendarDays className="icon" aria-hidden />{t("Events")}</Link>
              {scheduleBtn}
            </PageHead>
            {admin ? null : (
              <div className="ops-lead">
                <AlertBox tone="info" title={t("Only administrators schedule tournaments")} text={t("They take entry fees and pay prizes.")} />
              </div>
            )}
            <div className="kpis cols-4">
              <Kpi label={t("Open or running")} value={fmtNum(d.live.length)} sub={pools ? tf("{n} coins in prize pools", { n: fmtNum(pools) }) : t("no prize pool now")}
                icon={Users} tone={d.live.length ? "success" : ""} />
              <Kpi label={t("Coming up")} value={fmtNum(scheduled.length)} sub={scheduled.length ? tf("the next {when}", { when: ago(scheduled[0].starts_at) }) : t("nothing scheduled")}
                icon={CalendarDays} tone={scheduled.length ? "info" : ""} href="/admin/calendar" />
              <Kpi label={t("The weekly cup")} value={d.weekly_cup ? ago(d.weekly_cup.next_start) : t("Off")} sub={d.weekly_cup ? d.weekly_cup.name : t("not organised")} icon={Trophy}
                tone={d.weekly_cup ? "accent" : ""} href="/admin/settings#group-weekly_cup" />
              <Kpi label={t("The house's cut")} value={d.house_cut_percent + "%"} sub={t("of the entry fees, out of the economy")} icon={Settings2} href="/admin/settings#group-tournaments" />
            </div>
            {d.weekly_cup ? <WeeklyCup cup={d.weekly_cup} /> : null}
            <Section title={t("Open or running")} count={d.live.length}
              empty={<EmptyCard icon={Trophy} title={t("No official tournament right now")} text={t("A scheduled tournament opens for sign-up two hours before it starts.")} />}>
              {d.live.map((x) => <LiveCard key={x.id} x={x} now={d.now} />)}
            </Section>
            <Section title={t("Scheduled")} count={scheduled.length} sub={t("They open for sign-up two hours before they start")}
              empty={<EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={admin ? t("Schedule a tournament: players see it coming in the game.") : null} action={scheduleBtn} />}>
              {scheduled.map((e) => <ScheduledCard key={e.id} e={e} now={d.now} />)}
            </Section>
            <Section title={t("Finished")} count={d.finished.length} sub={t("The latest 100, kept for the website")}
              empty={<EmptyCard icon={Crown} title={t("No official tournament finished yet")} text={t("Their champions and prizes are listed here and on the website.")} />}>
              {d.finished.length ? [
                <Card key="table">
                  <DataTable headers={[t("Tournament"), t("When"), t("Game"), { label: t("Players"), cls: "num" }, { label: t("Prize pool"), cls: "num" }, t("Champion"), t("Runner-up"), ""]}>
                    {d.finished.map((f) => {
                      const c = champions.get(f.id);
                      return (
                        <tr key={f.id}>
                          <td>
                            <span className="ops-past-title">
                              <OpsIcon icon={Crown} tone="accent" size="sm" />
                              <span className="ops-past-text">
                                <b>{f.name}</b>
                                {f.item_prize ? <span className="faint">{t("Item for the champion:")} <ItemName code={f.item_prize} /></span> : null}
                              </span>
                            </span>
                          </td>
                          <td className="nowrap"><span className="num" title={short(f.starts_at)}>{ago(f.ends_at)}</span><div className="faint">{fmtDuration(f.ends_at - f.starts_at)}</div></td>
                          <td>
                            <span className="badges">
                              <RulesBadge rules={f.rules} />
                              <Badge>{f.format === "arena" ? t("Arena") : tf("Knockout · {n} seats", { n: f.size })}</Badge>
                              {f.rated ? <Badge kind="accent">{t("Rated")}</Badge> : null}
                            </span>
                          </td>
                          <td className="num">{fmtNum(f.players)}</td>
                          <td className="num"><b>{fmtNum(f.prize_pool)}</b><div className="faint nowrap">{f.prizes.map((p) => fmtNum(p)).join(" · ")}</div></td>
                          <td>{c?.champion ? <PersonLink name={c.champion} /> : <span className="faint">{f.champion_id ? "#" + f.champion_id : "—"}</span>}</td>
                          <td>{c?.runner_up ? <PersonLink name={c.runner_up} /> : <span className="faint">{f.runner_up_id ? "#" + f.runner_up_id : "—"}</span>}</td>
                          <td className="actions-cell">
                            <a className="btn sm ghost icon-only" href={siteHref(tournamentPath("en", f.id))} target="_blank" rel="noopener" title={t("Its page on the website")} aria-label={t("Its page on the website")}>
                              <ExternalLink className="icon" aria-hidden />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </DataTable>
                </Card>,
              ] : []}
            </Section>
          </div>
        );
      }}
    </Loaded>
  );
}

/** An item's name, in its rarity's colour. */
function ItemName({ code }: { code: string }) {
  const { data } = useCatalog();
  const i = data?.catalog.find((x) => x.code === code);
  return <span className={i?.rarity ? "r-text r-" + i.rarity : ""} title={code}>{i?.name || code}</span>;
}

function WeeklyCup({ cup }: { cup: NonNullable<Officials["weekly_cup"]> }) {
  const { t, fmtNum, fmtDate, ago } = useLocale();
  return (
    <Card className="section ops-cup">
      <div className="ops-cup-main">
        <OpsIcon icon={Trophy} tone="accent" />
        <div className="ops-card-title">
          <div className="ops-card-name">
            <h3>{cup.name}</h3>
            <Badge kind="accent">{t("The weekly cup")}</Badge>
          </div>
          <div className="ops-card-what">{t("Organised by the server, every week, as its settings say.")}</div>
        </div>
        <Link className="btn sm" href="/admin/settings#group-weekly_cup"><Settings2 className="icon" aria-hidden />{t("Its settings")}</Link>
      </div>
      <div className="ops-figures ops-cup-figures">
        <div><span>{t("Next")}</span><b className="num">{ago(cup.next_start)}</b><small>{fmtDate(cup.next_start)}</small></div>
        <div><span>{t("Game")}</span><span className="badges"><RulesBadge rules={cup.rules} /><Badge>{cup.format === "arena" ? t("Arena") : t("Knockout")}</Badge></span></div>
        <div><span>{t("Entry fee")}</span><b>{cup.entry_fee ? fmtNum(cup.entry_fee) : t("Free")}</b><small>{cup.entry_fee ? t("coins") : t("free entry")}</small></div>
        <div><span>{t("Prize from the house")}</span><b>{fmtNum(cup.house_prize)}</b><small>{cup.house_prize ? t("coins, added to the prize pool") : t("only the entry fees")}</small></div>
      </div>
    </Card>
  );
}

function LiveCard({ x, now }: { x: OfficialLive; now: number }) {
  const { t, tf, fmtNum, fmtDate, ago } = useLocale();
  const short = useShortDate();
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const when = useWhen();
  const [busy, run] = useBusy();
  const status = x.state;
  const running = status === "running";
  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: tf("Call off “{name}”?", { name: x.name }),
      text: t("Every entry fee goes back and the players are told. It can't be undone."),
      confirm: t("Call off the tournament"),
    });
    if (ok && (await run(() => attempt(() => api("/tournaments/" + seg(x.id) + "/cancel", { method: "POST" }), t("Tournament called off."))))) void refresh();
  };
  const full = x.size > 0 ? Math.min(100, (x.players * 100) / x.size) : 0;
  const p = running && x.starts_at && x.ends_at ? Math.max(0, Math.min(100, ((now - x.starts_at) * 100) / Math.max(1, x.ends_at - x.starts_at))) : null;
  return (
    <article className="card ops-card">
      <div className="ops-card-main">
        <div className="ops-card-head">
          <OpsIcon icon={Trophy} tone={running ? "success" : "warning"} />
          <div className="ops-card-title">
            <div className="ops-card-name">
              <h3>{x.name}</h3>
              <StatusBadge status={status} />
            </div>
            <div className="ops-card-what">
              <span className="badges">
                <RulesBadge rules={x.rules} />
                <Badge>{x.format === "arena" ? t("Arena") : tf("Knockout · {n} seats", { n: x.size })}</Badge>
              </span>
              {" "}{x.entry_fee ? tf("entry {n} coins", { n: fmtNum(x.entry_fee) }) : t("free entry")}
            </div>
            {x.item_prize ? <div className="ops-card-body"><ItemPrize code={x.item_prize} /></div> : null}
          </div>
        </div>
        <div className="ops-figures cols-3">
          <div>
            <span>{t("Players")}</span>
            <b>{tf("{n} of {size}", { n: fmtNum(x.players), size: fmtNum(x.size) })}</b>
            <Meter value={full} tone={running ? "success" : "warning"} label={t("Players")} />
          </div>
          <div>
            <span>{t("Prize pool")}</span>
            <b>{fmtNum(x.prize_pool)}</b>
            <small>{x.prizes.length ? tf("champion {first} · runner-up {second}", { first: fmtNum(x.prizes[0] || 0), second: fmtNum(x.prizes[1] || 0) }) : t("coins")}</small>
          </div>
          <div>
            <span>{running ? t("Ends") : t("Starts")}</span>
            <b className="num">{x.starts_at && x.ends_at ? ago(running ? x.ends_at : x.starts_at) : "—"}</b>
            <small title={x.starts_at && x.ends_at ? fmtDate(running ? x.ends_at : x.starts_at) : undefined}>{x.starts_at && x.ends_at ? short(running ? x.ends_at : x.starts_at) : null}</small>
          </div>
        </div>
      </div>
      {p !== null && x.starts_at && x.ends_at ? (
        <div className="ops-card-progress">
          <div className="ops-bar success" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} aria-label={when("live", x.starts_at, x.ends_at)}>
            <i style={{ width: Math.max(1, p) + "%" }} />
          </div>
        </div>
      ) : null}
      <div className="ops-card-foot">
        <span>{running ? t("Being played now") : t("Open for sign-up in the game")}</span>
        <div className="ops-card-actions">
          <Link className="btn sm" href="/admin/live?tab=tournaments"><Radio className="icon" aria-hidden />{t("See it live")}</Link>
          {admin && status === "registering" ? <Btn label={t("Call off the tournament")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} /> : null}
        </div>
      </div>
    </article>
  );
}

function ScheduledCard({ e, now }: { e: GameEvent; now: number }) {
  const l = useLocale();
  const { t, tf } = l;
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [busy, run] = useBusy();
  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: tf("Call off the event “{name}”?", { name: e.title }),
      text: t("If its tournament is open for sign-up, it is called off and every entry fee goes back."),
      confirm: t("Call off the tournament"),
    });
    if (ok && (await run(() => attempt(() => api("/events/" + seg(e.id) + "/cancel", { method: "POST" }), t("Event called off."))))) void refresh();
  };
  return (
    <ScheduleCard icon={Trophy} tone="info" title={e.title} what={eventWhat({ ...e, item_prize: "" }, l)} status={e.starts_at <= now ? "live" : "scheduled"}
      starts={e.starts_at} ends={e.ends_at} now={now} by={e.created_by} at={e.created_at}
      actions={admin ? <Btn label={t("Call off the tournament")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} /> : null}>
      {e.item_prize ? <ItemPrize code={e.item_prize} /> : null}
    </ScheduleCard>
  );
}
