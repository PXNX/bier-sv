# AGENTS.md

## Language

Write everything in English: code, comments, commit messages, docs and replies. German only appears as data (brewery names, beer styles, city names) or in user-facing content where it belongs.

## The app

Hopnote is a static, client-side beer tasting journal: SvelteKit 3 + Svelte 5 (runes) + Vite 8, styled with Tailwind CSS 4 and daisyUI 5. There is no backend - tastings, favourites and duels live in `localStorage`. It is prerendered with `@sveltejs/adapter-static` and deployed to Vercel on every push to `main`.

- Keep everything on-device. Do not add cloud APIs, analytics or trackers.
- Source is TypeScript. `typescript` is pinned at `6.0.3`; every other dependency tracks the latest stable release.
- Pure helpers are `.ts`, reactive state is `.svelte.ts`, and every Svelte component uses `<script lang="ts">`.
- Prefer Tailwind utilities and daisyUI components over new hand-written CSS. Bespoke visuals (glassware, charts, animations, print sheets) belong in the component's scoped `<style>`.
- daisyUI components are compiled from an explicit `include` list in `src/lib/styles/theme.css`. Add a component there when you start using it, and drop it when the last usage goes.

## Commits and pushing

Commit in small, logical steps, but **do not push after every commit**. Pushing `main` deploys the site, so push once a batch of related work is finished and verified, not per commit.

Every push to `main` starts a Vercel deployment. Pushing many times in quick succession can hit Vercel's rate limits, so batch several commits into one push and wait for that deployment to finish before the next push.

### Commit messages

Every commit uses this exact format:

```
type(scope): What was changed
```

- `type` is one of: `feat`, `fix`, `perf`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `ci`. Use `perf` for changes that only make something faster or lighter.
- `scope` is required and names the affected area (for example `ui`, `journal`, `discover`, `insights`, `store`, `pwa`, `deps`, `tests`).
- The description starts with a capital letter, is one line, and says what changed: `Add`, `Fix`, `Move`, `Remove`, `Update`.
- No merge-style or free-form messages such as `update`, `wip`, or `fix stuff`.

Examples:

```
feat(ui): Rebuild the shell on Tailwind and daisyUI
fix(journal): Keep the date filter when clearing the search
docs(changelog): Add the 1.4.0 release notes
chore(deps): Bump dependencies and pin TypeScript 6.0.3
```

## Formatting and linting

Use `bun fmt` to format and `bun lint` to lint; don't call prettier, eslint or other tools directly. Both scripts already run through `bun --smol`. `bun run fmt:check` fails instead of writing. Run `bun fmt --no-script <files>` when you only want to format the files you touched.

## Changelog

`src/lib/data/changelog.ts` feeds the user-facing `/changelog` page. List only what people notice in the app, in plain words. Leave out internals: refactors, tooling, tests and deployment.

- Newest release first. Each release has a version, an ISO date, a title, a summary and a list of changes (`added`, `improved`, `fixed`, `removed`).
- Merge a new change into the matching existing release instead of adding a second entry for the same version or day.
- Keep `package.json`'s version in step with the newest changelog release when you cut one.
- Keep `src/lib/data/changelog.test.ts` green - it checks ordering, uniqueness, dates and change kinds.

## SvelteKit notes (Kit 3)

- `$app/environment` does not exist; import from `$app/env` (`browser`, `building`, `dev`) and `$app/state` (`page`, `navigating`, `updated`).
- `navigating` is never `null` - it is an object of getters that return `null` while idle. Test `navigating.to`, not `if (navigating)`.
- Prerendered pages cannot access `page.url.searchParams` during the build. Guard the initial read with `building`, not `browser`, so normal SSR keeps the params: `const params = building ? new URLSearchParams() : page.url.searchParams`.
- `goto(url, { replaceState: true })` is deprecated; use `{ replace: true }`.
- Prefer client-side `goto` (see `src/lib/navigation.ts`) over `window.location.href`, which forces a full reload.
- The app is client-rendered (`ssr = false`) and prerendered, so anything touching `localStorage`, `navigator` or `window` belongs in `onMount`, an event handler or a guard - never at module top level in a component.

## Testing and builds

- Unit tests use `bun test` and live next to the code as `*.test.ts` under `src/`.
- `src/lib/test/` holds the shared doubles: `runes.ts` (a preload from `bunfig.toml` that stubs `$state`/`$derived` so `.svelte.ts` stores can be imported) and `mocks.ts` (`MemoryStorage`, fetch/time/geolocation mocks, `makeTasting`).
- Prefer a pure function in a plain `.ts` module over testing runes directly; `src/lib/store/journal.ts` is the home for journal statistics for exactly that reason.
- Use `bun --smol` for memory-heavy runs (svelte-check, vite, tests) on smaller machines.
- Run one heavy job at a time (check, test, build) - do not run several suites in parallel.
- Before pushing: `bun run check`, `bun run lint`, `bun run fmt:check`, `bun run test` and `bun run build`.

## Browser previews

When a change needs visual verification, use the in-app preview tools (Code Mode `t3-code-*` tools), not Playwright or another browser automation library.

1. Start the dev server in the background: `bun --smol run dev`. It listens on `0.0.0.0`; Vite prints the local URL (usually `http://localhost:5173/`).
2. Open a preview tab: `preview_open({ url: "http://localhost:5173/", open: true, reuseExistingTab: false })` (or `target: { kind: "environment-port", port: 5173 }`). Keep the returned `tabId`.
3. After navigation or actions settle, snapshot: `preview_snapshot({ tabId, includeImage: true, save: true })` for a screenshot (`save` returns a file path). Use `includeImage: false` when only DOM/text/accessibility data is needed.
4. Interact with `preview_act` (click/type/press/scroll) using `aria-ref` locators from the snapshot; re-snapshot after refs expire (navigation or a new snapshot).
5. Close the tab you opened with `t3_preview_close({ tabId })` and stop the dev server.

For quick non-visual checks, `curl -s -o /dev/null -w "%{http_code}" http://localhost:5173/` is enough; use the browser preview for rendered UI and animation checks.

Every UI change gets a visual check before it is pushed, across viewports, not just the default one:

- Sweep at least a narrow phone (320-360 px wide, portrait), a phone in landscape, a tablet (768 px) and a desktop (1280 px) with `preview_resize` (`mode: "freeform"` takes an explicit width and height).
- At each size check `document.documentElement.scrollWidth - innerWidth`: it must be 0 on every page you touched, or horizontal layout is broken.
- Measure instead of guessing: read element boxes, computed styles and text with `preview_evaluate`, and hide or restyle candidates live in the page to pin a culprit down before editing source.
- Common culprits: `auto` grid tracks growing to max-content (force `minmax(0, 1fr)`), `fieldset`'s default `min-width: min-content`, absolutely positioned `sr-only` inputs escaping a scroll container (make the pill `relative`), and flex items missing `min-w-0`.
- Also check an empty/error state and the page at both ends of its content (few and many rows) where the page has lists.
- Report what was measured (viewport, overflow, key boxes), not just "looks fine".
