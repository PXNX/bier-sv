<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import BeerGlass from '#lib/components/BeerGlass.svelte';
  import Rating from '#lib/components/Rating.svelte';
  import { flavorAccent, formatDate, relativeDay, typeAccent } from '#lib/data/beers.ts';
  import { yearCalendar, type CalendarDay } from '#lib/data/streaks.ts';
  import { MONTH_LABELS, tastingsIn, yearReview, yearsIn } from '#lib/data/review.ts';
  import { topPours } from '#lib/data/rankings.ts';
  import { brewerySlug } from '#lib/data/breweries.ts';
  import { state as store } from '#lib/store/tastings.svelte.ts';

  let years = $derived(yearsIn(store.tastings));
  let picked = $state<number | null>(null);
  let year = $derived(
    picked ??
      (years.includes(new Date().getFullYear())
        ? new Date().getFullYear()
        : (years[0] ?? new Date().getFullYear())),
  );
  let review = $derived(yearReview(store.tastings, year));
  let weeks = $derived(yearCalendar(store.tastings, year));
  let ranked = $derived(topPours(tastingsIn(store.tastings, year), 5));
  let activeDays = $derived(weeks.flat().filter((day) => day.count > 0).length);
  let maxMonth = $derived(Math.max(1, ...review.months.map((month) => month.count)));

  function pourLevel(count: number): string {
    if (count <= 0) return 'bg-base-content/5';
    if (count === 1) return 'bg-primary/35';
    if (count === 2) return 'bg-primary/65';
    return 'bg-primary';
  }

  /** The month label sits on the week that contains its first day. */
  function monthAt(week: CalendarDay[]): string {
    for (const day of week) {
      const date = new Date(`${day.key}T12:00:00`);
      if (date.getFullYear() === year && date.getDate() === 1) return MONTH_LABELS[date.getMonth()];
    }
    return '';
  }
</script>

<svelte:head>
  <title>Year in review — Hopnote</title>
  <meta
    name="description"
    content="A year of pours at a glance: a day heatmap, top beers, styles and breweries."
  />
</svelte:head>

<div class="mb-6 flex flex-wrap items-end justify-between gap-4">
  <div>
    <p class="m-0 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">The year in beer</p>
    <h1 class="mb-0 mt-2 font-display text-4xl font-semibold tracking-tight lg:text-5xl">
      {year}, <em class="text-primary not-italic">poured.</em>
    </h1>
    <p class="mb-0 mt-3 max-w-2xl text-sm leading-relaxed text-base-content/60">
      A look back at the year's journal: every day you poured, the beers that stood out and the houses that
      kept coming back.
    </p>
  </div>
  <div class="flex flex-wrap items-center gap-2 print:hidden">
    {#each years as option}
      <button
        class="btn btn-sm rounded-full {option === year
          ? 'btn-primary'
          : 'btn-ghost border border-base-content/15'}"
        onclick={() => (picked = option)}>{option}</button
      >
    {/each}
    <button class="btn btn-ghost btn-sm" onclick={() => window.print()}>
      <Icon name="download" size={14} /> Print
    </button>
  </div>
</div>

