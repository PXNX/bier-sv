<script lang="ts">
  import BeerGlass from './BeerGlass.svelte';
  import Rating from './Rating.svelte';
  import { formatAbv, formatPrice } from '../data/details.ts';
  import { relativeDay, typeAccent } from '../data/beers.ts';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Tasting } from '../types';

  let { store }: { store: HopnoteState } = $props();

  // One row per beer: a second pour of the same beer is not a new contender.
  let contenders = $derived.by(() => {
    const seen = new Map<string, Tasting>();
    for (const tasting of store.tastings) {
      const key = tasting.name.trim().toLowerCase();
      if (!seen.has(key)) seen.set(key, tasting);
    }
    return [...seen.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  });

  let leftId = $state('');
  let rightId = $state('');

  let left = $derived(contenders.find((tasting) => tasting.id === leftId) ?? contenders[0]);
  let right = $derived(
    contenders.find((tasting) => tasting.id === rightId && tasting.id !== left?.id) ??
      contenders.find((tasting) => tasting.id !== left?.id),
  );
  let pair = $derived(contenders.length >= 2 && left && right ? ([left, right] as [Tasting, Tasting]) : null);

  function pick(id: string, side: 'left' | 'right'): void {
    if (side === 'left') {
      leftId = id;
      if (rightId === id) rightId = competitors(rightId);
    } else {
      rightId = id;
      if (leftId === id) leftId = competitors(leftId);
    }
  }

  function competitors(against: string): string {
    return contenders.find((tasting) => tasting.id !== against)?.id ?? '';
  }

  function details(tasting: Tasting): string {
    return [
      tasting.brewery,
      'abv' in tasting ? formatAbv(tasting.abv) : '',
      formatPrice(tasting.price) ? `${formatPrice(tasting.price)} in a shop` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }
</script>

<div class="card mt-4 border border-base-content/10 bg-base-200">
  <div class="card-body gap-0 px-[22px] py-5">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="m-0 font-display text-lg font-semibold">Side by side</h2>
      <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
        >Two pours, one eye</span
      >
    </div>

    {#if pair}
      <div class="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label class="block">
          <span class="mb-1 block font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/50"
            >Left</span
          >
          <select
            class="select select-sm w-full"
            value={pair[0].id}
            onchange={(event) => pick(event.currentTarget.value, 'left')}
          >
            {#each contenders as contender (contender.id)}
              <option value={contender.id}>{contender.name}</option>
            {/each}
          </select>
        </label>
        <label class="block">
          <span class="mb-1 block font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/50"
            >Right</span
          >
          <select
            class="select select-sm w-full"
            value={pair[1].id}
            onchange={(event) => pick(event.currentTarget.value, 'right')}
          >
            {#each contenders as contender (contender.id)}
              <option value={contender.id}>{contender.name}</option>
            {/each}
          </select>
        </label>
      </div>

      <div class="relative grid grid-cols-1 gap-3 sm:grid-cols-2">
        <span
          class="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-base-content/15 bg-base-100 font-mono text-[10px] uppercase text-base-content/60 sm:grid"
          >vs</span
        >
        {#each pair as tasting (tasting.id)}
          <div
            class="rounded-xl border border-base-content/10 bg-base-content/[0.02] p-4"
            style={`--accent:${typeAccent(tasting.type)}`}
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="rounded-md border border-base-content/15 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-accent"
                >{tasting.type}</span
              >
              <Rating score={tasting.score} variant="compact" />
            </div>
            <div class="mx-auto my-3 h-28 w-24">
              <BeerGlass
                beer={{ ...tasting, accent: typeAccent(tasting.type) }}
                size="drawer"
                animated={false}
              />
            </div>
            <strong class="block font-display text-[15px] leading-tight">{tasting.name}</strong>
            <small class="mt-0.5 block text-[10px] text-base-content/55">{details(tasting)}</small>
            <div class="mt-2 flex flex-wrap gap-1">
              {#each tasting.flavors.slice(0, 6) as flavor}
                <span
                  class="rounded bg-base-content/5 px-1.5 py-0.5 font-mono text-[9px] text-base-content/60"
                  >{flavor}</span
                >
              {/each}
            </div>
            {#if tasting.notes}
              <p class="mb-0 mt-2 line-clamp-3 text-[11px] leading-relaxed text-base-content/55">
                {tasting.notes}
              </p>
            {/if}
            <small class="mt-2 block font-mono text-[9px] uppercase tracking-[0.1em] text-base-content/40"
              >Poured {relativeDay(tasting.createdAt).toLowerCase()}</small
            >
          </div>
        {/each}
      </div>
      <p class="mb-0 mt-3 text-[11px] text-base-content/55">
        {Math.abs(pair[0].score - pair[1].score) < 0.05
          ? 'Dead even on the glass scale.'
          : `${pair[0].score > pair[1].score ? pair[0].name : pair[1].name} leads by ${Math.abs(pair[0].score - pair[1].score).toFixed(1)} ${Math.abs(pair[0].score - pair[1].score) === 1 ? 'glass' : 'glasses'}.`}
      </p>
    {:else}
      <p
        class="mb-0 mt-[18px] border-l-2 border-primary bg-primary/5 px-4 py-3.5 text-[11px] leading-[1.7] text-base-content/60"
      >
        Log two different beers and you can line them up here.
      </p>
    {/if}
  </div>
</div>
