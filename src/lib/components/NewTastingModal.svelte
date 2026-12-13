<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { flavorAccent, flavors, selectableTypes } from '../data/beers.ts';
  import { suggestFlavors } from '../data/suggestions.ts';
  import Icon from './Icon.svelte';
  import RatingInput from './RatingInput.svelte';
  import type { HopnoteState } from '../store/tastings.svelte.ts';
  import type { TastingDraft, TastingPrefill } from '../types';

  let {
    onClose,
    onSave,
    onScan,
    store,
    prefill = null,
    suspended = false,
    editing = false,
  }: {
    onClose: () => void;
    onSave: (draft: TastingDraft) => void;
    onScan: () => void;
    store: HopnoteState;
    prefill?: TastingPrefill | null;
    suspended?: boolean;
    editing?: boolean;
  } = $props();

  function initialDraft(prefill: TastingPrefill | null): TastingDraft {
    return {
      name: prefill?.name || '',
      type: prefill?.type || 'Lager',
      score: prefill?.score ?? 4,
      flavors: [...(prefill?.flavors || [])],
      notes: prefill?.notes || '',
      ean: prefill?.ean || null,
      brewery: prefill?.brewery || '',
      image: prefill?.image || null,
      quantity: prefill?.quantity || '',
      price: prefill?.price ?? null,
      abv: prefill?.abv ?? null,
    };
  }

  let draft = $state<TastingDraft>(untrack(() => initialDraft(prefill)));
  let typeInfo = $derived(selectableTypes.find((type) => type.id === draft.type) || selectableTypes[0]);
  let suggestions = $derived(suggestFlavors(store.tastings, draft.flavors, draft.type));

  // The scanner can be opened while this dialog stays on screen — apply the
  // result as soon as it arrives without wiping the flavours already picked.
  $effect(() => {
    const next = prefill;
    if (!next) return;
    if (next.name !== undefined) draft.name = next.name;
    if (next.type !== undefined) draft.type = next.type;
    if (next.notes !== undefined) draft.notes = next.notes;
    if (next.ean !== undefined) draft.ean = next.ean;
    if (next.brewery !== undefined) draft.brewery = next.brewery;
    if (next.image !== undefined) draft.image = next.image;
    if (next.quantity !== undefined) draft.quantity = next.quantity;
    if (next.flavors !== undefined) draft.flavors = [...next.flavors];
    if (next.score !== undefined) draft.score = next.score;
    if (next.price !== undefined) draft.price = next.price;
    if (next.abv !== undefined) draft.abv = next.abv;
  });

  function clearScan(): void {
    draft.ean = null;
    draft.brewery = '';
    draft.image = null;
    draft.quantity = '';
  }

  function toggleFlavor(id: string): void {
    draft.flavors = draft.flavors.includes(id)
      ? draft.flavors.filter((flavor) => flavor !== id)
      : [...draft.flavors, id];
  }

  function submit(): void {
    if (!draft.flavors.length) return;
    onSave(draft);
  }

  let dialogEl = $state<HTMLDialogElement | null>(null);

  onMount(() => {
    dialogEl?.showModal();
    dialogEl?.querySelector<HTMLInputElement>('#tasting-name')?.focus();
  });

  function requestClose(): void {
    dialogEl?.close();
  }

  function onBackdrop(event: MouseEvent): void {
    if (event.target === dialogEl) requestClose();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="modal-pop m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[780px] overflow-y-auto overscroll-contain rounded-box border border-base-content/15 bg-base-200 p-0 text-base-content shadow-2xl"
  aria-labelledby="new-tasting-title"
  onclick={onBackdrop}
  onclose={onClose}
>
  <div class="p-5 sm:p-8">
    <button
      class="btn btn-ghost btn-sm btn-circle absolute right-4 top-4"
      aria-label="Close"
      onclick={requestClose}
    >
      <Icon name="close" size={18} />
    </button>
    <p class="font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
      {editing ? 'Your journal' : 'New tasting'}
    </p>
    <h2
      id="new-tasting-title"
      class="mt-2 pr-10 font-display text-2xl font-semibold tracking-tight sm:text-3xl"
    >
      {editing ? 'Edit this memory' : 'Log a flavour memory'}
    </h2>
    <p class="mb-5 mt-1.5 max-w-2xl text-sm leading-relaxed text-base-content/60">
      {editing
        ? 'Adjust the flavours, score or note — the details you already saved stay in place.'
        : 'Start with the style, then pick every flavour that stood out. The numbers are optional — the taste is the point.'}
    </p>

    {#if draft.ean}
      <div class="mb-4 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
        {#if draft.image}<img
            src={draft.image}
            alt=""
            loading="lazy"
            decoding="async"
            class="size-9 flex-none rounded-md bg-[#f7efe0] object-contain"
          />{/if}
        <div class="grid min-w-0 flex-1 gap-0.5">
          <strong class="truncate text-xs">{draft.brewery || draft.name || 'Scanned bottle'}</strong>
          <small class="truncate font-mono text-[10px] text-base-content/55"
            >EAN {draft.ean}{draft.quantity ? ` · ${draft.quantity}` : ''}</small
          >
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-sm btn-circle"
          aria-label="Remove scanned product"
          title="Remove scanned product"
          onclick={clearScan}><Icon name="close" size={15} /></button
        >
      </div>
    {/if}

    <form
      onsubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <label class="mb-1 block text-xs font-bold text-base-content/60" for="tasting-name"
            >Beer name <small class="font-normal text-base-content/55">optional</small></label
          >
          <input
            id="tasting-name"
            class="w-full rounded-field border border-base-content/15 bg-base-content/5 px-3 py-2 text-sm text-base-content outline-none placeholder:text-base-content/50 focus:border-primary/50"
            bind:value={draft.name}
            placeholder="e.g. Velvet Season"
          />
        </div>
        <div class="grid gap-1.5">
          <label class="mb-1 block text-xs font-bold text-base-content/60" for="tasting-type">Beer type</label
          >
          <select
            id="tasting-type"
            class="w-full rounded-field border border-base-content/15 bg-base-content/5 px-3 py-2 text-sm text-base-content outline-none focus:border-primary/50"
            bind:value={draft.type}
          >
            {#each selectableTypes as type}<option value={type.id}>{type.label}</option>{/each}
          </select>
          <small class="text-[10px] leading-relaxed text-base-content/55">{typeInfo.description}</small>
        </div>
      </div>

      {#if !editing}
        <button
          type="button"
          class="btn btn-ghost btn-sm mt-1 -ml-2 gap-1.5 text-accent"
          onclick={onScan}
          disabled={suspended}
        >
          <Icon name="scan" size={14} /> Scan a bottle label
        </button>
      {/if}

      <fieldset class="mt-5 min-w-0">
        <legend class="mb-2 text-xs font-bold text-base-content/60">
          What did it taste like? <span class="font-normal text-base-content/55">choose one or more</span>
        </legend>
        {#if suggestions.length}
          <div
            class="mb-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-primary/25 bg-primary/5 px-2.5 py-2"
          >
            <span class="mr-0.5 font-mono text-[9px] uppercase tracking-[0.07em] text-base-content/55"
              >{draft.flavors.length ? 'Goes with your picks' : 'Common in this style'}</span
            >
            {#each suggestions as id}
              <button
                type="button"
                class="badge badge-sm gap-1.5 border-base-content/15 bg-base-content/5 px-2 py-1 text-[10px] font-semibold text-base-content/60 hover:border-primary/40 hover:text-base-content"
                onclick={() => toggleFlavor(id)}
              >
                <i class="size-1.5 rounded-full bg-[var(--chip-dot)]" style={`--chip-dot:${flavorAccent(id)}`}
                ></i>{id}
              </button>
            {/each}
          </div>
        {/if}
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {#each flavors as flavor}
            <button
              type="button"
              class="rounded-lg border px-3 py-2.5 text-left transition-colors {draft.flavors.includes(
                flavor.id,
              )
                ? 'border-primary/60 bg-primary/15 text-base-content'
                : 'border-base-content/10 bg-base-content/5 text-base-content/60 hover:border-primary/40'}"
              onclick={() => toggleFlavor(flavor.id)}
            >
              <strong class="block text-[11px]">{flavor.id}</strong>
              <small class="mt-0.5 block text-[9px] text-base-content/55">{flavor.hint}</small>
            </button>
          {/each}
        </div>
        {#if !draft.flavors.length}
          <p class="mt-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
            Pick at least one flavour to save this tasting.
          </p>
        {/if}
      </fieldset>

      <div class="mt-5 grid gap-1.5">
        <span class="mb-1 block text-xs font-bold text-base-content/60">Flavour score</span>
        <RatingInput bind:value={draft.score} />
      </div>

      <div class="mt-4 grid gap-1.5">
        <label class="mb-1 block text-xs font-bold text-base-content/60" for="tasting-notes"
          >Tasting note <small class="font-normal text-base-content/55">optional</small></label
        >
        <textarea
          id="tasting-notes"
          class="min-h-24 w-full rounded-field border border-base-content/15 bg-base-content/5 px-3 py-2 text-sm leading-relaxed text-base-content outline-none placeholder:text-base-content/50 focus:border-primary/50"
          bind:value={draft.notes}
          placeholder="What made this one memorable?"></textarea>
      </div>

      <div class="mt-4 grid gap-4 sm:grid-cols-2">
        <div class="grid gap-1.5">
          <label class="mb-1 block text-xs font-bold text-base-content/60" for="tasting-price"
            >Shop price <small class="font-normal text-base-content/55">optional</small></label
          >
          <input
            id="tasting-price"
            class="w-full rounded-field border border-base-content/15 bg-base-content/5 px-3 py-2 text-sm text-base-content outline-none placeholder:text-base-content/50 focus:border-primary/50"
            type="number"
            min="0"
            step="0.01"
            inputmode="decimal"
            bind:value={draft.price}
            placeholder="3.50"
          />
          <small class="text-[10px] leading-relaxed text-base-content/55"
            >What you paid for the bottle or can in a shop — not a bar or restaurant price.</small
          >
        </div>
        <div class="grid gap-1.5">
          <label class="mb-1 block text-xs font-bold text-base-content/60" for="tasting-abv"
            >Strength <small class="font-normal text-base-content/55">optional</small></label
          >
          <input
            id="tasting-abv"
            class="w-full rounded-field border border-base-content/15 bg-base-content/5 px-3 py-2 text-sm text-base-content outline-none placeholder:text-base-content/50 focus:border-primary/50"
            type="number"
            min="0"
            max="100"
            step="0.1"
            inputmode="decimal"
            bind:value={draft.abv}
            placeholder="5.2"
          />
        </div>
      </div>

      <div class="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" class="btn btn-ghost" onclick={requestClose}>Cancel</button>
        <button type="submit" class="btn btn-primary" disabled={!draft.flavors.length}>
          <Icon name={editing ? 'check' : 'plus'} size={15} />
          {editing ? 'Save changes' : 'Save tasting'}
        </button>
      </div>
    </form>
  </div>
</dialog>

<style>
  dialog::backdrop {
    background: color-mix(in oklab, var(--color-base-100) 70%, transparent);
    backdrop-filter: blur(4px);
    overscroll-behavior: contain;
  }
  .modal-pop {
    animation: pop-in 0.24s ease both;
  }
  @keyframes pop-in {
    from {
      opacity: 0;
      scale: 0.97;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .modal-pop {
      animation-duration: 0.01ms;
      animation-iteration-count: 1;
    }
  }
</style>
