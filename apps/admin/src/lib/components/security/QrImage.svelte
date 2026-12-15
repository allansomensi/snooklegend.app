<script lang="ts">
  import { qrCode, qrPath } from "#lib/qr.ts";

  /** The QR code of an `otpauth://` address. */
  let { text, label }: { text: string; label: string } = $props();
  const drawn = $derived.by(() => {
    const q = qrCode(text);
    return { path: qrPath(q, 4), view: q.size + 8 };
  });
</script>

<svg class="qr" viewBox="0 0 {drawn.view} {drawn.view}" role="img" aria-label={label} shape-rendering="crispEdges">
  <rect width={drawn.view} height={drawn.view} fill="#fff" />
  <path d={drawn.path} fill="#000" />
</svg>
