<script lang="ts">
  import { glassFor } from '../data/beers.ts';
  import { GLASSES, glassTraits } from '../data/glassware.ts';
  import { beerPalette } from '../data/palette.ts';
  import type { Beer } from '../types';

  let {
    beer,
    size = 'mini',
    pouring = false,
    animated = true,
  }: {
    beer: Pick<Beer, 'style' | 'type' | 'accent'>;
    size?: 'mini' | 'drawer';
    pouring?: boolean;
    animated?: boolean;
  } = $props();
  const uid = $props.id();

  let kind = $derived(glassFor(beer));
  let palette = $derived(beerPalette(beer));
  let cfg = $derived(GLASSES[kind]);
  let traits = $derived(glassTraits(kind));

  const BUBBLES = [
    { x: 42, delay: 0, r: 1.9 },
    { x: 49, delay: 0.7, r: 2.6 },
    { x: 56, delay: 1.4, r: 1.6 },
    { x: 46, delay: 2.1, r: 2.2 },
    { x: 59, delay: 2.8, r: 1.4 },
    { x: 53, delay: 3.4, r: 2.4 },
    { x: 44, delay: 0.4, r: 1.3 },
    { x: 51, delay: 1.1, r: 1.7 },
    { x: 57, delay: 1.8, r: 1.2 },
    { x: 47, delay: 2.5, r: 1.5 },
  ];
  let bubbles = $derived(
    BUBBLES.slice(0, traits.surge ? BUBBLES.length : traits.bubbles).map((bubble) => ({
      ...bubble,
      r: bubble.r * (traits.surge ? 0.5 : traits.bubbleScale),
      delay: traits.surge ? bubble.delay * 0.35 : bubble.delay,
      surge: traits.surge,
    })),
  );
  const droplets = [
    { x: 39, y: 58, r: 1.3 },
    { x: 60, y: 70, r: 1.1 },
    { x: 44, y: 84, r: 1.5 },
    { x: 57, y: 96, r: 1.2 },
    { x: 40, y: 108, r: 1 },
  ];
</script>

<svg
  class={`beer-glass glass-${kind} glass-${size}${pouring ? ' pouring' : ''}`}
  viewBox="0 0 100 140"
  style={`--accent:${palette.glow}`}
  role="img"
  aria-label={cfg.label}
