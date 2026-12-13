<script lang="ts">
  import { glassFills, ratingTone } from '../data/rating.ts';

  let {
    value = $bindable(4),
  }: {
    value: number;
  } = $props();

  let track: HTMLDivElement;
  let dragging = $state(false);
  let preview = $state<number | null>(null);

  let shown = $derived(Math.min(5, Math.max(1, preview ?? value)));
  let tone = $derived(ratingTone(shown));
  let fills = $derived(glassFills(shown));
  let percent = $derived(((shown - 1) / 4) * 100);

  function clamp(next: number): number {
    return Math.min(5, Math.max(1, Math.round(next * 10) / 10));
  }

  function fromPointer(event: PointerEvent): void {
    const bounds = track.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    value = clamp(1 + fraction * 4);
  }

  function onPointerDown(event: PointerEvent): void {
    dragging = true;
    track.setPointerCapture(event.pointerId);
    fromPointer(event);
  }

  function onPointerMove(event: PointerEvent): void {
    const bounds = track.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width));
    preview = Math.round((1 + fraction * 4) * 10) / 10;
    if (dragging) fromPointer(event);
  }

  function onPointerUp(): void {
    dragging = false;
  }

  function onKeyDown(event: KeyboardEvent): void {
    const steps: Record<string, number> = {
      ArrowRight: 0.1,
      ArrowUp: 0.1,
      ArrowLeft: -0.1,
      ArrowDown: -0.1,
      PageUp: 0.5,
      PageDown: -0.5,
    };
    if (event.key in steps) {
      event.preventDefault();
      value = clamp(value + steps[event.key]);
    } else if (event.key === 'Home') {
      event.preventDefault();
      value = 1;
    } else if (event.key === 'End') {
      event.preventDefault();
      value = 5;
    }
  }
</script>

<div
  class="rounded-xl border border-base-content/15 bg-base-content/5 px-4 pb-3 pt-4"
  style={`--rating:${tone.color};--rating-soft:${tone.soft}`}
>
  <div class="flex items-center gap-2.5">
    <span class="score-value font-display text-3xl font-semibold leading-none"
      >{shown.toFixed(1)}<small class="ml-0.5 text-xs text-base-content/55">/5</small></span
    >
    <span class="score-word font-mono text-[10px] font-medium uppercase tracking-[0.1em]">{tone.label}</span>
    <span class="ml-auto inline-flex items-end gap-0.5" aria-hidden="true">
      {#each fills as fill, index}
        <svg viewBox="0 0 16 20" class="h-4 w-3 overflow-visible">
          <defs>
            <clipPath id={`input-fill-${index}`}
              ><path
                d="M4 2h8.5l-.9 13.2A2.4 2.4 0 0 1 9.2 17.5H6.8a2.4 2.4 0 0 1-2.4-2.3L3.5 2H4Z"
              /></clipPath
            >
          </defs>
          <path
            class="glass-empty"
            d="M4 2h8.5l-.9 13.2A2.4 2.4 0 0 1 9.2 17.5H6.8a2.4 2.4 0 0 1-2.4-2.3L3.5 2H4Z"
          />
          <g clip-path={`url(#input-fill-${index})`}>
            <rect class="glass-beer" x="0" y="0" width={fill * 16} height="20" />
          </g>
          <path
            class="glass-outline"
            d="M4 2h8.5l-.9 13.2A2.4 2.4 0 0 1 9.2 17.5H6.8a2.4 2.4 0 0 1-2.4-2.3L3.5 2H4Z"
          />
        </svg>
      {/each}
    </span>
  </div>

  <div
    class="track relative mt-2.5 h-9 cursor-pointer touch-none outline-none"
    bind:this={track}
    role="slider"
    tabindex="0"
    aria-label="Flavour score"
    aria-valuemin="1"
    aria-valuemax="5"
    aria-valuenow={value}
    aria-valuetext={`${value.toFixed(1)} out of 5, ${ratingTone(value).label}`}
    onpointerdown={onPointerDown}
    onpointermove={onPointerMove}
    onpointerup={onPointerUp}
    onpointercancel={onPointerUp}
    onpointerleave={() => (preview = null)}
    onkeydown={onKeyDown}
  >
    <span class="track-glow" style={`width:${percent}%`}></span>
    <span class="track-fill" style={`width:${percent}%`}></span>
    <span class="track-thumb" style={`left:${percent}%`}>
      <svg viewBox="0 0 16 20" aria-hidden="true">
        <path d="M4 2h8.5l-.9 13.2A2.4 2.4 0 0 1 9.2 17.5H6.8a2.4 2.4 0 0 1-2.4-2.3L3.5 2H4Z" />
      </svg>
    </span>
  </div>

  <div
    class="flex justify-between font-mono text-[9px] uppercase tracking-[0.08em] text-base-content/55"
    aria-hidden="true"
  >
    <span>Session</span><span>Solid</span><span>Standout</span>
  </div>
</div>

<style>
  .score-value {
    color: var(--rating);
  }
  .score-word {
    color: var(--rating-soft);
  }
  .glass-empty {
    fill: rgba(244, 234, 205, 0.07);
  }
  .glass-beer {
    fill: var(--rating);
    filter: drop-shadow(0 0 3px var(--rating-soft));
  }
  .glass-outline {
    fill: none;
    stroke: rgba(244, 234, 205, 0.42);
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .track::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 14px;
    height: 8px;
    border-radius: 99px;
    background: rgba(255, 255, 255, 0.07);
    box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.45);
  }
  .track-glow {
    position: absolute;
    top: 8px;
    left: 0;
    height: 20px;
    border-radius: 99px;
    background: var(--rating);
    opacity: 0.2;
    filter: blur(9px);
  }
  .track-fill {
    position: absolute;
    top: 14px;
    left: 0;
    height: 8px;
    border-radius: 99px;
    background: linear-gradient(90deg, var(--rating-soft), var(--rating));
    box-shadow: 0 0 12px var(--rating-soft);
  }
  .track-thumb {
    position: absolute;
    top: 2px;
    display: grid;
    place-items: center;
    width: 26px;
    height: 32px;
    border: 1px solid var(--rating-soft);
    border-radius: 8px;
    background: var(--color-base-300, #2a3a2e);
    box-shadow:
      0 5px 14px rgba(0, 0, 0, 0.45),
      0 0 16px var(--rating-soft);
    transform: translateX(-50%);
    transition: left 0.08s linear;
  }
  .track-thumb svg {
    width: 14px;
    height: 18px;
    fill: var(--rating);
    stroke: rgba(255, 255, 255, 0.65);
    stroke-width: 1;
  }
  .track:focus-visible .track-thumb {
    box-shadow:
      0 0 0 3px rgba(224, 162, 60, 0.3),
      0 0 18px var(--rating-soft);
  }
</style>
