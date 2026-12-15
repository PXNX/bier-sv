<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { PUBLIC_GOOGLE_CLIENT_ID } from '$app/env/public';
  import Icon from './Icon.svelte';
  import { userState } from '#lib/store/user.svelte.ts';
  import { notify } from '#lib/store/ui.svelte.ts';

  type CredentialResponse = { credential?: string };
  type GoogleIdentity = {
    accounts: {
      id: {
        initialize(options: { client_id: string; callback: (response: CredentialResponse) => void }): void;
        renderButton(parent: HTMLElement, options: Record<string, unknown>): void;
      };
    };
  };

  // Google Identity Services only needs the public client id; without one the
  // app still works, the sign-in entry just explains that it is not set up.
  const clientId = PUBLIC_GOOGLE_CLIENT_ID;
  const SCRIPT_ID = 'google-identity-services';

  let open = $state(false);
  let root: HTMLDivElement | undefined = $state();
  let slot: HTMLDivElement | undefined = $state();

  let initials = $derived(
    (userState.user?.name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join(''),
  );

  function google(): GoogleIdentity | undefined {
    return (globalThis as { google?: GoogleIdentity }).google;
  }

  function handleCredential(response: CredentialResponse): void {
    if (!response.credential) return;
    const user = userState.signIn(response.credential);
    open = false;
    notify(user ? `Signed in as ${user.name}` : 'Could not read the Google account details');
  }

  function renderButton(): void {
    const identity = google();
    if (!identity || !slot || !clientId) return;
    identity.accounts.id.initialize({ client_id: clientId, callback: handleCredential });
    identity.accounts.id.renderButton(slot, {
      type: 'standard',
      theme: 'filled_black',
      size: 'medium',
      shape: 'pill',
      text: 'signin_with',
      logo_alignment: 'center',
    });
  }

  function loadScript(): void {
    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (google()) renderButton();
      else existing.addEventListener('load', renderButton, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', renderButton, { once: true });
    document.head.appendChild(script);
  }

  async function toggle(): Promise<void> {
    open = !open;
    if (!open) return;
    if (!clientId) {
      notify('Google sign-in is not configured in this build');
      return;
    }
    // The Google button renders into the menu, so wait for it to be in the DOM.
    await tick();
    loadScript();
  }

  function onDocumentClick(event: MouseEvent): void {
    if (open && root && !root.contains(event.target as Node)) open = false;
  }

  onMount(() => {
    document.addEventListener('click', onDocumentClick);
    return () => document.removeEventListener('click', onDocumentClick);
  });
</script>

<div class="relative" bind:this={root}>
  <button
    class="btn btn-ghost btn-sm {userState.user ? 'btn-circle' : ''}"
    aria-label={userState.user ? `Account: ${userState.user.name}` : 'Sign in with Google'}
    aria-expanded={open}
    title={userState.user ? userState.user.name : 'Sign in'}
    onclick={toggle}
  >
    {#if userState.user?.picture}
      <img
        class="size-6 rounded-full border border-base-content/15"
        src={userState.user.picture}
        alt=""
        referrerpolicy="no-referrer"
      />
    {:else if userState.user}
      <span
        class="grid size-6 place-items-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary"
        >{initials}</span
      >
    {:else}
      <Icon name="user" size={16} /><span class="hidden sm:inline">Sign in</span>
    {/if}
  </button>

  {#if open}
    <div
      class="absolute right-0 top-full z-50 mt-2 w-72 rounded-box border border-base-content/10 bg-base-200 p-4 shadow-xl"
    >
      {#if userState.user}
        <div class="flex items-center gap-3">
          {#if userState.user.picture}
            <img
              class="size-10 rounded-full border border-base-content/10"
              src={userState.user.picture}
              alt=""
              referrerpolicy="no-referrer"
            />
          {:else}
            <span
              class="grid size-10 flex-none place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary"
              >{initials}</span
            >
          {/if}
          <div class="min-w-0">
            <strong class="block truncate text-sm">{userState.user.name}</strong>
            <small class="block truncate text-[11px] text-base-content/55">{userState.user.email}</small>
          </div>
        </div>
        <p class="mt-3 text-[11px] leading-relaxed text-base-content/50">
          Your achievements are recorded under this account on this device.
        </p>
        <button
          class="btn btn-ghost btn-sm mt-3 w-full"
          onclick={() => {
            userState.signOut();
            open = false;
          }}
        >
          Sign out
        </button>
      {:else}
        <p class="m-0 text-sm font-semibold">Sign in with Google</p>
        <p class="mb-3 mt-1 text-[11px] leading-relaxed text-base-content/55">
          Keep your achievements under your name. Your journal stays on this device.
        </p>
        <div bind:this={slot}></div>
        {#if !clientId}
          <p
            class="m-0 rounded-lg bg-base-content/5 px-3 py-2 text-[11px] leading-relaxed text-base-content/55"
          >
            Google sign-in is not configured in this build.
          </p>
        {/if}
      {/if}
    </div>
  {/if}
</div>
