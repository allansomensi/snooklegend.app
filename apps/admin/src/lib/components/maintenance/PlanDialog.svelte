<script lang="ts" module>
  /** The field at fault (null: the server's answer). */
  type Where = "at" | "minutes" | "message" | null;

  /** The first full hour at least an hour from now: time for every lounge
   * notice (the first is an hour before). */
  function nextHour(): number {
    const d = new Date(Date.now() + 3600000);
    const whole = !(d.getMinutes() || d.getSeconds() || d.getMilliseconds());
    return Math.floor((whole ? d : new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1)).getTime() / 1000);
  }

  /** `n` minutes from now, to the minute. */
  const inMinutes = (n: number) => Math.floor(Date.now() / 60000 + n) * 60;

  /** The next `hour`:00 (local) at least 10 minutes from now. */
  function nextAtHour(hour: number): number {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour);
    const d = today.getTime() < Date.now() + 600000 ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hour) : today;
    return Math.floor(d.getTime() / 1000);
  }
</script>

<script lang="ts">
  import { Eye, Wrench } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { fromLocalInput, toLocalInput, zoneLabel } from "#lib/events.ts";
  import { charCount } from "#lib/format.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import "#lib/styles/ops.css";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { Maintenances } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import { Busy } from "#lib/ui/busy.svelte.ts";
  import Modal from "#lib/ui/Modal.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";

  /** Plans a stop of the server: when, for how long, and the message
   * players see with the countdown. */
  let { d, onClose }: { d: Maintenances; onClose: () => void } = $props();

  const { t, tf, fmtNum, fmtDate, fmtMinutes, ago } = locale;
  const refresh = useRefresh();
  const uid = $props.id();
  const busy = new Busy();

  let at = $state(toLocalInput(nextHour()));
  let minutes = $state(20);
  let message = $state("");
  let error = $state<{ text: string; where: Where } | null>(null);

  const when = $derived(fromLocalInput(at));
  const n = $derived(charCount(message));
  /** Quick picks: their label, and the time they give (from the moment asked). */
  const quick: [string, () => number][] = $derived([
    [t("In 30 minutes"), () => inMinutes(30)],
    [t("In an hour"), () => inMinutes(60)],
    [t("Tonight at 3 am"), () => nextAtHour(3)],
  ]);

  /** What is wrong with the form, if anything. */
  function problem(): { text: string; where: Where } | null {
    const now = Date.now() / 1000;
    if (!Number.isFinite(when) || when < now + 60) return { text: t("A maintenance starts at least a minute from now."), where: "at" };
    if (when > now + 90 * 86400) return { text: t("Schedule maintenance within 90 days."), where: "at" };
    if (!(minutes >= 1 && minutes <= d.limits.max_minutes)) return { text: tf("From 1 to {n} minutes.", { n: fmtNum(d.limits.max_minutes) }), where: "minutes" };
    if (n > d.limits.max_message) return { text: tf("“{field}” is too long.", { field: t("Message") }), where: "message" };
    return null;
  }

  const submit = () =>
    busy.run(async () => {
      error = problem();
      if (error) return;
      const ok = await dialogs.confirm({
        title: tf("Stop the server {when}?", { when: ago(when) }),
        text: tf("{date}, for about {time}. Every player gets a countdown banner now and lounge notices before; at the time no new games start, games in progress finish and the server restarts.", { date: fmtDate(when), time: fmtMinutes(minutes) }),
        confirm: t("Plan the stop"),
        tone: "warning",
        icon: Wrench,
      });
      if (!ok) return;
      try {
        await api("/maintenance", { method: "POST", body: { at: when, minutes, message: message.trim() } });
        toast(t("Maintenance planned."));
        void refresh();
        onClose();
      } catch (e) {
        error = { text: e instanceof Error ? e.message : String(e), where: null };
      }
    });

  function onkeydown(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (e.key === "Enter" && el.tagName === "INPUT") {
      e.preventDefault();
      void submit();
    }
  }
</script>

<Modal title={t("Plan a stop")} icon={Wrench} tone="warning" wide {onClose} {onkeydown}
  text={t("Players are warned at once; the server restarts at the time, once the games in progress finish.")}>
  <div class="ops-form-part">
    <div class="field">
      <div class="ops-range-head">
        <label class="label" for={uid + "-at"}>{t("When")}</label>
        <div class="chips" role="group" aria-label={t("Quick picks")}>
          {#each quick as [label, go] (label)}
            {@const on = when === go()}
            <button type="button" class={["chip", on && "on"]} aria-pressed={on} onclick={() => (at = toLocalInput(go()))}>{label}</button>
          {/each}
        </div>
      </div>
      <input id={uid + "-at"} class={["input", error?.where === "at" && "invalid"]} type="datetime-local" bind:value={at} />
      <div class="hint">
        {Number.isFinite(when) ? ago(when) + " · " : ""}{tf("Times in your time zone ({zone}).", { zone: zoneLabel() })}
      </div>
    </div>
    <div class="field">
      <label class="label" for={uid + "-m"}>{t("Expected length")}</label>
      <div class="ops-inline">
        <Segmented name={t("Expected length")} value={minutes} onChange={(v) => (minutes = v)} options={[5, 10, 20, 30, 60].map((x): [number, string] => [x, fmtMinutes(x)])} />
        <input id={uid + "-m"} class={["input num w-num", error?.where === "minutes" && "invalid"]} type="number" min={1} max={d.limits.max_minutes}
          value={minutes} oninput={(e) => (minutes = Number(e.currentTarget.value))} aria-describedby={uid + "-mh"} />
        <span class="hint" id={uid + "-mh"}>{t("minutes")}</span>
      </div>
    </div>
  </div>
  <div class="ops-form-part">
    <div class="field">
      <label class="label" for={uid + "-msg"}>
        <span>{t("Message")} <span class="faint">· {t("optional")}</span></span>
        <span class={["counter", n > d.limits.max_message && "over"]}>{fmtNum(n)} / {fmtNum(d.limits.max_message)}</span>
      </label>
      <input id={uid + "-msg"} class={["input", error?.where === "message" && "invalid"]} placeholder={t("New tables")} bind:value={message} />
      <div class="hint">{t("Shown with the countdown, as written (in one language).")}</div>
    </div>
  </div>
  <div class="ops-preview" aria-live="polite">
    <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("Players see")}</span>
    <span class="ops-preview-title">{Number.isFinite(when) ? tf("Maintenance {when}, for about {time}", { when: ago(when), time: fmtMinutes(minutes) }) : "…"}</span>
    <div class="ops-preview-lines">
      {#if message.trim()}<span>{message.trim()}</span>{/if}
      <span class="faint">{tf("Lounge notices {list} minutes before.", { list: d.notices_minutes.join(", ") })}</span>
    </div>
  </div>
  {#if error}<AlertBox tone="danger" title={error.text} />{/if}

  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class="btn primary" disabled={busy.busy} onclick={() => void submit()}>
      {#if busy.busy}<Spinner />{:else}<Wrench class="icon" aria-hidden="true" />{/if}
      {t("Plan the stop")}
    </button>
  {/snippet}
</Modal>
