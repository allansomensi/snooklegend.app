"use client";

import { CalendarClock, CalendarDays, CalendarPlus, Coins, History, Star, Trophy, X, Zap } from "lucide-react";
import Link from "@/admin/components/link";
import { EventDialog } from "@/admin/components/events/event-dialog";
import { eventKind, eventWhat } from "@/admin/components/events/event-words";
import { ItemPrize } from "@/admin/components/events/item-prize";
import { EmptyCard, PastTable, ScheduleCard, Section } from "@/admin/components/ops/schedule";
import { useRefresh } from "@/admin/components/providers";
import { useDialogs } from "@/admin/components/providers/dialogs";
import { useLocale } from "@/admin/components/providers/locale";
import { useToasts } from "@/admin/components/providers/toasts";
import { AlertBox, Btn, Kpi, PageHead, Updated, useBusy } from "@/admin/components/ui/bits";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { api, seg } from "@/admin/lib/api";
import { useApi, useIsAdmin } from "@/admin/lib/hooks";
import type { EventLimits, GameEvent } from "@/admin/lib/types";
import "@/admin/styles/ops.css";

export default function EventsPage() {
  const l = useLocale();
  const { t, tf, fmtNum, ago } = l;
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const q = useApi<{ now: number; events: GameEvent[]; limits: EventLimits }>("/events", { refetchInterval: 30000 });
  return (
    <Loaded queries={[q]}>
      {(d) => {
        const live = d.events.filter((e) => e.status === "live").sort((a, b) => a.ends_at - b.ends_at);
        const next = d.events.filter((e) => e.status === "scheduled").sort((a, b) => a.starts_at - b.starts_at);
        const past = d.events.filter((e) => e.status === "ended" || e.status === "cancelled").slice(0, 20);
        const boostNow = (kind: string) => Math.max(1, ...live.filter((e) => e.kind === kind).map((e) => e.multiplier));
        const xp = boostNow("xp");
        const coins = boostNow("coins");
        const schedule = () => dialogs.open((close) => <EventDialog limits={d.limits} onClose={close} />);
        const scheduleBtn = admin ? <Btn label={t("Schedule an event")} kind="primary" icon={CalendarPlus} onClick={schedule} /> : null;
        return (
          <div>
            <PageHead title={t("Events")} sub={t("Experience or coins that count more for a while, and themed tournaments")}>
              <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
              <Link className="btn" href="/admin/tournaments"><Trophy className="icon" aria-hidden />{t("Official tournaments")}</Link>
              {scheduleBtn}
            </PageHead>
            {admin ? null : (
              <div className="ops-lead">
                <AlertBox tone="info" title={t("Only administrators schedule events")} text={t("They change what the game pays out.")} />
              </div>
            )}
            <div className="kpis cols-3 ops-kpis">
              <Kpi label={t("Experience now")} value={"×" + xp} sub={xp > 1 ? t("a boost is running") : t("as usual")} icon={Star} tone={xp > 1 ? "success" : ""} />
              <Kpi label={t("Coins from games now")} value={"×" + coins} sub={coins > 1 ? t("a boost is running") : t("as usual")} icon={Coins} tone={coins > 1 ? "warning" : ""} />
              <Kpi label={t("Coming up")} value={fmtNum(next.length)} sub={next.length ? tf("the next {when}", { when: ago(next[0].starts_at) }) : t("nothing scheduled")}
                icon={CalendarDays} tone={next.length ? "info" : ""} href="/admin/calendar" />
            </div>
            <Section title={t("Running now")} count={live.length}
              empty={<EmptyCard icon={Zap} title={t("No event is running")} text={t("Experience and coins from games are as usual.")} />}>
              {live.map((e) => <EventCard key={e.id} e={e} now={d.now} />)}
            </Section>
            <Section title={t("Coming up")} count={next.length} sub={t("Players see what starts within two weeks")}
              empty={<EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={admin ? t("A boost or a themed tournament, scheduled ahead: players see it coming.") : null} action={scheduleBtn} />}>
              {next.map((e) => <EventCard key={e.id} e={e} now={d.now} />)}
            </Section>
            {past.length ? (
              <Section title={t("Past")} sub={t("The latest 20")} empty={null}>
                {[
                  <PastTable key="past" label={t("Event")} rows={past.map((e) => {
                    const [, icon, tone] = eventKind(e.kind);
                    return {
                      key: e.id, icon, tone, title: e.title, what: eventWhat({ ...e, item_prize: "" }, l),
                      starts: e.starts_at, ends: e.ends_at, status: e.status, cancelledAt: e.cancelled_at, by: e.created_by,
                    };
                  })} />,
                ]}
              </Section>
            ) : (
              <p className="hint ops-foot-note"><History className="icon" aria-hidden />{t("Events that ended or were called off are listed here.")}</p>
            )}
          </div>
        );
      }}
    </Loaded>
  );
}

function EventCard({ e, now }: { e: GameEvent; now: number }) {
  const l = useLocale();
  const { t, tf } = l;
  const admin = useIsAdmin();
  const dialogs = useDialogs();
  const { attempt } = useToasts();
  const refresh = useRefresh();
  const [busy, run] = useBusy();
  const [, Icon, tone] = eventKind(e.kind);
  const cancel = async () => {
    const ok = await dialogs.confirm({
      title: tf("Call off the event “{name}”?", { name: e.title }),
      text: e.kind === "tournament" ? t("If its tournament is open for sign-up, it is called off and every entry fee goes back.") : t("The boost stops at once."),
      confirm: t("Call off the event"),
    });
    if (ok && (await run(() => attempt(() => api("/events/" + seg(e.id) + "/cancel", { method: "POST" }), t("Event called off."))))) void refresh();
  };
  return (
    <ScheduleCard icon={Icon} tone={tone} title={e.title} what={eventWhat({ ...e, item_prize: "" }, l)} status={e.status}
      starts={e.starts_at} ends={e.ends_at} now={now} cancelledAt={e.cancelled_at} by={e.created_by} at={e.created_at}
      actions={admin && (e.status === "live" || e.status === "scheduled") ? (
        <Btn label={t("Call off the event")} kind="sm danger-soft" icon={X} busy={busy} onClick={() => void cancel()} />
      ) : null}>
      {e.item_prize ? <ItemPrize code={e.item_prize} /> : null}
    </ScheduleCard>
  );
}
