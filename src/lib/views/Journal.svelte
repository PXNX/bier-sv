<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import BreweryMark from '../components/BreweryMark.svelte';
  import Rating from '../components/Rating.svelte';
  import Calendar from '../components/Calendar.svelte';
  import { flavors, formatDate, relativeDay, typeAccent } from '../data/beers.ts';
  import { formatAbv, formatPrice } from '../data/details.ts';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Beer, Tasting } from '../types';

  let {
    store,
    onNew,
    onOpenBeer,
    onEdit,
    onDelete,
  }: {
    store: HopnoteState;
    onNew: () => void;
    onOpenBeer: (beer: Beer | Tasting) => void;
    onEdit: (tasting: Tasting) => void;
    onDelete: (tasting: Tasting) => void;
  } = $props();

  const sortOptions = ['Newest first', 'Oldest first', 'Highest score'];

  let search = $state('');
  let sort = $state(sortOptions[0]);
  let dayFilter = $state<string | null>(null);
  let calendarOpen = $state(false);

  function pickSort(option: string): void {
    sort = option;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  function closeCalendar(event: MouseEvent): void {
    if (!calendarOpen) return;
    if (!(event.target as HTMLElement).closest('[data-calendar]')) calendarOpen = false;
  }

  function dayKey(timestamp: number): string {
    const date = new Date(timestamp);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
      date.getDate(),
    ).padStart(2, '0')}`;
  }

  let dayLabel = $derived(
    dayFilter
      ? new Date(`${dayFilter}T12:00:00`).toLocaleDateString('en', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'All dates',
  );

  function detailsFor(tasting: Tasting): string {
    const price = formatPrice(tasting.price);
    return [price ? `${price} in a shop` : '', formatAbv(tasting.abv)].filter(Boolean).join(' · ');
  }

  let breweryIndex = $derived.by(() => {
    const index = new Map<string, Beer>();
    for (const beer of store.catalog) {
      const key = beer.name.toLowerCase();
      if (!index.has(key)) index.set(key, beer);
    }
    return index;
  });

  function breweryFor(tasting: Tasting) {
    const match = breweryIndex.get(tasting.name.toLowerCase());
    return {
      brewery: match?.brewery || tasting.brewery || tasting.name,
      logo: match?.logo || tasting.logo || null,
    };
  }

  let entries = $derived.by(() => {
    const query = search.trim().toLowerCase();
    return store.tastings
      .filter((tasting) => {
        const matchesDay = !dayFilter || dayKey(tasting.createdAt) === dayFilter;
        return (
          matchesDay &&
          (!query ||
            `${tasting.name} ${tasting.brewery} ${tasting.city ?? ''} ${tasting.type} ${tasting.flavors.join(' ')} ${tasting.notes}`
              .toLowerCase()
              .includes(query))
        );
      })
      .sort((a: Tasting, b: Tasting) =>
        sort === 'Newest first'
          ? b.createdAt - a.createdAt
          : sort === 'Oldest first'
            ? a.createdAt - b.createdAt
            : b.score - a.score,
      );
  });
</script>

<div class="flex flex-wrap items-end justify-between gap-4">
  <div>
    <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">Your journal</p>
    <h1 class="mt-2 font-display text-4xl font-semibold tracking-tight lg:text-5xl">
      Every pour, <em class="text-primary not-italic">remembered.</em>
    </h1>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed text-base-content/60">
      A running record of the beers you've tasted and the flavours you noticed.
      {store.tastings.length}
      {store.tastings.length === 1 ? 'entry' : 'entries'} and counting.
    </p>
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <a class="btn btn-ghost btn-sm" href="/passport"><Icon name="download" size={15} /> Beer passport</a>
    <button class="btn btn-primary btn-sm" onclick={onNew}
      ><Icon name="plus" size={15} /> Log a tasting</button
    >
  </div>
</div>

<div class="mt-6 flex flex-wrap items-center gap-2">
  <label
    class="flex min-w-[210px] flex-1 items-center gap-2 rounded-field border border-base-content/10 bg-base-200 px-2.5 text-base-content/50 focus-within:border-primary/50"
  >
    <Icon name="search" size={15} />
    <input bind:value={search} placeholder="Search your journal" aria-label="Search journal" />
  </label>

  <div class="relative" data-calendar>
    <button
      class="btn btn-ghost btn-sm border border-base-content/10 font-normal"
      aria-label="Filter by date"
      aria-expanded={calendarOpen}
      onclick={() => (calendarOpen = !calendarOpen)}
    >
      <Icon name="clock" size={15} />
      {dayLabel}
    </button>
    {#if calendarOpen}
      <div
        class="absolute right-0 top-full z-40 mt-2 rounded-box border border-base-content/10 bg-base-100 p-3 shadow-xl max-sm:fixed max-sm:inset-x-4 max-sm:top-20 max-sm:mx-auto max-sm:mt-0 max-sm:max-w-[320px]"
      >
        <Calendar
          value={dayFilter}
          onSelect={(day) => {
            dayFilter = day;
            calendarOpen = false;
          }}
        />
      </div>
    {/if}
  </div>

  <div class="dropdown dropdown-start">
    <button class="btn btn-ghost btn-sm border border-base-content/10 font-normal" aria-label="Sort journal">
      {sort}
      <span class="rotate-90"><Icon name="arrow" size={13} /></span>
    </button>
    <ul
      class="dropdown-content z-30 mt-2 w-44 rounded-box border border-base-content/10 bg-base-100 p-1 shadow-xl"
    >
      {#each sortOptions as option}
        <li>
          <button
            class="w-full justify-start rounded-lg px-2.5 py-1.5 text-left text-xs {sort === option
              ? 'bg-primary/10 font-semibold text-primary'
              : 'hover:bg-base-content/5'}"
            onclick={() => pickSort(option)}>{option}</button
          >
        </li>
      {/each}
    </ul>
  </div>
</div>

<svelte:window onclick={closeCalendar} />

{#if entries.length}
  <div class="mt-5 flex flex-col gap-2.5">
    {#each entries as tasting (tasting.id)}
      {@const brewery = breweryFor(tasting)}
      <article
        class="card border border-base-content/10 bg-base-200 transition-colors hover:border-base-content/20"
      >
        <div class="card-body flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
          <div class="flex items-center gap-3 sm:block">
            {#if brewery.brewery}
              <BreweryMark brewery={brewery.brewery} logo={brewery.logo} size={38} />
            {:else}
              <span class="block size-2.5 rounded-full" style={`background:${typeAccent(tasting.type)}`}
              ></span>
            {/if}
            <div class="sm:hidden">
              <p class="font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/55">
                {relativeDay(tasting.createdAt)}
              </p>
              <h2 class="font-display text-lg font-semibold">{tasting.name}</h2>
            </div>
          </div>

          <div class="min-w-0 flex-1">
            <p class="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/55 sm:block">
              {relativeDay(tasting.createdAt)} · {formatDate(tasting.createdAt)}
            </p>
            <h2 class="hidden font-display text-xl font-semibold leading-tight sm:block">{tasting.name}</h2>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <span class="badge badge-ghost badge-sm gap-1.5">
                <i class="size-1.5 rounded-full" style={`background:${typeAccent(tasting.type)}`}></i>
                {tasting.type}
              </span>
              {#each tasting.flavors as flavor}
                <span class="badge badge-ghost badge-sm gap-1.5">
                  <i
                    class="size-1.5 rounded-full"
                    style={`background:${flavors.find((f) => f.id === flavor)?.accent || '#e0a23c'}`}
                  ></i>
                  {flavor}
                </span>
              {/each}
            </div>
            {#if tasting.notes}
              <p class="mt-2 text-sm italic leading-relaxed text-base-content/60">“{tasting.notes}”</p>
            {/if}
            {#if detailsFor(tasting)}
              <p class="mt-1 font-mono text-[10px] text-base-content/55">{detailsFor(tasting)}</p>
            {/if}
          </div>

          <div class="flex flex-wrap items-center gap-1.5 sm:flex-col sm:items-end">
            <div class="flex gap-1">
              <button class="btn btn-ghost btn-xs" onclick={() => onEdit(tasting)}>Edit</button>
              <button class="btn btn-ghost btn-xs" onclick={() => onOpenBeer(tasting)}>Details</button>
            </div>
            <Rating score={tasting.score} variant="compact" />
            <button
              class="btn btn-ghost btn-xs btn-square text-error"
              aria-label={`Delete ${tasting.name}`}
              onclick={() => onDelete(tasting)}
            >
              <Icon name="trash" size={15} />
            </button>
          </div>
        </div>
      </article>
    {/each}
  </div>
{:else}
  <div
    class="mt-6 flex flex-col items-center gap-3 rounded-box border border-dashed border-base-content/15 px-6 py-16 text-center"
  >
    <span class="grid size-12 place-items-center rounded-full bg-base-200 text-base-content/50">
      <Icon name="journal" size={24} />
    </span>
    <h2 class="font-display text-xl font-semibold">Nothing in the journal yet</h2>
    <p class="max-w-md text-sm text-base-content/60">
      {search || dayFilter
        ? 'No entry matches that search or date. Try another word or clear the filter.'
        : 'Log your first tasting and it will appear here, ready to revisit.'}
    </p>
    {#if !search && !dayFilter}
      <button class="btn btn-primary btn-sm" onclick={onNew}
        ><Icon name="plus" size={15} /> Log a tasting</button
      >
    {/if}
  </div>
{/if}
