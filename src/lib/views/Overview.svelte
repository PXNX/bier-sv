<script lang="ts">
  import RadarChart from '../components/charts/RadarChart.svelte';
  import Icon from '../components/Icon.svelte';
  import Rating from '../components/Rating.svelte';
  import { flavorAccent, relativeDay, typeAccent } from '../data/beers.ts';
  import { currentStreak, longestStreak, pourCalendar } from '../data/streaks.ts';
  import { achievementProgress } from '../data/achievements.ts';
  import { achievementsState } from '../store/achievements.svelte.ts';
  import { userState } from '../store/user.svelte.ts';
  import { forgottenPours } from '../data/revisit.ts';
  import BeerGlass from '../components/BeerGlass.svelte';
  import Recommendations from '../components/Recommendations.svelte';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Beer, Tasting, ViewId } from '../types';

  let {
    store,
    onNavigate,
    onNew,
    onOpenBeer,
    onLogAgain,
  }: {
    store: HopnoteState;
    onNavigate: (id: ViewId) => void;
    onNew: () => void;
    onOpenBeer: (beer: Beer | Tasting) => void;
    onLogAgain: (tasting: Tasting) => void;
  } = $props();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  let recent = $derived(store.tastings.slice(0, 4));
  let legend = $derived(store.flavorCounts.slice(0, 4));
  let streak = $derived(currentStreak(store.tastings));
  let bestStreak = $derived(longestStreak(store.tastings));
  let calendar = $derived(pourCalendar(store.tastings, new Date(), 5));
  let achievements = $derived(achievementProgress(store.tastings));
  let earned = $derived(achievements.filter((achievement) => achievement.done));
  let records = $derived(achievementsState.earnedFor(userState.user?.id ?? null));
  let owner = $derived(userState.user?.name.split(/\s+/)[0] || '');
  let forgotten = $derived(forgottenPours(store.tastings));

  function pourLevel(count: number): string {
    if (count <= 0) return 'bg-base-content/5';
    if (count === 1) return 'bg-primary/35';
    if (count === 2) return 'bg-primary/65';
    return 'bg-primary';
  }
</script>

<div class="flex flex-wrap items-end justify-between gap-4">
  <div>
    <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">Your tasting room</p>
    <h1 class="mt-2 font-display text-4xl font-semibold tracking-tight lg:text-5xl">
      {greeting}, <em class="text-primary not-italic">taster.</em>
    </h1>
    <p class="mt-3 max-w-2xl text-sm leading-relaxed text-base-content/60">
      A quiet record of what you've poured and what you loved. Your palate is taking shape — here's where it's
      going.
    </p>
  </div>
  <button class="btn btn-primary btn-sm" onclick={onNew}><Icon name="plus" size={15} /> Log a tasting</button>
</div>

<div
  class="mt-6 grid gap-px overflow-hidden rounded-box border border-base-content/10 bg-base-content/10 sm:grid-cols-2 xl:grid-cols-4"
>
  <div class="bg-base-200 p-5">
    <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Tastings logged</div>
    <div class="mt-1 font-display text-3xl font-semibold text-primary">{store.tastings.length}</div>
    <div class="mt-0.5 text-xs text-base-content/55">Your growing flavour ledger</div>
  </div>
  <div class="bg-base-200 p-5">
    <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Average score</div>
    <div class="mt-1 font-display text-3xl font-semibold">
      {store.avgScore.toFixed(1)}<span class="text-base font-normal text-base-content/55"> / 5</span>
    </div>
    <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-base-content/10">
      <div class="h-full rounded-full bg-primary" style={`width:${(store.avgScore / 5) * 100}%`}></div>
    </div>
    <div class="mt-1 text-xs text-base-content/55">Across every recorded pour</div>
  </div>
  <div class="bg-base-200 p-5">
    <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Favourite style</div>
    <div class="mt-1 font-display text-2xl font-semibold">{store.topStyle}</div>
    <div class="mt-0.5 text-xs text-base-content/55">The style you reach for most</div>
  </div>
  <div class="bg-base-200 p-5">
    <div class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/55">Signature flavour</div>
    <div class="mt-1 font-display text-2xl font-semibold">{store.topFlavor}</div>
    <div class="mt-0.5 text-xs text-base-content/55">The note that keeps returning</div>
  </div>
