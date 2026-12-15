<script lang="ts">
  import Icon from './Icon.svelte';
  import BreweryMark from './BreweryMark.svelte';
  import BeerGlass from './BeerGlass.svelte';
  import RadarChart from './charts/RadarChart.svelte';
  import Rating from './Rating.svelte';
  import { flavors, profileFromFlavors, typeAccent } from '../data/beers.ts';
  import { brewerySlug } from '../data/breweries.ts';
  import { formatAbv, formatPrice } from '../data/details.ts';
  import { beerPalette } from '../data/palette.ts';
  import { shareTasting } from '../data/shareCard.ts';
  import { notify } from '../store/ui.svelte.ts';
  import type { Beer, Tasting } from '../types';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import { onMount } from 'svelte';

  let {
    beer,
    store,
    onClose,
    onLog,
  }: {
    beer: Beer | Tasting;
    store: HopnoteState;
    onClose: () => void;
    onLog: (beer: Beer | Tasting) => void;
  } = $props();

  let details = $derived(
    [
      'price' in beer && formatPrice(beer.price) ? `${formatPrice(beer.price)} in a shop` : '',
      'abv' in beer ? formatAbv(beer.abv) : '',
    ]
      .filter(Boolean)
      .join(' · '),
  );

  let dialogEl = $state<HTMLDialogElement | null>(null);
  let sharing = $state(false);

  async function share(): Promise<void> {
    if (sharing) return;
    sharing = true;
    try {
      const outcome = await shareTasting(beer);
      if (outcome === 'downloaded') notify('Share card saved as a PNG');
      else if (outcome === 'failed') notify('Could not make the share card');
    } catch {
      notify('Could not make the share card');
    } finally {
      sharing = false;
    }
  }

  onMount(() => {
    dialogEl?.showModal();
  });

  function onBackdrop(event: MouseEvent): void {
    if (event.target === dialogEl) dialogEl?.close();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="slide-over m-0 ml-auto h-dvh max-h-dvh w-full max-w-[460px] overflow-y-auto overscroll-contain border-l border-base-content/15 bg-base-200 p-6 text-base-content shadow-[-20px_0_60px_rgba(0,0,0,0.35)] sm:p-[30px]"
  aria-label={`${beer.name} details`}
  onclick={onBackdrop}
  onclose={onClose}
>
  <button
    class="btn btn-ghost btn-circle absolute right-[22px] top-[22px] z-10"
    aria-label="Close details"
    onclick={() => dialogEl?.close()}
  >
    <Icon name="close" size={18} />
  </button>

  <div
    class="relative h-[168px] overflow-hidden rounded-[14px] bg-base-300 bg-[radial-gradient(circle_at_50%_120%,var(--accent),transparent_72%)] before:absolute before:bottom-[-124px] before:left-1/2 before:h-[210px] before:w-[280px] before:-translate-x-1/2 before:rounded-full before:bg-[var(--accent)] before:opacity-40 [&>svg]:absolute [&>svg]:bottom-0 [&>svg]:left-1/2 [&>svg]:-translate-x-1/2"
    style={`--accent:${beerPalette(beer).glow}`}
  >
    <span
      class="absolute left-[13px] top-3 z-[2] rounded-md border border-base-content/15 bg-base-100/60 px-2.5 py-1 font-mono text-[9px] font-medium uppercase tracking-[0.8px] text-accent shadow-[0_4px_12px_rgba(0,0,0,0.2)] backdrop-blur-[5px]"
      >{beer.type}</span
    >
    <BeerGlass beer={{ ...beer, accent: beer.accent || typeAccent(beer.type) }} size="drawer" />
  </div>

  <h2 class="mb-1 mt-[22px] font-display text-[30px] font-semibold tracking-[-1.2px]">{beer.name}</h2>
  {#if beer.brewery}
    <div class="mb-1 flex items-center gap-[11px]">
      <BreweryMark brewery={beer.brewery} logo={beer.logo} size={44} />
      <a
        class="font-mono text-[10px] font-medium uppercase tracking-[0.8px] text-accent hover:underline"
        href={`/brewery/${brewerySlug(beer.brewery)}`}
        onclick={() => dialogEl?.close()}
      >
        {beer.brewery}{beer.city ? ` · ${beer.city}` : ''}
      </a>
    </div>
  {/if}
  <p class="m-0 text-xs text-base-content/60">
    {beer.style} · {beer.reviews ?? 1}
    {(beer.reviews ?? 1) === 1 ? 'flavour note' : 'flavour notes'}
  </p>
  {#if details}<p class="mb-0 mt-2 font-mono text-[10px] tracking-[0.3px] text-accent">{details}</p>{/if}

  <div class="my-[22px] grid gap-3 rounded-xl border border-base-content/10 p-[15px_18px]">
    <Rating score={beer.score} variant="hero" showLabel />
    <p class="m-0 text-[11px] leading-[1.5] text-base-content/55">
      Taste-led score<br />from the community and your journal
    </p>
  </div>

  {#if beer.description}
    <p class="text-[13px] leading-[1.75] text-base-content/60">{beer.description}</p>
  {/if}

  <div class="mb-4 mt-[34px] flex items-center justify-between gap-4">
    <h2 class="m-0 font-display text-[19px] font-semibold tracking-[-0.5px]">Flavour profile</h2>
    <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
      >{beer.flavors.length} notes</span
    >
  </div>
  <div class="flex items-center gap-2 max-[560px]:flex-col [&>svg]:shrink-0">
    <RadarChart values={profileFromFlavors(beer.flavors)} size={168} />
    <div class="flex flex-col items-start gap-[7px]">
      {#each beer.flavors as flavor}
        <span
          class="inline-flex items-center gap-[5px] rounded-md bg-base-content/5 px-[9px] py-1 font-mono text-[10px] font-medium tracking-[0.2px] text-base-content/60"
          ><i
            class="size-[5px] rounded-full bg-[var(--tag-dot)]"
            style={`--tag-dot:${flavors.find((f) => f.id === flavor)?.accent || '#e0a23c'}`}
          ></i>{flavor}</span
        >
      {/each}
    </div>
  </div>

  <div class="mt-[26px] flex gap-[9px]">
    <button class="btn btn-outline flex-1 text-xs" onclick={() => store.toggleFavorite(beer.id)}>
      <Icon name="heart" size={15} />
      {store.favorites.includes(beer.id) ? 'Saved' : 'Save beer'}
    </button>
    <button
      class="btn btn-outline btn-square {store.wishlist.includes(beer.id) ? 'bookmarked text-accent' : ''}"
      aria-label={store.wishlist.includes(beer.id) ? 'Remove from want to try' : 'Want to try'}
      title={store.wishlist.includes(beer.id) ? 'Remove from want to try' : 'Want to try'}
      onclick={() => store.toggleWish(beer.id)}
    >
      <Icon name="saved" size={15} />
    </button>
    <button
      class="btn btn-outline btn-square"
      aria-label="Share as a card"
      title="Share as a card"
      disabled={sharing}
      onclick={share}
    >
      <Icon name="share" size={15} />
    </button>
    <button class="btn btn-primary flex-1 text-xs" onclick={() => onLog(beer)}
      ><Icon name="plus" size={15} /> Log this beer</button
    >
  </div>
</dialog>

<style>
  .bookmarked :global(svg) {
    fill: currentColor;
  }
  dialog::backdrop {
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(3px);
    overscroll-behavior: contain;
  }
  .slide-over {
    animation: drawer-slide 0.26s ease both;
  }
  @keyframes drawer-slide {
    from {
      transform: translateX(100%);
    }
    to {
      transform: translateX(0);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .slide-over {
      animation-duration: 0.01ms;
      animation-iteration-count: 1;
    }
  }
</style>
