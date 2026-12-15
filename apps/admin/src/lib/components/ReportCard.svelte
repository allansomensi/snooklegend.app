<script lang="ts" module>
  type ContextLine = { raw: string } | { where: "lounge" | "match"; name: string; text: string; mine: boolean };

  /** The chat the server kept with a report: the reported player's last
   * lines in the lounge, then their game's chat ("[lounge] name: text"). */
  function contextLines(text: string, target: string): ContextLine[] {
    const who = target.toLowerCase();
    return text
      .split("\n")
      .filter((l) => l.trim())
      .map((line) => {
        const m = line.match(/^\[(lounge|match)\] ([^:]+): ?(.*)$/);
        if (!m) return { raw: line };
        const name = m[2] ?? "";
        return { where: m[1] === "match" ? "match" : "lounge", name, text: m[3] ?? "", mine: name.toLowerCase() === who };
      });
  }
</script>

<script lang="ts">
  import { Ban, Check, ChevronRight, CircleCheck, CircleSlash, Download, Film, Flag, Info, ListOrdered, MicOff, Play, Radio, TriangleAlert, Undo2 } from "@lucide/svelte";
  import { goto } from "$app/navigation";
  import { api, seg } from "#lib/api.ts";
  import { playerActions } from "#lib/components/player/actions.svelte.ts";
  import ReasonBadge from "#lib/components/ReasonBadge.svelte";
  import { downloadReplay } from "#lib/download.ts";
  import { oneLine } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { attempt } from "#lib/toasts.svelte.ts";
  import type { Report } from "#lib/types.ts";
  import Avatar from "#lib/ui/Avatar.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import { viewer } from "#lib/viewer.svelte.ts";
  import { playerHref } from "#lib/words.ts";
  import "#lib/styles/moderation.css";

  /** A report, with the game it is about and, while open, the answers:
   * a sanction (which closes it with what was done), dismiss or close.
   * `about`: how many reports in the list are about the same player;
   * `onPlayer`: filters the list by a player (the reports page). */
  let { r, compact = false, about = 0, onPlayer }: { r: Report; compact?: boolean; about?: number; onPlayer?: ((name: string) => void) | undefined } = $props();

  const { t, tf, tn, ago } = locale;
  const actions = playerActions();
  const refresh = useRefresh();
  let note = $state("");
  let sending = $state(false);
  const open = $derived(r.status === 0);
  const target = $derived({ username: r.target, online: false });
  // "Reported by {name}", around the name's link.
  const reportedBy = $derived(t("Reported by {name}").split("{name}"));
  const lines = $derived(r.context ? contextLines(r.context, r.target) : []);

  async function resolve(status: "actioned" | "dismissed" | "open", text?: string) {
    // One answer at a time: the buttons are off while it is sent.
    if (sending) return;
    sending = true;
    try {
      const ok = await attempt(
        () => api("/reports/" + seg(r.id), { method: "POST", body: { status, note: oneLine(text ?? note) } }),
        status === "dismissed" ? t("Report dismissed.") : status === "open" ? t("Report reopened.") : t("Report closed."),
      );
      if (ok) {
        note = "";
        void refresh();
      }
    } finally {
      sending = false;
    }
  }
  const after = (what: string) => void resolve("actioned", [what, note].filter(Boolean).join(" · "));

  // About oneself: a moderator leaves it to an administrator; an
  // administrator closes it or dismisses it (no sanctions on oneself).
  const aboutMe = $derived(String(r.target || "").toLowerCase() === (session.me?.username ?? "").toLowerCase());
  const mayAnswer = $derived(!aboutMe || session.isAdmin);
</script>

