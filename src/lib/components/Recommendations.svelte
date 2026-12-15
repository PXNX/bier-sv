<script lang="ts">
  import Icon from './Icon.svelte';
  import BeerGlass from './BeerGlass.svelte';
  import Rating from './Rating.svelte';
  import { recommendBeers, seasonalPicks, seasonLabel } from '../data/recommend.ts';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Beer, Tasting } from '../types';

  let { store, onOpenBeer }: { store: HopnoteState; onOpenBeer: (beer: Beer | Tasting) => void } = $props();

  let season = $derived(seasonLabel());
  let palate = $derived(recommendBeers(store.catalog, store.tastings, 3));
  let inSeason = $derived(seasonalPicks(store.catalog, store.tastings, new Date(), 3));
</script>

<div class="mt-4 grid gap-4 xl:grid-cols-2">
  {#each [{ title: 'From your palate', picks: palate, empty: 'Log a few pours and this shelf fills with beers that echo your palate.' }, { title: `${season} shelf`, picks: inSeason, empty: 'No season-appropriate beers left to suggest — try the board.' }] as shelf}
    <section class="card border border-base-content/10 bg-base-200">
      <div class="card-body gap-2 p-5">
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="m-0 font-display text-lg font-semibold">{shelf.title}</h2>
          <a
            class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/45 hover:text-primary"
            href="/discover">The board →</a
          >
        </div>
        {#if shelf.picks.length}
          {#each shelf.picks as pick (pick.beer.id)}
            <button
              class="flex w-full items-center gap-3 rounded-lg border border-transparent border-b-base-content/5 px-1 py-1.5 text-left hover:bg-base-content/5"
              onclick={() => onOpenBeer(pick.beer)}
            >
              <span class="h-11 w-8 flex-none [&_svg]:h-full [&_svg]:w-full"
                ><BeerGlass beer={pick.beer} size="mini" animated={false} /></span
              >
              <span class="min-w-0 flex-1">
                <strong class="block truncate text-xs font-semibold">{pick.beer.name}</strong>
                <small class="block truncate text-[10px] text-base-content/50">{pick.reason}</small>
              </span>
              <span class="flex flex-none items-center gap-2">
                <Rating score={pick.beer.score} variant="compact" />
                <Icon name="arrow" size={13} />
              </span>
            </button>
          {/each}
        {:else}
          <p class="m-0 text-[11px] leading-relaxed text-base-content/50">{shelf.empty}</p>
        {/if}
      </div>
    </section>
  {/each}
</div>
