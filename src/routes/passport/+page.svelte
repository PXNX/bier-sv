<script lang="ts">
  import RadarChart from '#lib/components/charts/RadarChart.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import { state as store } from '#lib/store/tastings.svelte.ts';
  import { flavorAccent, formatDate } from '#lib/data/beers.ts';
  import { formatAbv, formatPrice } from '#lib/data/details.ts';
  import { topPours } from '#lib/data/rankings.ts';
  import { paletteArchetype } from '#lib/data/archetype.ts';

  let ranked = $derived(topPours(store.tastings, 8));
  let archetype = $derived(paletteArchetype(store.tastings));
  let rows = $derived([...store.tastings].sort((a, b) => b.createdAt - a.createdAt).slice(0, 40));

  function detail(tasting: (typeof store.tastings)[number]): string {
    const price = formatPrice(tasting.price);
    return [price ? `${price} in a shop` : '', formatAbv(tasting.abv)].filter(Boolean).join(' · ');
  }
</script>

<svelte:head>
  <title>Beer passport — Hopnote</title>
  <meta name="description" content="A print-ready record of your beer tastings." />
</svelte:head>

<div class="mb-5 flex flex-wrap items-center justify-between gap-4 print:hidden">
  <a class="btn btn-ghost btn-sm" href="/insights"><Icon name="arrow" size={15} /> Back to insights</a>
  <div class="flex flex-col items-end gap-2">
    <button class="btn btn-primary btn-sm" onclick={() => window.print()}>
      <Icon name="download" size={15} /> Print / Save as PDF
    </button>
    <p class="m-0 text-right text-[10px] text-base-content/55">
      Choose “Save as PDF” in your browser's print dialog. Nothing leaves this device.
    </p>
  </div>
</div>

<article
  class="card mx-auto max-w-[900px] rounded-2xl border border-base-content/15 bg-base-200 px-6 py-8 sm:px-9"
