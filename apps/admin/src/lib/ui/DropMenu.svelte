<script lang="ts" module>
  import type { LucideIcon } from "@lucide/svelte";

  export interface MenuItem {
    label: string;
    icon?: LucideIcon;
    danger?: boolean;
    onSelect: () => void;
  }
  /** An item, "-" for a line, { group } to start a group under a heading;
   * false, null and undefined are left out. */
  export type MenuEntry = MenuItem | "-" | { group: string } | null | false | undefined;

  type Part = { kind: "sep" } | { kind: "group"; heading: string | null; items: MenuItem[] };

  /** The entries as groups (the first one maybe without a heading) and lines. */
  function parts(entries: MenuEntry[]): Part[] {
    const out: Part[] = [];
    let group: Extract<Part, { kind: "group" }> | null = null;
    for (const e of entries) {
      if (!e) continue;
      if (e === "-") {
        out.push({ kind: "sep" });
        group = null;
      } else if ("group" in e) {
        group = { kind: "group", heading: e.group, items: [] };
        out.push(group);
      } else {
        if (!group) {
          group = { kind: "group", heading: null, items: [] };
          out.push(group);
        }
        group.items.push(e);
      }
    }
    return out;
  }
</script>

<script lang="ts">
  import { DropdownMenu } from "bits-ui";
  import type { Snippet } from "svelte";

  let { items, trigger }: {
    items: MenuEntry[];
    /** The button that opens the menu: spread `props` on it. */
    trigger: Snippet<[Record<string, unknown>]>;
  } = $props();
</script>

<DropdownMenu.Root>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}{@render trigger(props)}{/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="menu" align="end" sideOffset={6} collisionPadding={8}>
      {#each parts(items) as part, k (k)}
        {#if part.kind === "sep"}
          <DropdownMenu.Separator class="menu-sep" />
        {:else}
          <DropdownMenu.Group>
            {#if part.heading}<DropdownMenu.GroupHeading class="menu-label">{part.heading}</DropdownMenu.GroupHeading>{/if}
            {#each part.items as it, j (j)}
              <DropdownMenu.Item class={["menu-item", it.danger && "danger"]} onSelect={it.onSelect}>
                {#if it.icon}<it.icon class="icon" aria-hidden="true" />{/if}
                {it.label}
              </DropdownMenu.Item>
            {/each}
          </DropdownMenu.Group>
        {/if}
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
