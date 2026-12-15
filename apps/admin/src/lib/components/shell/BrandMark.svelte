<script lang="ts">
  let { class: cls = "brand-mark" }: { class?: string } = $props();
</script>

<svg viewBox="0 0 32 32" class={cls} aria-hidden="true">
  <circle cx={16} cy={16} r={15} fill="#141414" />
  <circle cx={16} cy={16} r={7.5} fill="#f8f3e6" />
  <text x={16} y={20} font-size={10.5} font-weight={800} text-anchor="middle" fill="#141414" font-family="Arial, sans-serif">8</text>
</svg>
