<script lang="ts">
  import { untrack } from 'svelte';
  import DonutChart from '../components/charts/DonutChart.svelte';
  import Icon from '../components/Icon.svelte';
  import { flavorAccent, typeAccent } from '../data/beers.ts';
  import { ratingTone } from '../data/rating.ts';
  import { topPours } from '../data/rankings.ts';
  import { paletteArchetype } from '../data/archetype.ts';
  import { duelStats, pickDuel } from '../data/duels.ts';
  import { notify } from '../store/ui.svelte.ts';
  import { SUPPORT_URL } from '../data/support.ts';
  import Rating from '../components/Rating.svelte';
  import Versus from '../components/Versus.svelte';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { Tasting, ViewId } from '../types';

  let { store, onNavigate }: { store: HopnoteState; onNavigate: (id: ViewId) => void } = $props();

  let ranked = $derived(topPours(store.tastings));
  let archetype = $derived(paletteArchetype(store.tastings));
  let duelPair = $state(untrack(() => pickDuel(store.tastings, store.duels)));
  let ladder = $derived(duelStats(store.duels, store.tastings).slice(0, 5));

  function nextDuel(): void {
    duelPair = pickDuel(store.tastings, store.duels);
  }

  function vote(winnerId: string): void {
    if (!duelPair) return;
    const winner = duelPair[0].id === winnerId ? duelPair[0] : duelPair[1];
    const loser = duelPair[0].id === winnerId ? duelPair[1] : duelPair[0];
    store.recordDuel(winner.id, loser.id);
    notify(`You preferred ${winner.name}`);
    nextDuel();
  }
  let flavorBars = $derived(store.flavorCounts.filter((item) => item.count > 0).slice(0, 8));
  let maxCount = $derived(Math.max(1, ...flavorBars.map((item) => item.count)));

  let styleSegments = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const tasting of store.tastings) counts.set(tasting.type, (counts.get(tasting.type) || 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value, color: typeAccent(label) }));
  });

  let scoreBands = $derived.by(() => {
    const bands = [
      { label: '4.5 – 5.0', test: (score: number) => score >= 4.5, color: ratingTone(4.75).color },
      {
        label: '4.0 – 4.4',
        test: (score: number) => score >= 4 && score < 4.5,
        color: ratingTone(4.2).color,
      },
      { label: 'Below 4.0', test: (score: number) => score < 4, color: ratingTone(3.5).color },
    ];
    return bands.map((band) => ({
      label: band.label,
      value: store.tastings.filter((tasting) => band.test(Number(tasting.score))).length,
      color: band.color,
    }));
  });

  let pairings = $derived.by(() => {
    const counts = new Map();
    for (const tasting of store.tastings) {
      const list = tasting.flavors;
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const key = [list[i], list[j]].sort().join(' + ');
          counts.set(key, (counts.get(key) || 0) + 1);
        }
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  });
</script>

<div class="mb-8 flex flex-col gap-5 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-6">
  <div>
    <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
      Your palate, in numbers
    </p>
    <h1
      class="mb-0 mt-2.5 font-display text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.06] tracking-[-1.8px]"
    >
      Taste <em class="font-medium italic text-primary">insights.</em>
    </h1>
    <p class="mb-0 mt-3 max-w-[470px] text-[13px] leading-relaxed text-base-content/60">
      Patterns emerge when you look back. These charts are drawn entirely from the tastings in your journal.
    </p>
  </div>
  <div class="flex flex-wrap items-center gap-[9px]">
    <a class="btn btn-ghost border border-base-content/15 bg-base-content/5" href="/passport"
      ><Icon name="download" size={15} /> Beer passport</a
    >
    <a class="btn btn-ghost border border-base-content/15 bg-base-content/5" href="/year"
      ><Icon name="clock" size={15} /> Year in review</a
    >
    <button
      class="btn btn-ghost border border-base-content/15 bg-base-content/5"
      onclick={() => onNavigate('journal')}><Icon name="journal" size={15} /> Open journal</button
    >
  </div>
