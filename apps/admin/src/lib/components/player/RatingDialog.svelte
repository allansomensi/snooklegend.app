<script lang="ts" module>
  import type { RulesId } from "#lib/types.ts";

  /** What putting a rating right sends (`POST /users/{name}/rating`):
   * points to add or take (`delta`), or the rating to put. */
  export interface RatingBody {
    rules: RulesId;
    reason: string;
    delta?: number;
    rating?: number;
    match_id?: number;
  }
</script>

<script lang="ts">
  import { Scale } from "@lucide/svelte";
  import { oneLine } from "#lib/format.ts";
  import { ratingChange } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { RULES, recordOf } from "#lib/rules.ts";
  import type { GameRow, Preview, Records } from "#lib/types.ts";
  import FormDialog, { type Field, type Values } from "#lib/ui/FormDialog.svelte";
  import { rulesName } from "#lib/words.ts";

  /** A player's rating put right, with a reason and maybe the game it is
   * about (one of their `games`, or `game`): `playerActions().rating`
   * sends it. */
  let { u, games, game, preview, onSubmit, onClose }: {
    u: { username: string; records?: Records };
    games: GameRow[];
    game?: { id: number; rules: RulesId } | undefined;
    preview: (body: RatingBody) => Promise<Preview | null>;
    onSubmit: (body: RatingBody) => Promise<void>;
    onClose: () => void;
  } = $props();

  const { t, tf, fmtNum, fmtDate } = locale;
  const rulesOf = (all: Values): RulesId => (all.rules === "official" ? "official" : "brazilian");
  const current = (all: Values) => recordOf(u, rulesOf(all)).rating;
  const check = (all: Values) => ratingChange(current(all), all.mode === "rating" ? "rating" : "delta", String(all.value ?? ""));
  function body(v: Values): RatingBody {
    const c = check(v);
    return {
      rules: rulesOf(v),
      reason: oneLine(v.reason),
      ...(v.mode === "delta" ? { delta: "delta" in c ? c.delta : 0 } : { rating: Number(v.value) }),
      ...(v.match ? { match_id: Number(v.match) } : {}),
    };
  }

  // The game asked about first, when it isn't one of the list.
  const matches = $derived<[string, string][]>([
    ["", t("None")],
    ...(game && !games.some((g) => g.match_id === game.id) ? [[String(game.id), "#" + game.id] as [string, string]] : []),
    ...games.map((g) => [String(g.match_id), "#" + g.match_id + " · " + tf("against {name}", { name: g.opponent }) + " · " + fmtDate(g.at)] as [string, string]),
  ]);

  const fields: Field[] = $derived([
    { name: "rules", label: t("Rules"), type: "choices", value: game?.rules || "brazilian", options: RULES.map((r) => [r, rulesName(r)]) },
    { name: "mode", label: t("Change"), type: "choices", value: "delta", options: [["delta", t("Add or take points")], ["rating", t("Put a rating")]] },
    {
      name: "value",
      label: t("Points (negative to take) or the rating"),
      type: "number",
      required: true,
      step: 1,
      placeholder: "-40",
      validate: (_, all) => {
        const c = check(all);
        if ("delta" in c) return null;
        return c.error === "zero" ? t("That is their rating already.") : c.error === "range" ? t("Ratings stay between 100 and 4000.") : t("A whole number.");
      },
    },
    { type: "node", name: "rating-now", node: ratingNow },
    { name: "match", label: t("The game it is about"), optional: true, type: "select", value: game ? String(game.id) : "", options: matches },
    { name: "reason", label: t("Reason (shown to the player)"), type: "textarea", rows: 2, required: true, max: 300, placeholder: t("Rating farmed with a second account") },
  ]);
</script>

<!-- The rating now, and what it becomes. -->
{#snippet ratingNow(all: Values)}
  {@const now = current(all)}
  {@const c = check(all)}
  <div class="preview-box">
    <span class="faint">{rulesName(rulesOf(all))}</span>
    {"delta" in c
      ? tf("{from} → {to} ({delta})", { from: fmtNum(now), to: fmtNum(c.after), delta: (c.delta > 0 ? "+" : "") + fmtNum(c.delta) })
      : tf("Now {n}", { n: fmtNum(now) })}
  </div>
{/snippet}

<FormDialog
  title={tf("Adjust the rating of {name}", { name: u.username })}
  icon={Scale}
  tone="warning"
  wide
  text={t("For a rating farmed or lost unfairly. The peak follows; their rating chart shows the change; they are told why, with the game to watch.")}
  {fields}
  preview={(v) => preview(body(v))}
  submit={t("Adjust the rating")}
  submitKind="danger"
  onSubmit={(v) => onSubmit(body(v))}
  {onClose}
/>
