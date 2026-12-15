<script lang="ts">
  let { lg = false }: { lg?: boolean } = $props();
</script>

<span class={["spinner", lg && "lg"]} aria-hidden="true"></span>