>
  <header class="flex flex-wrap items-start justify-between gap-6 border-b-2 border-primary pb-5">
    <div>
      <p class="m-0 mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-accent">hopnote</p>
      <h1 class="m-0 mb-1.5 font-display text-[32px] font-semibold tracking-tight">
        Your beer <em class="text-accent">passport.</em>
      </h1>
      <p class="m-0 text-[11px] text-base-content/60">
        A printed record of the pours you decided were worth remembering.
      </p>
    </div>
    <div class="grid min-w-[130px] gap-1 rounded-lg border border-base-content/20 px-3.5 py-3 text-right">
      <span class="font-mono text-[9px] uppercase tracking-wider text-base-content/55">Issued</span>
      <strong class="text-xs">{formatDate(Date.now())}</strong>
      <small class="font-mono text-[9px] text-secondary"
        >{store.tastings.length} {store.tastings.length === 1 ? 'entry' : 'entries'}</small
      >
    </div>
  </header>

  <div class="my-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
    <div class="rounded-lg border border-base-content/10 bg-base-content/[0.02] px-3.5 py-3">
      <span class="block font-mono text-[9px] uppercase tracking-wide text-base-content/55">Tastings</span>
      <strong class="mt-1 block text-sm">{store.tastings.length}</strong>
    </div>
    <div class="rounded-lg border border-base-content/10 bg-base-content/[0.02] px-3.5 py-3">
      <span class="block font-mono text-[9px] uppercase tracking-wide text-base-content/55"
        >Average score</span
      >
      <strong class="mt-1 block text-sm">{store.avgScore.toFixed(1)} / 5</strong>
    </div>
    <div class="rounded-lg border border-base-content/10 bg-base-content/[0.02] px-3.5 py-3">
      <span class="block font-mono text-[9px] uppercase tracking-wide text-base-content/55"
        >Favourite style</span
      >
      <strong class="mt-1 block text-sm">{store.topStyle}</strong>
    </div>
    <div class="rounded-lg border border-base-content/10 bg-base-content/[0.02] px-3.5 py-3">
      <span class="block font-mono text-[9px] uppercase tracking-wide text-base-content/55"
        >Signature flavour</span
      >
      <strong class="mt-1 block text-sm">{store.topFlavor}</strong>
    </div>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-7 rounded-xl border border-base-content/10 p-5">
    <div class="max-w-[320px]">
      <p class="m-0 mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
        Your palate
      </p>
      <h2 class="m-0 mb-1.5 font-display text-xl font-semibold">{archetype.name}</h2>
      <p class="m-0 text-[11px] leading-relaxed text-base-content/60">{archetype.tagline}</p>
      <div class="mt-3 flex flex-wrap gap-1.5">
        {#each store.flavorCounts.slice(0, 6) as item}
          <span class="badge badge-ghost gap-1.5 border-base-content/10 px-2 text-[9px] text-base-content/60">
            <i class="size-1.5 rounded-full" style={`background:${flavorAccent(item.id)}`}></i>{item.id} · {item.count}
          </span>
        {/each}
      </div>
    </div>
    <RadarChart values={store.axisProfile} size={200} />
  </div>

  <section class="mt-7">
    <div class="mb-2.5 flex items-baseline justify-between gap-3 border-b border-base-content/10 pb-2">
      <h2 class="m-0 font-display text-base font-semibold">Best loved</h2>
      <span class="font-mono text-[9px] text-base-content/55">Averaged across repeat pours</span>
    </div>
    <div class="overflow-x-auto print:overflow-visible">
      <table class="w-full border-collapse text-[10px]">
        <thead>
          <tr>
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >#</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Beer</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Pours</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Score</th
            >
          </tr>
        </thead>
        <tbody>
          {#each ranked as pour, index (pour.id)}
            <tr>
              <td class="border-b border-base-content/10 px-2 py-2 font-mono align-top text-accent"
                >{index + 1}</td
              >
              <td class="border-b border-base-content/10 px-2 py-2 align-top">{pour.name}</td>
              <td class="border-b border-base-content/10 px-2 py-2 align-top">{pour.times}</td>
              <td class="border-b border-base-content/10 px-2 py-2 font-mono align-top text-accent">
                {pour.score.toFixed(1)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section class="mt-7">
    <div class="mb-2.5 flex items-baseline justify-between gap-3 border-b border-base-content/10 pb-2">
      <h2 class="m-0 font-display text-base font-semibold">Tasting ledger</h2>
      <span class="font-mono text-[9px] text-base-content/55">Newest first · up to 40 entries</span>
    </div>
    <div class="overflow-x-auto print:overflow-visible">
      <table class="w-full border-collapse text-[10px]">
        <thead>
          <tr>
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Date</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Beer</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Style</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Flavours</th
            >
            <th
              class="border-b border-base-content/10 px-2 py-2 text-left font-mono text-[9px] font-normal uppercase tracking-wide text-base-content/55"
              >Score</th
            >
          </tr>
        </thead>
        <tbody>
          {#each rows as tasting (tasting.id)}
            <tr>
              <td class="border-b border-base-content/10 px-2 py-2 font-mono align-top text-accent">
                {formatDate(tasting.createdAt)}
              </td>
              <td class="border-b border-base-content/10 px-2 py-2 align-top">
                {tasting.name}
                {#if tasting.brewery}<small class="mt-0.5 block text-[9px] text-base-content/55"
                    >{tasting.brewery}</small
                  >{/if}
                {#if detail(tasting)}<small class="mt-0.5 block text-[9px] text-base-content/55"
                    >{detail(tasting)}</small
                  >{/if}
                {#if tasting.notes}<small class="mt-0.5 block text-[9px] italic text-base-content/55"
                    >“{tasting.notes}”</small
                  >{/if}
              </td>
              <td class="border-b border-base-content/10 px-2 py-2 align-top">{tasting.type}</td>
              <td class="border-b border-base-content/10 px-2 py-2 align-top">{tasting.flavors.join(', ')}</td
              >
              <td class="border-b border-base-content/10 px-2 py-2 font-mono align-top text-accent">
                {Number(tasting.score).toFixed(1)}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <footer
    class="mt-7 border-t border-base-content/10 pt-3 text-center font-mono text-[9px] text-base-content/55"
  >
    Printed from Hopnote. Every tasting stays on this device — no account, no cloud, no tracking.
  </footer>
</article>

<style>
  @media print {
    @page {
      size: A4;
      margin: 14mm;
    }

    :global(html),
    :global(body) {
      background: #fff !important;
      color: #141414 !important;
      color-scheme: light;
    }

    :global(aside[aria-label='Sidebar']),
    :global(header.sticky),
    :global(nav.dock) {
      display: none !important;
    }

    :global(main) {
      margin: 0 !important;
      max-width: none !important;
      padding: 0 !important;
    }

    article,
    article * {
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }

    article {
      margin: 0;
      max-width: none;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: #fff;
      box-shadow: none;
      color: #141414;
    }

    article :global(h1),
    article :global(h2),
    article :global(strong),
    article :global(td) {
      color: #141414 !important;
    }

    article :global(em),
    article :global(td:first-child),
    article :global(td:last-child) {
      color: #8a5a12 !important;
    }

    article :global(small),
    article :global(.badge),
    article :global(footer) {
      color: #555 !important;
    }

    article :global(header) {
      border-bottom-color: #8a5a12 !important;
    }

    article :global(table),
    article :global(th),
    article :global(td),
    article :global(header),
    article :global(footer) {
      border-color: #c8c8c8 !important;
    }

    article :global(svg text) {
      fill: #555 !important;
    }

    article :global(svg polygon[fill='none']) {
      stroke: #ccc !important;
    }

    article :global(svg line) {
      stroke: #ddd !important;
    }
  }
</style>
