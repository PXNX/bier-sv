<script lang="ts">
  import Icon from './Icon.svelte';

  let { value = null, onSelect }: { value?: string | null; onSelect: (date: string | null) => void } =
    $props();

  const today = new Date();
  const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  let view = $state(new Date(today.getFullYear(), today.getMonth(), 1));

  function key(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  let days = $derived.by(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      return {
        date,
        key: key(date),
        inMonth: date.getMonth() === view.getMonth(),
        today: key(date) === key(today),
        selected: key(date) === value,
      };
    });
  });

  let monthLabel = $derived(view.toLocaleDateString('en', { month: 'long', year: 'numeric' }));

  function shift(delta: number): void {
    view = new Date(view.getFullYear(), view.getMonth() + delta, 1);
  }
</script>

<div class="w-64">
  <div class="mb-2 flex items-center justify-between">
    <button class="btn btn-ghost btn-xs btn-square" aria-label="Previous month" onclick={() => shift(-1)}>
      <span class="rotate-180"><Icon name="arrow" size={14} /></span>
    </button>
    <span class="text-xs font-semibold">{monthLabel}</span>
    <button class="btn btn-ghost btn-xs btn-square" aria-label="Next month" onclick={() => shift(1)}>
      <Icon name="arrow" size={14} />
    </button>
  </div>

  <div class="grid grid-cols-7 gap-0.5 text-center">
    {#each weekdays as day}
      <span class="py-1 font-mono text-[9px] uppercase tracking-wide text-base-content/50">{day}</span>
    {/each}
    {#each days as day}
      <button
        class="btn btn-ghost btn-xs h-7 min-h-0 px-0 font-mono text-[11px] {day.selected
          ? 'btn-primary'
          : ''} {day.inMonth ? '' : 'text-base-content/50'} {day.today && !day.selected
          ? 'border border-primary/40'
          : ''}"
        aria-label={day.key}
        aria-pressed={day.selected}
        onclick={() => onSelect(day.selected ? null : day.key)}>{day.date.getDate()}</button
      >
    {/each}
  </div>

  <div class="mt-2 flex items-center justify-between border-t border-base-content/10 pt-2">
    <button class="btn btn-ghost btn-xs" onclick={() => onSelect(key(today))}>Today</button>
    <button class="btn btn-ghost btn-xs text-error" disabled={!value} onclick={() => onSelect(null)}
      >Clear</button
    >
  </div>
</div>
