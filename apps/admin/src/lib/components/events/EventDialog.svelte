<script lang="ts" module>
  import type { GameEvent } from "#lib/types.ts";

  type Kind = GameEvent["kind"];
  type Format = GameEvent["format"];

  // Two minutes ahead: a tournament must start at least a minute from now.
  const soon = () => new Date(Date.now() + 120000);
  const secs = (d: Date) => Math.floor(d.getTime() / 1000);

  /** Default times for a kind and format: a boost from now for a day; a
   * tournament next Saturday at 8 pm, an hour (arena) or three (knockout). */
  function defaultTimes(kind: Kind, format: Format, keepStart?: number): [number, number] {
    if (kind === "tournament") {
      const s0 = keepStart || secs(nextAt(6, 20, 0, soon()));
      return [s0, s0 + (format === "arena" ? 3600 : 3 * 3600)];
    }
    return [minuteNow(), minuteNow() + 86400];
  }

  /** Whole coins from 0 to `max` (empty is 0), or null. */
  function coins(v: string, max: number): number | null {
    const n = v.trim() === "" ? 0 : Number(v);
    return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
  }

  /** The champion's shares offered as a choice (0: the usual shares). */
  const SHARES = ["0", "60", "70", "80", "100"];
</script>

<script lang="ts">
  import { CalendarPlus, Eye, TriangleAlert, Trophy } from "@lucide/svelte";
  import { api } from "#lib/api.ts";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import ItemPicker from "#lib/components/items/ItemPicker.svelte";
  import RangeFields from "#lib/components/schedule/RangeFields.svelte";
  import { minuteNow, quickRanges, type QuickPick } from "#lib/components/schedule/schedule.ts";
  import { eventWhat, fromLocalInput, nextAt, toLocalInput } from "#lib/events.ts";
  import { charCount, nowSecs } from "#lib/format.ts";
  import { catalogQuery, fromCatalog } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { prizeSplit } from "#lib/ops.ts";
  import { useRefresh } from "#lib/query.svelte.ts";
  import { RULES } from "#lib/rules.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import type { EventLimits, RulesId } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Modal from "#lib/ui/Modal.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Spinner from "#lib/ui/Spinner.svelte";
  import { rulesName } from "#lib/words.ts";
  import "#lib/styles/ops.css";

  /** Schedules an event: a boost to experience or coins from games, or a
   * themed tournament (only a tournament on the Official tournaments page). */
  let { limits, onClose, tournament: only = false, houseCut = 10 }: {
    limits: EventLimits;
    onClose: () => void;
    /** Only an official tournament (the Official tournaments page). */
    tournament?: boolean;
    /** The house's share of the entry fees, percent (for the prize pool shown). */
    houseCut?: number;
  } = $props();

  const { t, tf, tn, fmtNum, fmtDate, fmtDuration, fmtMinutes } = locale;
  const catalog = catalogQuery();
  const refresh = useRefresh();
  const uid = $props.id();

  // The form starts from what the window opened with (a tournament only, the limits).
  // svelte-ignore state_referenced_locally
  let kind = $state<Kind>(only ? "tournament" : "xp");
  let mult = $state(2);
  let format = $state<Format>("arena");
  // svelte-ignore state_referenced_locally
  let size = $state(limits.knockout_sizes.includes(8) ? 8 : limits.knockout_sizes[0]);
  let rules = $state<RulesId>("brazilian");
  let title = $state("");
  let rated = $state(true);
  let fee = $state("0");
  let prize = $state("0");
  let share = $state("0");
  let itemPrize = $state("");
  let pickItem = $state(false);
  // svelte-ignore state_referenced_locally
  const [s0, e0] = defaultTimes(kind, "arena");
  let starts = $state(toLocalInput(s0));
  let ends = $state(toLocalInput(e0));
  let error = $state<{ text: string; where?: "fee" | "prize" } | null>(null);
  let sending = $state(false);
  let feeEl: HTMLInputElement | null = $state(null);
  let prizeEl: HTMLInputElement | null = $state(null);

  const tour = $derived(kind === "tournament");
  const a = $derived(fromLocalInput(starts));
  const b = $derived(fromLocalInput(ends));
  const name = $derived(tour ? t("Name") : t("Title"));
  const placeholder = $derived(tour ? t("Halloween Cup") : kind === "coins" ? t("Coins weekend") : t("Double XP weekend"));
  const shareN = $derived(share.trim() === "" ? 0 : Number(share));
  const earned = $derived((catalog.data?.catalog || []).filter((i) => i.how === "earned").map(fromCatalog));
  const prizeItem = $derived(catalog.data?.catalog.find((i) => i.code === itemPrize));
  // The prize pool if every seat is taken (an arena: as many as a knockout of 16).
  const seats = $derived(format === "knockout" ? size : 16);
  const fees = $derived(Math.floor(((Number(fee) || 0) * seats * (100 - houseCut)) / 100));
  const [first, second] = $derived(prizeSplit(fees, Number(prize) || 0, shareN));
  const n = $derived(charCount(title));
  const badTitle = $derived(!!error && !error.where && (!title.trim() || n > limits.max_title));
  const badTimes = $derived(!!error && !error.where && !badTitle);

  const setSecs = ([x, y]: [number, number]) => {
    starts = toLocalInput(x);
    ends = toLocalInput(y);
  };
  const chooseKind = (k: Kind) => {
    kind = k;
    setSecs(defaultTimes(k, format));
  };
  const chooseFormat = (f: Format) => {
    format = f;
    setSecs(defaultTimes("tournament", f, a || undefined));
  };
  const setArena = (min: number) => {
    const s = a || defaultTimes("tournament", "arena")[0];
    setSecs([s, s + min * 60]);
  };

  // Quick picks: a tournament at the usual hours (as long as its format
  // lasts); a boost now, this weekend or for a week.
  const tourAt = (d: Date): [number, number] => defaultTimes("tournament", format, secs(d));
  const presets: QuickPick[] = $derived(
    tour
      ? [
          [t("Tonight at 8 pm"), () => {
            const now = new Date();
            const tonight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20);
            return tourAt(tonight < soon() ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 20) : tonight);
          }],
          [t("Saturday at 8 pm"), () => tourAt(nextAt(6, 20, 0, soon()))],
          [t("Sunday at 4 pm"), () => tourAt(nextAt(0, 16, 0, soon()))],
        ]
      : quickRanges(),
  );

  async function schedule() {
    if (sending) return;
    error = null;
    let start = a;
    // The form may have stood open a while: a boost that should have
    // started already starts now.
    if (!tour && start && start <= nowSecs()) start = Math.floor(nowSecs());
    const entryFee = coins(fee, limits.max_entry_fee);
    const housePrize = coins(prize, limits.max_prize);
    let problem: { text: string; where?: "fee" | "prize" } | null = null;
    if (!title.trim()) problem = { text: t("Give the event a title.") };
    else if (n > limits.max_title) problem = { text: tf("“{field}” is too long.", { field: name }) };
    else if (!(start && b)) problem = { text: t("Choose when it starts and ends.") };
    else if (b <= start) problem = { text: t("The event must end after it starts.") };
    else if (tour && entryFee === null) problem = { text: tf("The entry fee must be a whole number from 0 to {max}.", { max: fmtNum(limits.max_entry_fee) }), where: "fee" };
    else if (tour && housePrize === null) problem = { text: tf("The house's prize must be a whole number from 0 to {max}.", { max: fmtNum(limits.max_prize) }), where: "prize" };
    else if (tour && shareN !== 0 && !(Number.isInteger(shareN) && shareN >= 50 && shareN <= 100)) problem = { text: t("The champion's share is 50% to 100% of the prizes.") };
    else if (tour && format === "arena" && limits.arena_minutes && (b - start < limits.arena_minutes[0] * 60 || b - start > limits.arena_minutes[1] * 60)) {
      problem = { text: tf("An arena lasts from {min} to {max}.", { min: fmtMinutes(limits.arena_minutes[0]), max: fmtMinutes(limits.arena_minutes[1]) }) };
    }
    if (problem) {
      error = problem;
      if (problem.where === "fee") feeEl?.focus();
      if (problem.where === "prize") prizeEl?.focus();
      return;
    }
    sending = true;
    try {
      await api("/events", {
        method: "POST",
        body: {
          kind, title: title.trim(), multiplier: mult, starts_at: start, ends_at: b, format, size, rules, rated, entry_fee: tour ? entryFee : 0, prize: tour ? housePrize : 0,
          ...(tour ? { champion_share: shareN, item_prize: itemPrize } : {}),
        },
      });
      toast(t("Event scheduled."));
      void refresh();
      onClose();
    } catch (e) {
      error = { text: e instanceof Error ? e.message : String(e) };
      sending = false;
    }
  }

  function onkeydown(e: KeyboardEvent) {
    const el = e.target as HTMLInputElement;
    if (e.key === "Enter" && el.tagName === "INPUT" && el.type !== "checkbox") {
      e.preventDefault();
      void schedule();
    }
  }
