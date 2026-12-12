// Test preload: minimal stand-ins for Svelte 5 runes so plain Bun can import
// `.svelte.ts` modules (stores, UI state) without the Svelte compiler.
type Derived = {
  <T>(value: T): T;
  by<T>(fn: () => T): T;
};

const state = <T>(value: T): T => value;
const derived = (<T>(value: T): T => value) as Derived;
derived.by = <T>(fn: () => T): T => fn();

const identity = <T>(value: T): T => value;

Object.assign(globalThis as Record<string, unknown>, {
  $state: state,
  $derived: derived,
  $effect: (_fn: () => void | (() => void)): void => {},
  $props: identity,
  $bindable: identity,
});