</div>

<div class="mb-3 mt-8 flex items-baseline justify-between gap-3">
  <h2 class="font-display text-2xl font-semibold tracking-tight">The bigger picture</h2>
  <span class="font-mono text-[10px] uppercase tracking-[0.14em] text-base-content/50">Overview</span>
</div>

<div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
  <section class="card border border-base-content/10 bg-base-200">
    <div class="card-body gap-4 p-5">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="font-display text-lg font-semibold">Your flavour fingerprint</h2>
        <span class="font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/50">All tastings</span
        >
      </div>
      <div class="flex flex-wrap items-center gap-6">
        <RadarChart values={store.axisProfile} size={180} />
        <div class="flex min-w-36 flex-1 flex-col gap-1.5">
          {#each legend as item}
            <div class="flex items-center gap-2 text-xs text-base-content/70">
              <i class="size-2 rounded-full" style={`background:${flavorAccent(item.id)}`}></i>{item.id}
              <strong class="ml-auto font-mono text-[10px] text-base-content/55">{item.count}</strong>
            </div>
          {/each}
          <div class="mt-1 text-[10px] leading-relaxed text-base-content/50">
            Six axes, drawn from every flavour you've noted.
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="card border border-base-content/10 bg-base-200">
    <div class="card-body gap-3 p-5">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="font-display text-lg font-semibold">Recent pours</h2>
        <button class="btn btn-ghost btn-xs" onclick={() => onNavigate('journal')}>View journal →</button>
      </div>
      <div class="flex flex-col">
        {#each recent as tasting (tasting.id)}
          <button
            class="flex w-full items-center gap-3 border-b border-base-content/5 px-1 py-2.5 text-left last:border-0 hover:bg-base-content/5"
            onclick={() => onOpenBeer(tasting)}
          >
            <span class="size-2.5 flex-none rounded-full" style={`background:${typeAccent(tasting.type)}`}
            ></span>
            <span class="min-w-0 flex-1">
              <p class="font-mono text-[9px] uppercase tracking-[0.1em] text-base-content/55">
                {relativeDay(tasting.createdAt)} · {tasting.type}
              </p>
              <strong class="block truncate text-sm font-semibold">{tasting.name}</strong>
              <small class="block truncate text-[11px] text-base-content/55"
                >{tasting.flavors.join(' · ')}</small
              >
            </span>
            <Rating score={tasting.score} variant="compact" />
          </button>
        {/each}
      </div>
    </div>
  </section>
</div>

<div class="card mt-4 border border-base-content/10 bg-base-200">
  <div class="card-body flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between">
    <div class="max-w-md">
      <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">Your rhythm</p>
      <h2 class="mt-1 font-display text-2xl font-semibold">
        {streak}
        {streak === 1 ? 'day' : 'days'} in a row
      </h2>
      <p class="mt-2 text-sm leading-relaxed text-base-content/60">
        A quiet record of the days you poured. Your longest run is {bestStreak}
        {bestStreak === 1 ? 'day' : 'days'} — no pressure, just the habit if it suits you.
      </p>
      <div
        class="mt-3 flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wide text-base-content/50"
      >
        <span>Less</span>
        <i class="size-3 rounded-[3px] bg-base-content/5"></i>
        <i class="size-3 rounded-[3px] bg-primary/35"></i>
        <i class="size-3 rounded-[3px] bg-primary/65"></i>
        <i class="size-3 rounded-[3px] bg-primary"></i>
        <span>More</span>
      </div>
    </div>
    <div class="flex gap-1" aria-label={`Pours over the last five weeks, ${streak}-day streak`}>
      {#each calendar as week}
        <div class="flex flex-col gap-1">
          {#each week as day}
            <span
              class="size-4 rounded-[3px] {pourLevel(day.count)} {day.today ? 'ring-1 ring-primary' : ''}"
              title={`${day.key}${
                day.count ? ` · ${day.count} ${day.count === 1 ? 'pour' : 'pours'}` : ' · no pours'
              }`}
            ></span>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</div>

<Recommendations {store} {onOpenBeer} />

<div class="card mt-4 border border-base-content/10 bg-base-200">
  <div class="card-body gap-4 p-5">
    <div class="flex items-baseline justify-between gap-3">
      <h2 class="font-display text-lg font-semibold">Achievements</h2>
      <span class="font-mono text-[10px] uppercase tracking-[0.12em] text-base-content/50"
        >{earned.length} of {achievements.length} earned{owner ? ` · ${owner}` : ''}</span
      >
    </div>
    <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {#each achievements as achievement}
        <div
          class="flex items-start gap-3 rounded-lg border px-3 py-2.5 {achievement.done
            ? 'border-primary/25 bg-primary/5'
            : 'border-base-content/5 bg-base-content/[0.02]'}"
        >
          <span
            class="grid size-6 flex-none place-items-center rounded-full text-[11px] {achievement.done
              ? 'bg-primary text-primary-content'
              : 'bg-base-content/5 text-base-content/50'}">{achievement.done ? '✓' : '·'}</span
          >
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <strong class="block text-xs font-semibold {achievement.done ? '' : 'text-base-content/50'}"
                >{achievement.label}</strong
              >
              <span class="flex-none font-mono text-[9px] text-base-content/45"
                >{achievement.value}/{achievement.target}</span
              >
            </div>
            <small class="text-[10px] leading-relaxed text-base-content/50"
              >{achievement.done && records[achievement.id]
                ? `Earned ${relativeDay(records[achievement.id]).toLowerCase()}`
                : achievement.hint}</small
            >
            <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-base-content/10">
              <div
                class="h-full rounded-full {achievement.done ? 'bg-primary' : 'bg-primary/45'}"
                style={`width:${(achievement.value / achievement.target) * 100}%`}
              ></div>
            </div>
          </div>
        </div>
      {/each}
    </div>
  </div>
</div>

{#if forgotten.length}
  {@const throwback = forgotten[0]}
  <div class="card mt-4 overflow-hidden border border-base-content/10 bg-base-200">
    <div class="card-body grid gap-6 p-5 md:grid-cols-[180px_minmax(0,1fr)] md:items-center">
      <div
        class="flex items-center justify-center rounded-xl bg-base-300/50 p-4"
        style={`--accent:${typeAccent(throwback.type)}`}
      >
        <BeerGlass beer={{ ...throwback, accent: typeAccent(throwback.type) }} size="drawer" />
      </div>
      <div>
        <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">
          From your own history
        </p>
        <h2 class="mt-1 font-display text-2xl font-semibold">Remember this one?</h2>
        <p class="mt-2 text-sm leading-relaxed text-base-content/60">
          You gave <strong class="text-base-content">{throwback.name}</strong>
          {throwback.score.toFixed(1)} glasses
          {relativeDay(throwback.createdAt).toLowerCase()}. It has been a while — worth another pour?
        </p>
        <div class="mt-4 flex flex-wrap gap-2">
          <button class="btn btn-primary btn-sm" onclick={() => onLogAgain(throwback)}>
            <Icon name="plus" size={15} /> Log it again
          </button>
          <button class="btn btn-ghost btn-sm" onclick={() => onOpenBeer(throwback)}>See details</button>
        </div>
        {#if forgotten.length > 1}
          <p class="mt-3 text-[10px] text-base-content/50">
            Also waiting: {forgotten
              .slice(1)
              .map((item) => item.name)
              .join(', ')}
          </p>
        {/if}
      </div>
    </div>
  </div>
{/if}

<div
  class="mt-4 flex flex-wrap items-center gap-4 rounded-box border border-base-content/10 bg-base-200 px-5 py-4"
>
  <span class="grid size-10 flex-none place-items-center rounded-full bg-primary/10 text-primary"
    ><Icon name="hop" size={22} /></span
  >
  <div class="min-w-0 flex-1">
    <h3 class="font-display text-lg font-semibold">Found something worth remembering?</h3>
    <p class="text-sm text-base-content/50">
      A few flavours and a score are all it takes to add it to your atlas.
    </p>
  </div>
  <button class="btn btn-primary btn-sm" onclick={onNew}><Icon name="plus" size={15} /> Log a tasting</button>
</div>
