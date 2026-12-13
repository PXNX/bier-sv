<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import BeerGlass from '../components/BeerGlass.svelte';

  let {
    message = 'Something went wrong.',
    status = 500,
    onReset,
  }: {
    message?: string;
    status?: number;
    onReset: () => void;
  } = $props();
  const sampleBeer = { name: 'Stout', accent: '#7b5138', style: 'Stout', type: 'Stout' };
</script>

<div class="flex min-h-[62vh] flex-col items-center justify-center px-5 py-10 text-center">
  <div class="relative mx-auto mb-6 h-[170px] w-[200px]" aria-hidden="true">
    <div class="absolute inset-x-5 inset-y-2.5 rounded-full bg-radial from-primary/10 to-transparent"></div>
    <span
      class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 scale-[3] text-primary opacity-[0.08]"
    >
      <Icon name="hop" size={56} />
    </span>
    <div class="absolute bottom-0 left-1/2 -translate-x-1/2">
      <BeerGlass beer={sampleBeer} size="drawer" />
    </div>
    <span class="absolute right-1.5 top-2 font-mono text-[11px] font-medium text-base-content/55"
      >{status}</span
    >
  </div>
  <p class="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.15em] text-primary">A spilled pint</p>
  <h1 class="mb-0 mt-2.5 font-display text-[clamp(30px,4vw,46px)] font-semibold tracking-[-0.045em]">
    We lost the <em class="italic text-primary">plot.</em>
  </h1>
  <p class="mx-auto mb-0 mt-3.5 max-w-[470px] text-[13px] leading-relaxed text-base-content/60">
    {message} Your journal is safe on this device — try loading the view again.
  </p>
  <div class="mt-7 flex flex-wrap justify-center gap-2.5">
    <button class="btn btn-primary" onclick={onReset}>
      Start over <Icon name="arrow" size={15} />
    </button>
  </div>
</div>
