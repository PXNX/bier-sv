# Validation notes

## TypeScript

The whole source tree is TypeScript 6.0.3 (pinned): `.ts` helpers, `.svelte.ts` rune modules and `<script lang="ts">` in every component. `bun run check` (SvelteKit sync + `svelte-check`) reports **0 errors and 0 warnings**. All other dependencies track their latest stable release: SvelteKit 3.5.2, Svelte 5.60.2, Vite 8.4.2, `@sveltejs/adapter-static` 4.0.1, `@sveltejs/vite-plugin-svelte` 7.3.3, `svelte-check` 4.8.0, Tailwind CSS 4.3.5, daisyUI 5.8.3. `bun outdated` lists only TypeScript, intentionally pinned. Shared domain types live in `src/lib/types.ts`; browser APIs without standard typings (`BarcodeDetector`, periodic background sync) are declared in `src/app.d.ts`. `src/sw.ts` is compiled to the committed `static/sw.js` with `bun run build:sw`.

## Design system

The interface is built on **Tailwind CSS 4 + daisyUI 5** with a custom dark `hopnote` theme (green surfaces, amber primary, cream ink) defined in `src/lib/styles/theme.css`. That file went from 3214 lines of bespoke CSS to ~150 lines: the theme, base styles and the small set of daisyUI components the app actually uses (`badge`, `button`, `card`, `dropdown`). Everything else is utility classes in the components; bespoke visuals (glassware, chart shapes, drawer/modal motion, print sheet) live in component-scoped styles.

CSS output is code-split per route/component and minified with Lightning CSS. The shared bundle is ~75.6 KB raw / ~12.9 KB gzip; total CSS across all chunks is ~86 KB, down from ~115 KB when daisyUI was loaded in full (only the four used components are compiled).

## Build

`bun run build` completes cleanly with no Svelte compiler warnings. The production bundle includes the prerendered HTML, split CSS/JS, the compiled service worker and the PWA assets. Dialogs, the detail drawer and the pour celebration are imported on demand, so they load only when opened.

## Unit tests and mocks

`bun test` runs the suites next to the code (`src/**/*.test.ts`) plus the shared doubles in `src/lib/test/`:

- `runes.ts` is a preload from `bunfig.toml` that stubs `$state`/`$derived`/`$effect`, so `.svelte.ts` stores can be imported by plain Bun.
- `mocks.ts` provides `MemoryStorage` (a Web Storage-compatible mock), fetch/Open Food Facts mocks, `freezeNow`, `seededRandom`, a geolocation mock and a `makeTasting` factory.

Coverage includes the journal statistics (`journal.ts`), the localStorage adapter (`storage.ts`), the reactive store (add/update/delete/undo/favourites/duels and persistence), the UI store, navigation, the beer and brewery catalogues, milestones, rankings, the changelog data and the test doubles themselves. Latest run: **160 tests, 3079 assertions, 0 failures**.

## Visual review

Rendered in the in-app browser at desktop (1440×900 and 1280×800), tablet (768×1024) and phone (375×812):

- **Overview** - four summary tiles, radar + legend, recent pours, pour calendar, milestones and throwback cards; 0 px horizontal overflow at every width; sidebar 256 px (80 px collapsed) and main grows from 1184 to 1360 px when collapsed.
- **Discover** - 3/2/1 column beer grid (364 px cards at 1440), filters, search, sort, detail drawer (460 px) and card-level "log" flow all work.
- **Journal** - rows fill the content width at every size; calendar filter, sort dropdown, search, edit, delete + undo work; no clipping.
- **Saved** - empty state centred and actionable at every width.
- **Insights** - 2-column panel grid at desktop, 1 column below; 44 SVGs render, bars have non-zero widths, no overlapping text.
- **Changelog** - five release cards, anchor index scrolls to each release.
- **Passport** - print sheet capped at 900 px, no overflow on phone or desktop.
- **404 / error boundary** - themed page with a reset action.
- **Dialogs** - new tasting (780×868 desktop, 343×780 phone, internally scrollable), scanner (520×376), notifications (480×345) and the beer drawer all fit and close with Escape.
- **Console** - no errors or warnings on any screen at any tested viewport.

## Interaction smoke test

Driven against a running instance:

1. The tasting form accepts a name, style, flavour chips, a pointer/keyboard score slider, notes, price and ABV; Escape closes it.
2. The journal calendar filters to today's pours, clears again, and combines with search; the sort dropdown reorders the list and no longer intercepts clicks when closed.
3. Editing a tasting updates it; deleting shows an undo toast and undo restores the entry.
4. Saving a beer updates the heart state, writes `hopnote.favorites.v1`, and increments the Saved badge.
5. The scanner accepts a manual EAN, enables the lookup only for a valid code, and prefills the tasting form.
6. The desktop sidebar collapses to an 80 px rail, persists the choice and expands back.

## Beer and rating visuals

`beerPalette` maps beer families (stout, wheat, sour, IPA, saison, lager) to distinct liquid, foam and glow colours, and separates Altbier, Dunkel, Bock, Kölsch and Helles within the lager family, with tests for each. `GLASSES` in `src/lib/data/glassware.ts` holds one silhouette per family (pils flute, weizen vase, Kölsch and Altbier stangen, tulip, stout pint, dimpled stein, bock goblet, sour stem) plus per-glass traits: a domed, crowned, creamy or absent head, bubble count and scale, a nitro surge, wheat haze, stein dimples and a tuned shadow. The SVG layers a gradient liquid, surface line, foam with bubbles, condensation droplets and two highlights over a coloured glow; the pour animation still works. The five-glass rating scale fills glasses fractionally, colours itself by score band and is reused on cards, journal rows, recent pours, the detail drawer and insights. Score input is pointer- and keyboard-accessible (`role="slider"`, arrow keys, Home/End).

## Barcode scanning

- `bun test` covers EAN normalisation, GS1 check digits for EAN-8/UPC-A/EAN-13, category-to-style inference, the lookup-to-draft mapping and the Open Food Facts lookup itself (payload mapping, unknown code, HTTP error, German-name preference) using a mocked fetch.
- The Open Food Facts v2 endpoint sends `Access-Control-Allow-Origin: *`, so the browser can call it without a proxy.
- Camera capture uses `getUserMedia` with the rear camera and the native `BarcodeDetector` where available. Browsers without either fall back to manual EAN entry; camera permission errors and failed lookups both leave the manual path usable. Media tracks are stopped when the dialog closes.

## Progressive web app

The manifest declares standalone display, a theme colour, 192/512 px icons (including a maskable variant) and shortcuts that deep-link into the new-tasting and scanner dialogs (`?new=1` / `?scan=1`). The service worker is versioned `hopnote-v3`: it precaches the shell (including the passport and changelog pages), serves cached navigations offline, refreshes hashed assets in the background, and keeps Open Food Facts API responses and product photos in a separate 120-entry cache. Notification clicks focus the open app (or open it), and the `periodicSync` handler can deliver the daily reminder where supported. Registration is production-only. The install banner listens for `beforeinstallprompt` and respects a persisted dismissal.

Notifications are deliberately device-local: there is no backend or VAPID key. Permission is requested from a user gesture, preferences persist in `hopnote.notifications.v1`, and the daily reminder is scheduled in-page with an optional periodic background sync. The settings dialog explains this and handles unsupported, default and blocked permission states.

## Joyful motion

Saving a tasting shows a short pouring celebration built from the existing SVG glassware (stream, liquid fill, foam pop and hop sparks). `BeerGlass` accepts a `pouring` flag used only by this overlay. Every new keyframe has a `prefers-reduced-motion` fallback.
