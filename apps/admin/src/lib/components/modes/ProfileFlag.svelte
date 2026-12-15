<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import Flag from "#lib/ui/Flag.svelte";
  import "#lib/styles/modes.css";

  /** The flag of the country a player chose in their profile (never one
   * worked out from an address), named as such for a pointer and a reader. */
  let { code }: { code?: string | null | undefined } = $props();
  const { tf, countryName } = locale;
  const label = $derived(code ? tf("Profile country: {country}", { country: countryName(code) }) : "");
</script>

{#if code}
  <span class="adm-flag" title={label}>
    <Flag {code} />
    <span class="sr-only">{label}</span>
  </span>
{/if}
