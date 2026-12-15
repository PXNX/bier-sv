<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import {
    backupFileName,
    backupSummary,
    createBackup,
    parseBackup,
    type Backup,
  } from '#lib/store/backup.ts';
  import { achievementsState } from '#lib/store/achievements.svelte.ts';
  import { state as store } from '#lib/store/tastings.svelte.ts';
  import { notify } from '#lib/store/ui.svelte.ts';

  let { onClose }: { onClose: () => void } = $props();

  let dialogEl = $state<HTMLDialogElement | null>(null);
  let pending = $state<Backup | null>(null);
  let error = $state('');

  onMount(() => dialogEl?.showModal());

  function download(): void {
    const backup = createBackup({ ...store.snapshot(), achievements: achievementsState.snapshot() });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = backupFileName(backup.exportedAt);
    link.click();
    URL.revokeObjectURL(url);
    notify('Backup downloaded - keep it somewhere safe');
  }

  async function pick(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const parsed = parseBackup(await file.text());
    if (!parsed) {
      pending = null;
      error = 'That file is not a Hopnote backup.';
      return;
    }
    error = '';
    pending = parsed;
  }

  function restore(): void {
    if (!pending) return;
    const tastings = store.merge(pending.journal);
    const badges = achievementsState.merge(pending.achievements);
    pending = null;
    const parts: string[] = [];
    if (tastings) parts.push(`${tastings} new ${tastings === 1 ? 'tasting' : 'tastings'}`);
    if (badges) parts.push(`${badges} ${badges === 1 ? 'badge' : 'badges'}`);
    notify(parts.length ? `Backup restored - ${parts.join(', ')}` : 'Backup restored - nothing new to add');
    onClose();
  }

  function onBackdrop(event: MouseEvent): void {
    if (event.target === dialogEl) dialogEl?.close();
  }
</script>

<dialog
  bind:this={dialogEl}
  class="m-0 mx-auto mt-[10vh] w-[min(520px,calc(100vw-2rem))] rounded-box border border-base-content/15 bg-base-200 p-0 text-base-content shadow-2xl"
  aria-label="Backup and restore"
  onclick={onBackdrop}
  onclose={onClose}
>
  <div class="border-b border-base-content/10 px-5 py-4">
    <p class="m-0 font-mono text-[9px] uppercase tracking-[0.16em] text-base-content/50">This device</p>
    <h2 class="m-0 mt-1 font-display text-xl font-semibold">Backup &amp; restore</h2>
  </div>

  <div class="flex flex-col gap-4 p-5">
    <p class="m-0 text-xs leading-relaxed text-base-content/60">
      Your journal lives only in this browser. Download a backup before clearing site data or switching
      devices. Restoring adds the file's entries to what is already here - nothing is overwritten.
    </p>

    <div class="rounded-xl border border-base-content/10 bg-base-content/[0.02] p-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <strong class="block text-sm">Download a backup</strong>
          <small class="text-[11px] text-base-content/55"
            >{store.tastings.length} tastings · {store.favorites.length + store.wishlist.length} saved pours</small
          >
        </div>
        <button class="btn btn-primary btn-sm" onclick={download}>
          <Icon name="download" size={15} /> Download
        </button>
      </div>
    </div>

    <div class="rounded-xl border border-base-content/10 bg-base-content/[0.02] p-4">
      <strong class="block text-sm">Restore from a file</strong>
      <small class="mt-1 block text-[11px] text-base-content/55">Pick a hopnote-backup-*.json file.</small>
      <label class="btn btn-outline btn-sm mt-3">
        Choose a backup file
        <input class="sr-only" type="file" accept="application/json,.json" onchange={pick} />
      </label>

      {#if error}
        <p class="m-0 mt-3 text-[11px] text-error">{error}</p>
      {/if}
      {#if pending}
        {@const summary = backupSummary(pending)}
        <div class="mt-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5">
          <p class="m-0 text-[11px] leading-relaxed">
            Found <strong>{summary.tastings}</strong> tastings, <strong>{summary.favourites}</strong>
            favourites and <strong>{summary.wanted}</strong> want-to-try beers{pending.exportedAt
              ? ` from ${new Date(pending.exportedAt).toLocaleDateString()}`
              : ''}.
          </p>
          <button class="btn btn-primary btn-xs mt-2" onclick={restore}>Add them to this device</button>
        </div>
      {/if}
    </div>
  </div>

  <div class="flex justify-end border-t border-base-content/10 px-5 py-3">
    <button class="btn btn-ghost btn-sm" onclick={() => dialogEl?.close()}>Close</button>
  </div>
</dialog>