{#if review.pours}
  <div
    class="grid gap-px overflow-hidden rounded-box border border-base-content/10 bg-base-content/10 sm:grid-cols-2 xl:grid-cols-4"
  >
    <div class="bg-base-200 p-5">
      <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Pours</div>
      <div class="mt-1 font-display text-3xl font-semibold text-primary">{review.pours}</div>
      <div class="mt-0.5 text-xs text-base-content/55">
        on {activeDays}
        {activeDays === 1 ? 'day' : 'days'}
      </div>
    </div>
    <div class="bg-base-200 p-5">
      <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Different beers</div>
      <div class="mt-1 font-display text-3xl font-semibold">{review.beers}</div>
      <div class="mt-0.5 text-xs text-base-content/55">from {review.breweries} breweries</div>
    </div>
    <div class="bg-base-200 p-5">
      <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Average score</div>
      <div class="mt-1 font-display text-3xl font-semibold">
        {review.averageScore.toFixed(1)}<span class="text-base font-normal text-base-content/55"> / 5</span>
      </div>
      <div class="mt-0.5 text-xs text-base-content/55">
        Longest run: {review.bestStreak}
        {review.bestStreak === 1 ? 'day' : 'days'}
      </div>
    </div>
    <div class="bg-base-200 p-5">
      <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">House flavour</div>
      <div class="mt-1 font-display text-2xl font-semibold">{review.topFlavour}</div>
      <div class="mt-0.5 text-xs text-base-content/55">Most poured: {review.topStyle}</div>
    </div>
  </div>

  <div class="card mt-4 border border-base-content/10 bg-base-200">
    <div class="card-body gap-4 p-5">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <h2 class="m-0 font-display text-lg font-semibold">Every pouring day</h2>
        <span class="font-mono text-[10px] uppercase tracking-[0.12em] text-base-content/50"
          >{review.pours} pours · {activeDays} days</span
        >
      </div>
      <div class="pour-heat overflow-x-auto pb-1">
        <div class="inline-flex gap-[3px]">
          <div class="mr-1 flex flex-col gap-[3px] pt-4 font-mono text-[8px] text-base-content/40">
            <span class="h-[10px] leading-[10px]">Mon</span>
            <span class="h-[10px] leading-[10px]"></span>
            <span class="h-[10px] leading-[10px]">Wed</span>
            <span class="h-[10px] leading-[10px]"></span>
            <span class="h-[10px] leading-[10px]">Fri</span>
            <span class="h-[10px] leading-[10px]"></span>
            <span class="h-[10px] leading-[10px]"></span>
          </div>
          {#each weeks as week}
            <div class="flex flex-col gap-[3px]">
              <span class="h-3 font-mono text-[8px] leading-3 text-base-content/45">{monthAt(week)}</span>
              {#each week as day}
                <span
                  class="size-[10px] rounded-[2px] {pourLevel(day.count)} {day.today
                    ? 'ring-1 ring-primary'
                    : ''}"
                  title={`${day.key} · ${day.count ? `${day.count} ${day.count === 1 ? 'pour' : 'pours'}` : 'no pours'}`}
                ></span>
              {/each}
            </div>
          {/each}
        </div>
      </div>
      <div
        class="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wide text-base-content/50"
      >
        <span>Less</span>
        <i class="size-3 rounded-[3px] bg-base-content/5"></i>
        <i class="size-3 rounded-[3px] bg-primary/35"></i>
        <i class="size-3 rounded-[3px] bg-primary/65"></i>
        <i class="size-3 rounded-[3px] bg-primary"></i>
        <span>More</span>
      </div>
    </div>
  </div>

  <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <div class="card border border-base-content/10 bg-base-200">
      <div class="card-body gap-3 p-5">
        <h2 class="m-0 font-display text-lg font-semibold">Pours by month</h2>
        <div class="flex h-36 items-end gap-2" aria-label="Pours per month">
          {#each review.months as month}
            <div class="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span class="font-mono text-[9px] text-base-content/50">{month.count || ''}</span>
              <div
                class="w-full rounded-t-md bg-linear-to-t from-primary/25 to-primary"
                style={`height:${Math.max(month.count ? 6 : 2, (month.count / maxMonth) * 100)}%`}
                title={`${month.label} · ${month.count} ${month.count === 1 ? 'pour' : 'pours'}`}
              ></div>
              <span class="font-mono text-[8px] uppercase text-base-content/45">{month.label[0]}</span>
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="card border border-base-content/10 bg-base-200">
      <div class="card-body gap-3 p-5">
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="m-0 font-display text-lg font-semibold">Best of the year</h2>
          <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/50"
            >Averaged across repeats</span
          >
        </div>
        <div class="flex flex-col gap-1">
          {#each ranked as pour, index (pour.id)}
            <div
              class="flex items-center gap-2.5 border-b border-base-content/5 py-1.5 text-xs last:border-0"
            >
              <span class="w-4 font-mono text-[10px] text-accent">{index + 1}</span>
              <span class="min-w-0 flex-1 truncate">{pour.name}</span>
              <span class="font-mono text-[9px] text-base-content/50">{pour.times}×</span>
              <Rating score={pour.score} variant="compact" />
            </div>
          {:else}
            <p class="m-0 text-[11px] text-base-content/55">No pours this year.</p>
          {/each}
        </div>
        {#if review.topFlavours.length}
          <div class="mt-1 flex flex-wrap gap-1.5">
            {#each review.topFlavours as flavour}
              <span
                class="inline-flex items-center gap-1 rounded-md bg-base-content/5 px-2 py-1 font-mono text-[10px] text-base-content/60"
              >
                <i class="size-1 rounded-full" style={`background:${flavorAccent(flavour.id)}`}></i>
                {flavour.id}
                <strong class="font-medium text-base-content/45">{flavour.count}</strong>
              </span>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  </div>

  {#if review.best}
    {@const best = review.best}
    <div class="card mt-4 overflow-hidden border border-base-content/10 bg-base-200">
      <div class="card-body grid gap-6 p-5 md:grid-cols-[160px_minmax(0,1fr)] md:items-center">
        <div
          class="flex items-center justify-center rounded-xl bg-base-300/50 p-4"
          style={`--accent:${typeAccent(best.type)}`}
        >
          <BeerGlass beer={{ ...best, accent: typeAccent(best.type) }} size="drawer" />
        </div>
        <div>
          <p class="m-0 font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">
            The year's best pour
          </p>
          <h2 class="mb-1 mt-1 font-display text-2xl font-semibold">{best.name}</h2>
          <p class="m-0 text-xs text-base-content/55">
            {[best.brewery, best.type, relativeDay(best.createdAt)].filter(Boolean).join(' · ')}
          </p>
          <div class="mt-3 flex items-center gap-3">
            <Rating score={best.score} />
            {#if best.notes}
              <p class="m-0 line-clamp-2 text-[11px] italic leading-relaxed text-base-content/55">
                “{best.notes}”
              </p>
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/if}

  {#if review.topBreweries.length}
    <div class="card mt-4 border border-base-content/10 bg-base-200">
      <div class="card-body gap-3 p-5">
        <h2 class="m-0 font-display text-lg font-semibold">Houses of the year</h2>
        <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {#each review.topBreweries as brewery}
            <a
              class="rounded-lg border border-base-content/5 bg-base-content/[0.02] px-3 py-2.5 hover:border-primary/30 hover:bg-primary/5"
              href={`/brewery/${brewerySlug(brewery.id)}`}
            >
              <strong class="block truncate text-xs font-semibold">{brewery.id}</strong>
              <small class="text-[10px] text-base-content/50"
                >{brewery.count} {brewery.count === 1 ? 'pour' : 'pours'}</small
              >
            </a>
          {/each}
        </div>
      </div>
    </div>
  {/if}

  <p class="mt-4 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/35">
    Hopnote · {formatDate(new Date(year, 11, 31).getTime())} · kept on this device
  </p>
{:else}
  <div class="card border border-base-content/10 bg-base-200">
    <div class="card-body items-center px-6 py-16 text-center">
      <div class="mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Icon name="insights" size={24} />
      </div>
      <h2 class="m-0 mb-2 font-display text-xl">Nothing poured in {year}</h2>
      <p class="m-0 mb-5 max-w-[340px] text-xs leading-relaxed text-base-content/60">
        Log a tasting and it will show up here with a heatmap of every day you poured.
      </p>
      <a class="btn btn-primary" href="/"><Icon name="plus" size={15} /> Back to the tasting room</a>
    </div>
  </div>
{/if}
