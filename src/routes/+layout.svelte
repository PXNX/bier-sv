<script lang="ts">
  import { onMount } from 'svelte';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { replaceState } from '$app/navigation';
  import '../lib/styles/theme.css';
  import Icon from '#lib/components/Icon.svelte';
  import GoogleSignIn from '#lib/components/GoogleSignIn.svelte';
  import InstallPrompt from '#lib/pwa/InstallPrompt.svelte';
  import { initInstallPrompt } from '#lib/pwa/install.svelte.ts';
  import { initNotifications, notifySaved, notifyScan } from '#lib/pwa/notifications.svelte.ts';
  import { state as store } from '#lib/store/tastings.svelte.ts';
  import { achievementsState } from '#lib/store/achievements.svelte.ts';
  import { userState } from '#lib/store/user.svelte.ts';
  import {
    ui,
    openForm,
    openFormWith,
    closeForm,
    openScanner,
    closeScanner,
    openNotifications,
    closeNotifications,
    openPalette,
    closePalette,
    openBackup,
    closeBackup,
    celebratePour,
    endPour,
    closeBeer,
    notify,
    clearToast,
  } from '#lib/store/ui.svelte.ts';

  import { navigate, pathFor } from '#lib/navigation.ts';
  import { prefillFromBeer } from '#lib/data/prefill.ts';
  import { achievementLabel, earnedAchievements } from '#lib/data/achievements.ts';
  import { SUPPORT_URL } from '#lib/data/support.ts';
  import type { TastingDraft, TastingPrefill, ViewId } from '#lib/types.ts';

  let { children }: { children: Snippet } = $props();

  type NavItem = {
    id: ViewId;
    label: string;
    icon: 'overview' | 'discover' | 'journal' | 'saved' | 'insights';
  };
  const navigation: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'discover', label: 'Discover', icon: 'discover' },
    { id: 'journal', label: 'Journal', icon: 'journal' },
    { id: 'saved', label: 'Saved', icon: 'saved' },
    { id: 'insights', label: 'Insights', icon: 'insights' },
  ];

  const titles: Record<string, string> = {
    '/': 'Overview',
    '/discover': 'Discover',
    '/journal': 'Journal',
    '/saved': 'Saved',
    '/insights': 'Insights',
    '/year': 'Year in review',
    '/map': 'Brewery map',
    '/changelog': 'Changelog',
    '/passport': 'Beer passport',
  };
  let known = $derived(page.url.pathname in titles || page.url.pathname.startsWith('/brewery/'));
  let current = $derived({
    label: page.url.pathname.startsWith('/brewery/')
      ? 'Brewery'
      : (titles[page.url.pathname] ?? 'Page not found'),
  });
  let savedCount = $derived(store.favorites.length);

  /** Desktop users can fold the sidebar down to an icon rail to reclaim width. */
  let collapsed = $state(false);

  function toggleSidebar(): void {
    collapsed = !collapsed;
    try {
      localStorage.setItem('hopnote.sidebar.collapsed', collapsed ? '1' : '0');
    } catch {
      /* storage may be unavailable; the rail still works for this session */
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (ui.showPalette) closePalette();
      else openPalette();
      return;
    }
    const target = event.target as HTMLElement | null;
    const typing = !!target?.closest('input, textarea, select, [contenteditable="true"]');
    if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
    if (ui.showForm || ui.showScanner || ui.showPalette || ui.showNotifications || ui.selectedBeer) return;
    if (event.key === 'n') {
      event.preventDefault();
      openForm();
    } else if (event.key === '/') {
      event.preventDefault();
      openPalette();
    }
  }

  onMount(() => {
    try {
      collapsed = localStorage.getItem('hopnote.sidebar.collapsed') === '1';
    } catch {
      /* keep the expanded default */
    }
    initInstallPrompt();
    const stopNotifications = initNotifications();
    document.addEventListener('keydown', onKeydown);
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      });
    }
    return () => {
      stopNotifications();
      document.removeEventListener('keydown', onKeydown);
    };
  });

  $effect(() => {
    if (page.url.pathname !== '/discover') ui.search = '';
  });

  // Keep the achievement record of whoever is signed in in step with the journal.
  $effect(() => {
    achievementsState.sync(userState.user?.id ?? null, store.tastings);
  });

  // App shortcuts in the installed PWA deep-link straight into a flow. Clear the
  // parameter afterwards so reloading does not reopen the dialog or the camera.
  $effect(() => {
    const params = page.url.searchParams;
    if (!params.has('scan') && !params.has('new')) return;
    if (params.has('scan')) openScanner();
    else openForm();
    replaceState(page.url.pathname, page.state);
  });

  function saveTasting(draft: TastingDraft): void {
    const editingId = ui.editingId;
    if (editingId) {
      store.updateTasting(editingId, draft);
      closeForm();
      notify('Tasting updated');
      return;
    }
    const before = earnedAchievements(store.tastings);
    const saved = store.addTasting(draft);
    const fresh = earnedAchievements(store.tastings).find((id) => !before.includes(id));
    closeForm();
    notify(fresh ? `New achievement — ${achievementLabel(fresh)}` : 'Tasting saved to your journal');
    notifySaved(draft.name);
    celebratePour(saved);
  }

  function handleScan(prefill: TastingPrefill): void {
    ui.scanPrefill = prefill;
    closeScanner();
    ui.showForm = true;
    notify(
      prefill.name ? `Found ${prefill.name} — check the details` : 'EAN saved — add the rest of your review',
    );
    notifyScan(prefill.name);
  }
