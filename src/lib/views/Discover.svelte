<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import BeerCard from '../components/BeerCard.svelte';
  import { beerTypes, distanceKm, flavors } from '../data/beers.ts';
  import { surpriseBeer } from '../data/surprise.ts';
  import { notify } from '../store/ui.svelte.ts';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Beer, GeoPoint, Tasting, ViewId } from '../types';

  let {
    store,
    onOpenBeer,
    search = $bindable(''),
    onNew,
    onLog,
  }: {
    store: HopnoteState;
    onOpenBeer: (beer: Beer | Tasting) => void;
    search: string;
    onNew: () => void;
    onLog: (beer: Beer) => void;
  } = $props();

  let activeType = $state('All types');
  let activeFlavors = $state<string[]>([]);
  let sort = $state('Top rated');
  let savedOnly = $state(false);
  let visibleCount = $state(24);
  let userCoords = $state<GeoPoint | null>(null);
  let radius = $state(100);
  let locating = $state(false);
  let locationError = $state('');

  // The searchable text per beer is lowercased once per catalogue, not per keystroke.
  let indexed = $derived(
    store.catalog.map((beer) => ({
      beer,
      haystack:
        `${beer.name} ${beer.brewery || ''} ${beer.city || ''} ${beer.type} ${beer.style} ${beer.flavors.join(' ')}`.toLowerCase(),
    })),
  );
  let favoriteIds = $derived(new Set(store.favorites));
  const byName = new Intl.Collator('de');

  let results = $derived.by(() => {
    type Result = Beer & { distance?: number };
    const query = search.trim().toLowerCase();
    const matches: Result[] = [];
    for (const { beer, haystack } of indexed) {
      if (query && !haystack.includes(query)) continue;
      if (activeType !== 'All types' && beer.type !== activeType) continue;
      if (activeFlavors.length && !activeFlavors.every((flavor) => beer.flavors.includes(flavor))) continue;
      if (savedOnly && !favoriteIds.has(beer.id)) continue;
      if (userCoords && beer.coords) {
        const distance = Math.round(distanceKm(userCoords, { lat: beer.coords[0], lon: beer.coords[1] }));
        if (distance > radius) continue;
        matches.push({ ...beer, distance });
      } else if (!userCoords) {
        matches.push(beer);
      }
    }
    return matches.sort((a, b) =>
      sort === 'Nearest'
        ? (a.distance ?? 99999) - (b.distance ?? 99999)
        : sort === 'Top rated'
          ? b.score - a.score
          : sort === 'Most reviewed'
            ? b.reviews - a.reviews
            : byName.compare(a.name, b.name),
    );
  });

  let filterKey = $derived(
    `${activeType}|${activeFlavors.join(',')}|${search}|${sort}|${savedOnly}|${radius}|${userCoords?.lat},${userCoords?.lon}`,
  );
  let shown = $derived(results.slice(0, visibleCount));

  $effect(() => {
    filterKey;
    visibleCount = 24;
  });

  function findLocation() {
    if (userCoords) {
      userCoords = null;
      if (sort === 'Nearest') sort = 'Top rated';
      return;
    }
    if (!navigator.geolocation) {
      locationError = 'Location is not available in this browser.';
      return;
    }
    locating = true;
    locationError = '';
    navigator.geolocation.getCurrentPosition(
      (position) => {
        userCoords = { lat: position.coords.latitude, lon: position.coords.longitude };
        locating = false;
      },
      () => {
        locationError = 'Location permission was denied. You can still browse every beer.';
        locating = false;
      },
      { timeout: 10000 },
    );
  }

  function toggleFlavor(id: string): void {
    activeFlavors = activeFlavors.includes(id)
      ? activeFlavors.filter((item) => item !== id)
      : [...activeFlavors, id];
  }

  function surprise(): void {
    const pick = surpriseBeer(store.catalog, store.tastings);
    if (!pick) {
      notify('No new flavours found — log a few more pours first');
      return;
    }
    onOpenBeer(pick);
    notify(`A change of pace — ${pick.name}`);
  }

  function reset() {
    activeType = 'All types';
    activeFlavors = [];
    search = '';
    savedOnly = false;
  }
</script>

<header class="mb-8">
  <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
    Explore the board
  </p>
  <h1
    class="mt-2.5 font-display text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.06] tracking-[-0.045em]"
  >
    Discover by <em class="font-medium italic text-primary">flavour.</em>
  </h1>
  <p class="mt-3 max-w-[470px] text-[13px] leading-relaxed text-base-content/60">
    Pick a style, chase a flavour, or follow a hunch. Every pour here is described by how it tastes, not where
    it came from.
  </p>
</header>

