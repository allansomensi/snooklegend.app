<script lang="ts">
  import { Shield } from "@lucide/svelte";
  import { FOREVER, nowSecs } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { UserDetail } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import HealthRow from "#lib/ui/HealthRow.svelte";
  import { playerHref } from "#lib/words.ts";

  /** Whether they are in trouble: bans, mutes, reports, warnings, games left. */
  let { d }: { d: UserDetail } = $props();
  const { t, tf, tn, fmtDate } = locale;
  const u = $derived(d.user);
  const banned = $derived(!!u.banned_until && u.banned_until > nowSecs());
  const muted = $derived(!!u.muted_until && u.muted_until > nowSecs());
  const openReports = $derived(d.reports.filter((r) => r.status === 0).length);
  const warnings = $derived(d.notes.filter((n) => n.kind === "warning").length);
  const banText = $derived(
    !banned ? t("Not banned") : (u.banned_until ?? 0) >= FOREVER ? t("Banned for good") : tf("Banned until {when}", { when: fmtDate(u.banned_until) }),
  );
</script>

<Card>
  <CardHead title={t("Standing")} icon={Shield}>
    <a class="btn sm ghost" href={playerHref(u.username, "moderation")}>{t("Open the moderation history")}</a>
  </CardHead>
  <div class="card-body">
    <div class="health">
      <HealthRow ok={!banned} text={banText} />
      <HealthRow ok={!muted} warnOnly text={muted ? tf("Muted until {when}", { when: fmtDate(u.muted_until) }) : t("Not muted")} />
      <HealthRow ok={openReports === 0} warnOnly text={tn(openReports, "{n} open report about them", "{n} open reports about them")}
        side={tn(d.reports.length, "{n} in all", "{n} in all")} />
      <HealthRow ok={warnings === 0} warnOnly text={tn(warnings, "{n} warning", "{n} warnings")} />
      <HealthRow ok={u.abandons <= 3} warnOnly text={tn(u.abandons, "{n} game left unfinished", "{n} games left unfinished")} />
    </div>
  </div>
</Card>
