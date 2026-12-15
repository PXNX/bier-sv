<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import BeerCard from '../components/BeerCard.svelte';
  import { typeAccent } from '../data/beers.ts';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Beer, Tasting, ViewId } from '../types';

  let {
    store,
    onOpenBeer,
    onNavigate,
    onLog,
  }: {
    store: HopnoteState;
    onOpenBeer: (beer: Beer | Tasting) => void;
    onNavigate: (id: ViewId) => void;
    onLog: (beer: Beer) => void;
  } = $props();

  type Shelf = 'favourites' | 'wishlist';
  let shelf = $state<Shelf>('favourites');

  /** Resolve saved ids against the catalogue, keeping journal-only entries as cards too. */
  function collection(ids: string[]): Beer[] {
    const wanted = new Set(ids);
    const seen = new Set<string>();
    const list: Beer[] = [];
    for (const beer of store.catalog) {
      if (!wanted.has(beer.id)) continue;
      list.push(beer);
      seen.add(beer.id);
    }
    for (const tasting of store.tastings) {
      if (!wanted.has(tasting.id) || seen.has(tasting.id)) continue;
      list.push({
        ...tasting,
        reviews: 1,
        accent: tasting.accent || typeAccent(tasting.type),
        description: tasting.description || tasting.notes,
      });
    }
    return list;
  }

  let favourites = $derived(collection(store.favorites));
  let wishlist = $derived(collection(store.wishlist));
  let saved = $derived(shelf === 'favourites' ? favourites : wishlist);

  const shelves: { id: Shelf; label: string; icon: 'heart' | 'saved'; count: number; empty: string }[] =
    $derived([
      {
        id: 'favourites',
        label: 'Favourites',
        icon: 'heart',
        count: favourites.length,
        empty: 'Tap the heart on any beer to keep the ones you loved.',
      },
      {
        id: 'wishlist',
        label: 'Want to try',
        icon: 'saved',
        count: wishlist.length,
        empty: 'Tap the bookmark on any beer to build a list of the ones to hunt down.',
      },
    ]);
  let current = $derived(shelves.find((item) => item.id === shelf) ?? shelves[0]);
</script>

<div class="mb-8 flex flex-col gap-5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-6">
  <div>
    <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">Saved pours</p>
    <h1
      class="mb-0 mt-2.5 font-display text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.06] tracking-[-1.8px]"
    >
      Keep the <em class="font-medium italic text-primary">good ones.</em>
    </h1>
    <p class="mb-0 mt-3 max-w-[470px] text-[13px] leading-relaxed text-base-content/60">
      Two shelves: the beers you want to find again, and the ones you still want to try.
    </p>
  </div>
  {#if favourites.length || wishlist.length}
    <button
      class="btn btn-ghost border border-base-content/15 bg-base-content/5 hover:bg-base-content/10"
      onclick={() => onNavigate('discover')}
    >
      <Icon name="discover" size={15} /> Explore more
    </button>
  {/if}
</div>

<div class="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Saved shelves">
  {#each shelves as item}
    <button
      class="btn btn-sm rounded-full {shelf === item.id
        ? 'btn-primary'
        : 'btn-ghost border border-base-content/15'}"
      role="tab"
      aria-selected={shelf === item.id}
      onclick={() => (shelf = item.id)}
    >
      <Icon name={item.icon} size={14} />
      {item.label}
      <span class="badge badge-xs {shelf === item.id ? 'badge-neutral' : 'badge-ghost'}">{item.count}</span>
    </button>
  {/each}
</div>

{#if saved.length}
  <p class="mb-3.5 font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55">
    {saved.length}
    {shelf === 'favourites' ? 'favourite' : 'wanted'}
    {saved.length === 1 ? 'beer' : 'beers'}
  </p>
  <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
    {#each saved as beer (beer.id)}
      <BeerCard {beer} {store} onOpen={onOpenBeer} {onLog} />
    {/each}
  </div>
{:else}
  <div class="card relative overflow-hidden border border-base-content/10 bg-base-200">
    <div class="card-body items-center px-6 py-16 text-center">
      <div
        class="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-primary opacity-[0.06]"
      >
        <Icon name="hop" size={150} />
      </div>
      <div class="relative mb-[18px] grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Icon name={current.icon} size={24} />
      </div>
      <h2 class="relative m-0 mb-2 font-display text-xl">
        {shelf === 'favourites' ? 'No favourites yet' : 'Nothing on the want list yet'}
      </h2>
      <p class="relative mx-auto mb-5 mt-0 max-w-[320px] text-xs leading-relaxed text-base-content/60">
        {current.empty}
      </p>
      <button class="btn btn-primary relative" onclick={() => onNavigate('discover')}>
        <Icon name="discover" size={15} /> Browse the board
      </button>
    </div>
  </div>
{/if}
