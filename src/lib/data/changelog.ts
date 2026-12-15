export type ChangeKind = 'added' | 'improved' | 'fixed' | 'removed';

export type Change = {
  kind: ChangeKind;
  text: string;
};

export type Release = {
  version: string;
  date: string;
  title: string;
  summary: string;
  changes: Change[];
};

/**
 * The user-facing changelog. Keep it newest-first and written for tasters,
 * not for developers: what changed in the app, not which file moved.
 */
export const releases: Release[] = [
  {
    version: '1.7.0',
    date: '2026-12-15',
    title: 'A map, a year, and a backup',
    summary:
      'The atlas becomes a map, the year gets its own review, and your journal can finally be backed up - plus a command palette, a share card and two saved shelves.',
    changes: [
      {
        kind: 'added',
        text: 'A brewery map: every house in the atlas pinned on a MapLibre map, with clusters, search and a near-me button.',
      },
      {
        kind: 'added',
        text: 'A page for every brewery, with its beers, your pours there and a link straight to the map.',
      },
      {
        kind: 'added',
        text: 'A year in review with a full-year pouring heatmap, pours by month, the best pours and houses of the year.',
      },
      {
        kind: 'added',
        text: 'Backup and restore: download your whole journal as a file and merge it back on any device - nothing is overwritten.',
      },
      {
        kind: 'added',
        text: 'A share card: export any tasting as a tall PNG with its glass, score, flavours and notes.',
      },
      {
        kind: 'added',
        text: 'Suggestions from your palate and a seasonal shelf on the Overview, plus a side-by-side comparison in Insights.',
      },
      {
        kind: 'added',
        text: 'A command palette (Ctrl/⌘ K) with keyboard shortcuts - N starts a new tasting.',
      },
      {
        kind: 'added',
        text: 'Sign in with Google from the top bar. Achievements are kept per account, and your journal stays on this device.',
      },
      {
        kind: 'improved',
        text: 'Fifteen achievements with progress bars replace the little milestones, and earned badges show the day you reached them.',
      },
      {
        kind: 'improved',
        text: 'Saved pours now split into favourites (heart) and want to try (bookmark), and the journal search covers brewery and town.',
      },
    ],
  },
  {
    version: '1.6.0',
    date: '2026-12-13',
    title: 'A bigger brewery atlas',
    summary:
      'The Discover board now carries 1,374 real German breweries, from brewpubs to century-old houses.',
    changes: [
      { kind: 'added', text: '1,174 more German breweries, each with a house beer, town and map position.' },
      {
        kind: 'improved',
        text: 'Search by brewery or town across the whole country, and Near me now covers far more of the map.',
      },
      {
        kind: 'improved',
        text: 'Dialogs keep the keyboard focus inside, close with Escape and return you to where you were.',
      },
      {
        kind: 'improved',
        text: 'Small labels and captions are easier to read, and every page offers a skip link.',
      },
      { kind: 'improved', text: 'Saved pours now include journal entries you have favourited.' },
      {
        kind: 'improved',
        text: 'The IPA tulip and pilsner flute are drawn properly, and cards no longer repeat the brewery or style already in the beer name.',
      },
      {
        kind: 'fixed',
        text: 'A damaged local journal no longer breaks the app, and the install prompt stays dismissed.',
      },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-13',
    title: 'A glass for every beer',
    summary: 'Every family now gets the glass it is actually served in, down to the foam.',
    changes: [
      {
        kind: 'improved',
        text: 'Redrew the glassware: pils flute, weizen vase, stangen for Kölsch and Altbier, tulip, stout pint, dimpled stein, bock goblet and a stemmed sour glass.',
      },
      {
        kind: 'improved',
        text: 'Foam, bubbles and haze follow the beer: a crowned head on wheat, a creamy surge on stout, dimples on the stein and cloudy liquid in the vase.',
      },
      {
        kind: 'improved',
        text: 'More styles map to their traditional glass, from Berliner Weisse and Gose to Doppelbock and Porter.',
      },
      {
        kind: 'improved',
        text: 'Liquid colours now separate Altbier, Dunkel, Bock, Kölsch and Helles instead of lumping them together.',
      },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-12',
    title: 'A calmer, faster tasting room',
    summary: 'A design-system pass, a changelog you can actually read, and a lighter bundle.',
    changes: [
      { kind: 'added', text: 'This changelog page, linked from the sidebar.' },
      { kind: 'added', text: 'A collapsible desktop sidebar so the board gets more room.' },
      { kind: 'added', text: 'Calendar and dropdown controls on the journal and discover boards.' },
      { kind: 'added', text: 'Unit tests for the journal, storage and beer helpers.' },
      { kind: 'improved', text: 'Rebuilt the interface on Tailwind CSS and daisyUI components.' },
      { kind: 'improved', text: 'Smaller CSS output and faster first paint.' },
      { kind: 'improved', text: 'Dialogs and drawers now load only when you open them.' },
      { kind: 'fixed', text: 'Desktop layouts use the full width instead of a narrow column.' },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-11-28',
    title: 'Duels, passports and little milestones',
    summary: 'More ways to look back at your palate and show it off.',
    changes: [
      { kind: 'added', text: '“Which did you prefer?” tasting duels on Insights.' },
      { kind: 'added', text: 'A free, print-ready beer passport.' },
      { kind: 'added', text: 'Milestones and personal pour rankings.' },
      { kind: 'added', text: 'Gentle streaks and a five-week pour calendar.' },
      { kind: 'added', text: 'A palate archetype for every taster.' },
      { kind: 'added', text: 'Surprise me on Discover for an unfamiliar flavour.' },
      { kind: 'added', text: 'Optional shop price and ABV on each tasting.' },
      { kind: 'improved', text: 'Edit a tasting, undo a deletion, and log straight from a card.' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-11-23',
    title: 'Glassware, ratings and TypeScript',
    summary: 'The app grew its visual identity: pint-glass ratings and style-aware beer art.',
    changes: [
      { kind: 'added', text: 'A five-glass rating scale with fractional fills and plain-English labels.' },
      { kind: 'added', text: 'Style-aware glassware and palettes for every beer.' },
      { kind: 'added', text: 'Animated pour celebration when you save a tasting.' },
      { kind: 'improved', text: 'Rewrote the codebase in TypeScript for safer changes.' },
      { kind: 'improved', text: 'Polished radar and donut charts across the views.' },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-11-23',
    title: 'Installable, offline, and a scanner',
    summary: 'Hopnote became a proper progressive web app with barcode scanning.',
    changes: [
      { kind: 'added', text: 'Install Hopnote to your home screen.' },
      { kind: 'added', text: 'Offline shell caching and cached beer lookups.' },
      { kind: 'added', text: 'Barcode scanning with Open Food Facts prefills.' },
      { kind: 'added', text: 'Device notifications and a daily reminder.' },
      { kind: 'fixed', text: 'Notifications fall back to the page when no service worker is ready.' },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-11-16',
    title: 'The first pour',
    summary: 'A quiet, local-first beer journal: discover, log, revisit.',
    changes: [
      { kind: 'added', text: 'Overview, Discover, Journal, Saved and Insights views.' },
      { kind: 'added', text: 'Tastings saved on this device, no account needed.' },
      { kind: 'added', text: 'A catalogue of beer styles, flavours and German breweries.' },
      { kind: 'added', text: 'Detail drawer with flavour profiles and brewery marks.' },
    ],
  },
];

export const changeLabels: Record<ChangeKind, string> = {
  added: 'Added',
  improved: 'Improved',
  fixed: 'Fixed',
  removed: 'Removed',
};
