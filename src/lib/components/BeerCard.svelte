<script lang="ts">
  import Icon from './Icon.svelte';
  import BreweryMark from './BreweryMark.svelte';
  import BeerGlass from './BeerGlass.svelte';
  import Rating from './Rating.svelte';
  import { flavors } from '../data/beers.ts';
  import { beerPalette } from '../data/palette.ts';
  import type { Beer } from '../types';
  import type { HopnoteState } from '../store/tastings.svelte.ts';

  let {
    beer,
    store,
    onOpen,
    onLog,
    distance = null,
  }: {
    beer: Beer;
    store: HopnoteState;
    onOpen: (beer: Beer) => void;
    onLog: (beer: Beer) => void;
    distance?: number | null;
  } = $props();

  let saved = $derived(store.favorites.includes(beer.id));
  let tags = $derived(
    beer.flavors.map((flavor) => ({
      id: flavor,
      accent: flavors.find((item) => item.id === flavor)?.accent || '#e0a23c',
    })),
  );
</script>

<article
  class="card group relative overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:border-base-content/20 hover:shadow-xl"
>
  <button
    class="btn btn-circle btn-sm absolute right-3 top-3 z-20 {saved
      ? 'border border-primary/40 bg-primary/20 text-primary'
      : 'border border-base-content/20 bg-base-300/60 text-base-content/70 hover:border-primary/40 hover:text-primary'}"
    class:saved-heart={saved}
    aria-label={saved ? `Unsave ${beer.name}` : `Save ${beer.name}`}
    onclick={() => store.toggleFavorite(beer.id)}><Icon name="heart" size={15} /></button
  >
  <div class="pour-visual relative h-36 overflow-hidden" style={`--accent:${beerPalette(beer).glow}`}>
    <span
      class="absolute left-3 top-3 z-10 rounded-md border border-base-content/15 bg-base-100/70 px-2 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.08em] text-accent shadow-sm"
      >{beer.type}</span
    >
    {#if beer.brewery}
      <span class="absolute bottom-3 left-3 z-10 block"
        ><BreweryMark brewery={beer.brewery} logo={beer.logo} size={38} /></span
      >
    {/if}
    <BeerGlass {beer} size="mini" animated={false} />
  </div>
  <div class="p-4">
    <div class="flex items-start justify-between gap-2.5">
      <div>
        {#if beer.brewery || distance !== null}
          <p class="mb-1 font-mono text-[9px] font-medium uppercase tracking-[0.07em] text-accent">
            {beer.brewery || 'Local pour'}{beer.city ? ` · ${beer.city}` : ''}{distance !== null
              ? ` · ${distance} km away`
              : ''}
          </p>
        {/if}
        <p class="m-0 font-mono text-[9px] uppercase tracking-[0.09em] text-base-content/50">
          {beer.style} · {beer.reviews}
          {beer.reviews === 1 ? 'note' : 'notes'}
        </p>
        <h3 class="mt-1 font-display text-lg font-semibold tracking-tight">
          <button class="card-link" onclick={() => onOpen(beer)}>{beer.name}</button>
        </h3>
      </div>
      <Rating score={beer.score} variant="compact" />
    </div>
    {#if beer.description}
      <p class="mb-3 mt-3 line-clamp-2 min-h-[2.5em] text-[11px] leading-relaxed text-base-content/60">
        {beer.description}
      </p>
    {/if}
    <div class="flex flex-wrap gap-1.5">
      {#each tags as tag}
        <span
          class="inline-flex items-center gap-1 rounded-md bg-base-content/5 px-2 py-1 font-mono text-[10px] font-medium tracking-wide text-base-content/60"
        >
          <i class="size-1 rounded-full bg-[var(--tag-dot)]" style={`--tag-dot:${tag.accent}`}></i>{tag.id}
        </span>
      {/each}
    </div>
  </div>
  <button
    class="btn btn-sm btn-ghost relative z-20 w-full rounded-none border-t border-base-content/10 bg-primary/5 text-accent hover:bg-primary/15"
    type="button"
    onclick={() => onLog(beer)}
  >
    <Icon name="plus" size={13} /> Log this pour
  </button>
</article>

<style>
  .pour-visual {
    background:
      radial-gradient(circle at 50% 118%, var(--accent, var(--color-primary)), transparent 68%),
      radial-gradient(circle at 16% 8%, rgba(255, 255, 255, 0.07), transparent 42%),
      linear-gradient(155deg, var(--color-base-300), var(--color-base-100));
  }
  .pour-visual::before {
    content: '';
    position: absolute;
    width: 220px;
    height: 180px;
    left: 50%;
    bottom: -104px;
    transform: translateX(-50%);
    border-radius: 50%;
    background: var(--accent, var(--color-primary));
    opacity: 0.42;
    filter: blur(6px);
  }
  .pour-visual::after {
    content: '';
    position: absolute;
    width: 158px;
    height: 100px;
    left: 50%;
    bottom: -62px;
    transform: translateX(-50%);
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.16);
    box-shadow: 0 0 34px 8px var(--accent, var(--color-primary));
    opacity: 0.55;
  }
  .pour-visual :global(.beer-glass) {
    position: absolute;
    left: 50%;
    bottom: 0;
    transform: translateX(-50%);
    transition: transform 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
  .group:hover .pour-visual :global(.beer-glass) {
    transform: translateX(-50%) translateY(-4px) scale(1.06);
  }
  .saved-heart :global(svg) {
    fill: currentColor;
  }
  .card-link {
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  /* Stretched hit area: the whole card opens the beer, while the save and log
     buttons stay above it on their own layers. */
  .card-link::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 10;
    border-radius: inherit;
  }
  .card-link:focus-visible {
    outline: none;
  }
  .card-link:focus-visible::after {
    outline: 2px solid var(--color-primary);
    outline-offset: -2px;
    border-radius: inherit;
  }
</style>
