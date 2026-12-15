<script lang="ts" generics="T extends unknown[]">
  import type { CreateQueryResult } from "@tanstack/svelte-query";
  import type { Snippet } from "svelte";
  import { ApiError } from "#lib/api.ts";
  import ErrorPage from "./ErrorPage.svelte";
  import PageLoading from "./PageLoading.svelte";

  /** A page's data: a skeleton while it first loads, the error with "Try
   * again" if it can't, else the page. `children` gets the queries' data
   * in their order: {#snippet children([report, stats])}…{/snippet}.
   * Refreshes keep the page on screen. */
  let { queries, children }: {
    queries: { [K in keyof T]: CreateQueryResult<T[K]> };
    children: Snippet<[T]>;
  } = $props();

  const list = $derived(queries as unknown as CreateQueryResult<unknown>[]);
  const failed = $derived(list.find((q) => q.isError && q.data === undefined));
  const ready = $derived(list.every((q) => q.data !== undefined));
</script>

{#if failed}
  <!-- A session that ended goes to the sign-in page by itself. -->
  {#if failed.error instanceof ApiError && failed.error.status === 401}
    <PageLoading />
  {:else}
    <ErrorPage error={failed.error} onRetry={() => list.forEach((q) => void q.refetch())} />
  {/if}
{:else if !ready}
  <PageLoading />
{:else}
  {@render children(list.map((q) => q.data) as T)}
{/if}