<div class="mb-4 flex flex-wrap items-center gap-2.5">
  <label
    class="flex min-w-[210px] flex-1 items-center gap-2 rounded-field border border-base-content/10 bg-base-200 px-2.5 text-base-content/50 focus-within:border-primary/50"
  >
    <Icon name="search" size={15} />
    <input
      bind:value={search}
      placeholder="Search a beer, brewery or flavour"
      aria-label="Search beers"
      class="grow text-xs"
    />
  </label>
  <button
    class="btn btn-sm rounded-full border border-primary/35 bg-primary/10 text-accent hover:border-primary hover:bg-primary/20"
    onclick={surprise}
    title="Find a beer unlike your usual picks"
  >
    <Icon name="spark" size={13} /> Surprise me
  </button>
  <a
    class="btn btn-sm rounded-full border border-base-content/15 bg-base-content/5 text-base-content/70 hover:text-base-content"
    href="/map"
  >
    <Icon name="location" size={13} /> Map
  </a>
  <button
    class="btn btn-sm rounded-full {savedOnly
      ? 'btn-primary'
      : 'border border-base-content/15 bg-base-content/5 text-base-content/70 hover:text-base-content'}"
    aria-pressed={savedOnly}
    onclick={() => (savedOnly = !savedOnly)}
  >
    <Icon name="heart" size={13} /> Saved
  </button>
  <button
    class="btn btn-sm rounded-full {userCoords
      ? 'btn-primary'
      : 'border border-base-content/15 bg-base-content/5 text-base-content/70 hover:text-base-content'}"
    aria-pressed={!!userCoords}
    onclick={findLocation}
    disabled={locating}
  >
    <Icon name="location" size={13} />
    {locating ? 'Locating…' : userCoords ? 'Near me · on' : 'Near me'}
  </button>
  {#if userCoords}
    <label class="flex h-8 items-center gap-1.5 text-xs text-base-content/60">
      Within
      <select
        bind:value={radius}
        aria-label="Search radius"
        class="w-auto rounded-field border border-base-content/15 bg-base-200 px-2 py-1 text-xs font-semibold text-base-content outline-none focus:border-primary/50"
      >
        <option value={25}>25 km</option>
        <option value={50}>50 km</option>
        <option value={100}>100 km</option>
        <option value={250}>250 km</option>
      </select>
    </label>
  {/if}
  <label class="flex h-8 items-center gap-1.5 text-xs text-base-content/60">
    Sort
    <select
      bind:value={sort}
      aria-label="Sort beers"
      class="w-auto rounded-field border border-base-content/15 bg-base-200 px-2 py-1 text-xs font-semibold text-base-content outline-none focus:border-primary/50"
    >
      <option>Top rated</option>
      <option>Most reviewed</option>
      {#if userCoords}<option>Nearest</option>{/if}
      <option>A–Z</option>
    </select>
  </label>
</div>
{#if locationError}
  <p class="mb-3 text-[11px] text-error">{locationError}</p>
{/if}

<div class="card mb-3.5 border border-base-content/10 bg-base-200">
  <div class="card-body gap-3 p-4">
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 class="m-0 font-display text-sm font-semibold">Beer type</h2>
      <small class="text-[10px] text-base-content/50"
        >{beerTypes.find((type) => type.id === activeType)?.description}</small
      >
    </div>
    <div class="flex flex-wrap gap-1.5">
      {#each beerTypes as type}
        <button
          class="btn btn-xs rounded-full {activeType === type.id
            ? 'btn-primary'
            : 'border border-base-content/15 bg-base-content/5 text-base-content/60 hover:border-primary/40 hover:text-base-content'}"
          aria-pressed={activeType === type.id}
          onclick={() => (activeType = type.id)}>{type.label}</button
        >
      {/each}
    </div>
  </div>
</div>

<div class="card mb-3.5 border border-base-content/10 bg-base-200">
  <div class="card-body gap-3 p-4">
    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 class="m-0 font-display text-sm font-semibold">Flavour focus</h2>
      <small class="text-[10px] text-base-content/50"
        >Multiple selections are combined — pick a few to narrow the board.</small
      >
    </div>
    <div class="flex flex-wrap gap-1.5">
      {#each flavors as flavor}
        <button
          class="btn btn-xs rounded-full {activeFlavors.includes(flavor.id)
            ? 'btn-primary'
            : 'border border-base-content/15 bg-base-content/5 text-base-content/60 hover:border-primary/40 hover:text-base-content'}"
          aria-pressed={activeFlavors.includes(flavor.id)}
          onclick={() => toggleFlavor(flavor.id)}
        >
          <span
            class="size-1.5 rounded-full {activeFlavors.includes(flavor.id)
              ? 'bg-primary-content/60'
              : 'bg-[var(--chip-dot)]'}"
            style={`--chip-dot:${flavor.accent}`}
          ></span>{flavor.id}
        </button>
      {/each}
    </div>
  </div>
</div>

<p class="mb-3 font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/50">
  {results.length}
  {results.length === 1 ? 'pour' : 'pours'} on the board
</p>

{#if results.length}
  <div class="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
    {#each shown as beer (beer.id)}
      <BeerCard {beer} {store} onOpen={onOpenBeer} {onLog} distance={beer.distance} />
    {/each}
  </div>
  {#if visibleCount < results.length}
    <div class="mt-7 flex justify-center">
      <button class="btn btn-sm btn-ghost border border-base-content/15" onclick={() => (visibleCount += 24)}>
        Show more pours · {results.length - visibleCount} left
      </button>
    </div>
  {/if}
{:else}
  <div class="card border border-base-content/10 bg-base-200">
    <div class="card-body items-center px-6 py-16 text-center">
      <div class="mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Icon name="search" size={24} />
      </div>
      <h2 class="m-0 font-display text-xl font-semibold">No pours match that combination</h2>
      <p class="mx-auto mb-5 mt-2 max-w-xs text-xs leading-relaxed text-base-content/60">
        Try a different style, loosen a flavour, or clear the board and start again.
      </p>
      <div class="flex flex-wrap justify-center gap-2.5">
        <button class="btn btn-sm btn-ghost border border-base-content/15" onclick={reset}
          >Clear filters</button
        >
        <button class="btn btn-sm btn-primary" onclick={onNew}
          ><Icon name="plus" size={15} /> Log a tasting</button
        >
      </div>
    </div>
  </div>
{/if}
