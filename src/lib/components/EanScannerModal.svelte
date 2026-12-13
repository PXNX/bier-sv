<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import {
    isValidGtin,
    looksLikeBeer,
    lookupOpenFoodFacts,
    normalizeEan,
    productToDraft,
  } from '../data/ean.ts';
  import type { OpenFoodFactsProduct, TastingPrefill } from '../types';

  type Phase = 'starting' | 'scanning' | 'manual' | 'looking-up' | 'found' | 'missing' | 'error';

  let {
    onClose,
    onDetected,
  }: {
    onClose: () => void;
    onDetected: (draft: TastingPrefill) => void;
  } = $props();

  let videoEl = $state<HTMLVideoElement | null>(null);
  let manualCode = $state('');
  // starting → scanning | manual → looking-up → found | missing | error
  let phase = $state<Phase>('starting');
  let product = $state<OpenFoodFactsProduct | null>(null);
  let activeCode = $state('');
  let message = $state('');
  let valid = $state(true);

  let stream: MediaStream | null = null;
  let detector: BarcodeDetector | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let lookupController: AbortController | null = null;
  let busy = false;
  let lastSeen = '';
  let destroyed = false;
  let dialogEl = $state<HTMLDialogElement | null>(null);

  function stopCamera(): void {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    detector = null;
    if (stream) {
      stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
      stream = null;
    }
    if (videoEl) videoEl.srcObject = null;
  }

  async function startCamera(): Promise<void> {
    stopCamera();
    phase = 'starting';
    message = '';

    if (!navigator.mediaDevices?.getUserMedia) {
      phase = 'manual';
      message = 'Camera access is not available here. Enter the EAN printed on the label instead.';
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (destroyed) {
        stopCamera();
        return;
      }
      if (videoEl) {
        videoEl.srcObject = stream;
        await videoEl.play().catch(() => {});
      }

      if (typeof window.BarcodeDetector !== 'undefined') {
        let formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'gtin_14'];
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats?.();
          if (supported) formats = formats.filter((format) => supported.includes(format));
        } catch {
          /* Fall through with the default list. */
        }
        if (formats.length) {
          detector = new window.BarcodeDetector({ formats });
          phase = 'scanning';
          timer = setInterval(scanFrame, 350);
          return;
        }
      }

      stopCamera();
      phase = 'manual';
      message =
        'Live barcode scanning is not supported in this browser. Enter the EAN from the label instead.';
    } catch (error: unknown) {
      stopCamera();
      phase = 'manual';
      message =
        (error as DOMException)?.name === 'NotAllowedError'
          ? 'Camera permission was declined. Enter the EAN from the label instead.'
          : 'The camera could not be started. Enter the EAN from the label instead.';
    }
  }

  async function scanFrame(): Promise<void> {
    if (!detector || !videoEl || busy || phase !== 'scanning' || videoEl.readyState < 2) return;
    busy = true;
    try {
      const codes = await detector.detect(videoEl);
      const raw = codes?.[0]?.rawValue;
      if (raw && raw !== lastSeen) {
        lastSeen = raw;
        await useCode(raw);
      }
    } catch {
      /* A frame can fail while the camera is focusing — keep trying. */
    } finally {
      busy = false;
    }
  }

  async function useCode(raw: string): Promise<void> {
    const code = normalizeEan(raw);
    if (!code) return;

    stopCamera();
    activeCode = code;
    manualCode = code;
    valid = isValidGtin(code);
    phase = 'looking-up';
    message = '';
    product = null;

    lookupController?.abort();
    lookupController = new AbortController();
    try {
      const found = await lookupOpenFoodFacts(code, { signal: lookupController.signal });
      if (destroyed) return;
      product = found;
      phase = found ? 'found' : 'missing';
      message = found
        ? looksLikeBeer(found)
          ? ''
          : 'Open Food Facts lists this outside beer — check that it is the right product.'
        : 'No product matched this EAN in Open Food Facts.';
    } catch (error) {
      if (destroyed || (error as DOMException)?.name === 'AbortError') return;
      phase = 'error';
      message = 'Could not reach Open Food Facts. Check your connection and try again.';
    }
  }

  function submitManual(event: SubmitEvent): void {
    event.preventDefault();
    useCode(manualCode);
  }

  function confirm(): void {
    onDetected(productToDraft(product, activeCode));
  }

  function again(): void {
    stopCamera();
    product = null;
    activeCode = '';
    manualCode = '';
    message = '';
    valid = true;
    lastSeen = '';
    startCamera();
  }

  function onBackdrop(event: MouseEvent): void {
    if (event.target === dialogEl) dialogEl?.close();
  }

  onMount(() => {
    dialogEl?.showModal();
    startCamera();
  });

  onDestroy(() => {
    destroyed = true;
    stopCamera();
    lookupController?.abort();
  });
</script>

<dialog
  bind:this={dialogEl}
  class="modal-pop m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[520px] overflow-y-auto overscroll-contain rounded-box border border-base-content/15 bg-base-200 p-5 text-base-content shadow-2xl sm:p-8"
  aria-labelledby="scan-title"
  onclick={onBackdrop}
  onclose={onClose}
