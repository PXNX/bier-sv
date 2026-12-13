<script lang="ts">
  import Icon from './Icon.svelte';
  import { onMount } from 'svelte';
  import {
    notificationState,
    requestNotifications,
    setNotificationPref,
  } from '../pwa/notifications.svelte.ts';

  let { onClose }: { onClose: () => void } = $props();

  let dialogEl = $state<HTMLDialogElement | null>(null);

  onMount(() => {
    dialogEl?.showModal();
  });

  function onBackdrop(event: MouseEvent): void {
    if (event.target === dialogEl) dialogEl?.close();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="modal-pop m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-[480px] overflow-y-auto overscroll-contain rounded-box border border-base-content/15 bg-base-200 p-5 text-base-content shadow-2xl sm:p-8"
  aria-labelledby="notify-title"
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
  <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">Gentle nudges</p>
  <h2 id="notify-title" class="mb-1.5 mt-2 font-display text-[29px] font-semibold tracking-[-1px]">
    Notifications
  </h2>
  <p class="mb-[22px] mt-0 text-xs leading-relaxed text-base-content/60">
    Hopnote has no server — these reminders are scheduled on your device. Nothing about your journal is sent
    anywhere.
  </p>

  {#if !notificationState.supported}
    <div
      class="flex flex-col items-start gap-1.5 rounded-lg border border-base-content/10 bg-base-content/5 p-3 text-xs"
    >
      <strong>Not available here</strong>
      <span class="text-[11px] leading-relaxed text-base-content/60"
        >This browser does not support desktop notifications.</span
      >
    </div>
  {:else if notificationState.permission === 'denied'}
    <div
      class="flex flex-col items-start gap-1.5 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs"
    >
      <strong>Blocked in browser settings</strong>
      <span class="text-[11px] leading-relaxed text-base-content/60"
        >Allow notifications for this site in your browser, then come back to switch them on.</span
      >
    </div>
  {:else if notificationState.permission !== 'granted'}
    <div
      class="flex flex-col items-start gap-1.5 rounded-lg border border-base-content/10 bg-base-content/5 p-3 text-xs"
    >
      <strong>Turn on gentle nudges?</strong>
      <span class="text-[11px] leading-relaxed text-base-content/60"
        >Get a small note when a tasting is saved, a scan succeeds, or at your chosen time each day.</span
      >
    </div>
    <button class="btn btn-primary mt-3.5" onclick={requestNotifications}>
      <Icon name="bell" size={15} /> Allow notifications
    </button>
  {:else}
    <div class="grid gap-1">
      <label
        class="flex cursor-pointer items-center justify-between gap-3.5 border-b border-base-content/10 py-[11px]"
      >
        <span class="grid gap-[3px]">
          <strong class="text-xs font-semibold">Keep notifications on</strong>
          <small class="text-[10px] text-base-content/55">Master switch for all nudges.</small>
        </span>
        <input
          type="checkbox"
          class="peer sr-only"
          checked={notificationState.prefs.enabled}
          onchange={(event) => setNotificationPref('enabled', event.currentTarget.checked)}
        />
        <span
          class="relative h-5 w-9 flex-none rounded-full bg-base-content/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-base-100 after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
        ></span>
      </label>
      <label
        class="flex cursor-pointer items-center justify-between gap-3.5 border-b border-base-content/10 py-[11px]"
      >
        <span class="grid gap-[3px]">
          <strong class="text-xs font-semibold">Saved tastings</strong>
          <small class="text-[10px] text-base-content/55"
            >A quick cheer when a pour lands in your journal.</small
          >
        </span>
        <input
          type="checkbox"
          class="peer sr-only"
          checked={notificationState.prefs.saved}
          onchange={(event) => setNotificationPref('saved', event.currentTarget.checked)}
        />
        <span
          class="relative h-5 w-9 flex-none rounded-full bg-base-content/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-base-100 after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
        ></span>
      </label>
      <label
        class="flex cursor-pointer items-center justify-between gap-3.5 border-b border-base-content/10 py-[11px]"
      >
        <span class="grid gap-[3px]">
          <strong class="text-xs font-semibold">Barcode lookups</strong>
          <small class="text-[10px] text-base-content/55"
            >Confirm when Open Food Facts finds your bottle.</small
          >
        </span>
        <input
          type="checkbox"
          class="peer sr-only"
          checked={notificationState.prefs.scans}
          onchange={(event) => setNotificationPref('scans', event.currentTarget.checked)}
        />
        <span
          class="relative h-5 w-9 flex-none rounded-full bg-base-content/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-base-100 after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
        ></span>
      </label>
      <label
        class="flex cursor-pointer items-center justify-between gap-3.5 border-b border-base-content/10 py-[11px]"
      >
        <span class="grid gap-[3px]">
          <strong class="text-xs font-semibold">Daily tasting reminder</strong>
          <small class="text-[10px] text-base-content/55">A nudge at the time you choose.</small>
        </span>
        <input
          type="checkbox"
          class="peer sr-only"
          checked={notificationState.prefs.reminder}
          onchange={(event) => setNotificationPref('reminder', event.currentTarget.checked)}
        />
        <span
          class="relative h-5 w-9 flex-none rounded-full bg-base-content/20 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-base-100 after:transition-transform peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-primary"
        ></span>
      </label>
      {#if notificationState.prefs.reminder}
        <label class="mt-3 flex items-center justify-between text-[11px] text-base-content/60">
          Remind me at
          <input
            type="time"
            class="h-7 w-auto rounded-field border border-base-content/15 bg-base-content/5 px-2 font-mono text-xs outline-none focus:border-primary/50"
            value={notificationState.prefs.reminderTime}
            onchange={(event) => setNotificationPref('reminderTime', event.currentTarget.value)}
          />
        </label>
      {/if}
    </div>
    <p class="mb-0 mt-3.5 text-[10px] leading-relaxed text-base-content/55">
      The daily reminder fires while Hopnote is open. On supported Android browsers it can also arrive in the
      background.
    </p>
  {/if}

  <div class="mt-[22px] flex justify-end gap-2">
    <button type="button" class="btn btn-ghost" onclick={() => dialogEl?.close()}>Done</button>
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
