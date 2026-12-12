<script lang="ts">
  import { glassFills, ratingTone } from '../data/rating.ts';

  let {
    score,
    variant = 'badge',
    showNumber = true,
    showLabel = false,
  }: {
    score: number;
    variant?: 'badge' | 'hero' | 'compact';
    showNumber?: boolean;
    showLabel?: boolean;
  } = $props();

  const uid = $props.id();
  const GLASS = 'M4 2h8.5l-.9 13.2A2.4 2.4 0 0 1 9.2 17.5H6.8a2.4 2.4 0 0 1-2.4-2.3L3.5 2H4Z';

  let value = $derived(Math.min(5, Math.max(0, Number(score) || 0)));
  let tone = $derived(ratingTone(value));
  let fills = $derived(glassFills(value));
</script>

<div
  class="inline-flex items-center gap-2.5 {variant === 'hero' ? 'flex-wrap gap-x-3.5 gap-y-2' : ''}"
  style={`--rating:${tone.color};--rating-soft:${tone.soft}`}
  role="img"
  aria-label={`${value.toFixed(1)} out of 5 — ${tone.label}`}
>
  <span class="inline-flex items-end gap-0.5 {variant === 'hero' ? 'gap-1' : ''}" aria-hidden="true">
    {#each fills as fill, index}
      <svg
        class="overflow-visible {variant === 'hero'
          ? 'h-7 w-[22px]'
          : variant === 'compact'
            ? 'h-3.5 w-[11px]'
            : 'h-[17px] w-[13px]'}"
        viewBox="0 0 16 20"
      >
        <defs>
          <clipPath id={`rating-fill-${uid}-${index}`}><path d={GLASS} /></clipPath>
        </defs>
        <path class="glass-empty" d={GLASS} />
        <g clip-path={`url(#rating-fill-${uid}-${index})`}>
          <rect class="glass-beer" x="0" y="0" width={fill * 16} height="20" />
          <path class="glass-head" d={`M0 ${4 - fill * 2}h16v3H0Z`} />
        </g>
        <path class="glass-outline" d={GLASS} />
      </svg>
    {/each}
  </span>

  {#if showNumber}
    <span
      class="tone-number font-display font-semibold tracking-tight {variant === 'hero'
        ? 'text-[38px]'
        : 'text-base'}">{value.toFixed(1)}</span
    >
  {/if}
  {#if showLabel}
    <span
      class="tone-label font-mono text-[9px] font-medium uppercase tracking-[0.09em] {variant === 'hero'
        ? 'text-[10px]'
        : ''}">{tone.label}</span
    >
  {/if}

  {#if variant === 'hero'}
    <div
      class="relative h-2 flex-[1_0_100%] overflow-hidden rounded-full bg-base-content/10 shadow-[inset_0_1px_2px_rgba(0,0,0,0.35)]"
      aria-hidden="true"
    >
      <span
        class="meter-fill block h-full rounded-full transition-[width] duration-700 ease-out"
        style={`width:${(value / 5) * 100}%`}
      ></span>
      <span class="meter-ticks absolute inset-0"></span>
    </div>
  {/if}
</div>

<style>
  .glass-empty {
    fill: rgba(244, 234, 205, 0.07);
  }
  .glass-beer {
    fill: var(--rating);
    filter: drop-shadow(0 0 3px var(--rating-soft));
  }
  .glass-head {
    fill: rgba(255, 255, 255, 0.5);
  }
  .glass-outline {
    fill: none;
    stroke: rgba(244, 234, 205, 0.42);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .tone-number {
    color: var(--rating);
  }
  .tone-label {
    color: var(--rating-soft);
  }
  .meter-fill {
    background: linear-gradient(90deg, var(--rating-soft), var(--rating));
    box-shadow: 0 0 14px var(--rating);
  }
  .meter-ticks {
    background: repeating-linear-gradient(
      90deg,
      transparent 0 calc(20% - 1px),
      rgba(18, 26, 21, 0.7) calc(20% - 1px) 20%
    );
  }
</style>