>
  <defs>
    <clipPath id={`glass-clip-${uid}`}><path d={cfg.body} /></clipPath>
    <filter id={`glass-haze-blur-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="7" />
    </filter>
    <linearGradient id={`glass-liquid-${uid}`} x1="0" y1="0" x2="0.25" y2="1">
      <stop offset="0%" style={`stop-color:${palette.liquid};stop-opacity:.98`} />
      <stop offset="30%" style={`stop-color:${palette.liquid};stop-opacity:.9`} />
      <stop offset="55%" stop-color="#fff3cf" stop-opacity=".12" />
      <stop offset="100%" stop-color="#1a1005" stop-opacity=".85" />
    </linearGradient>
    <linearGradient id={`glass-foam-${uid}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color={palette.foam} />
      <stop offset="100%" style={`stop-color:${palette.foam};stop-opacity:.78`} />
    </linearGradient>
    <linearGradient id={`glass-body-${uid}`} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="rgba(255,255,255,.55)" />
      <stop offset="24%" stop-color="rgba(255,255,255,.14)" />
      <stop offset="76%" stop-color="rgba(255,255,255,.08)" />
      <stop offset="100%" stop-color="rgba(255,255,255,.42)" />
    </linearGradient>
  </defs>

  <ellipse class="glass-shadow" cx="50" cy={cfg.shadowY ?? 133} rx={cfg.shadowRx ?? 31} ry="5" />

  {#if pouring}
    <rect class="glass-pour-stream" x="47" y="0" width="6" height={cfg.liquidTop} rx="3" />
  {/if}

  {#if cfg.stem}<path class="glass-stem" d={cfg.stem} />{/if}

  <path class="glass-body" d={cfg.body} />

  <g clip-path={`url(#glass-clip-${uid})`}>
    <rect
      class="glass-liquid"
      x="0"
      y={cfg.liquidTop}
      width="100"
      height="140"
      fill={`url(#glass-liquid-${uid})`}
    />
    <rect class="glass-surface" x="0" y={cfg.liquidTop} width="100" height="2" />
    {#if traits.haze}
      <ellipse
        class="glass-haze"
        cx="50"
        cy={cfg.liquidTop + 38}
        rx="22"
        ry="42"
        filter={`url(#glass-haze-blur-${uid})`}
      />
    {/if}
    {#each animated ? bubbles : bubbles.slice(0, 3) as bubble}
      <circle
        class={`glass-bubble${bubble.surge ? ' glass-bubble--surge' : ''}${animated ? '' : ' glass-bubble--still'}`}
        cx={bubble.x}
        cy="116"
        r={bubble.r}
        style={`animation-delay:${bubble.delay}s`}
      />
    {/each}
    {#each droplets as drop}
      <circle class="glass-droplet" cx={drop.x} cy={drop.y} r={drop.r} />
    {/each}
  </g>

  {#if traits.foamStyle !== 'none' && cfg.foamRx > 0}
    <g class="glass-foam-group" style={`fill:url(#glass-foam-${uid})`}>
      <ellipse class="glass-foam" cx="50" cy={cfg.foamY} rx={cfg.foamRx} ry={cfg.foamRy ?? 6.5} />
      {#if traits.foamStyle === 'crown'}
        <circle class="glass-foam" cx={50 - cfg.foamRx * 0.8} cy={cfg.foamY - 2} r="5.5" />
        <circle class="glass-foam" cx={50 - cfg.foamRx * 0.4} cy={cfg.foamY - 6} r="6" />
        <circle class="glass-foam" cx={50 + cfg.foamRx * 0.32} cy={cfg.foamY - 6} r="5.5" />
        <circle class="glass-foam" cx={50 + cfg.foamRx * 0.8} cy={cfg.foamY - 1} r="5" />
      {:else if traits.foamStyle === 'creamy'}
        <ellipse class="glass-foam" cx="50" cy={cfg.foamY - 3} rx={cfg.foamRx * 0.7} ry="4" />
        <ellipse class="glass-foam-ring" cx="50" cy={cfg.foamY + 2} rx={cfg.foamRx * 0.85} ry="2" />
      {:else if traits.foamStyle === 'ring'}
        <ellipse class="glass-foam-ring" cx="50" cy={cfg.foamY} rx={cfg.foamRx} ry={cfg.foamRy ?? 2} />
      {:else}
        <circle class="glass-foam" cx={50 - cfg.foamRx * 0.58} cy={cfg.foamY - 4} r="4.5" />
        <circle class="glass-foam" cx={50 + cfg.foamRx * 0.5} cy={cfg.foamY - 4} r="3.8" />
      {/if}
      <circle class="glass-foam-bubble" cx={50 - cfg.foamRx * 0.2} cy={cfg.foamY - 2} r="1.4" />
      <circle class="glass-foam-bubble" cx={50 + cfg.foamRx * 0.24} cy={cfg.foamY - 1} r="1.1" />
    </g>
  {/if}

  {#if traits.dimples}
    <g class="glass-dimples">
      {#each [58, 80, 102] as cy}
        <circle cx="40" {cy} r="4.2" />
        <circle cx="60" {cy} r="4.2" />
      {/each}
    </g>
  {/if}

  <path class="glass-shine" d={`M41 ${cfg.liquidTop + 9} Q38 70 42 118`} />
  <path class="glass-shine glass-shine--thin" d={`M61 ${cfg.liquidTop + 15} Q64 84 60 117`} />
  <path class="glass-rim" d={cfg.body} stroke={`url(#glass-body-${uid})`} />
  {#if cfg.base}<path class="glass-base" d={cfg.base} />{/if}
  {#if cfg.handle}<path class="glass-handle" d={cfg.handle} />{/if}
</svg>

<style>
  .beer-glass {
    display: block;
    overflow: visible;
  }
  .beer-glass.glass-mini {
    width: 72px;
    height: 100px;
    filter: drop-shadow(4px 7px 7px rgba(0, 0, 0, 0.22));
  }
  .beer-glass.glass-drawer {
    width: 100px;
    height: 140px;
    filter: drop-shadow(6px 10px 10px rgba(0, 0, 0, 0.28));
  }
  .glass-shadow {
    fill: var(--accent);
    opacity: 0.22;
    filter: blur(4px);
  }
  .glass-body {
    fill: rgba(255, 255, 255, 0.05);
    stroke: rgba(255, 249, 230, 0.62);
    stroke-width: 2.2;
    stroke-linejoin: round;
  }
  .glass-rim {
    fill: none;
    stroke-width: 1.4;
    stroke-linejoin: round;
    opacity: 0.8;
  }
  .glass-liquid {
    opacity: 0.96;
  }
  .glass-surface {
    fill: rgba(255, 250, 230, 0.3);
  }
  .glass-haze {
    fill: rgba(255, 248, 226, 0.16);
  }
  .glass-foam {
    opacity: 0.98;
  }
  .glass-foam-ring {
    opacity: 0.9;
  }
  .glass-foam-bubble {
    fill: rgba(255, 253, 240, 0.9);
  }
  .glass-dimples circle {
    fill: none;
    stroke: rgba(255, 249, 230, 0.25);
    stroke-width: 1.6;
  }
  .glass-droplet {
    fill: rgba(255, 255, 255, 0.34);
  }
  .glass-shine {
    fill: none;
    stroke: rgba(255, 255, 255, 0.34);
    stroke-width: 3.2;
    stroke-linecap: round;
  }
  .glass-shine--thin {
    stroke-width: 1.6;
    opacity: 0.55;
  }
  .glass-stem,
  .glass-handle,
  .glass-base {
    fill: none;
    stroke: rgba(255, 249, 230, 0.8);
    stroke-width: 3;
    stroke-linecap: round;
  }
  .glass-bubble {
    fill: rgba(255, 248, 218, 0.78);
    animation: glass-bubble-rise 3.4s ease-in infinite;
  }
  .glass-bubble--surge {
    animation-duration: 1.6s;
  }
  .glass-bubble--still {
    animation: none;
    opacity: 0.45;
  }
  @keyframes glass-bubble-rise {
    0% {
      transform: translateY(0);
      opacity: 0;
    }
    18% {
      opacity: 0.85;
    }
    100% {
      transform: translateY(-62px);
      opacity: 0;
    }
  }
  .beer-glass.pouring .glass-liquid {
    transform-box: fill-box;
    transform-origin: bottom;
    animation: glass-fill 1.05s cubic-bezier(0.22, 0.9, 0.3, 1) both;
  }
  .beer-glass.pouring .glass-pour-stream {
    fill: rgba(240, 198, 111, 0.85);
    transform-box: fill-box;
    transform-origin: top;
    animation: glass-stream 1.05s ease both;
  }
  .beer-glass.pouring .glass-foam {
    transform-box: fill-box;
    transform-origin: center;
    animation: glass-foam-pop 0.5s 0.9s ease both;
  }
  @keyframes glass-fill {
    from {
      transform: scaleY(0);
    }
    to {
      transform: scaleY(1);
    }
  }
  @keyframes glass-stream {
    0% {
      opacity: 0;
      transform: scaleY(0);
    }
    16% {
      opacity: 1;
      transform: scaleY(1);
    }
    82% {
      opacity: 1;
      transform: scaleY(1);
    }
    100% {
      opacity: 0;
      transform: scaleY(1);
    }
  }
  @keyframes glass-foam-pop {
    from {
      opacity: 0;
      transform: scale(0);
    }
    70% {
      transform: scale(1.14);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .beer-glass.pouring .glass-liquid,
    .beer-glass.pouring .glass-pour-stream,
    .beer-glass.pouring .glass-foam,
    .glass-bubble {
      animation: none;
    }
    .glass-bubble {
      opacity: 0.4;
    }
  }
</style>
