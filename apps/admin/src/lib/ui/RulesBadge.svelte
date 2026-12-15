<script lang="ts">
  import type { RulesId } from "#lib/types.ts";
  import { rulesName, rulesShort } from "#lib/words.ts";
  import RulesMark from "./RulesMark.svelte";

  let { rules, long = false }: { rules: RulesId; long?: boolean } = $props();
  const k: RulesId = $derived(rules === "official" ? "official" : "brazilian");
</script>

<span class={["badge rules", k]} title={rulesName(k)}><RulesMark rules={k} />{long ? rulesName(k) : rulesShort(k)}</span>
