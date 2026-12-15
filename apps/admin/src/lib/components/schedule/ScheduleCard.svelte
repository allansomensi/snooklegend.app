<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import OpsIcon from "./OpsIcon.svelte";
  import Progress from "./Progress.svelte";
  import { isLive, isOver, shortDate, when } from "./schedule.ts";
  import StatusBadge from "./StatusBadge.svelte";

  /**
   * A thing with a start and an end (an event, a promotion, a tournament or
   * an auction to come): its icon, title and status, what it does (and
   * `children` under it: items, figures); when it starts and ends, with how
   * far it is when running; who scheduled it, and its actions.
   */
  let { icon, tone = "", title, what, status, starts, ends, now, cancelledAt, by, at, actions, children, progressTone }: {
    icon: LucideIcon;
    tone?: string;
    title: string | Snippet;
    what?: string | Snippet | null | undefined;
    status: string;
    starts: number;
    ends: number;
    now: number;
    cancelledAt?: number | null | undefined;
    /** Who scheduled it, and when. */
    by?: string | null | undefined;
    at?: number | null | undefined;
    actions?: Snippet | undefined;
    children?: Snippet | undefined;
    progressTone?: string | undefined;
  } = $props();

  const { t, tf, fmtDate, fmtDuration, ago } = locale;
  const live = $derived(isLive(status));
  const over = $derived(isOver(status));
</script>

<article class={["card ops-card", over && "over"]}>
  <div class="ops-card-main">
    <div class="ops-card-head">
      <OpsIcon {icon} {tone} />
      <div class="ops-card-title">
        <div class="ops-card-name">
          <h3>{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</h3>
          <StatusBadge {status} />
        </div>
        {#if what}<div class="ops-card-what">{#if typeof what === "string"}{what}{:else}{@render what()}{/if}</div>{/if}
        {#if children}<div class="ops-card-body">{@render children()}</div>{/if}
      </div>
    </div>
    <div class="ops-when">
      <div class="ops-when-cells">
        <div>
          <span>{t("Starts")}</span>
          <b class="num" title={fmtDate(starts)}>{shortDate(starts)}</b>
          <small class={[!live && !over && "hot info"]}>{ago(starts)}</small>
        </div>
        <div>
          <span>{t("Ends")}</span>
          <b class="num" title={fmtDate(ends)}>{shortDate(ends)}</b>
          <small class={[live && "hot success"]}>{ago(ends)}</small>
        </div>
        <div>
          <span>{t("Length")}</span>
          <b class="num">{fmtDuration(ends - starts)}</b>
          {#if status === "cancelled"}<small>{tf("called off {when}", { when: ago(cancelledAt) })}</small>{/if}
        </div>
      </div>
      {#if live}<Progress from={starts} to={ends} {now} tone={progressTone || tone} label={when(status, starts, ends)} />{/if}
    </div>
  </div>
  {#if by || actions}
    <div class="ops-card-foot">
      <span>{by ? (at ? tf("Scheduled by {name}, {when}", { name: by, when: ago(at) }) : by) : ""}</span>
      {#if actions}<div class="ops-card-actions">{@render actions()}</div>{/if}
    </div>
  {/if}
</article>
