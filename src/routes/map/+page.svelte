<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import Icon from '#lib/components/Icon.svelte';
  import { breweryIndex, type BreweryEntry } from '#lib/data/breweries.ts';
  import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';

  // Only houses with a position can be pinned; the atlas carries them all.
  const breweries = breweryIndex().filter((entry) => entry.coords);

  let container: HTMLDivElement | undefined;
  let map: MapLibreMap | null = null;
  let ready = $state(false);
  let failed = $state(false);
  let selected = $state<BreweryEntry | null>(null);
  let query = $state('');
  let locating = $state(false);

  let matches = $derived(
    query.trim().length < 2
      ? []
      : breweries
          .filter((entry) => `${entry.name} ${entry.city}`.toLowerCase().includes(query.trim().toLowerCase()))
          .slice(0, 6),
  );

  function focus(entry: BreweryEntry): void {
    selected = entry;
    if (entry.coords) map?.flyTo({ center: [entry.coords[1], entry.coords[0]], zoom: 12 });
    query = '';
  }

  function locate(): void {
    if (!navigator.geolocation) return;
    locating = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        locating = false;
        map?.flyTo({ center: [position.coords.longitude, position.coords.latitude], zoom: 11 });
      },
      () => {
        locating = false;
      },
      { timeout: 10000 },
    );
  }

  onMount(() => {
    let disposed = false;
    let instance: MapLibreMap | null = null;

    (async () => {
      try {
        const maplibre = await import('maplibre-gl');
        if (disposed || !container) return;
        instance = new maplibre.Map({
          container,
          style: 'https://tiles.openfreemap.org/styles/liberty',
          center: [10.45, 51.16],
          zoom: 5.2,
          attributionControl: { compact: true },
        });
        map = instance;
        instance.addControl(new maplibre.NavigationControl({ showCompass: false }), 'bottom-right');

        instance.on('load', () => {
          if (!instance) return;
          instance.addSource('breweries', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: breweries.map((entry) => ({
                type: 'Feature' as const,
                geometry: {
                  type: 'Point' as const,
                  coordinates: [entry.coords![1], entry.coords![0]],
                },
                properties: {
                  slug: entry.slug,
                  name: entry.name,
                  city: entry.city,
                  beers: entry.beers.length,
                },
              })),
            },
            cluster: true,
            clusterRadius: 45,
            clusterMaxZoom: 11,
          });

          instance.addLayer({
            id: 'clusters',
            type: 'circle',
            source: 'breweries',
            filter: ['has', 'point_count'],
            paint: {
              'circle-color': '#e0a23c',
              'circle-opacity': 0.88,
              'circle-radius': ['step', ['get', 'point_count'], 15, 20, 21, 100, 27],
              'circle-stroke-width': 2,
              'circle-stroke-color': 'rgba(16, 26, 19, 0.7)',
            },
          });
          instance.addLayer({
            id: 'cluster-count',
            type: 'symbol',
            source: 'breweries',
            filter: ['has', 'point_count'],
            layout: {
              'text-field': ['get', 'point_count_abbreviated'],
              'text-size': 12,
              'text-font': ['Noto Sans Bold'],
            },
            paint: { 'text-color': '#101a13' },
          });
          instance.addLayer({
            id: 'brewery-point',
            type: 'circle',
            source: 'breweries',
            filter: ['!', ['has', 'point_count']],
            paint: {
              'circle-color': '#e0a23c',
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 4, 12, 8],
              'circle-stroke-width': 1.5,
              'circle-stroke-color': 'rgba(16, 26, 19, 0.7)',
            },
          });

          instance.on('click', 'clusters', (event) => {
            const feature = instance?.queryRenderedFeatures(event.point, { layers: ['clusters'] })[0];
            if (!feature || !instance) return;
            const source = instance.getSource('breweries') as GeoJSONSource;
            void source.getClusterExpansionZoom(feature.properties.cluster_id as number).then((zoom) => {
              instance?.easeTo({
                center: (feature.geometry as { coordinates: [number, number] }).coordinates,
                zoom,
              });
            });
          });
          instance.on('click', 'brewery-point', (event) => {
            const slug = event.features?.[0]?.properties?.slug;
            selected = breweries.find((entry) => entry.slug === slug) ?? null;
          });
          for (const layer of ['clusters', 'brewery-point']) {
            instance.on('mouseenter', layer, () => {
              if (instance) instance.getCanvas().style.cursor = 'pointer';
            });
            instance.on('mouseleave', layer, () => {
              if (instance) instance.getCanvas().style.cursor = '';
            });
          }

          const wanted = page.url.searchParams.get('brewery');
          const entry = wanted ? breweries.find((brewery) => brewery.slug === wanted) : undefined;
          if (entry) focus(entry);
          ready = true;
        });

        instance.on('error', (event) => {
          if (!ready) failed = true;
          console.warn('Map error', event.error);
        });
      } catch (error) {
        failed = true;
        console.warn('Could not start the map', error);
      }
    })();

    return () => {
      disposed = true;
      instance?.remove();
      map = null;
    };
  });
