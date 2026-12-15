<script lang="ts">
  import { Settings2, Trophy } from "@lucide/svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Officials } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";

  /** The weekly cup the server organises: when it next starts, its game,
   * entry fee and prize. */
  let { cup }: { cup: NonNullable<Officials["weekly_cup"]> } = $props();

  const { t, fmtNum, fmtDate, ago } = locale;
</script>

<Card class="section ops-cup">
  <div class="ops-cup-main">
    <OpsIcon icon={Trophy} tone="accent" />
    <div class="ops-card-title">
      <div class="ops-card-name">
        <h3>{cup.name}</h3>
        <Badge kind="accent">{t("The weekly cup")}</Badge>
      </div>
      <div class="ops-card-what">{t("Organised by the server, every week, as its settings say.")}</div>
    </div>
    <a class="btn sm" href="/settings#group-weekly_cup"><Settings2 class="icon" aria-hidden="true" />{t("Its settings")}</a>
  </div>
  <div class="ops-figures ops-cup-figures">
    <div><span>{t("Next")}</span><b class="num">{ago(cup.next_start)}</b><small>{fmtDate(cup.next_start)}</small></div>
    <div><span>{t("Game")}</span><span class="badges"><RulesBadge rules={cup.rules} /><Badge>{cup.format === "arena" ? t("Arena") : t("Knockout")}</Badge></span></div>
    <div><span>{t("Entry fee")}</span><b>{cup.entry_fee ? fmtNum(cup.entry_fee) : t("Free")}</b><small>{cup.entry_fee ? t("coins") : t("free entry")}</small></div>
    <div><span>{t("Prize from the house")}</span><b>{fmtNum(cup.house_prize)}</b><small>{cup.house_prize ? t("coins, added to the prize pool") : t("only the entry fees")}</small></div>
  </div>
</Card>