{#snippet nameLink(name: string, cls = "")}
  <a class={["mod-name", cls]} href={playerHref(name)}>{name}</a>
{/snippet}

{#snippet reporter()}
  <span>{reportedBy[0]}{@render nameLink(r.reporter)}{reportedBy[1] ?? ""}</span>
{/snippet}

{#snippet meta()}
  <span aria-hidden="true">·</span>
  <TimeAgo at={r.created_at} />
  <span aria-hidden="true">·</span>
  <span class="mono">#{r.id}</span>
{/snippet}

<article class={["card mod-report", !open && "closed", compact && "compact"]} aria-label={tf("Report #{id}", { id: r.id })}>
  <header class="mod-report-head">
    {#if compact}
      <div class="mod-who-sub">
        <ReasonBadge reason={r.reason} />
        {@render reporter()}
        {@render meta()}
      </div>
    {:else}
      <div class="mod-who">
        <Avatar name={r.target} />
        <div class="mod-who-text">
          <div class="mod-who-line">
            {@render nameLink(r.target, "mod-target")}
            {#if about > 1}
              {#if onPlayer}
                <button type="button" class="badge danger mod-about" onclick={() => onPlayer(r.target)} title={tf("Reports about {name}", { name: r.target })}>
                  <Flag class="icon" aria-hidden="true" />
                  {tn(about, "{n} report about them", "{n} reports about them")}
                </button>
              {:else}
                <Badge kind="danger" icon={Flag}>{tn(about, "{n} report about them", "{n} reports about them")}</Badge>
              {/if}
            {/if}
          </div>
          <div class="mod-who-sub">
            {@render reporter()}
            {@render meta()}
          </div>
        </div>
        <span class="mod-reason">
          <ReasonBadge reason={r.reason} />
        </span>
      </div>
    {/if}
  </header>

  <div class="mod-report-body">
    {#if r.details}<p class="mod-details">{r.details}</p>{/if}
    {@render game()}
    {#if r.context}
      <details class="mod-context">
        <summary>
          <ChevronRight class="icon mod-chev" aria-hidden="true" />
          <span>{t("The chat before the report")}</span>
          <span class="mod-count">{tn(lines.length, "{n} line", "{n} lines")}</span>
        </summary>
        <ol class="mod-context-lines">
          {#each lines as l, k (k)}
            {#if "raw" in l}
              <li class="raw">{l.raw}</li>
            {:else}
              <li class={{ target: l.mine }}>
                <span class="mod-where">{l.where === "match" ? t("Game") : t("Lounge")}</span>
                <span class="mod-line-text"><b>{l.name}</b> {l.text}</span>
              </li>
            {/if}
          {/each}
        </ol>
      </details>
    {/if}
  </div>

  {#if open && !compact && !mayAnswer}
    <div class="mod-report-foot mod-note-line">
      <Info class="icon" aria-hidden="true" />
      {t("An administrator answers reports about you.")}
    </div>
  {/if}
  {#if open && !compact && mayAnswer}
    <div class="mod-report-foot mod-resolve">
      <input
        class="input mod-note"
        placeholder={t("A note on what was done (optional)")}
        maxlength={300}
        aria-label={t("Note")}
        bind:value={note}
        onkeydown={(e) => {
          if (e.key === "Enter" && !e.isComposing) {
            e.preventDefault();
            void resolve("actioned");
          }
        }}
      />
      <div class="mod-answers">
        {#if !aboutMe}
          <div class="mod-sanctions" role="group" aria-label={t("Sanctions")}>
            <Btn label={t("Warn")} kind="sm" icon={TriangleAlert} disabled={sending} onclick={() => actions.note(target, "warning", () => after(t("Warned")))} />
            <Btn label={t("Mute")} kind="sm" icon={MicOff} disabled={sending} onclick={() => actions.mute(target, (time) => after(tf("Muted for {time}", { time })))} />
            <Btn label={t("Ban")} kind="sm danger-soft" icon={Ban} disabled={sending} onclick={() => actions.ban(target, (time) => after(tf("Banned ({time})", { time })))} />
          </div>
        {/if}
        <div class="mod-outcome">
          <Btn label={t("Dismiss")} kind="sm" disabled={sending} onclick={() => void resolve("dismissed")} />
          <Btn label={t("Close: action taken")} kind="sm primary" icon={Check} busy={sending} onclick={() => void resolve("actioned")} />
        </div>
      </div>
    </div>
  {/if}
  {#if open && compact}
    <div class="row">
      <Btn label={t("Open in reports")} kind="sm" icon={ChevronRight} onclick={() => goto("/reports?q=" + encodeURIComponent(r.target))} />
    </div>
  {/if}
  {#if !open}
    <div class={["mod-resolved", !compact && "mod-report-foot"]}>
      <Badge kind={r.status === 1 ? "success" : ""} icon={r.status === 1 ? CircleCheck : CircleSlash}>
        {r.status === 1 ? t("Action taken") : t("Dismissed")}
      </Badge>
      <span class="muted">{tf("by {name}", { name: r.resolved_by || "?" })}</span>
      {#if r.resolution}<span class="mod-resolution">{r.resolution}</span>{/if}
      {#if !compact && mayAnswer}
        <Btn label={t("Reopen")} kind="sm ghost" icon={Undo2} busy={sending} class="mod-reopen" onclick={() => void resolve("open", "")} />
      {/if}
    </div>
  {/if}
</article>

<!-- The game that came with the report. -->
{#snippet game()}
  {@const g = r.game}
  {#if !g || g.kind === "gone"}
    <div class="mod-game none">
      <Film class="icon" aria-hidden="true" />
      <span>
        {!g ? t("No game between them in the 24 hours before the report.") : t("They were playing when it was sent, but that game was never stored (the server restarted).")}
      </span>
    </div>
  {:else}
    {@const live = g.kind === "live"}
    {@const when = live ? (g.finished ? t("just ended") : t("in progress when reported")) : tf("ended {when}", { when: ago(g.at) })}
    <div class={["mod-game", live && "live"]}>
      <span class="mod-game-icon" aria-hidden="true">
        {#if live}<Radio class="icon" />{:else}<Film class="icon" />{/if}
      </span>
      <div class="mod-game-main">
        <b class="ellipsis">{(live ? t("Game in progress") : t("The game")) + ": " + g.players[0] + " × " + g.players[1]}</b>
        <span class="mod-game-meta">
          <RulesBadge rules={g.rules} />
          <span>{[when, g.rated ? t("rated") : t("casual"), tn(g.shots, "{n} stroke", "{n} strokes")].join(" · ")}</span>
        </span>
      </div>
      <div class="mod-game-actions">
        <Btn label={live ? t("Watch so far") : t("Watch")} kind="sm primary" icon={Play} onclick={() => viewer.open(live ? "/live/" + g.id + "/view" : "/replay/" + g.id + "/view")} />
        {#if !live}
          <a class="btn sm" href={"/matches/" + g.id}>
            <ListOrdered class="icon" aria-hidden="true" />
            {t("Shot by shot")}
          </a>
          <Btn label={t("Download")} kind="sm ghost" icon={Download} iconOnly onclick={() => void attempt(() => downloadReplay(g.id))} />
        {/if}
      </div>
    </div>
  {/if}
{/snippet}
