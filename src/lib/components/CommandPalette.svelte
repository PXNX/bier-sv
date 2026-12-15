<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';
  import { navigate, pathFor } from '#lib/navigation.ts';
  import { userState } from '#lib/store/user.svelte.ts';
  import { openBackup, openForm, openNotifications, openScanner } from '#lib/store/ui.svelte.ts';

  let { onClose }: { onClose: () => void } = $props();

  type Command = { id: string; label: string; group: string; hint?: string; run: () => void };

  const views: { id: string; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'discover', label: 'Discover' },
    { id: 'journal', label: 'Journal' },
    { id: 'saved', label: 'Saved pours' },
    { id: 'insights', label: 'Insights' },
    { id: 'year', label: 'Year in review' },
    { id: 'map', label: 'Brewery map' },
    { id: 'passport', label: 'Beer passport' },
    { id: 'changelog', label: 'Changelog' },
  ];

  let commands = $derived.by(() => {
    const list: Command[] = views.map((view) => ({
      id: `go-${view.id}`,
      label: `Go to ${view.label}`,
      group: 'Navigate',
      hint: pathFor(view.id),
      run: () => navigate(view.id),
    }));
    list.push(
      { id: 'new', label: 'Log a tasting', group: 'Do', hint: 'N', run: openForm },
      { id: 'scan', label: 'Scan a barcode', group: 'Do', run: openScanner },
      { id: 'notifications', label: 'Notification settings', group: 'Do', run: openNotifications },
      { id: 'backup', label: 'Back up or restore', group: 'Do', run: openBackup },
    );
    if (userState.user) {
      list.push({
        id: 'sign-out',
        label: `Sign out (${userState.user.name})`,
        group: 'Account',
        run: () => userState.signOut(),
      });
    }
    return list;
  });

  let query = $state('');
  let active = $state(0);
  let dialogEl = $state<HTMLDialogElement | null>(null);
  let inputEl = $state<HTMLInputElement | null>(null);

  let results = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    // Ignore spaces and punctuation as well, so "backup" finds "Back up or restore".
    const compact = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, '');
    const compactNeedle = compact(needle);
    return commands.filter((command) => {
      const haystack = `${command.label} ${command.group} ${command.hint ?? ''}`;
      return (
        haystack.toLowerCase().includes(needle) ||
        (compactNeedle.length >= 3 && compact(haystack).includes(compactNeedle))
      );
    });
  });

  function choose(command: Command | undefined): void {
    if (!command) return;
    dialogEl?.close();
    command.run();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      active = Math.min(active + 1, results.length - 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      active = Math.max(active - 1, 0);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[active]);
    }
  }

  function onBackdrop(event: MouseEvent): void {
    if (event.target === dialogEl) dialogEl?.close();
  }

  onMount(() => {
    dialogEl?.showModal();
    inputEl?.focus();
  });
</script>

<dialog
  bind:this={dialogEl}
  class="m-0 mx-auto mt-[12vh] w-[min(560px,calc(100vw-2rem))] rounded-box border border-base-content/15 bg-base-200 p-0 text-base-content shadow-2xl"
  aria-label="Command palette"
  onclick={onBackdrop}
  onclose={onClose}
>
  <div class="flex items-center gap-3 border-b border-base-content/10 px-4">
    <span class="text-base-content/50"><Icon name="search" size={16} /></span>
    <input
      bind:this={inputEl}
      bind:value={query}
      class="w-full bg-transparent py-4 text-sm outline-none placeholder:text-base-content/40"
      placeholder="Jump to a page or run an action…"
      aria-label="Search commands"
      autocomplete="off"
      spellcheck="false"
      oninput={() => (active = 0)}
      onkeydown={onKeydown}
    />
    <kbd class="kbd kbd-sm hidden sm:inline-flex">esc</kbd>
  </div>

  <ul class="max-h-[min(420px,60vh)] overflow-y-auto p-2" role="listbox" aria-label="Commands">
    {#each results as command, index (command.id)}
      <li>
        <button
          class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm {index === active
            ? 'bg-primary/15 text-base-content'
            : 'text-base-content/70 hover:bg-base-content/5'}"
          role="option"
          aria-selected={index === active}
          onmouseenter={() => (active = index)}
          onclick={() => choose(command)}
        >
          <span class="min-w-0 flex-1 truncate">{command.label}</span>
          <span class="font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/40"
            >{command.hint ?? command.group}</span
          >
        </button>
      </li>
    {:else}
      <li class="px-3 py-8 text-center text-xs text-base-content/50">No command matches “{query}”.</li>
    {/each}
  </ul>

  <p
    class="m-0 flex items-center gap-3 border-t border-base-content/10 px-4 py-2 font-mono text-[9px] uppercase tracking-[0.12em] text-base-content/40"
  >
    <span>↑↓ move</span><span>↵ run</span><span class="ml-auto">Hopnote</span>
  </p>
</dialog>
