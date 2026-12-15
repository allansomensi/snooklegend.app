<script lang="ts">
  import { dialogs } from "#lib/dialogs.svelte.ts";
</script>

{#each dialogs.stack as d (d.id)}
  <d.component {...d.props} />
{/each}