>
  <button
    class="btn btn-ghost btn-sm btn-circle absolute right-4 top-4"
    aria-label="Close"
    onclick={() => dialogEl?.close()}
  >
    <Icon name="close" size={18} />
  </button>
  <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">Barcode lookup</p>
  <h2 id="scan-title" class="mb-1.5 mt-2 font-display text-[29px] font-semibold tracking-[-1px]">
    Scan a bottle
  </h2>
  <p class="mb-[22px] mt-0 text-xs leading-relaxed text-base-content/60">
    Point the camera at the EAN on the label, or type the number by hand. We look it up in Open Food Facts and
    fill in what we can.
  </p>

  <div
    class="relative h-[210px] overflow-hidden rounded-xl border border-base-content/15 bg-[#0c130d]"
    class:hidden={phase !== 'starting' && phase !== 'scanning'}
  >
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={videoEl} autoplay playsinline muted class="h-full w-full object-cover"></video>
    <div
      class="absolute inset-x-[46px] inset-y-[26px] rounded-[10px] border-2 border-primary/75 shadow-[0_0_0_100vmax_rgba(6,10,7,0.28)]"
      aria-hidden="true"
    ></div>
    {#if phase === 'starting' || phase === 'scanning'}
      <p
        class="absolute inset-x-0 bottom-3 m-0 text-center font-mono text-[11px] tracking-[0.04em] text-[#f3e3c0]"
      >
        {phase === 'starting' ? 'Starting the camera…' : 'Looking for a barcode…'}
      </p>
    {/if}
  </div>

  {#if phase === 'looking-up'}
    <div class="mt-[18px] flex items-center gap-2.5 text-xs text-base-content/60">
      <span
        class="size-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary"
        aria-hidden="true"
      ></span>
      Looking up {activeCode}…
    </div>
  {/if}

  {#if phase === 'found' && product}
    <div class="mt-4 flex items-center gap-3.5 rounded-xl border border-primary/35 bg-primary/[0.06] p-3.5">
      {#if product.image}
        <img
          src={product.image}
          alt=""
          loading="lazy"
          decoding="async"
          class="size-16 flex-none rounded-lg bg-[#f7efe0] object-contain"
        />
      {/if}
      <div class="min-w-0">
        <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">
          {product.brand || 'Open Food Facts'}
        </p>
        <h3 class="mb-1 mt-[3px] text-[15px] font-semibold">{product.name || 'Unnamed product'}</h3>
        <p class="m-0 font-mono text-[10px] text-base-content/55">
          {product.quantity || 'Size unknown'} · EAN {activeCode}
        </p>
        {#if message}<p class="mb-0 mt-1.5 text-[10px] text-primary">{message}</p>{/if}
      </div>
    </div>
  {/if}

  {#if phase === 'missing' || phase === 'error'}
    <div
      class="mt-4 flex flex-col items-start gap-1 rounded-lg border border-base-content/10 bg-base-content/5 p-3.5 text-[11px]"
    >
      <strong class="text-xs">{phase === 'error' ? 'Lookup failed' : 'No match yet'}</strong>
      <span class="text-base-content/60">{message}</span>
      <small class="text-[10px] text-base-content/55"
        >EAN {activeCode} will still be saved with your tasting.</small
      >
    </div>
  {/if}

  {#if phase === 'manual' || phase === 'starting' || phase === 'scanning' || phase === 'looking-up'}
    <form class="mt-[18px] grid gap-2 border-t border-base-content/15 pt-4" onsubmit={submitManual}>
      <label for="scan-code" class="text-[11px] font-bold text-base-content/60"
        >EAN on the label <small class="font-normal text-base-content/55">8–14 digits</small></label
      >
      <div class="flex gap-[9px]">
        <input
          id="scan-code"
          class="min-w-0 flex-1 rounded-field border border-base-content/15 bg-base-content/5 px-3 py-2 font-mono text-xs text-base-content outline-none placeholder:text-base-content/50 focus:border-primary/50"
          inputmode="numeric"
          autocomplete="off"
          bind:value={manualCode}
          placeholder="e.g. 4006381333931"
        />
        <button type="submit" class="btn btn-primary" disabled={!manualCode.trim() || phase === 'looking-up'}>
          Look up
        </button>
      </div>
      {#if !valid && manualCode}
        <p class="mb-0 mt-2 text-[10px] text-primary">
          Check the digits — that code may not have a valid check digit.
        </p>
      {/if}
      {#if message && phase === 'manual'}<p class="mb-0 mt-2 text-[10px] text-primary">{message}</p>{/if}
    </form>
  {/if}

  <div class="mt-[22px] flex justify-end gap-2">
    {#if phase === 'found' || phase === 'missing' || phase === 'error'}
      <button type="button" class="btn btn-ghost" onclick={again}>Scan another</button>
      <button type="button" class="btn btn-primary" onclick={confirm}>
        <Icon name="plus" size={15} /> Add review
      </button>
    {:else}
      <button type="button" class="btn btn-ghost" onclick={() => dialogEl?.close()}>Cancel</button>
      <button type="button" class="btn btn-outline" onclick={startCamera} disabled={phase === 'starting'}>
        Use camera
      </button>
    {/if}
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
