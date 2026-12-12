<script lang="ts">
  import { onMount } from 'svelte';
  import BeerGlass from './BeerGlass.svelte';
  import Icon from './Icon.svelte';
  import { typeAccent } from '../data/beers.ts';
  import type { Tasting } from '../types';

  let { beer, onDone }: { beer: Tasting; onDone: () => void } = $props();

  let glass = $derived({ ...beer, accent: typeAccent(beer.type) });

  onMount(() => {
    const timer = setTimeout(onDone, 2200);
    return () => clearTimeout(timer);
  });
</script>

<div
  class="celebrate-overlay pointer-events-none fixed inset-0 z-[68] grid place-items-center bg-black/30 backdrop-blur-[2px]"
  role="status"
  aria-live="polite"
>
  <div
    class="celebrate-card rounded-[18px] border border-primary/30 bg-base-200/95 px-[26px] pb-[22px] pt-[18px] text-center shadow-[0_24px_70px_rgba(0,0,0,0.45)]"
  >
    <div class="relative mx-auto mb-1.5 h-[142px] w-[100px]">
      <span class="spark spark-a absolute text-primary" aria-hidden="true"
        ><Icon name="spark" size={16} /></span
      >
      <span class="spark spark-b absolute text-primary" aria-hidden="true"
        ><Icon name="spark" size={12} /></span
      >
      <span class="spark spark-c absolute text-primary" aria-hidden="true"><Icon name="hop" size={16} /></span
      >
      <BeerGlass beer={glass} size="drawer" pouring />
    </div>
    <p class="m-0 font-display text-xl tracking-[-0.4px]">Cheers — logged!</p>
    <p class="mt-1 text-[11px] text-base-content/60">{beer.name}</p>
  </div>
</div>

<style>
  .celebrate-overlay {
    animation: pour-fade 0.22s ease both;
  }
  .celebrate-card {
    animation: pour-rise 0.4s cubic-bezier(0.18, 0.9, 0.3, 1.2) both;
  }
  .spark {
    opacity: 0;
    animation: pour-spark 1.4s ease-out both;
  }
  .spark-a {
    top: 8px;
    left: -30px;
    animation-delay: 0.5s;
  }
  .spark-b {
    top: 34px;
    right: -26px;
    animation-delay: 0.72s;
  }
  .spark-c {
    top: -12px;
    right: 2px;
    animation-delay: 0.95s;
  }
  @keyframes pour-fade {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  @keyframes pour-rise {
    from {
      opacity: 0;
      transform: translateY(18px) scale(0.96);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
  @keyframes pour-spark {
    0% {
      opacity: 0;
      transform: translateY(8px) scale(0.5) rotate(-20deg);
    }
    40% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform: translateY(-22px) scale(1.1) rotate(20deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .celebrate-overlay,
    .celebrate-card,
    .spark {
      animation-duration: 0.01ms;
      animation-iteration-count: 1;
    }
    .spark {
      opacity: 0;
    }
  }
</style>