</script>

<svelte:head>
  <title>Brewery map — Hopnote</title>
  <meta name="description" content="Every brewery in the atlas, pinned on a map of Germany." />
</svelte:head>

<div class="mb-5 flex flex-wrap items-end justify-between gap-4">
  <div>
    <p class="m-0 font-mono text-[10px] uppercase tracking-[0.18em] text-primary">The atlas</p>
    <h1 class="mb-0 mt-2 font-display text-4xl font-semibold tracking-tight lg:text-5xl">
      The brewery <em class="text-primary not-italic">map.</em>
    </h1>
    <p class="mb-0 mt-3 max-w-2xl text-sm leading-relaxed text-base-content/60">
      {breweries.length} houses across Germany. Zoom in to separate them, tap a pin for the brewery, or search for
      one by name or town.
    </p>
  </div>
  <div class="flex flex-wrap items-center gap-2">
    <label
      class="flex min-w-[210px] items-center gap-2 rounded-field border border-base-content/10 bg-base-200 px-2.5 text-base-content/50 focus-within:border-primary/50"
    >
      <Icon name="search" size={15} />
      <input
        bind:value={query}
        placeholder="Search a brewery or town"
        aria-label="Search breweries"
        class="grow text-xs"
      />
    </label>
    <button class="btn btn-sm btn-ghost border border-base-content/15" onclick={locate} disabled={locating}>
      <Icon name="location" size={14} />
      {locating ? 'Locating…' : 'Near me'}
    </button>
  </div>
</div>

{#if matches.length}
  <div class="mb-3 flex flex-wrap gap-1.5">
    {#each matches as entry (entry.slug)}
      <button
        class="btn btn-xs rounded-full border border-base-content/15 bg-base-content/5"
        onclick={() => focus(entry)}
      >
        <Icon name="location" size={11} />
        {entry.name}{#if entry.city}
          <span class="text-base-content/45">· {entry.city}</span>
        {/if}
      </button>
    {/each}
  </div>
{/if}

<div
  class="relative h-[70vh] min-h-[440px] overflow-hidden rounded-box border border-base-content/10 bg-base-200"
>
  <div bind:this={container} class="h-full w-full"></div>

  {#if !ready && !failed}
    <div class="absolute inset-0 grid place-items-center bg-base-200/80">
      <span class="loading loading-spinner loading-lg text-primary" aria-label="Loading the map"></span>
    </div>
  {/if}
  {#if failed}
    <div class="absolute inset-0 grid place-items-center bg-base-200/90 px-6 text-center">
      <div>
        <p class="m-0 font-display text-lg font-semibold">The map could not load.</p>
        <p class="m-0 mt-1 text-xs text-base-content/55">
          It needs a network connection for its tiles. The brewery pages still work offline.
        </p>
      </div>
    </div>
  {/if}

  <div
    class="pointer-events-none absolute left-3 top-3 rounded-lg border border-base-content/10 bg-base-100/85 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/60 backdrop-blur"
  >
    {breweries.length} breweries
  </div>

  {#if selected}
    <div
      class="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-base-content/10 bg-base-200/95 p-4 shadow-xl backdrop-blur"
    >
      <span class="grid size-10 flex-none place-items-center rounded-full bg-primary/10 text-primary">
        <Icon name="location" size={18} />
      </span>
      <div class="min-w-0 flex-1">
        <strong class="block truncate text-sm">{selected.name}</strong>
        <small class="block text-[11px] text-base-content/55">
          {[
            selected.city,
            `${selected.beers.length} ${selected.beers.length === 1 ? 'beer' : 'beers'} in the atlas`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
      </div>
      <button class="btn btn-primary btn-sm" onclick={() => selected && goto(`/brewery/${selected.slug}`)}>
        Open brewery <Icon name="arrow" size={13} />
      </button>
      <button
        class="btn btn-ghost btn-sm btn-square"
        aria-label="Close brewery"
        onclick={() => (selected = null)}
      >
        <Icon name="close" size={15} />
      </button>
    </div>
  {/if}
</div>
