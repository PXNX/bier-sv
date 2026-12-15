<script lang="ts">
  import { page } from '$app/state';
  import BeerCard from '#lib/components/BeerCard.svelte';
  import BreweryMark from '#lib/components/BreweryMark.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Rating from '#lib/components/Rating.svelte';
  import { breweryBySlug } from '#lib/data/breweries.ts';
  import { relativeDay, typeAccent } from '#lib/data/beers.ts';
  import { prefillFromBeer } from '#lib/data/prefill.ts';
  import { state as store } from '#lib/store/tastings.svelte.ts';
  import { openFormWith, ui } from '#lib/store/ui.svelte.ts';

  let slug = $derived(page.params.slug ?? '');
  let brewery = $derived(breweryBySlug(slug));
  let myPours = $derived(
    brewery
      ? store.tastings
          .filter((tasting) => tasting.brewery.trim().toLowerCase() === brewery.name.trim().toLowerCase())
          .sort((a, b) => b.createdAt - a.createdAt)
      : [],
  );
  let myAverage = $derived(
    myPours.length ? myPours.reduce((sum, tasting) => sum + Number(tasting.score), 0) / myPours.length : 0,
  );
  let mapUrl = $derived(
    brewery?.coords
      ? `https://www.openstreetmap.org/?mlat=${brewery.coords[0]}&mlon=${brewery.coords[1]}#map=13/${brewery.coords[0]}/${brewery.coords[1]}`
      : '',
  );

  function log(beer: Parameters<typeof prefillFromBeer>[0]): void {
    if ('id' in beer) store.unwish(beer.id);
    openFormWith(prefillFromBeer(beer));
  }
</script>

<svelte:head>
  <title>{brewery ? brewery.name : 'Brewery'} — Hopnote</title>
  <meta
    name="description"
    content={brewery
      ? `Beers and your pours from ${brewery.name}${brewery.city ? ` in ${brewery.city}` : ''}.`
      : 'Brewery'}
  />
</svelte:head>

{#if brewery}
  <a class="btn btn-ghost btn-sm mb-5" href="/discover">
    <Icon name="arrow" size={15} /> Back to Discover
  </a>

  <header
    class="card mb-6 overflow-hidden border border-base-content/10 bg-base-200"
    style={`--accent:${typeAccent(brewery.beers[0]?.type ?? 'Lager')}`}
  >
    <div
      class="relative overflow-hidden border-b border-base-content/10 bg-[radial-gradient(circle_at_18%_-30%,var(--accent),transparent_62%)] px-5 py-7 sm:px-7"
    >
      <div class="flex flex-wrap items-center gap-4">
        <span
          class="grid size-16 flex-none place-items-center rounded-2xl border border-base-content/10 bg-base-100/70 p-2 backdrop-blur"
        >
          <BreweryMark brewery={brewery.name} logo={brewery.beers[0]?.logo} size={48} />
        </span>
        <div class="min-w-0">
          <p class="m-0 font-mono text-[9px] uppercase tracking-[0.16em] text-base-content/55">
            Brewery in the atlas
          </p>
          <h1 class="m-0 mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {brewery.name}
          </h1>
          {#if brewery.city}
            <p class="m-0 mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-accent">
              {brewery.city}
            </p>
          {/if}
        </div>
      </div>
    </div>
    <div class="grid gap-px bg-base-content/10 sm:grid-cols-3">
      <div class="bg-base-200 px-5 py-4">
        <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">In the atlas</div>
        <div class="mt-0.5 font-display text-2xl font-semibold">{brewery.beers.length}</div>
      </div>
      <div class="bg-base-200 px-5 py-4">
        <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Your pours</div>
        <div class="mt-0.5 font-display text-2xl font-semibold">{myPours.length}</div>
      </div>
      <div class="bg-base-200 px-5 py-4">
        <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Your average</div>
        <div class="mt-0.5 font-display text-2xl font-semibold">
          {myPours.length ? myAverage.toFixed(1) : '–'}<span class="text-sm font-normal text-base-content/50"
            >{myPours.length ? ' / 5' : ''}</span
          >
        </div>
      </div>
    </div>
  </header>

  <div class="mb-3.5 flex flex-wrap items-baseline justify-between gap-3">
    <h2 class="m-0 font-display text-xl font-semibold">Beers from this house</h2>
    {#if mapUrl}
      <a class="btn btn-ghost btn-xs" href={mapUrl} target="_blank" rel="noopener noreferrer">
        <Icon name="location" size={13} /> Find it on the map
      </a>
    {/if}
  </div>
  <div class="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
    {#each brewery.beers as beer (beer.id)}
      <BeerCard {beer} {store} onOpen={(item) => (ui.selectedBeer = item)} onLog={log} />
    {/each}
  </div>

  {#if myPours.length}
    <h2 class="mb-3 mt-8 font-display text-xl font-semibold">Your pours here</h2>
    <div class="card border border-base-content/10 bg-base-200">
      <div class="card-body gap-0 p-4">
        {#each myPours as tasting (tasting.id)}
          <button
            class="flex w-full items-center gap-3 border-b border-base-content/5 px-1 py-2.5 text-left last:border-0 hover:bg-base-content/5"
            onclick={() => (ui.selectedBeer = tasting)}
          >
            <span class="size-2.5 flex-none rounded-full" style={`background:${typeAccent(tasting.type)}`}
            ></span>
            <span class="min-w-0 flex-1">
              <strong class="block truncate text-sm font-semibold">{tasting.name}</strong>
              <small class="block truncate text-[10px] text-base-content/50"
                >{tasting.type} · {relativeDay(tasting.createdAt)}</small
              >
            </span>
            <Rating score={tasting.score} variant="compact" />
          </button>
        {/each}
      </div>
    </div>
  {/if}
{:else}
  <div class="card border border-base-content/10 bg-base-200">
    <div class="card-body items-center px-6 py-16 text-center">
      <div class="mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Icon name="location" size={24} />
      </div>
      <h1 class="m-0 mb-2 font-display text-xl">Brewery not found</h1>
      <p class="m-0 mb-5 max-w-[320px] text-xs leading-relaxed text-base-content/60">
        This house is not in the atlas. Browse the board to find one that is.
      </p>
      <a class="btn btn-primary" href="/discover"><Icon name="discover" size={15} /> Browse beers</a>
    </div>
  </div>
{/if}