</script>

<Modal
  title={only ? t("Schedule a tournament") : t("Schedule an event")}
  text={only ? t("An official tournament: entry fees and prizes.") : t("A boost to experience or coins from games, or a themed tournament.")}
  icon={only ? Trophy : CalendarPlus}
  wide
  {onClose}
  {onkeydown}
>
  <div class="ops-form-part">
    {#if !only}
      <div class="field">
        <div class="label">{t("Kind of event")}</div>
        <Segmented name={t("Kind of event")} value={kind} onChange={chooseKind}
          options={[["xp", t("Experience")], ["coins", t("Coins from games")], ["tournament", t("Themed tournament")]]} />
        <div class="hint">{tour ? t("Players sign up in Tournaments; it can take entry fees and give prizes.") : t("Boosts don't add up: the largest one running counts.")}</div>
      </div>
    {/if}
    <div class="field">
      <label class="label" for={uid + "-title"}>
        <span>{name}</span>
        <span class={["counter", n > limits.max_title && "over"]}>{fmtNum(n)} / {fmtNum(limits.max_title)}</span>
      </label>
      <input id={uid + "-title"} class={["input", badTitle && "invalid"]} {placeholder} aria-invalid={badTitle || undefined} bind:value={title} />
      <div class="hint">{t("Players see it as written (in one language).")}</div>
    </div>
    {#if !tour}
      <div class="field">
        <div class="label">{t("Multiplier")}</div>
        <Segmented name={t("Multiplier")} value={mult} onChange={(v) => (mult = v)}
          options={([[2, "×2"], [3, "×3"]] as [number, string][]).slice(0, Math.max(1, limits.max_multiplier - 1))} />
      </div>
    {/if}
  </div>
  <div class="ops-form-part">
    <RangeFields idPrefix={uid} {starts} {ends} onChange={(x, y) => { starts = x; ends = y; }} {presets} invalid={badTimes} />
  </div>
  {#if tour}
    <div class="ops-form-part">
      <div class="ops-form-title">{t("The tournament")}</div>
      <div class="stack tight">
        <div class="grid-2">
          <div class="field">
            <div class="label">{t("Rules")}</div>
            <Segmented name={t("Rules")} value={rules} onChange={(v) => (rules = v)} options={RULES.map((r): [RulesId, string] => [r, rulesName(r)])} />
          </div>
          <div class="field">
            <div class="label">{t("Format")}</div>
            <Segmented name={t("Format")} value={format} onChange={chooseFormat} options={[["arena", t("Arena")], ["knockout", t("Knockout")]]} />
          </div>
        </div>
        <div class="hint">{t("Every game of the tournament is played under these rules; a rated one counts for their rating.")}</div>
      </div>
      {#if format === "knockout"}
        <div class="field">
          <div class="label">{t("Seats")}</div>
          <Segmented name={t("Seats")} value={size} onChange={(v) => (size = v)} options={limits.knockout_sizes.map((s): [number, string] => [s, String(s)])} />
        </div>
      {:else}
        <div class="field">
          <div class="label">{t("Arena length")}</div>
          <div class="chips" role="group" aria-label={t("Arena length")}>
            {#each [30, 60, 90, 120, 180].filter((m) => !limits.arena_minutes || (m >= limits.arena_minutes[0] && m <= limits.arena_minutes[1])) as m (m)}
              <button type="button" class={["chip", b - a === m * 60 && "on"]} aria-pressed={b - a === m * 60} onclick={() => setArena(m)}>{fmtMinutes(m)}</button>
            {/each}
          </div>
          {#if limits.arena_minutes}
            <div class="hint">{tf("From the start to the end: {min} to {max}.", { min: fmtMinutes(limits.arena_minutes[0]), max: fmtMinutes(limits.arena_minutes[1]) })}</div>
          {/if}
        </div>
      {/if}
      <label class="check">
        <input type="checkbox" bind:checked={rated} />
        <span>{t("Rated")} <span class="faint">· {t("its games count for the players' rating")}</span></span>
      </label>
      <div class="grid-2">
        <div class="field">
          <label class="label" for={uid + "-fee"}>{t("Entry fee (coins)")}</label>
          <input bind:this={feeEl} id={uid + "-fee"} class={["input num", error?.where === "fee" && "invalid"]} type="number" min={0}
            max={limits.max_entry_fee} step={10} value={fee} oninput={(e) => (fee = e.currentTarget.value)} />
          <div class="hint">{tf("0 to {max}; the house keeps {n}%.", { max: fmtNum(limits.max_entry_fee), n: houseCut })}</div>
        </div>
        <div class="field">
          <label class="label" for={uid + "-prize"}>{t("Prize from the house (coins)")}</label>
          <input bind:this={prizeEl} id={uid + "-prize"} class={["input num", error?.where === "prize" && "invalid"]} type="number" min={0}
            max={limits.max_prize} step={100} value={prize} oninput={(e) => (prize = e.currentTarget.value)} />
          <div class="hint">{t("Paid only to players who won at the table.")}</div>
        </div>
      </div>
      <div class="field">
        <div class="label">{t("The champion's share")}</div>
        <div class="ops-inline">
          <Segmented name={t("The champion's share")} value={SHARES.includes(share) ? share : "custom"} onChange={(v) => (share = v === "custom" ? "75" : v)}
            options={[["0", t("Usual")], ["60", "60%"], ["70", "70%"], ["80", "80%"], ["100", "100%"], ["custom", t("Other")]]} />
          {#if !SHARES.includes(share)}
            <input class="input num w-num" type="number" min={50} max={100} aria-label={t("The champion's share")} value={share} oninput={(e) => (share = e.currentTarget.value)} />
          {/if}
        </div>
        <div class="hint">
          {shareN ? tf("The champion gets {n}% of the prizes, the runner-up the rest.", { n: shareN }) : t("The usual: 70% and 20% of the fees after the house's cut; 70% and 30% of the house's prize.")}
        </div>
      </div>
      <div class="field">
        <div class="label">{t("An item for the champion")}</div>
        <div class="stack tight">
          <div class="ops-inline">
            {#if itemPrize}<ItemLabel code={itemPrize} name={prizeItem?.name} rarity={prizeItem?.rarity} />{:else}<span class="faint">{t("None")}</span>{/if}
            <Btn label={pickItem ? t("Done") : t("Choose…")} kind="sm" onclick={() => (pickItem = !pickItem)} disabled={!catalog.data} />
            {#if itemPrize}<Btn label={t("Remove")} kind="sm ghost" onclick={() => (itemPrize = "")} />{/if}
          </div>
          {#if pickItem}
            <ItemPicker label={t("An item for the champion")} items={earned} value={itemPrize} onChange={(v) => (itemPrize = String(v))} height={200} />
          {/if}
        </div>
        <div class="hint">{t("Only an item that is only won (never sold): the champion keeps it in their collection.")}</div>
      </div>
      <div class="hint">
        {t("The tournament opens for sign-up two hours before it starts, in Tournaments; signed-up players are reminded in their inbox 10 minutes before. The house's prize is paid only to players who won at the table.")}
      </div>
    </div>
  {/if}
  <div class="ops-preview" aria-live="polite">
    <span class="ops-preview-label"><Eye class="icon" aria-hidden="true" />{t("Players see")}</span>
    <span class="ops-preview-title">{title.trim() || placeholder}</span>
    <div class="ops-preview-lines">
      <span>
        {eventWhat({
          kind, multiplier: mult, format, size, rules, rated, entry_fee: Number(fee) || 0, prize: Number(prize) || 0, starts_at: a, ends_at: b, champion_share: shareN, item_prize: "",
        })}
      </span>
      {#if a && b && b > a}<span class="num">{tf("{from} → {to} ({length})", { from: fmtDate(a), to: fmtDate(b), length: fmtDuration(b - a) })}</span>{/if}
      {#if tour && (fees || Number(prize))}
        <span>
          {tf("Prize pool with {n}: {pool} coins · champion {first}, runner-up {second}", {
            n: tn(seats, "{n} player", "{n} players"), pool: fmtNum(fees + (Number(prize) || 0)), first: fmtNum(first), second: fmtNum(second),
          })}
          {tf("(the house keeps {n}% of the fees)", { n: houseCut })}
        </span>
      {/if}
      {#if tour && prizeItem}<span>{tf("The champion also wins {item}", { item: prizeItem.name })}</span>{/if}
    </div>
  </div>
  {#if error}
    <div class="alert danger" role="alert">
      <TriangleAlert class="icon" aria-hidden="true" />
      <div>{error.text}</div>
    </div>
  {/if}

  {#snippet footer()}
    <button type="button" class="btn" onclick={onClose}>{t("Cancel")}</button>
    <button type="button" data-primary class="btn primary" disabled={sending} onclick={() => void schedule()}>
      {#if sending}<Spinner />{:else}<CalendarPlus class="icon" aria-hidden="true" />{/if}
      {t("Schedule")}
    </button>
  {/snippet}
</Modal>