</script>

<div class="min-h-dvh">
  <a
    href="#main"
    class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-base-200 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-base-content"
    >Skip to content</a
  >
  <aside
    class="fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-base-content/10 bg-base-200/95 backdrop-blur transition-[width] duration-200 lg:flex {collapsed
      ? 'w-20 px-2 py-5'
      : 'w-64 px-3 py-5'}"
    aria-label="Sidebar"
  >
    <a class="flex items-center gap-3 px-2" href="/" aria-label="Hopnote home">
      <span class="grid size-9 flex-none place-items-center rounded-xl bg-primary text-primary-content"
        ><Icon name="hop" size={19} /></span
      >
      {#if !collapsed}
        <span class="font-display text-2xl font-semibold tracking-tight"
          >hop<em class="text-primary not-italic">note</em></span
        >
      {/if}
    </a>

    {#if !collapsed}<p
        class="mb-2 mt-8 px-3 font-mono text-[9px] uppercase tracking-[0.16em] text-base-content/55"
      >
        Tasting room
      </p>{/if}

    <nav aria-label="Primary navigation">
      <ul class="flex w-full flex-col gap-1">
        {#each navigation as item}
          {@const active = pathFor(item.id) === page.url.pathname}
          <li>
            <button
              class="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-[13px] font-semibold {active
                ? 'border-primary/25 bg-primary/10 text-base-content'
                : 'border-transparent text-base-content/60 hover:bg-base-content/5 hover:text-base-content'}"
              class:justify-center={collapsed}
              title={collapsed ? item.label : undefined}
              aria-current={active ? 'page' : undefined}
              aria-label={collapsed ? item.label : undefined}
              onclick={() => navigate(item.id)}
            >
              <Icon name={item.icon} size={18} />
              {#if !collapsed}
                {item.label}
                {#if item.id === 'saved' && savedCount}
                  <span class="badge badge-ghost badge-xs ml-auto font-mono">{savedCount}</span>
                {/if}
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    </nav>

    <div class="flex-1"></div>

    {#if !collapsed}
      <div class="card mx-1 mt-4 border border-base-content/10 bg-base-content/5 p-4">
        <p class="mb-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-base-content/55">
          A note on taste
        </p>
        <p class="text-[11px] leading-relaxed text-base-content/60">
          The best beers are the ones you can describe. Give each pour a few flavours and patterns will start
          to appear.
        </p>
      </div>
    {/if}

    <a
      class="mx-1 mt-4 inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-[11px] font-semibold text-accent hover:border-primary"
      href={SUPPORT_URL}
      target="_blank"
      rel="noopener noreferrer"
      class:justify-center={collapsed}
      aria-label="Buy me a pint"
    >
      <Icon name="heart" size={14} />{#if !collapsed}
        Buy me a pint{/if}
    </a>

    <a
      class="mx-1 mt-2 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold text-base-content/50 hover:bg-base-content/5 hover:text-base-content"
      href="/changelog"
      class:justify-center={collapsed}
      aria-label="Changelog"
    >
      <Icon name="clock" size={14} />{#if !collapsed}
        Changelog{/if}
    </a>

    <button
      class="mx-1 mt-2 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold text-base-content/50 hover:bg-base-content/5 hover:text-base-content"
      class:justify-center={collapsed}
      aria-label="Backup and restore"
      title="Backup and restore"
      onclick={openBackup}
    >
      <Icon name="download" size={14} />{#if !collapsed}
        Backup{/if}
    </button>

    <div class="mt-3 flex items-center justify-between px-2">
      {#if !collapsed}
        <span class="font-mono text-[9px] uppercase tracking-[0.14em] text-base-content/50"
          >Saved on this device</span
        >
      {/if}
      <button
        class="btn btn-ghost btn-xs btn-square"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        onclick={toggleSidebar}
      >
        <span class="transition-transform duration-200 {collapsed ? 'rotate-180' : ''}"
          ><Icon name="arrow" size={14} /></span
        >
      </button>
    </div>
  </aside>

  <div class="app-content {collapsed ? 'lg:pl-20' : 'lg:pl-64'} transition-[padding] duration-200">
    <header
      class="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-base-content/10 bg-base-100/80 px-4 backdrop-blur lg:px-6"
    >
      <a class="flex items-center gap-2 lg:hidden" href="/" aria-label="Hopnote home">
        <span class="grid size-7 place-items-center rounded-lg bg-primary text-primary-content"
          ><Icon name="hop" size={15} /></span
        >
        <span class="font-display text-lg font-semibold tracking-tight"
          >hop<em class="text-primary not-italic">note</em></span
        >
      </a>
      <div class="hidden min-w-0 items-center gap-2 lg:flex">
        <span class="text-sm font-semibold">{current.label}</span>
        <span class="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-base-content/50"
          >/ {known ? page.url.pathname.replace(/^\//, '') || 'overview' : '404'}</span
        >
      </div>
      <div class="flex-1"></div>
      <button
        class="btn btn-ghost btn-sm hidden gap-2 lg:inline-flex"
        onclick={openPalette}
        aria-label="Open the command palette"
        title="Command palette (Ctrl+K)"
      >
        <Icon name="search" size={15} />
        <span class="font-mono text-[10px] text-base-content/50">⌘K</span>
      </button>
      <GoogleSignIn />
      <button
        class="btn btn-ghost btn-sm btn-square"
        aria-label="View saved pours"
        title="Saved pours"
        onclick={() => navigate('saved')}
      >
        <Icon name="heart" size={17} />
      </button>
      <button
        class="btn btn-ghost btn-sm btn-square"
        aria-label="Scan a barcode"
        title="Scan a barcode"
        onclick={openScanner}
      >
        <Icon name="scan" size={17} />
      </button>
      <button
        class="btn btn-ghost btn-sm btn-square"
        aria-label="Notification settings"
        title="Notifications"
        onclick={openNotifications}
      >
        <Icon name="bell" size={17} />
      </button>
      <button class="btn btn-primary btn-sm" onclick={openForm}>
        <Icon name="plus" size={15} /> <span class="hidden sm:inline">New tasting</span>
      </button>
    </header>

    <main id="main" class="mx-auto w-full max-w-[1500px] px-4 py-6 pb-24 lg:px-8 lg:pb-10">
      <svelte:boundary>
        {@render children()}

        {#snippet failed(error, reset)}
          <div class="mx-auto flex max-w-xl flex-col items-start gap-4 py-24">
            <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-base-content/55">
              A spilled pint
            </p>
            <h1 class="font-display text-4xl font-semibold">
              We lost the <em class="text-primary not-italic">plot.</em>
            </h1>
            <p class="text-base-content/60">
              {error instanceof Error ? error.message : 'Something went wrong.'} Your journal is safe on this device.
            </p>
            <button
              class="btn btn-primary"
              onclick={() => {
                reset();
                navigate('overview');
              }}>Start over</button
            >
          </div>
        {/snippet}
      </svelte:boundary>
    </main>
  </div>

  <nav
    class="fixed inset-x-0 bottom-0 z-30 flex border-t border-base-content/10 bg-base-200/95 backdrop-blur lg:hidden"
    aria-label="Mobile navigation"
  >
    {#each navigation as item}
      {@const active = pathFor(item.id) === page.url.pathname}
      <button
        class="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold {active
          ? 'text-primary'
          : 'text-base-content/50'}"
        aria-current={active ? 'page' : undefined}
        onclick={() => navigate(item.id)}
      >
        <Icon name={item.icon} size={20} />
        <span>{item.label}</span>
      </button>
    {/each}
  </nav>
</div>

{#if ui.showForm}
  {#await import('#lib/components/NewTastingModal.svelte') then { default: NewTastingModal }}
    <NewTastingModal
      onClose={closeForm}
      onSave={saveTasting}
      onScan={openScanner}
      {store}
      prefill={ui.scanPrefill}
      suspended={ui.showScanner}
      editing={!!ui.editingId}
    />
  {/await}
{/if}

{#if ui.showScanner}
  {#await import('#lib/components/EanScannerModal.svelte') then { default: EanScannerModal }}
    <EanScannerModal onClose={closeScanner} onDetected={handleScan} />
  {/await}
{/if}

{#if ui.showNotifications}
  {#await import('#lib/components/NotificationSettings.svelte') then { default: NotificationSettings }}
    <NotificationSettings onClose={closeNotifications} />
  {/await}
{/if}

{#if ui.selectedBeer}
  {#await import('#lib/components/DetailDrawer.svelte') then { default: DetailDrawer }}
    <DetailDrawer
      beer={ui.selectedBeer}
      {store}
      onClose={closeBeer}
      onLog={(beer) => {
        store.unwish(beer.id);
        openFormWith(prefillFromBeer(beer));
      }}
    />
  {/await}
{/if}

{#if ui.showBackup}
  {#await import('#lib/components/BackupModal.svelte') then { default: BackupModal }}
    <BackupModal onClose={closeBackup} />
  {/await}
{/if}

{#if ui.showPalette}
  {#await import('#lib/components/CommandPalette.svelte') then { default: CommandPalette }}
    <CommandPalette onClose={closePalette} />
  {/await}
{/if}

{#if ui.toast}
  <div
    class="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6"
    role="status"
  >
    <div
      class="pointer-events-auto flex items-center gap-3 rounded-box border border-base-content/10 bg-base-200 px-4 py-2.5 text-sm shadow-lg"
    >
      <span>{ui.toast}</span>
      {#if ui.toastAction}
        <button
          class="btn btn-ghost btn-xs"
          onclick={() => {
            ui.toastAction?.run();
            clearToast();
          }}>{ui.toastAction.label}</button
        >
      {/if}
    </div>
  </div>
{/if}

{#if ui.celebrate}
  {#await import('#lib/components/PourCelebration.svelte') then { default: PourCelebration }}
    <PourCelebration beer={ui.celebrate} onDone={endPour} />
  {/await}
{/if}

<InstallPrompt />