</div>

<div
  class="card mb-4 flex-row flex-wrap items-center gap-7 border px-[22px] py-5"
  style={`--archetype:${archetype.accent}; border-color: color-mix(in srgb, var(--archetype) 30%, transparent); background: linear-gradient(120deg, color-mix(in srgb, var(--archetype) 9%, var(--color-base-200)), var(--color-base-200));`}
>
  <div class="min-w-[220px] flex-1">
    <p class="m-0 mb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
      Your palate archetype
    </p>
    <h2 class="m-0 mb-1.5 font-display text-[23px] font-semibold tracking-[-0.5px]">{archetype.name}</h2>
    <p class="m-0 text-[11px] leading-[1.7] text-base-content/60">{archetype.tagline}</p>
  </div>
  <div class="grid w-[260px] max-w-full gap-[7px]">
    {#each archetype.axes as axis}
      <div
        class="grid grid-cols-[52px_1fr] items-center gap-[9px] font-mono text-[9px] uppercase tracking-[0.05em] text-base-content/55"
      >
        <span>{axis.id}</span>
        <div class="h-[7px] overflow-hidden rounded-full bg-base-content/5">
          <div
            class="h-full rounded-full"
            style={`width:${Math.round(axis.value * 100)}%;background:linear-gradient(90deg,color-mix(in srgb, var(--archetype) 45%, transparent), var(--archetype))`}
          ></div>
        </div>
      </div>
    {/each}
  </div>
</div>

<div class="grid grid-cols-1 gap-4 min-[1080px]:grid-cols-2">
  <div class="card min-h-[280px] border border-base-content/10 bg-base-200">
    <div class="card-body gap-0 p-[22px]">
      <div class="mb-[18px] flex flex-wrap items-center justify-between gap-2">
        <h2 class="m-0 font-display text-lg font-semibold">Most-noted flavours</h2>
        <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
          >Across all tastings</span
        >
      </div>
      <div class="grid gap-[13px]">
        {#each flavorBars as item}
          <div
            class="grid grid-cols-[92px_1fr_28px] items-center gap-3 text-[11px] max-sm:grid-cols-[76px_1fr_24px]"
          >
            <span class="truncate text-base-content/60">{item.id}</span>
            <div class="h-[7px] overflow-hidden rounded-full bg-base-content/5">
              <div
                class="h-full rounded-full bg-linear-to-r from-primary to-accent transition-[width] duration-500"
                style={`width:${(item.count / maxCount) * 100}%`}
              ></div>
            </div>
            <b class="text-right font-mono text-[11px] font-medium text-base-content">{item.count}</b>
          </div>
        {/each}
      </div>
    </div>
  </div>

  <div class="card min-h-[280px] border border-base-content/10 bg-base-200">
    <div class="card-body gap-0 p-[22px]">
      <div class="mb-[18px] flex flex-wrap items-center justify-between gap-2">
        <h2 class="m-0 font-display text-lg font-semibold">Styles you reach for</h2>
        <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
          >By tasting count</span
        >
      </div>
      <div class="flex flex-wrap items-center gap-[22px] max-sm:flex-col max-sm:items-stretch">
        <div class="shrink-0"><DonutChart segments={styleSegments} size={156} /></div>
        <div class="grid min-w-[160px] flex-1 gap-[9px]">
          {#each styleSegments as segment}
            <div class="flex items-center gap-2 text-[11px] text-base-content/60">
              <i class="size-[9px] rounded-[3px]" style={`background:${segment.color}`}></i>{segment.label}<b
                class="ml-auto font-mono text-base-content">{segment.value}</b
              >
            </div>
          {/each}
        </div>
      </div>
    </div>
  </div>

  <div class="card min-h-[280px] border border-base-content/10 bg-base-200">
    <div class="card-body gap-0 p-[22px]">
      <div class="mb-[18px] flex flex-wrap items-center justify-between gap-2">
        <h2 class="m-0 font-display text-lg font-semibold">How you score</h2>
        <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
          >Score distribution</span
        >
      </div>
      <div class="grid gap-[13px]">
        {#each scoreBands as band}
          <div
            class="grid grid-cols-[92px_1fr_28px] items-center gap-3 text-[11px] max-sm:grid-cols-[76px_1fr_24px]"
          >
            <span class="truncate text-base-content/60">{band.label}</span>
            <div class="h-[7px] overflow-hidden rounded-full bg-base-content/5">
              <div
                class="h-full rounded-full transition-[width] duration-500"
                style={`width:${store.tastings.length ? (band.value / store.tastings.length) * 100 : 0}%;background:linear-gradient(90deg,${band.color}88,${band.color})`}
              ></div>
            </div>
            <b class="text-right font-mono text-[11px] font-medium text-base-content">{band.value}</b>
          </div>
        {/each}
      </div>
      <div class="mb-3.5 mt-1 rounded-[11px] border border-base-content/10 bg-base-300/40 px-4 py-3.5">
        <Rating score={store.avgScore} variant="hero" showLabel />
      </div>
      <p
        class="mb-0 mt-[18px] border-l-2 border-primary bg-primary/5 px-4 py-3.5 text-[11px] leading-[1.7] text-base-content/60"
      >
        Your average score is <strong class="text-base-content">{store.avgScore.toFixed(1)}</strong>. A
        generous palate usually means you're noticing the small things.
      </p>
    </div>
  </div>

  <div class="card min-h-[280px] border border-base-content/10 bg-base-200">
    <div class="card-body gap-0 p-[22px]">
      <div class="mb-[18px] flex flex-wrap items-center justify-between gap-2">
        <h2 class="m-0 font-display text-lg font-semibold">Flavours that travel together</h2>
        <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55">Top pairings</span
        >
      </div>
      <div class="grid gap-[13px]">
        {#each pairings as [label, count]}
          <div class="grid grid-cols-[1fr_28px] items-center gap-3 text-[11px]">
            <span class="truncate text-base-content">{label}</span>
            <b class="text-right font-mono text-[11px] font-medium text-base-content">{count}</b>
          </div>
        {/each}
      </div>
      {#if store.tastings.length}
        <p
          class="mb-0 mt-[18px] border-l-2 border-primary bg-primary/5 px-4 py-3.5 text-[11px] leading-[1.7] text-base-content/60"
        >
          Your signature combination is <strong class="text-base-content">{store.topFlavor}</strong> with a
          {store.topStyle.toLowerCase()} — a useful starting point for your next pour.
        </p>
      {:else}
        <p
          class="mb-0 mt-[18px] border-l-2 border-primary bg-primary/5 px-4 py-3.5 text-[11px] leading-[1.7] text-base-content/60"
        >
          Log your first pour and your signature combination will appear here.
        </p>
      {/if}
    </div>
  </div>

  <div class="card min-h-[280px] border border-base-content/10 bg-base-200">
    <div class="card-body gap-0 p-[22px]">
      <div class="mb-[18px] flex flex-wrap items-center justify-between gap-2">
        <h2 class="m-0 font-display text-lg font-semibold">Your top pours</h2>
        <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
          >Averaged across repeats</span
        >
      </div>
      <div class="mt-3.5 flex flex-col gap-[9px]">
        {#each ranked as pour, index (pour.id)}
          <div class="flex items-center gap-[9px] text-[11px]">
            <span class="w-[18px] font-mono text-[11px] font-medium text-accent">{index + 1}</span>
            <span class="flex-1 truncate text-base-content">{pour.name}</span>
            <span class="font-mono text-[10px] text-base-content/55">{pour.times}×</span>
            <Rating score={pour.score} variant="compact" />
          </div>
        {:else}
          <p
            class="m-0 border-l-2 border-primary bg-primary/5 px-4 py-3.5 text-[11px] leading-[1.7] text-base-content/60"
          >
            Log a few tastings and your favourites will appear here.
          </p>
        {/each}
      </div>
    </div>
  </div>
</div>

<Versus {store} />

<div class="card mt-4 border border-base-content/10 bg-base-200">
  <div class="card-body gap-0 px-[22px] py-5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="m-0 font-display text-lg font-semibold">Which did you prefer?</h2>
      <span class="font-mono text-[10px] uppercase tracking-[0.1em] text-base-content/55"
        >{store.duels.length} {store.duels.length === 1 ? 'comparison' : 'comparisons'}</span
      >
    </div>
    {#if duelPair}
      <p class="mb-3 mt-3 text-[11px] text-base-content/60">
        Two pours from your journal. Pick the one you would reach for again.
      </p>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {#each duelPair as option (option.id)}
          <button
            class="grid justify-items-start gap-[7px] rounded-[11px] border border-base-content/15 bg-base-content/5 p-4 text-left text-base-content transition hover:-translate-y-0.5 hover:border-primary/45 hover:bg-primary/5"
            onclick={() => vote(option.id)}
          >
            <span class="size-2.5 rounded-full bg-[var(--mark)]" style={`--mark:${typeAccent(option.type)}`}
            ></span>
            <strong class="font-display text-[17px] font-semibold">{option.name}</strong>
            <small class="text-[10px] leading-normal text-base-content/55">
              {option.type} · {option.flavors.join(', ') || 'no flavours noted'}
            </small>
            <Rating score={option.score} variant="compact" />
          </button>
        {/each}
      </div>
      <button class="btn btn-ghost btn-sm mt-3 self-start text-base-content/60" onclick={nextDuel}>
        Another pair
      </button>
      {#if ladder.length}
        <div class="mt-5 border-t border-base-content/10 pt-4">
          <h3 class="mb-[11px] mt-0 font-display text-sm font-semibold">Your preference ladder</h3>
          {#each ladder as entry (entry.id)}
            <div
              class="mb-2 grid grid-cols-[130px_40px_1fr] items-center gap-2.5 text-[11px] max-sm:grid-cols-[100px_36px_1fr]"
            >
              <span class="truncate">{entry.name}</span>
              <small class="font-mono text-[10px] text-base-content/55">{entry.wins}–{entry.losses}</small>
              <div class="h-[5px] overflow-hidden rounded-full bg-base-content/5">
                <div
                  class="h-full rounded-full bg-linear-to-r from-primary/40 to-accent"
                  style={`width:${Math.round(entry.rate * 100)}%`}
                ></div>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    {:else}
      <p
        class="mb-0 mt-[18px] border-l-2 border-primary bg-primary/5 px-4 py-3.5 text-[11px] leading-[1.7] text-base-content/60"
      >
        Log at least two tastings and you can start comparing them here.
      </p>
    {/if}
  </div>
</div>

<div
  class="card mt-4 flex-row flex-wrap items-center justify-between gap-[18px] border border-base-content/10 bg-base-200 px-[22px] py-[18px]"
>
  <div>
    <p class="m-0 mb-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
      Keep it pouring
    </p>
    <h2 class="m-0 mb-1.5 font-display text-lg font-semibold tracking-[-0.3px]">
      Hopnote stays free and on your device.
    </h2>
    <p class="m-0 text-[11px] text-base-content/60">
      If it has been useful, you can say thanks with a pint — no account, no tracking.
    </p>
  </div>
  <a
    class="btn btn-ghost border border-base-content/15 bg-base-content/5"
    href={SUPPORT_URL}
    target="_blank"
    rel="noopener noreferrer"
  >
    <Icon name="heart" size={15} /> Buy me a pint
  </a>
</div>
