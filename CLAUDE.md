# CLAUDE.md - artha-web

Guidance for working in this repository.

## What this is

React SPA for Artha Science, consuming the `artha-platform` API. Private and
single-user: no SEO, no SSR, no multi-tenant auth. Built to static files and
served by Caddy.

Platform-level decisions and their reasoning are in `../PLATFORM-DECISIONS.md`.

## Commands

`npm run verify` is the gate. It is what the pre-push hook runs and what CI
runs, so a green local run means a green pipeline.

```bash
npm install
npm run verify       # check + coverage thresholds + dependency audit
npm run check        # format, lint, types (pre-commit runs this)
npm run format       # apply Prettier
npm run coverage     # tests with thresholds enforced
npm run dev          # needs the artha-platform compose stack on :80
```

Install the hooks once per clone: `git config core.hooksPath .githooks`.

**Run `npm run verify` before every commit.** The hooks enforce it, but do
not rely on them alone - `--no-verify` exists and CI is a slow way to find
out.

## Quality gate

| Check        | Tool                                                                                    |
| ------------ | --------------------------------------------------------------------------------------- |
| Formatting   | Prettier (ESLint defers via `eslint-config-prettier`)                                   |
| Lint         | ESLint with `strictTypeChecked` + react-hooks                                           |
| Types        | `tsc --noEmit`, strict plus `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess` |
| Coverage     | Vitest v8 provider, lines/branches/functions/statements                                 |
| Dependencies | `npm audit --audit-level=high`                                                          |

**Audit level is `high`, deliberately.** Dev dependencies never reach the
browser in a static bundle, and blocking on every moderate advisory in the
test toolchain trains people to ignore the audit. High and critical block.

**And weekly, not only on a push** (`.github/workflows/audit.yml`, Mondays
06:00 IST, same threshold; added 2026-11-07, when Vite 6.4.3's high
advisories had blocked the gate unseen since the last push). The lockfile
is what both the gate and the bundle install, so the audit sees what ships.
**One moderate advisory is left on purpose:** minimatch 10.2.6
(GHSA-g3hv-75wg-m249) under typescript-eslint, whose every release up to
8.72.1 requires minimatch ^10 while the fix is 11.0.1, and npm's only
"fix" is typescript-eslint below 6.16. It is ESLint matching globs this
repository writes, never input from a visitor. Re-check when
typescript-eslint moves to minimatch 11; do not force it by override.

### Coverage ratchet

Currently **99%** on lines, functions and statements and **96%** on branches,
configured in `vite.config.ts`. Actual coverage on Vitest 5 (2026-10-15):
99.4% of lines and statements, 99.4% of functions, 96.1% of branches.

**Branches were re-based from 97% to 96% with the move to Vitest 5**, at the
owner's choice: Vitest 3 was retired for critical advisories in itself and
`tinypool`, and on 5 the very same tests measured 96.12% of branches where
3 measured 97.40%, the new version counting branches more strictly. The
measure changed, not the tests. That is the one exception to the rule
below, and it is recorded so it is not taken for a precedent.

Branches sit lower than the rest on purpose. Under
`noUncheckedIndexedAccess` every array index read is `T | undefined`, so
code that has already established an invariant still has to write a
fallback for a case that cannot happen -- and those fallbacks are branches
no test can reach. Where the invariant can be carried in the data instead,
carry it; where it cannot, the fallback stays and is commented as
unreachable. Do not write a test that fakes reaching one.

`src/components/ui/**` is excluded: those are shadcn's components, copied in
rather than written here, and a test of a thin wrapper over a Radix
primitive measures the library. Everything built _on_ them is covered
normally. `src/test/**` is excluded for the same reason in reverse -- it is
fixtures, not code that ships.

**The bar only ever goes up.** Raise it to just under the current figure in
the same commit that adds the tests. Never lower it to make a build pass.
It rose from 95% with the first real views.

## Rules

- **Relative API paths only.** `fetch("/api/…")`. No base-URL environment
  variable: the dev proxy and Caddy both serve the API on the same origin, so
  introducing one only creates a way to misconfigure it.
- **All HTTP goes through `src/api/`.** Components call typed functions; they
  never call `fetch` themselves. When the API grows, generate that layer from
  the platform's OpenAPI schema so the contract is a build artifact rather
  than something two repositories agree on by hand.
- **Sparklines are inline SVG; real charts are not.** A line with no axes is
  one path and a baseline, and a charting library for that would also bring
  interaction, legends and a theme of its own to argue with. When a chart
  needs axes, crosshairs and zooming, reach for the library.
- **Charts plot server-computed series.** TradingView Lightweight Charts, not
  Advanced Charts - the latter carries its own indicator engine, which would
  duplicate the rule engine and quietly disagree with it on warm-up periods,
  gaps and corporate-action adjustment. The chart's job is to show why a
  signal fired, so it must display the values the rule actually used.
  `PriceChart` therefore fetches bars _and_ moving averages from
  `/api/figures`, which reads the same per-session rows a rule reads,
  rather than computing averages in the browser.

  **Advanced Charts is also not licensable here.** Checked 2026-09-20:
  TradingView grant it "only to companies for use in public web projects
  and/or applications", explicitly not for personal use. This platform is
  single-user and personal. Lightweight Charts is Apache 2.0 and carries no
  such restriction.

- **TradingView embed widgets are for data this platform does not hold.**
  World markets, a live heatmap, anything intraday. Never for prices that
  are also in `daily_bar`: an embed draws TradingView's numbers with
  TradingView's indicator maths, and a chart disagreeing with the signal
  beside it sends somebody debugging a rule that is working correctly.
  **No embed is used since 2026-09-30:** the last, a SENSEX heatmap, was
  replaced by the platform's own `Heatmap`, and its wrapper
  (`TradingViewWidget`, which followed the theme, credited TradingView and
  cleared its iframe away) was deleted with it; git history has it if an
  embed is wanted again.

  **Take the symbols from the previous project, not from guesswork.**
  Which markets a free widget will actually draw is documented nowhere;
  the set once on the overview -- `FOREXCOM:SPXUSD`, `NASDAQ:NDX`,
  `INDEX:N100`, `SPREADEX:FTSE`, `XETR:DAX`, `BLACKBULL:JPN225`,
  `SSE:000001`, `HSI:HSI` -- was known to work. An invented symbol fails
  by drawing nothing, which looks like a broken widget rather than a
  wrong ticker.

- TypeScript is strict, including `exactOptionalPropertyTypes` and
  `noUncheckedIndexedAccess`. ESLint runs type-aware rules.
- **Colours come from tokens; text uses plain hyphens.** `src/conventions.test.ts`
  fails on a Tailwind palette class or a hex colour outside `index.css`,
  `chartPalette.ts` and `shareCard.ts` (no exceptions since 2026-09-30),
  and on any en dash, em dash or U+2212
  minus anywhere in `src` (the owner's house style; the "no value" mark
  `ABSENT` is a hyphen since 2026-09-30).
- **Icons come from `src/lib/entities.ts`**, one per meaning: a section
  about a price uses `MARKS.price`, not whichever entity's icon looks close.

## Gotchas

- **Vitest and Vite majors must match.** Vitest 2 bundles Vite 5; with Vite 6
  that produces two copies of Vite's types and `defineConfig` fails to
  typecheck under `exactOptionalPropertyTypes`. Vitest 3 pairs with Vite 6,
  and so does Vitest 5 (from Vite 6.4), which this uses since 2026-10-15.
- **`stubPlatform` returns a mock of a string-taking `fetch`** (`PlatformStub`).
  Vitest 5's bare `Mock` may be a constructor and cannot be called, and the
  application only ever fetches a relative path, so a test reads
  `call[0]` as the string it is, with no `String()` around it.
- **Import `defineConfig` from `vitest/config`,** not `vite`, or the `test`
  key is rejected as an unknown property.
- `npm install` warns that esbuild's postinstall was skipped. Benign -
  esbuild ships prebuilt binaries through optional dependencies.
- **ESLint does not read `.gitignore`.** A git-ignored laptop folder
  (`preview.local/vite.config.ts`, the preview's own Vite config) is in no
  tsconfig, so the type-aware parser failed `eslint .`, and with it the
  gate, on a file git never sees (2026-11-21). `eslint.config.js` ignores
  `**/*.local` as `.gitignore` ignores `*.local`; keep the two in step.
- **TanStack Table is pinned to v8, deliberately.** v9 is the current stable
  release, but its types thread the feature set through every column
  definition, and under `exactOptionalPropertyTypes` a generic wrapper around
  it - which is exactly what `DataTable` is - cannot be made to typecheck
  without casting away the row type. A shared table that needs a cast at its
  own boundary is worse than an older major. Revisit when v9's generics
  settle; the call sites would not change.
- **Radix popovers that open on pointer events cannot be driven in jsdom.**
  Re-verified: `select` works with the polyfills in `src/test-setup.ts`;
  `@radix-ui/react-dropdown-menu` still never opens, and a test of one
  times out rather than failing. `src/components/Menu.tsx` is this
  application's own menu for that reason - a trigger, a panel, Escape and
  click-outside, and every choice a real button with `role="menuitem"`.
  It carries sign-out and the theme, which are exactly the things worth
  having tests for. Do not swap it for the Radix one without a browser
  test runner. `src/components/Tooltip.tsx` exists for the same reason.
- **A stub that ignores the query hides what depends on it.** `stubPlatform`
  takes `bodyFor(path)` as well as a fixed `body`; a paged endpoint stubbed
  with a fixed first page will pass a test of "load more" that the real
  platform would fail.
- **Lightweight Charts needs a canvas, and jsdom has none.** Every test that
  renders a chart replaces the library through `src/test/chartStub.ts` --
  one stub, because two stubs of one library drift apart and then a test
  passes against a shape the library never had. Keep chart components thin
  for the same reason: the arithmetic behind a line belongs in `src/lib`
  where it can be tested as arithmetic.
- **Build dates in UTC in fixtures.** A date built at local midnight and
  serialised through `toISOString()` lands on the previous day everywhere
  east of Greenwich, which is where this application runs. Two fixtures had
  this bug; one of them also generated `2026-08-32`.
- **Node's `en-IN` renders September as "Sept", not "Sep".** A test
  asserting on a formatted date should allow both.
- **Formatting the whole tree while `npm run dev` runs can leave Vite serving
  a module as empty** (2026-10-17): Prettier rewrote about fifteen files at
  once, Vite read `DataTable.tsx` mid-write and cached an empty transform, and
  the browser failed with "doesn't provide an export named: 'DataTable'"
  though the file on disk was whole. `touch` the file (or restart the dev
  server) and reload the page fully; fetching `http://127.0.0.1:5174/src/<file>`
  shows what Vite is serving.
- `index.html` must be served `no-cache` while hashed assets are immutable,
  or a deploy stays invisible until browser caches expire. That is configured
  in `Caddyfile`.

## One component per job, used everywhere

**One `Chart`, as there is one `DataTable`.** Every chart is
`src/components/Chart.tsx` with different series: a price history, a
comparison, an indicator over time, a backtest's equity curve later.
Creating the chart, theming it, tearing it down, the legend, the empty and
loading states and the way out to TradingView are decided there once.
Callers describe _what_ to draw -- candles, lines, bars -- never how.
`PriceChart` and `ComparisonChart` are thin adapters over it: they turn
domain data into series and own the one thing that is theirs, the moving
averages and the rebasing respectively.

Every colour a chart draws with is in `src/lib/chartPalette.ts`, not in
the component that happens to draw it, and named for what it means
(`PRICE_LINE`, `RISE`, `PROFIT`, `BENCHMARK`, `AVERAGE_COLOURS`): a reader
who has learnt that the heavy violet line is the two-hundred-session
average on one screen should not have to learn it again on the next. Each
is a reference to a `--chart-*` token in `index.css`, so light and dark are
decided there; `Chart` resolves a reference to its colour when it draws
(`src/lib/tokenColour.ts`), and HTML beside a chart uses the reference as
it is. `ThemeProvider` changes the `dark` class in a layout effect so a
chart rebuilding on the change reads the new colours.

**Seven series colours** (teal, orange, violet, magenta, indigo, olive,
blue), in an order checked for colour blindness and normal vision in both
modes, with no green, red or amber: those are rise, fall and caution, and
nothing else is drawn in them (profit and fund holders were once in the
rising candle's green). No eighth hue passed without being mistaken for
caution amber, so Compare takes seven instruments, and `coloured()` throws
rather than cycle. The averages are one violet hue, light to heavy as they
lengthen (they were green, orange and red until 2026-09-30), and are drawn
thin -- three of them at two pixels each is a chart of moving averages
with a price somewhere behind it. A forecast is dashed in the price's own
teal. A series may carry `about`, shown behind an info mark beside its
legend entry: the forecast's range and record (`ForecastNote`) sit there,
beside its middle line, since 2026-11-08 (the owner chose it over two to
six lines under every chart). The band is drawn only on a Price or Log
axis: in per cent or indexed each line is measured from its own first
point, and the band's is the last close, so it was drawn from nought beside
a price far from it; the Forecast button dims and says why.

**A price chart is laid out as a trading screen lays one out** (the owner,
2026-11-08: "the scale and other tools should be visible on the chart
something like how trading view does"). `PriceChart` is one bar over the
chart (its caller's `lead`, then the shape, indicators, forecast and the
line styles' icon, and its caller's `trail` at the far end), the drawing
tools down its left (`DrawingToolbar`, a vertical toolbar; a drawing's
notes and its style editor float over the plot above the time axis, so they
never move it), and `Chart`'s `framed` layout: the legend over the plot's
top-left corner (only its marks take the pointer) and one bar under the
plot, its `start` at the left (the watchlist's range) and at the right the
chart's own actions then its `end`, the price axis as `ScaleChooser` (Price,
Log, %, Indexed and Invert, in view rather than in a menu). The bar stays
while the chart loads or is empty, so a range can still be changed. Every
other chart keeps its legend and actions in a row above the plot.

**The reader may restyle the lines, and that overrides all of the above
for them** (the owner, 2026-11-08: "I should be able to choose colors and
thickness of lines, including indicators"; their choices: a style applies
everywhere, is kept on the account, and is picked from swatches or a colour
of one's own). The lines a reader may style are one catalogue,
`CHART_LINES` in `src/lib/chartLines.ts` (price, SMA 20/50/200, RSI, the
forecast's edges and middle, and every drawing's default), each with the
chart's own colour and width; its keys are what the platform keeps a style
under (`/api/line-styles/{key}`, `ops.line_style`), so renaming one forgets
every reader's style for it. Candles, volume and compare lines are not
styled. `LineStylesProvider` (`src/lib/lineStyles.tsx`, mounted beside the
membership provider) reads them once, shows a change at once and undoes one
the platform refuses; outside it every line is the chart's own. The choices
are `SWATCHES` in `chartPalette.ts`, eighteen written out as `#rrggbb`
(one colour in both modes, so `palette.test.ts` holds each at 3:1 against
the page and a card in light and dark; amber, yellow and lime cannot, so
they are offered deepened as ochre, mustard and olive), a colour of one's
own, and 1 to 4 pixels (`Chart`'s `lineWidthOf` clamps any width there).
`LineStyleEditor` is the one editor, in `LineStylesDialog` (a price chart's
"Line styles") and for a drawing picked (its own colour and width, else
every drawing's). A change rebuilds the chart, so the zoom is reset.

The crosshair carries a reading: the session, and what every line was
worth on it, over the plot rather than beside it so the eye does not leave
the line it is following. Volume is left out -- it is context for the
price, not a figure anybody reads off a crosshair -- and a series with no
point on that session is simply absent, which is ordinary when one
instrument listed later than another.

A series says which pane it belongs in. Nought is the price; anything else
gets a band of its own underneath, which is what an oscillator on a nought
to a hundred scale needs -- drawn over a price it is a flat line along the
bottom. `PriceChart` carries its own controls (shape, and what is laid
over the price) rather than taking them as props, so it drops into an
instrument page with its settings intact.

**`height` is the main plot's; each lower pane adds its own band**
(`paneHeight`) under it, set through stretch factors (2026-09-30): three
panes sharing one fixed height left the middle one about thirty pixels
tall, and `setHeight` on the second of two bands took its room back from
the first. **A new height re-stretches the panes and builds nothing**
(2026-11-08): the canvas follows its holder (`autoSize`), and rebuilding
for it lost the reader's zoom each time a chart was given more room. The frame's margin is at most six bars at each end and a tenth
of a short series (never under half a bar), so four yearly points fill the
width. A sum in rupees crore uses the `crore` scale, whole and grouped the
Indian way on the axis and in the reading ("1,43,55,186", not
"14355186.00").

**Full lists use `DataTable`'s `full` mode**, which is the shape the
previous project's indices page settled on: a scrolling container, the
header pinned as rows pass under it and the first column pinned as figures
pass beside it. Five hundred rows and a dozen columns are unreadable
without both -- by the third screen a reader has lost which row they are
on and which column they are in. `linkTo` makes the first column the
link to a row's own page; the trailing chevron it once had is gone,
because the user wanted the name itself to be the way through.

**A company in a table is two columns, `Symbol` and `Name`,** built by
`symbolColumn` and `nameColumn` in `src/components/identityColumns.tsx`.
This is the previous project's layout, which the owner chose over a stacked
symbol-over-name cell (2026-09-23): the symbol in the accent colour as the
way through, the name beside it with the streak badge (`StreakBadge`,
shown from a second session) where the table is a ranked list.

**Wherever anything with a page appears in a list, its name leads there.**
Companies, indices, sectors, funds, offerings, futures contracts and
mover rows all link through `DataTable`'s `linkTo`, which makes the first
column the link; there are no trailing chevrons. The paths are spelled
once in `src/lib/paths.ts` (`companyPath`, `populationPath`, `fundPath`,
`ipoPath`, `futurePath`, `moversPath`, `comparePath`, `watchlistPath`,
`hitPath` for a search result).

**The heatmap is ours, not an embed** (`Heatmap`, rebuilt 2026-09-30 at the
owner's request to work like TradingView's). Drawn from stored figures, so
it agrees with the tables beside it and works for any index, any sector or
the whole market; it replaced the overview's TradingView SENSEX map. One
request, `GET /api/heatmap?scope_kind=&scope_key=` (`fetchHeatmap`), brings
every company's sector, market cap (from the platform's nightly
`company_snapshot`), traded value and its move over 1D/1W/1M/3M/YTD/1Y, so
choosing a period or a size redraws without asking again (the whole market
is about 0.8 s and 1.9 MB uncompressed; a `limit` parameter would trim it).
Tiles are sized by market cap by default, with Traded value and Equal
(every company counting once, the owner's 2026-09-23 choice, kept as an
option); laid out squarified, sectors first (`src/lib/treemap.ts`, tested
as arithmetic), at most the 500 largest; coloured against a reach per
period (±3% a day up to ±50% a year), eased by a square root so an
ordinary day is not a wash, mixed in OKLab from the `--heat-*` tokens with
each tile's text chosen by contrast (`src/lib/heatColour.ts`). A sector's
name zooms into it; a search dims all but the matches; hovering or focusing
a tile shows its card; Table shows the same companies as a `DataTable`;
full screen where the browser offers it. On the overview it follows the
chosen population, and all the indices (not companies) map the whole market.

**shadcn/ui on Tailwind, with a single `DataTable`.** Every list in this app
-- movers, index constituents, the company list, a comparison -- is the same
component with different columns and data. Sorting, filtering, empty and
loading states, density, keyboard behaviour and the look of a numeric cell
are decided once, so a table learned in one place is already understood in
the next.

The same rule holds past tables. A card, a badge, a value that is up or
down, a page header, a scope selector: one implementation each, in
`src/components/`, used by every view. A second, nearly-identical component
is a bug in this codebase, not a shortcut -- it is how two screens start
disagreeing about what a falling price looks like.

shadcn components are copied into the repository rather than installed, so
they are ours to edit; edit the shared one rather than forking it at the
call site.

## What exists

- **The shell** (`src/App.tsx`) asks the platform who is signed in rather
  than guessing: the session cookie is HttpOnly, so this side cannot read it
  and should not try to infer it. It waits for that answer before choosing
  between the application and the sign-in page, because flashing the
  sign-in form at someone who is signed in is the most common way an
  application like this feels broken.
- **Routing** (`src/App.tsx`): `PATHS` is the one place a path is spelled.
  Markets: `/` overview, `/breadth`, `/calendar`, `/economy`, `/indices`, `/sectors`, `/futures`,
  `/movers/:list`, `/earnings`, `/news`. Research: `/screen`, `/scans`,
  `/strategies`, `/backtests`, `/compare`, `/ipos`, `/funds`. Mine: `/watchlists`,
  `/profile`, and `/visitors` and `/data-health` for the owner alone. Entity pages: `/company/:ref`, `/index/:ref`,
  `/sector/:ref`, `/fund/:code`, `/ipo/:id`, `/future/:key`,
  `/backtest/:id`, `/strategy/:id` (`/strategy/new` for one not yet saved),
  `/strategies/years`. Outside the application: `/reset-password`, which
  `Shell` routes ahead of its choice between the sign-in page and the
  application, so a reset link opens for someone signed out.

  **Company, index and sector addresses are readable** (owner's choice,
  2026-09-23): `/company/RELIANCE`, `/index/nifty-50`,
  `/sector/it-software`, built only by `companyPath`/`populationPath` in
  `src/lib/paths.ts`. `ReferencedPage` asks `/api/references/{kind}/{ref}`
  what the address names and draws the page for the resolved key. A
  BSE-only company goes by its ISIN, because seven BSE symbols belong to a
  different NSE company. The platform matches an index or sector slug on
  letters and digits only, so `slug()` may change punctuation freely.
  Addresses holding an instrument key still resolve, so old bookmarks work. Pages that are a _question_ keep their
  state in the URL (`useSearchParams`): the screener's conditions, the
  comparison's set, the movers list and scope, a watchlist's `?list=`,
  and `?as_of=` on the company and population pages; since the brand
  redesign also the filters of Indices, Sectors, Deals, Earnings
  (`?cadence=`) and News (`?q=`, `?within=`, `?company=`). These are places a
  reader bookmarks and presses Back out of. Caddy serves the SPA
  fallback, so a deep link works. **One parameter is `useSearchParam(name,
fallback)`** (`src/hooks/useSearchParam.ts`): a value at its default is
  left out of the address, and a change replaces the history entry. Two
  limits, both from react-router: the setter changes with every address,
  so an effect that calls it compares before writing (News does); and two
  setters in one event do not compose, the second replacing the first.
  **A table sorted by the platform keeps its sort in the address too**,
  as `?sort=&order=`, through `useSortParams()` (`src/hooks/useSortParams.ts`,
  2026-09-30): the column and its direction are written in one change,
  which two `useSearchParam` setters cannot do. The screener and the
  funds list use it; `DataTable`'s `serverSorting` takes what it returns.

- **The overview** (`src/routes/Overview.tsx`) -- under a centred
  "Market Overview" title, the eight headline indices as cards in the
  previous project's layout, the benchmark against gold, every mover list
  for whichever population is chosen (each titled with its own coloured
  icon, from `MOVER_LISTS`), and the news feed. One request brings all
  seven lists, so that section arrives whole. The global market overview
  widget was removed at the owner's request (21 Sep 2026); do not bring it
  back with the rest of the old layout.
- **News** (`src/routes/News.tsx`) -- the whole feed, paged, with three
  filters that compose: words, one company, a window. Read downwards and
  grown by "Load more" rather than paged -- replacing the batch a reader is
  part-way through loses their place every time. All applied by the
  platform, so a page of twelve is twelve of the matches rather than
  twelve of the latest filtered afterwards. The companies offered as
  filters are the ones actually written about, because a reader wanting
  one company's news should not have to spell its symbol.
- **Entity pages say each figure once** (company, index or sector, futures
  contract; 2026-09-30). `InstrumentHeader` is the glance: the name (a
  placeholder while it loads, never a provider key), badges, the level, its
  move and the day's and the year's range meters. `InstrumentFigures`
  ("Key figures") is everything else, three cards three across: returns
  (with YTD), trend and volume (distances from the 52-week high and low,
  the deepest fall and the 200-day, drawn plainly), momentum and risk (RSI
  as a level to one decimal). It lost its "Latest session" and "52-week
  range" cards, which repeated the header. The 52-week range is the
  platform's, **on closing prices**; an exchange's site quotes intraday
  extremes, so its figures can differ.
- **A company** (`src/routes/Company.tsx`, reworked 2026-09-30): the tab
  (`?tab=`) and the session (`?as_of=`) are in the address, and a tab's
  data is read when it is first opened and kept. The overview runs price
  and performance, key figures, valuation (the tiles and the history in
  one section), against the market (bars per benchmark in percentage
  points, on one scale, and the peers), and trading activity (delivery and
  bulk / block deals) last. The indices holding it are one header chip, "In
  N indices", opening the list. A past session gets a note saying what it
  re-dates. Each section reports its own failure.
- **A population** (`src/routes/Population.tsx`) at `/index/:ref` and
  `/sector/:ref` -- one page for both, because an index and a sector are
  the same question asked of a different set of companies. In order
  (brand redesign, 2026-09-30): the header (its level, move and ranges),
  the price and
  performance chart, the index's own figures, breadth over its own
  250-session window (it followed the chart's range, so five years of
  price meant five years of breadth), valuation, earnings, then its
  companies: the heatmap, the day's moves (who lifted and dragged it, in
  index points or percentage points for a sector, and the spread of moves),
  index changes and the constituents. Each company's part in the move is
  named once there and in the table's column; the valuation panel's
  rupees-moved lists were a third telling in the same order and are gone.
  A sector has no instrument of its own, so it gets no price chart and its
  performance stands on the median of its members.

  **`?as_of=` re-dates only part of the page, and a note says which:**
  the level, the figures and the companies. The chart, breadth, valuation
  and earnings stay latest, and contribution is hidden for a past session
  (it would weigh a past move by today's capitalisations).

  **The chart opens on its own price** (the owner's order, 2026-09-23),
  with relative strength one tab away: the population against the market
  and the three size bands, rebased to the first session they share. The
  gaps are read off the legend's totals over whichever range is chosen.

- **Market breadth** (`src/routes/Breadth.tsx`) -- the same counts at
  length: any population over any of five windows; the regime the
  population is in, named; six headline measures each printed with the
  sentence that says what the reading means; a grid of every sector or
  every index, strongest first, with each one's turn over the past week;
  and every counted session in the one table, sortable by any column.
  Each share carries where it stands in that population's _own_ history,
  because 43% above the 200-day is weak or ordinary depending entirely on
  the population.

  **Participation over time** (`BreadthHeatmap`, 2026-09-28, owner's
  request for five and twenty years "with same daily details") keeps the
  original grid exactly -- a row per population, a 12px column per
  session, newest at the right -- and only gains, in the same card, a span
  selector (50D to Max, apart from the page's window so twenty years
  never loads into the table) and chips to add, remove and reorder
  populations (`ParticipationPopulations`). **Two designs were rejected
  first:** a vertical canvas grid fitted to the view, and a separate
  detail page; the owner wanted the old view extended in place, with
  sideways scrolling. A longer span is the same cells, scrolled: only the
  columns in view are built (`src/lib/visibleRange.ts`), the scrolled-past
  sessions standing in as one gap cell of their width at each end, and
  the grid opens scrolled to the newest session. Date labels are laid
  over the header cells, not in them, so no label widens its column and
  every session keeps the 14px pitch the gaps are sized by. The set of
  populations is kept in preferences (`participation`, null meaning "the
  headline indices the platform counts") and Reset returns to it.
  Companies are deliberately not offered: one company has no share of
  members above an average. One request serves every row:
  `GET /api/breadth/participation?scope=index:<key>&scope=sector:<key>&sessions=`,
  about 0.8 MB for twenty years of seven indices against about 17 MB as
  seven full breadth readings.

- **The breadth glance** (`src/components/BreadthPanel.tsx`) - how many
  took part rather than how far the index moved, used by both screens. One proportional bar for the split, three meters for the moving
  averages, two sparklines, and a plain-language reading of the McClellan
  oscillator: "+42" says nothing to most readers and "more stocks joining"
  does. Colour never carries a meaning on its own; every figure is printed
  and every shape is labelled for a screen reader.
- **Backtests** (`src/routes/Backtests.tsx`, `src/routes/Backtest.tsx`,
  2026-09-26) -- every playbook kept by the platform (`backtest --keep` on
  the laptop, `import-backtest` in production), and one whole: the
  out-of-sample verdict first, growth against the index on the one
  `Chart`, the periods, each year, the rules in words
  (`src/lib/backtestReadings.ts`) and every trade. The edge over random
  picks is emphasised wherever it appears, because survivor-only history
  flatters every return. A trade in a company no longer listed has no page:
  `DataTable`'s `linkTo` returns null for such a row, and its name stays
  plain text.
- **One verdict for a backtest** (`BacktestVerdict`, 2026-09-30): the
  strategy's page and the backtest's page draw the same four tiles from
  the same record (out of sample where there is one), so their labels and
  dates cannot drift; the strategy's page once said "CAGR, out of sample"
  and "Out of sample is from 2018" in copy. **The edge is not the CAGR less
  random picks:** a strategy re-picking on a schedule is judged on the
  median of the days its schedule could start on (`judged_cagr`), and the
  CAGR tile shows the one schedule played (30.4% against a judged 26.1%
  for the first kept backtest); the edge's hint names the median start
  day, so the subtraction a reader makes comes out. A strategy's run state
  is one badge (`RunState`), a failure in the error colour. Backtests use
  "strategy" throughout ("playbook" is retired from copy) and India's date
  for a run (`formatDayInIndia`).
- **What worked each year, as charts** (2026-09-30): each year's best
  strategy against the Nifty 500 as paired bars (`DivergingBars` takes an
  optional second figure per row, drawn thin and neutral, with a legend),
  then every strategy in every year as one coloured table
  (`StrategyYearGrid`), coloured as the heatmap colours a year through
  `useHeatPalette` (the heat tokens, re-read when the theme changes; the
  heatmap uses it too). The year table marks the year chosen. The laptop
  holds no saved strategies, so the page was checked there with stubbed
  data (`scratchpad` script intercepting `/api/strategies/years`), not
  against real figures.
- **A backtest's page, navigable and drawn** (2026-09-30): a sticky bar
  of links to its sections (`SectionBar`, plain anchors, the section in
  view marked through `IntersectionObserver` where there is one); the
  growth chart with the **underwater curve** as a pane beneath
  (`underwater` in `src/lib/backtestReadings.ts`, on the same `drawdown`
  as a fund's, now in `src/lib/drawdown.ts`); each year against the index
  as paired bars above the year table, in its order. The one `Chart`
  allows bars as close as 0.05 px (`minBarSpacing`): at the library's
  0.5 px a twenty-year series (5,368 closes) could not open whole and
  showed only its last years.
- **Watchlists** (`src/routes/Watchlists.tsx`, reworked 2026-09-30): the
  page, the table (`WatchlistTable`) and the dialogs (`WatchlistDialogs`)
  are three files; it was one of 856 lines. Each list opens on its
  companies ranked by their change since added, then the table: the star
  in `--brand` (a favourite, not caution; it was the last colour written
  by hand, so the conventions test has no exceptions left); "Near target"
  or "Near stop" in words; "Added" as one column (the change, then the
  day and the price); the stop and target as one `RangeMeter` with the
  price between (`reading={false}` leaves out the meter's own line in a
  table), sorting nearest first. The list and the table share one
  shrinkable column on a phone: an implicit grid column is as wide as the
  widest table, and the page scrolled sideways.
  **A list and each of its sections say how they moved** (2026-11-28, the
  owner: "change % for list and for each section within the list", "even in
  chart view"). Neither has a price of its own, so the figure is the
  **median of its companies' moves** (`medianMove` in `src/lib/medianMove.ts`,
  worded once as `MEDIAN_MOVE_MEANING`), the platform's choice for a sector;
  the owner was told an average is the alternative and has not chosen
  between them. Beside the list's name: Today, 1M and 1Y (`ListMoves`, of
  the rows shown, so a tag narrows it). In the table a section's heading
  carries its figure under Today, Added, 1M and 1Y: `DataTable`'s
  `RowGroups.summary` draws a heading's figure under any column but the
  first, the label spanning the columns before the first figure. Beside the
  charts (`ChartListPanel`): the list's move beside its name and each
  section heading's move, both in the Chg% column and on its right edge,
  today's only. The list's figure stands where "Up / Down to move, Delete
  to remove" once did (the owner, the same day: that room is better spent on
  the change and on a long name; a pinned "Whole list" row was built first
  and replaced by this); those keys are now in the `?` shortcuts list under
  "A watchlist beside its charts".
  Worked out in the browser from the rows already read, so nothing new is
  asked of the platform. Checked in headless Firefox on made-up figures;
  the owner approved that render and it was deployed the same day, but
  nobody has reported seeing it on the live site.
- **Every sector on one list, in Watchlists** (2026-11-28, the owner: "one
  list which lists all 153 sectors (excluding their constituents)", then
  "maybe we could have sections for that list"). The Sectors group of
  `WatchlistTree` leads with "All sectors", above its find box and never
  narrowed away (`KeptGroup`'s `lead`). It is a kept list of a kind of its
  own, `sectors` (`ALL_SECTORS` in `src/lib/keptLists.ts`,
  `?kept=sectors&key=all`), beside `indices`: **the page's own kind**, read
  from `/api/sectors` and never asked of `/api/kept-lists/rows` or saved as a
  list's source, since its rows are not instruments. `KeptListView` draws it
  (`AllSectors`) with **`SectorTable`, the one table of sectors**, moved out
  of the Sectors page, which draws it flat as before. Here it is `grouped`:
  the sectors under sixteen broad headings (`src/lib/sectorGroups.ts`,
  judgement written by hand; a tag nobody placed, the provider's catch-alls
  and any it adds later, falls under "Other"), each heading saying how many
  companies it holds and, under every column of moves, its sectors' middle
  figure (`medianMove` of the rows, a median of medians, said so on hover).
  The count of companies is the button into a sector's companies with "All
  sectors" as the way back (`from=sectors:all`), as an index opens from its
  category; from there the Chart view works. **The list itself stays a
  table whichever view is chosen:** a sector has no price to chart, so
  `Watchlists` neither charts it nor reads rows for it. Not built, and
  offered to the owner: a price-like line per sector, which needs the
  platform to keep an index series for each. Checked in headless Firefox on
  production's sector names and counts with made-up moves. **That last was
  built the same day**, see the next entry: the list now has a Chart view.
- **A chart's key may be a sector's line or a formula** (2026-11-28, the
  owner: "I also want to see the chart view" of the sectors list, and
  "give option to do math on charts like company1/company2 etc, something
  like tradingview"). Every chart in the workspace was named by an
  instrument's key; `src/lib/chartable.ts` now reads a key as a company, an
  index, a sector's line (`SECTOR|Bank`) or a formula (`=RELIANCE/TCS`),
  prefixes the platform spells too and no instrument's key can start with.
  **`fetchChartSeries(key, sessions)` is the one way a chart gets its
  candles**, whichever of the three its key names (`/api/figures`,
  `/api/sectors/bars`, `/api/figures/formula`, all answering in one shape);
  `WorkspaceChart` uses it for the price and for every compared line. A
  sector's line is asked for at most `MOST_SECTOR_SESSIONS` (1,500, what
  the platform keeps), so "Max" on one is six years. **What the platform
  keeps only for an instrument is left off the other two:** the forecast,
  corporate actions and the reader's lists (no right-click menu on a
  sector's row beside the charts either). **Drawings are kept on all
  three** (the owner, on a sector's chart the evening it shipped without
  them: "tools are not coming now, lines, scale, etc"): `drawingsOf` is the
  chart's key whichever kind it is, and the platform keeps a drawing
  against it since its migration 0050. That needed more than leave: a
  sector's line was drawn again every evening and moved under anything
  drawn on it, so the platform now adds each evening's candle and leaves
  the earlier ones as kept (its notes, "A sector's line is continued").
  Limits, the platform's: a drawing on a formula is the formula's as
  written, and one on a ratio near 0.01 lands on the nearest 0.0001.
  `WorkspaceChart` names what it draws through `Named`: a
  sector leads to its page, carries a mark saying how its line is built
  and that long spans read high (`SECTOR_LINE_MEANING`: the platform
  weighs each company by its market value today, measured against the
  Nifty sector indices; its notes have the figures), and a link to its
  companies in the Chart view; a formula is shown as written with a mark
  saying its highs and lows are approximate. **The formula box**
  (`FormulaBox`, in the bar over each chart when `onChart` is given, which
  the Chart view does): type `RELIANCE/TCS`, Enter, and that chart's key
  in the address becomes the formula, so it is a link like any other; a
  formula the platform cannot read is refused with its own words ("nothing
  listed is called 'RELIANSE'") under the box, which stays to correct it.
  A name with a space goes in square brackets, `[Nifty 50]`; the platform
  decides whether a hyphen is part of a symbol. **The list of every sector
  in the Chart view** (`Watchlists`, `src/lib/sectorCharts.ts`): a row per
  sector that has a line, under the broad headings, its figures the line's
  own (`index_close`, `index_change_percent` on `SectorSummary`, optional
  since an older platform sends neither), **not the Table view's median**,
  which counts every company once and can differ in sign; the figure on
  the list's name and on each heading is the middle sector's
  (`ChartListPanel`'s `summaryMeaning`). `PriceChart` draws volume only
  where some session traded: an index, a sector's line and a formula have
  none, and the strip of noughts drew a "0" along the foot of the price.
  Checked in headless Firefox on the real lines the job produced from the
  laptop's history and a real `RELIANCE/TCS`. **Deployed 2026-11-28 at the
  owner's word ("ship it"), the platform first, then this:** web
  `0c87f6e`, `3bec2c8`; the live bundle holds the new code, and on
  production the platform's own formula route, called directly in a
  read-only transaction, worked `RELIANCE/TCS`, a company over an index
  times a hundred, `BAJAJ-AUTO - M&M` and `[Bank] / [Sugar]` out in under a
  second each and refused `RELIANSE/TCS` in the words above. **Not verified:**
  nobody has seen the page signed in on the live site (the endpoints answer
  401 signed out, and a session is never forged on production), so the
  browser against the real platform is still unseen. The owner has since
  used it there (sorted the sectors list, charted a sector), which is how
  the missing drawing tools were found.
- **The way out to TradingView from the Chart view** (2026-11-28, the
  owner: "in watchlist chart view add a button to view it in trading view,
  it could be near Save image", "at least for items which can be available
  in tradingview"). `TradingViewLink` already stood beside Save image on
  the company page; `WorkspaceChart` never gave it a symbol. It now reads
  the instrument's (`fetchExternalSymbols`, one small request a chart) and
  the link reads "TradingView" there (`reads="service"`, through
  `ChartInstrument.linkReads`), since the chart already names the
  instrument above it; elsewhere it still reads the instrument's name.
  **No link for what TradingView has not got:** an instrument with no
  symbol on record, a sector's line, and a formula (TradingView can chart
  `NSE:RELIANCE/NSE:TCS`, but a formula's names are resolved on the
  platform; not built). Not seen in a browser: the scratch preview charts
  sectors and formulas only.
- **The share card** (`src/lib/shareCard.ts`, rebranded 2026-09-30): the
  dark mode's surfaces and its rise and fall, Geist for words and figures,
  the name in the logo's two colours with the logo before it. A canvas
  cannot read a token and the card is dark in either mode, so its colours
  are the dark tokens' values written out (`CARD_COLOURS`), and
  `palette.test.ts` fails when they drift from the stylesheet. The dialog
  waits for the fonts and the logo with the month's closes before drawing:
  a card drawn in a fallback font is not drawn again.
- **Movers rank liquid companies unless asked for all** (2026-09-30, the
  owner: "only the companies which are liquid and has decent market cap,
  basically which are safe to buy as retail buyer"). Liquid is at least
  ₹500 crore of market value and ₹2 crore traded a session on average
  over twenty, the owner's widening on 2026-11-09 of their 2026-09-30
  choice (₹1,000 crore and ₹10 crore; 932 companies on 8 Nov's figures,
  1,444 under the new rule; lowering the market value alone added only
  22-33, since the traded value binds). **The scans keep ₹1,000 and ₹10**
  (`LIQUID_COMPANIES` in `src/lib/scans.ts`): they are the strategy lab's
  strategies, measured with those filters. A watchlist kept updated from a
  screen stores its own conditions, so one saved with the old bar keeps it. The platform ranks every
  company population twice, the liquid lists being rankings of their own
  (`MoverUniverse`, `LIQUID_CONDITIONS`, migration 0035), so they run as
  deep and count their own runs of days; the indices, ranked against each
  other, are not companies and are ranked once. The choice is one
  preference (`movers`, liquid by default) behind one switch
  (`MoverUniverseSwitch`) on the overview and the movers page, and
  `fetchMovers` / `fetchMoverList` pass it as `universe`.
- **Indices with no level are left out** of the indices page (the Bharat
  Bond indices, 4 of 217 on 30 Sept 2026), with a line saying how many.
- **Deals rank where the money went** (2026-09-30): the owner found the
  "net value by day" bars neither useful nor readable, a day's net across
  unrelated companies saying little. They are replaced by the companies
  most bought and most sold in the window's disclosed deals
  (`netByCompany`), two `DivergingBars` on one scale, each company leading
  to its page. The description says a deal's other side is disclosed only
  when it crosses the threshold too.
- **FII / DII: a window for the running totals, bars in the table**
  (2026-09-30). "Net buying, added up" has a window of its own (1M to 1Y
  by session, 6M to 5Y by month; the platform serves at most 400) and its
  own request, so a year of totals does not load a year of rows into the
  table; it says where the stored flows begin when the window reaches past
  them. The provider keeps only thirty sessions, so the history is what
  the daily job has collected (from 11 Aug 2026 on the laptop); NSDL
  publishes years of daily FPI figures, but only foreign, on a settlement
  basis rather than the exchange's provisional one, so no backfill has
  been made. The table's FII and DII nets and the index's move carry a bar
  each under the figure, a column to a scale (`DivergingBar`).
- **Earnings, like for like** (2026-09-30, the owner asked for five to ten
  years of the whole market). Upstox gives each company only its latest
  four periods, so the store holds FY2023 to FY2026 for most companies
  (FY2022 for 1,800, only 102 of them with FY2026 too), and FY2026 was
  still arriving (3,036 companies against FY2025's 4,866): the whole
  market's FY2026 revenue read +1.9% where the same companies' read +9.4%.
  "Same companies" (`?basis=same`) sums only those with results in every
  one of the latest well-reported periods, at most five years or eight
  quarters, through the platform's `same_companies` (`like_for_like`,
  `LIKE_FOR_LIKE_PERIODS`): four years and 2,785 companies, four quarters
  and 3,765, on 30 Sept 2026. The store keeps every period once seen, so
  the span lengthens as results arrive; the page names the span from the
  periods returned. Reaching five to ten years back needs older results
  from another source (being researched, nothing loaded).
- **Scans** (`src/routes/Scans.tsx`, reworked 2026-09-30) -- the named
  scans of `src/lib/scans.ts`, each a set of screener conditions, grouped
  by category, each card saying how many companies it finds today and
  drawing that as a bar against the page's largest. Every count comes in
  one request, `POST /api/screen/counts` (`fetchScreenCounts`), which
  counts each set with the screener's own query over the whole market, so
  a scan's count and its screen cannot disagree. A scan with no count says
  "Not counted", never nought. The strategy lab's scans are ordinary cards
  in their category. **The lab's frozen figures are gone** (the owner's
  D11): its returns by year, unseen-year record and caveats never updated
  themselves. Of its five strategies only "12-1 momentum near the 52-week
  high" has a backtest the platform keeps, so the other four have no
  tested record on the site until they are written as platform
  strategies.
- **Public offerings** (`src/routes/Ipos.tsx`, `src/routes/Ipo.tsx`,
  reworked 2026-09-30): the list's card and the offering's own page are
  built from the same parts (`OfferingSections`: badges, figures, the
  subscription meter, details, documents), so the page, which draws the
  dates as a timeline with each state in words, does not repeat them. The
  figures follow the stage: band, lot and outlay before listing; the price
  it was sold at, the price it opened at and the gain between once listed.
  The arithmetic is `src/lib/offerings.ts`. `OfferingStatus` is the one
  status badge, in teal and neutrals: open was once a rise's green and
  closed caution's amber. The subscription meter is one colour either side
  of 1x, marked, and says "oversubscribed" or "not fully taken up". **A
  close in the past gets no countdown** even while the provider's status
  still says open (its status can lag a day; the laptop's lags more): it
  once said "Last day to bid" on offerings shut for days. The list, search,
  board, industry and order are in the address (`?list=`, `?q=`,
  `?board=`, `?industry=`, `?order=`); cards come twelve at a time with
  Load more, since the listed ones alone were 136 cards; the table is
  whole.
- **Mutual funds** (`src/routes/Funds.tsx`, `src/routes/Fund.tsx`,
  reworked 2026-09-30, and again the same day after the owner found the
  list "very basic"): the list opens on the funds still publishing (a
  value within 30 days of the newest; 11,627 of 20,393 schemes had
  stopped), one scheme per fund (its direct growth plan, or its
  best-valued growth option where AMFI names no plan, as for ETFs; 2,070
  funds on the laptop), best over three years first
  (`useSortParams(fallback)`); "Every plan" and "Closed too" widen it
  (`?plans=all`, `?schemes=closed`). Above it, twelve groups a buyer picks
  by (`FundGroupTiles`, `GET /api/funds/groups`: count and median 1Y and
  3Y over the same schemes, so a tile's count is the list's total), the
  grouping of AMFI's categories being the platform's (`FUND_GROUPS` holds
  only the words); a chosen group (`?group=`) narrows the list and draws
  its ten best over three years as bars. A group and a category clear each
  other in one change (`useSearchParamsWriter`, since two
  `useSearchParam` setters do not compose). Returns are heat-tinted
  (`HeatCell`, `HEAT_REACH.yearly_rate` for 3Y and 5Y p.a.). **Unit
  splits** (an ETF's 1:10, a new face value) read as -90% or +900% until
  the platform's `nav_rescales` (migration 0036) measured every return and
  chart in the latest value's unit; a fund's page says when one falls in
  the window drawn. The list keeps its search, fund house, category
  and sort in the address (`?q=`, `?house=`, `?category=`, `?sort=`),
  counts every match in its header, and shows a failure under the search
  rather than instead of the page. The plan is said one way on both pages
  (`SchemePlan`, "Direct" or "Regular" explained, then the option), the
  category by `shortCategory` in `src/lib/funds.ts`. A scheme's page: the
  header's badges are not repeated in its details; the returns are
  `Delta`s with a placeholder while loading; the record is drawn larger,
  with how far it sat below its peak as a pane under growth and NAV
  rather than a tab; **calendar-year returns** as bars (`calendarYears`:
  year-end to year-end, the first year in the window left out, the
  running one "to date"), because the rolling line can hide the year a
  fund lost money; similar schemes are the category's best over three
  years, with their plans. **The rolling figures are about days, not
  years:** "Years positive" was the share of days whose trailing year was
  a gain, and is labelled so now. The platform read a scheme's returns
  from exactly five years before today, so the five-year figure was blank
  on the page's default view for every fund (the latest value is a day or
  more behind today); fixed on the platform (`_REACH` in
  `api/routes/funds.py`).
- **Strategies** (`src/routes/Strategies.tsx`, `src/routes/Strategy.tsx`,
  2026-09-26, owner's request: "a place where I can create strategies and
  backtest them and see the instruments matching them") -- strategies are
  written as TOML text in `StrategyEditor`, checked by the platform as
  they are typed (`POST /api/strategies/check`, debounced), saved, and run
  by the platform's backtester service. A combination names saved
  strategies by name and plays each in the market conditions it gives.
  The page polls every five seconds while a run is queued or running, then
  shows the verdict and the companies the latest backtest would hold today
  (`StrategyResultPanel`, which reads the picks from the kept backtest the
  Backtests page shows). **Text, not a form, deliberately (v1):** the
  platform's one reader of the language decides what is valid, so the page
  cannot drift from the backtester; the templates in
  `src/lib/strategyTemplates.ts` carry every lever, commented. The
  reader's edits are kept apart from the loaded text (`edited`), so a poll
  reloading the strategy never overwrites unsaved rules.
  While a strategy would buy nothing (its gate shut, say),
  `BacktestPicksPanel` still lists what passes its rules, the first
  slots' worth marked Next: the owner researches on weekend closes, and a
  shut market is when the watchlist is wanted (2026-09-27).
  **In plain words** (`StrategyExplanationPanel`, 2026-09-27, the owner
  found the rules hard to follow and asked for them "in simple language so
  a non engineer can understand"): the platform says what a strategy does
  topic by topic, from the same parsed rules the backtest plays, and the
  page only lays it out. `StrategyEditor` draws it beside the text on a
  wide screen, from the same check that validates the text. The column
  stays with a hint while the text does not read, so the text box never
  changes width mid-typing. A backtest's Rules section shows it above the
  rules as written.
  A backtest's page also shows its **risk and streaks** (`BacktestMeasures`,
  one row per measure, one column per period), the **basket sizes**
  (`BacktestBaskets`), each year's worst fall, holdings, trades and breadth,
  and each trade's shares and weights. **What worked each year**
  (`src/routes/StrategyYears.tsx`, `/strategies/years`, linked from
  Strategies as _By year_) ranks every saved strategy by calendar year beside
  the market and names what the leaders had in common. It is hindsight, and
  the page says so.
- **Market phase and Start today** (2026-10-16, the owner asked which strategy to start in today's market given their own view of it, how to identify a reversal, a bull run, a weakening and a decline, and for a page mixing automation with their own assessment). Five phases, the owner's choice (broad rise, narrowing, falling, bottoming, recovering), each a rule the platform writes once in the strategy language (`artha.backtest.market_phases`). **`/phase`** (`src/routes/MarketPhases.tsx`, under Markets): the data's reading today; the checklist (`PhaseCallForm`: six signals, each with its automatic verdict and a `Chooser` to override it) and the reader's own call with a note, kept as a journal per account (deletable); the phases over the years as a strip of runs (`PhaseHistory`, `?span=`, colours `PHASE_COLOURS`: rise and fall in their own colours, narrowing in caution, the turn in indigo and teal); and each rule, the owner's one-line wording first with the generated words one click away. **Start today** (`StartToday`, top of `/strategies`): every saved strategy's past starts in a phase over 3, 6 or 12 months, each episode counted once, best balanced first (since 2026-10-17), with the lead over a basket of every liquid company beside it (the honest figure on survivor-only history); "if the market rose / if it fell" split the episodes by what came next and say so (hindsight). It opens on the reader's latest call, else the data's reading; `?phase=`, `?months=`, `?outcome=`. **Categories** on `/strategies`, the owner's choice of two: style (read by the platform from each rank) and risk (`riskBand`, by the deepest fall: under 25%, 25-35%, over 35%), both filtering the list and Start today (`?style=`, `?risk=`). The words live in `src/lib/marketPhases.ts`. The research behind it is `../research/phase-study/FINDINGS.md`.
- **The market calendar** (`src/routes/MarketCalendar.tsx`, `/calendar`, under Markets; 2026-10-17, the owner asked for "a calendar view for the important events for Indian market" from free sources, and chose the groups, a month grid with what comes next, and hand-entered dates kept in the platform's code). A month grid (`CalendarMonth`: weeks Monday first, each day a button naming its three most telling events (the market's own first, offerings last: `byImportance`), counting its crowds as a line each (`N results` for companies declaring, `N IPOs`; a results day in season holds a hundred companies, an ordinary day dozens of SME offerings) and counting the rest; under All, what's next counts the crowds too, with a button to list each, dots only on a phone, a shut day shaded and saying Closed, expected events in italics) beside the chosen day's events, which on a wide screen fill exactly the grid's height and scroll inside it (a busy day held 2,832 px of events; the owner asked for a scroll rather than a taller section, 2026-10-17), and on a phone scroll within 28rem (`CalendarEventList`: group, title, an Expected badge with its hint, India's time where known, the detail, and a link to where the date is published; an IPO's title leads to its page); then the next fourteen days from today, a separate request so paging months never disturbs it, scrolling within 32rem (the owner asked, 2026-10-17); then the results season (`ResultsSeasonPanel`, made clearer at the owner's request: its window and SEBI's deadline in a sentence, then **who declares results each of the next fourteen days** (`ResultsDeclaring`, from companies' board meeting notices to NSE, a dozen named per day and the rest counted, each leading to the company's page, with since when notices are read), then results _held_ against the previous quarter's count with a note that Upstox lags the announcements, arrivals per week, the companies on request, and when statements were last fetched, so an empty season says why: the laptop's last fetch was 26 Sep, before any Jul-Sep results). `?month=`, `?group=` and `?day=` are in the address. The arithmetic and words are `src/lib/calendar.ts` (UTC throughout), the group colours `EVENT_COLOURS` (series colours only: an event is neither a rise, a fall nor a warning), the icon `MARKS.calendar`, and `g` then `h` jumps there. The platform side, and what is deliberately not collected (NSE's results and dividend dates), is in its CLAUDE.md under _The market calendar_.
- **The economy** (`src/routes/Economy.tsx`, `/economy`, under Markets;
  2026-11-09, the owner asked for India's forex reserves, USD/INR and
  "few more Indian economic data ... which tells the health of Indian
  economy"). One request, `GET /api/economy` (`fetchEconomy`), brings every
  indicator described (name, unit, frequency, publisher, what it measures)
  with its periods: the RBI's weekly forex reserves and MoSPI's CPI, WPI,
  IIP, GDP growth and unemployment, plus wholesale inflation, which the
  platform works out from MoSPI's index and marks `derived`. Six tiles (the
  latest figure, its period as the publisher names it, the one before; only
  the reserves get a percentage change, since a rate's change in per cent
  would mislead), then one `Chart` per group, reserves in US$ billion. The
  wording and unit arithmetic are `src/lib/economy.ts`. **USD/INR is a link
  to the USDINR futures** (`/futures?family=CURRENCY&q=USDINR`): the official
  rate's publisher, FBIL, guards its site with reCAPTCHA, and the page says
  the futures carry a forward premium. The platform side is in its
  CLAUDE.md under _Providers_.
- **Every list of strategies opens best balanced first** (2026-10-17, the owner: "the best strategy on top, good CAGR and less drawdown, balanced"): the platform's `balance` (the weaker period's CAGR per point of its deepest fall; a phase start's median return per point of its worst episode's loss; a year's return per point of that year's fall), ordered by `byBalance` in `src/lib/balance.ts` (rows without one last) and written by `ratio`. Strategies, Backtests, Start today and By year all do it; any column still sorts on a click. Strategies and Backtests also show the lead over the Nifty 500 after 2018, and Strategies filters by it (`?beats=nifty500`), though nearly every strategy beats it on survivor-only history.
- **The strategy pages explain themselves** (2026-10-17, the owner asked for "what each section is about, what each option is about"; their choice: a short visible line, a hint on every choice and column, and a "How to read this" on the busier sections). Every figure and choice is worded once in `src/lib/strategyTerms.ts` (`BACKTEST_TERMS`, `START_TERMS`, `FILTER_TERMS`, `RECORD_TERMS`, `PICK_TERMS`, `RUN_TERMS`, `PHASE_TERMS`), since one figure appears on several pages. A column's hint is `meta: { hint }`, drawn by `DataTable` beside the sort button (never inside it: a button in a button is neither valid nor reachable) and opening towards the table for a right-aligned column (`Hint`'s `side`). The explanation floats above the page (`Floating`: a portal into the body, placed from the mark's position, flipped above when there is no room below, kept 8px inside the screen, closed on any scroll or resize), since inside its table the last column's hint was cut off by the table's border (the owner, 2026-10-17). `Chooser` takes `showLabel` and `hint`. `ReadingGuide` is the "How to read this" (a native `details`, shut until asked): on Strategies (which figures to read), Start today (a start, an episode, the basket, the rose/fell split, starting is not buying today), Backtests, By year, a backtest's periods, the picks (Hold, Next, Runner-up, and how many shares for the strategy's own slots), and the phase page's signals. A backtest's Trades explain each sale's reason (the owner did not know what Regime or Exit meant): `SALE_REASONS` words each reason as the simulation plays it, with M147's own rules as the examples, every Why badge carries its meaning on a mark, and `SaleReasonsGuide` lists them all above the table; a reason the platform adds later shows as it is named, with no mark, until it is worded there. Pages: Strategies, Start today, Backtests, By year, a strategy's and a backtest's own pages, Market phase.
- **The brand** (`public/brand/`, 2026-09-29): the owner's own logo, an
  orange letter that reads as both अ and A, a teal cursive S and a tail
  rising into an arrow. The old site had it only as a small raster (its
  `brand.svg` wraps a 392x276 PNG), so it was **traced** into vectors
  (`logo.svg`), strokes thickened a little so the hairlines survive small
  sizes. **The whole logo is used everywhere** -- sidebar, favicon, sign-in:
  an icon of the अ/A alone was tried and the owner rejected it ("it only has
  1st char"). `logo-32.png` and `apple-touch-icon.png` (the logo on white,
  square: iOS rounds it) are rendered from `logo.svg`. The trace script, the
  source and the rejected explorations (redesigns drawn with a broad-nib
  pen, gold and kesar palettes) are in `../research/logo/`. Regenerate
  rather than hand-edit.
- **The frame** (`src/components/AppShell.tsx`): navigation down the side,
  search, the theme and the account across the top, and what the data
  reaches ("Data to 25 Sept 2026", from `/api/sessions?limit=1`) and the
  running build at the bottom. The brand row (logo and the coloured name)
  leads home. A detail page lights the place it belongs to through the
  screen's `matches` prefixes (`/backtest/` under Backtests, `/movers/`
  under Movers). On a phone the sidebar slides away and is `invisible`
  while shut, so its links leave the tab order; Escape closes it and gives
  the focus back to its button, and the header carries the logo. An
  address nothing lives at gets `NotFound` rather than an empty frame, and
  the wait for the session shows the logo. `g` then a letter jumps to every
  page but the owner's Visitors and Data health (`KeyboardShortcuts`).
- **Sign-in** (`src/routes/SignIn.tsx`) is all brand: the logo, the name in
  its two colours and in Devanagari (अर्थ विज्ञान, in Tiro Devanagari
  Sanskrit), one line on what the site is, the form in a card over a soft
  wash of teal and orange, and the theme on offer. The platform's reasons
  are shown as sentences. The frame is `BrandPage` since 2026-11-21, when
  the reset page became the second page to wear it; the Devanagari font is
  loaded by that frame alone. A quiet "Forgot your password?" under the
  form leads to `/reset-password`.
- **Password reset by the owner's link** (`src/routes/ResetPassword.tsx`,
  `/reset-password`, and `ResetLinkDialog` on Visitors; 2026-11-21, the
  owner asked for a "forgot password" option only if safe, and chose
  this). **There is deliberately no self-service reset, and no form to ask
  for one:** the platform sends no email, so it has no way to reach the
  account's owner. Instead the owner mints a single-use code for an account
  and hands the link over, and the person chooses their own password. On
  Visitors every person's row has "Reset password": `ResetLinkDialog` asks
  first in plain words through `ConfirmDialog` (a one-time link valid for
  24 hours, the person chooses their own password, they are signed out
  everywhere else when they use it, any earlier unused link for them stops
  working; the action is not red, through `ConfirmDialog`'s
  `destructive={false}`, since making a link deletes nothing), then
  `POST /api/password-resets` (`createPasswordReset`) and
  shows `<origin>/reset-password#code=<code>` once, with the account's
  email, when it expires, a Copy button and a caution that it is shown only
  now and is to be passed on privately. **The code is in the address's
  fragment (`#code=`), not its query**: a browser never sends a fragment,
  and the site's Caddy logs every address requested (172 lines a day on
  2026-11-21), so a code in the query would have been written to the
  server's logs when the link was opened. Invitation links still carry
  theirs in the query (`/?invite=`), which is a smaller exposure, since
  an invitation opens no existing account. A refusal is shown under the
  question. The 24 hours are one figure (`RESET_LINK_HOURS`), said in the
  question and sent to the platform. The button keeps its click and its
  keys from the row, which would otherwise choose the person and swallow
  Enter. `CopyableLink` is the link's box and Copy button, lifted from
  Profile's invitation card, which uses it too. With a code in the address
  the page asks for a new password twice and checks it for twelve
  characters (`MINIMUM_PASSWORD_LENGTH` in `src/api/client.ts`, shared with
  sign-up) and for matching before anything is sent, then
  `POST /api/password-reset` (`redeemPasswordReset`). The platform signs
  the account in, so the page hands it to the same `enter` in `Shell` that
  a sign-in uses, and `Shell` replaces the address with the overview's:
  the spent code is in neither the address nor the history entry. A 403
  says the link is not valid, may have been used or have expired, and to
  ask the owner for a new one (the platform does not tell these apart, so
  neither does the page); any other failure is shown under the form.
  Without a code the page explains all this and leads back; signed in, it
  is the same page and does no harm. **The code is never stored or
  logged here:** it is in the address the owner copies, the dialog's state
  while open, and the one request that spends it; page views record a path
  without its query. It does travel in the link's query, as an invitation's
  does, so a server that logs request addresses would log it. This
  repository's `Caddyfile` logs none; the edge proxy in the platform
  repository is unverified. **Built against stubs:** neither endpoint was
  deployed, so nothing here has been run against the real platform.
- **Profile** (`src/routes/Profile.tsx`) -- what the platform holds about
  the sign-in, light or dark, and signing out. Deliberately short: a
  profile with an invented "activity" panel is worse than one that admits
  there is nothing to show. Since 2026-09-30 who is signed in is the
  shared `PageHeader` (name, email, role as a badge), said once; the
  account card that repeated all three is gone. Then Appearance,
  Preferences, the owner's invitations, and Session last.
- **Visitors** (`src/routes/Visitors.tsx`, `/visitors`, 2026-09-29, the
  owner asked to see "how many users are accessing my website and how
  many times, and maybe which page", with names and emails) -- every
  account with its days active, visits and page views over 7 days, 30 or
  all time; the pages opened most, narrowed to one person by choosing
  their row; and a chart of the days. **The owner's alone:** the route and
  its menu entry exist only when `account.is_owner`, and the platform
  answers anyone else 404. **Every page is recorded** by
  `useRecordPageViews` in `Shell`, above the choice between the sign-in
  page and the application, so strangers at the sign-in page count too
  (the owner's choice); a browser is told apart by a random identifier it
  keeps (`src/lib/visitor.ts`), and no address or device is sent. A
  failed recording is ignored. History starts on the deploy of
  2026-09-29; last seen reaches back further, from sessions. Choosing a
  person marks their row and narrows the totals to them under their name
  (2026-09-30); rows stay while a choice is fetched rather than blinking
  to placeholders. Each row also carries "Reset password" since
  2026-11-21 (see _Password reset by the owner's link_).
- **Data health** (`src/routes/DataHealth.tsx`, `/data-health`, under Mine;
  2026-11-21: three data faults had each run for weeks unseen although the
  worker's run records showed them, and the owner chose a page showing how
  every scheduled job has fared). One request, `GET /api/data-health?days=`
  (`fetchDataHealth`), brings every job as the platform judged it, worst
  first: failing (its latest attempt failed), missed (it succeeds now, but
  a slot in the span ended with no success, so that data was not
  collected), running, healthy. A line says when the worker last started
  any job, with the exact time in India, and when the records were read; a
  hint beside it says how to read it (between 08:00 and 23:00 IST the
  worker starts a job at least hourly, so a daytime time hours old means it
  has stopped). The page raises no alarm of its own for a stopped worker:
  nobody has chosen how long a gap should count. Three tiles count the jobs
  failing, with missed slots and healthy (a failing job with missed slots
  is in both); then the one `DataTable`: job (underscores to spaces, no
  capitals guessed), state (`JobState`: a badge with an icon and words, the
  error colour for failing, caution for missed, neutral otherwise), last
  success, latest attempt and its slot, failed attempts, missed slots,
  latest error. **A failed attempt alone is not a fault** and is drawn
  plainly: a slot is tried again, and one job fails by design every evening
  before it succeeds. A failing job and a missed slot are what is tinted.
  The table keeps an error to two lines; choosing a row opens it in full,
  with what the job's last successful run counted as indented JSON, in a
  `Dialog`. Every "ago" is measured from when the platform read the records
  (`as_of`), not from this machine's clock, so it agrees with the "Read"
  time beside it. The span (7, 14, 30 or 90 days) is `?days=`, fourteen left
  out; an address naming any other span gets fourteen. **The owner's
  alone**, as Visitors is: the route and its menu entry exist only when
  `account.is_owner`, and the platform answers anyone else 404. The words
  and the counts are `src/lib/dataHealth.ts`, the icon `MARKS.dataHealth`.
  `formatMomentInIndia` (`src/lib/format.ts`) writes a moment as India's day
  and clock; `timeInIndia` moved there from the calendar's module, so the
  three India helpers sit together. `StatTile` takes an `error` tone for the
  failing count: the error colour, never a fall's red. **Built against
  stubs:** the platform's endpoint was not yet deployed, so the page has not
  been seen against real run records.
- **Shared components** in `src/components`: `DataTable`, `Delta`,
  `MoverPanel`, `IndexCard`, `MiniCandlestick`, `ScopeSelector`,
  `ScopePicker`, `ThemeToggle`, `Meter`, `Sparkline`,
  `BreadthPanel`, `BreadthGridPanel`, `BreadthHeatmap`, `RegimeBanner`, `NewsFeed`,
  `Chip` (a removable member of a set the reader builds: the compare set
  and the heatmap's populations),
  `LoadMore`, `RangeSelector`, `Tabs`, `Heatmap`, `Chart`, `ChartControls`,
  `ComparisonChart`, `PriceChart`,
  `TradingViewLink`, `Menu`, `Tooltip`, `ThemeMenu`,
  `UserMenu`, `AppShell`. Since the plan
  (`../UI-PLAN.md`): page furniture `PageHeader`, `SectionHeader`,
  `StatTile`/`StatGrid` (the one tile: a figure, its change or its tone, and a line qualifying it; `Statistic` merged into it 2026-09-30), `FactList`, `RangeMeter`, `Empty`, `Failed`,
  `Hint`, `Chooser` (the one segmented control, with a sliding highlight; `iconsOnly` draws options as their icons, named by their labels), `Tabs`, `Callout` (a note set apart: info in teal, caution in amber, danger in red, progress with a spinner; `Failed` is its danger tone); `DivergingBars` (a ranked list either side of nought); `AdvanceDeclineBar` (the one risers-unchanged-fallers bar, over a neutral track: the sectors list once filled the rest with red); `PopulationCard` (an index or a sector as a card; the overview's `IndexCard` is one session of a headline index and stays apart); `CardsLoading` (shimmering placeholder cards for any card grid); `GrowthCell` and `GrowingShare` (a growth figure with its sample, and the share growing as a plain level); `RotationChart` (month against week in four quarters, plain HTML because Lightweight Charts has no scatter; on Sectors, only sectors with ten or more companies measured, since a median of two swings by tens of per cent) and `RotationReplay` (2026-10-14, the owner asked for a slider "to see how the rotation is happening": the same chart on any of the past three months' sessions from `GET /api/sectors/rotation` (`fetchSectorRotation`), by a native range slider or Play (a session every 200 ms, stopping at the latest); the axes fixed across the span (`rotationReach` in `src/lib/rotation.ts`) so a dot moving is the sector moving; the pointed sector draws its last two weeks (`rotationTrail`), and dots ease between sessions. Each session counts only the companies that traded on it, while the list below takes each company's latest figures, so a sector with thinly traded members can sit slightly apart from its list row (NBFC's month read -1.39% against -2.61% on 25 Sept, 234 members against 266). Three months, the owner's choice; kept nightly by the platform's `sector_rotation` job (18:22) since worked out on request it took 16.7 s on the production server with a cold cache, and the read is now 0.1 s. Until the history arrives, if it fails, or before the job's first run, the latest session alone is drawn with a line saying which); `SearchBox` in the header, built on `InstrumentPicker` (the one search-and-choose box, keyboard first, also adding to a comparison and to a watchlist; it was three, and only the header's took the keyboard); `Dialog` (own,
  like `Menu`, so jsdom can drive it) and `ConfirmDialog` on it; `WatchButton` (says how many of the reader's lists hold the company; its lists, ticked where they hold it, and New list are `WatchlistMenuItems` and `NewListDialog` over `useWatchlistsOf`, shared since 2026-11-08 with `WatchlistsContextMenu`: a right-click on a company in the list beside the charts, or anywhere on a chart given `PriceChart`'s `listsOf` (the watchlist's charts and a company's page), opens the same lists at the pointer through `Menu`'s `ContextMenu`, a portal held inside the window that shuts on Escape, a click, a scroll elsewhere or a resize; a right-button press never drags a drawing), `ListActions` (2026-11-07, the one "Save list" menu on every list of companies: save as a new watchlist, add to one, or `TradingViewExportDialog`'s copy and `.txt` for a TradingView or Upstox watchlist; given the rows' keys, or for a paged list a function collecting all of them, `src/lib/keySource.ts`, so a screen is saved whole, not its first fifty; given the kept list the rows are as `source`, its save dialog offers "A copy" or "Keep it updated" (2026-11-08): a list kept updated stores its source on the platform, shows that source's rows through `KeptListTable` as it was saved (its own universe, depth and scope, not the reader's current ones), takes no adds, is marked in the tree by `MARKS.followed` and is ticked but inert in the star's menu; the screener passes its screen as one, in its own words (`conditionText`, the one spelling of a condition), read up to `MOST_SCREENED`, 1,000, deep since 2026-11-08, when the owner asked for every liquid company kept as one list and 921 met the bar; a list saved before keeps the depth it was saved with), `WatchCount` (the star and number beside a symbol in every company table, drawn by `symbolColumn` from the one `/api/watchlists/membership` read that `WatchlistMembershipProvider` shares; nothing on none), `WatchlistTree` (2026-11-08, the watchlist page's side panel: the reader's lists in folders one level deep, then the lists the platform keeps grouped as Indices by category, Sectors, Movers and Strategies, each group closed until opened or holding what is shown) and `KeptListView` (one kept list read live from `/api/kept-lists/rows`, an index of a category opened into its companies with the way back above, `?kept=&key=&from=` in the address through `src/lib/keptLists.ts`), `KeptListsHolding` (2026-11-08, the company page's "Also in today" line under its header: the rankings it places in as badges, and the strategies picking it as one chip opening a menu of them, held first, as the header's indices are (one company sat in 146 strategies' picks on production's data), from `/api/kept-lists/holding` in the reader's `movers` universe, each leading to that kept list through `keptListPath`; its sector and indices are left to the header's badges, said once. Every `Menu` panel scrolls within 60% of the screen's height since then), `WatchlistChartView` (2026-11-08, the watchlist page's Chart view, `?view=chart&chart=<key>`, remembered as `watchlistView` and Table the first time: `WorkspaceChart`, the one `PriceChart` with a range and Compare lines (while comparing, every line starts at the first session all of them have, and a note says so when the price lost sessions to it: a line that began later started at nought beside a price far from it, the owner finding an instrument with less history "hard to compare"), beside `ChartListPanel`, the list moved through with Up/Down or Space/Shift+Space while no field has the keys; the company page's Chart view link is `workspacePath`), the Chart view's layouts (2026-11-08: one, two side by side or stacked, three or four, remembered as `chartLayout`, each chart's instrument a `chart=` in the address, one active and fed by the list, any one filling the view a while; where the list stands beside the charts, `xl` through `useMediaQuery`, the view fills the window (the owner, 2026-11-08: "I want chart to be full size, there is a lot of wasted space"): the frame's 1600px reading width is lifted for any page holding `data-page-width="full"` (`AppShell`, CSS `:has()`), each cell aims at its row's share of the room down to the window's bottom (`useHeightToViewportBottom`) and its chart takes what its toolbars leave (`useFittedHeight`, the cell itself measured and never stretched to its row), at least 200px, the page scrolling past that; rows of a fixed height were tried first and let a laptop's four charts spill into one another, seen in headless Firefox; the list scrolls within the same room, and the reader's lists open from its name in the companies' place (`ChartListPanel`'s `lists`; the owner: the lists "could also move to some settings near the company list") rather than in a column of their own; and, to save more room (the owner, the same day), the layout and keeping in step are chosen in the page's header (`ChartLayoutControls`, each layout drawn as a picture of itself through `Chooser`'s `iconsOnly`, its words its name and tooltip), the page's description sits behind an info mark (`Hint` in `PageHeader`'s `badges`), and a chart's header is one row (instrument, Compare, strategy, range at the far end) above one row of the chart's controls and drawing tools, each laid out in it through `contents` with the tools' notes on lines of their own: 186px more chart at 2510x1334; the list beside the charts orders by today's move from its Chg% head, rising first, falling first or as kept (`chartListOrder`, `orderRows`, the unmoved last), and the charts fill from it in that order; and it is as wide as the reader drags it, 224 to 640px from a handle on its left edge (`WidthHandle`, an ARIA separator Left and Right also move; `chartListWidth`, kept when let go); a list longer than its column shows a scrollbar always in view (`ScrollRail`, drawn here with the browser's own hidden: Firefox on Linux and macOS use overlay scrollbars that show only while scrolling, and four hundred companies looked as if they ended at the column's foot; dragging its thumb scrolls, a press beside it pages)), kept in step by `ChartSync` in `src/lib/chartSync.ts` (the Observer: a chart joins through `Chart`'s `sync` prop; the crosshair goes to each other chart at its own figure on that session, spans follow by date rather than bar number since two companies' sessions do not line up; only the reader's own moves are passed on, so nothing echoes), drawings (2026-11-08: `PriceChart`'s `drawingsOf` gives any price chart the reader's lines and zones on that instrument and the `DrawingToolbar` -- horizontal line and ray, trend line, ray, extended line, vertical line, rectangle, a measure that is not kept, the magnet, hide, lock, delete one or all; kept at `/api/drawings`. Since the owner's asks of 2026-11-08: after a tool's first point what it would draw follows the pointer, dashed (`DrawingLayer.sketch`, painted from the crosshair with no React render), and a measure is a band on the chart in a rise's or a fall's colour with its reading on a card, left there until the next click, a tool or Escape (its words also a screen-reader status); a point may go into the empty room past the last session (or before the first), dated on in weekdays from the nearest bar and placed back by the same count (`dayAtLogical`, `logicalOfDay` in `drawingGeometry.ts`; holidays ahead are not known); and the magnet is weak, as TradingView's is: it snaps only to an open, high, low or close within 12px (`MAGNET_REACH`), so a zone's corner can sit clear of the bars. `useChartDrawings` hands `Chart` a `decorate` that never changes, reading the tool and drawings through refs, because a changed `decorate` rebuilds the chart; `DrawingLayer` is the Lightweight Charts primitive that paints them, kept thin; the geometry is `src/lib/drawingGeometry.ts`. The chart stub attaches primitives as the library does, calling `attached` with the chart and the series), `ShareButton`,
  `SessionPicker`, `EarningsPanel`, `ValuationPanel`,
  `ValuationHistoryChart`, `PopulationValuationPanel`,
  `InstrumentFigures` (with a sparkline beside every reading when given
  history). Entity icons and information marks are the one vocabulary
  in `src/lib/entities.ts`.
- **Links out to TradingView** come from `/api/external-symbols`, which
  serves what the weekly job recorded that each outside service calls our
  instruments. A page asks about everything it draws in one request. An
  instrument the service does not know gets no link at all rather than a
  guessed one: a link to the wrong instrument's chart is worse than none,
  because nothing about it looks wrong. A symbol flagged `derived` was
  worked out from the ticker and says so.
- **Card grids are three across, never four.** Every count asked for is a
  multiple of three -- six headlines on the overview, twelve to a news
  batch -- so the last row is always full. The news page asks for
  thirteen first, because the lead article is shown above the grid rather
  than in it.
- **Breadth wording** in `src/lib/breadthReadings.ts`: every phrase that
  turns a breadth figure into something readable lives here, so two screens
  cannot describe the same reading differently. Note the `warn` tone --
  a market with nearly everything above its long average is neither good
  news nor bad, and painting it green says the opposite of what it has
  historically meant.
- **The featured indices** in `src/lib/indices.ts`: which indices the
  overview draws and the breadth page pins, in a settled order, in one
  place. India VIX is among them as a card and is filtered out as a
  population -- it has no constituents to count or rank, and the platform
  reports as much, so the filter follows the platform rather than a second
  hardcoded list.
- **Gold** is the exchange-traded fund, not an MCX contract. A contract
  expires: the longest single gold contract stored is 226 sessions, and
  stitching several needs a declared roll rule that does not exist. The
  reasoning is in `indices.ts` beside the key.
- **Debouncing** in `src/hooks/useDebounced.ts`: a search box that requests
  on every keystroke races its own answers, and the reply for "rel" can
  arrive after the reply for "relian" and leave the wrong results up.
- **Theme** in `src/lib/theme.tsx`: light, dark or following the system.
  The colours are the brand's -- one palette, **Samudra**, in
  `src/index.css`, chosen by the owner on 2026-09-30 from the logo's orange
  and teal (the reasoning and the rejected Kesari and Masi palettes are in
  `docs/BRAND-PLAN.md`). The logo's teal leads (buttons, links, titles, the
  page you are on); its orange is kept for brand moments (`--brand`, the
  wordmark), so nothing a reader acts on is ever the colour of a warning.
  **The four switchable accents are gone** (neutral, blue, green, orange,
  carried over from the previous project): a brand has one palette, and
  one of them was a green that said "rise". A stored `artha-accent` is
  ignored.

  The relationship between the three surfaces is the point: the page is a
  tinted off-white, a card is pure white on top of it, and the chrome --
  sidebar, header, footer, through the `--chrome*` tokens (called
  `--layout*` before 2026-09-30, which named where they were rather than
  what they are) -- is a third shade deeper than both. `--gain`, `--loss`
  and `--caution` mean rise, fall and "worth a look" and nothing else; an
  error is `--destructive`, never `--loss`. The sidebar name is drawn in
  `--wordmark-artha` and `--wordmark-science`, the logo's two colours
  deepened to read as small text.

  **No light flash for a dark reader:** a few lines in `index.html` apply
  a stored or system dark choice before the first paint, repeating the
  storage key (`artha-theme`) and rule from `theme.tsx` -- change one, change
  both. `ThemeProvider` also writes the chrome's colour, read back from the
  stylesheet, into `<meta name="theme-color">`, so a phone's address bar
  follows a choice made on the page. `public/manifest.webmanifest` names
  the site and gives the logo at 192 and 512 px for a home screen.

  `src/lib/palette.test.ts` pins it against the stylesheet: every token
  stated in both modes, three distinct surfaces, every text pair at 4.5:1
  or better, and no brand colour equal to a market colour. Nothing else in
  the build notices when a token goes missing from one mode: it falls back
  silently to the other mode's value.

## Motion (brand redesign, 2026-09-30)

Short and purposeful, never something a reader waits on, and none at all
for a reader whose system asks for less (one `prefers-reduced-motion` rule
in `index.css` stops animations, transitions and view transitions).

- **Moving between pages** uses the browser's view transitions: sidebar
  links, `DataTable`'s row links and search results pass `viewTransition`,
  and only `main` (named `page`) fades and rises, so the frame stays put.
  A link elsewhere may opt in the same way.
- **Surfaces arrive:** `Menu` and `Dialog` panels use `animate-surface-in`
  (160ms), a dialog's backdrop and a drawn chart `animate-fade-in`.
- **Loading shimmers:** `Skeleton` passes a sheen over the muted surface
  instead of pulsing; tests find it by `[data-slot=skeleton]`.
- **Highlights slide:** `Tabs` moves one highlight to the chosen tab,
  measured by `useSlidingIndicator` and moved by a CSS transition -- no
  animation library. The chosen tab marks itself until it is measured.
- The curve is `ease-brand`; the animations are `@theme` tokens, so they
  are Tailwind utilities (`motion-safe:animate-surface-in`).

## Design conventions (redesign, 2026-09-23)

The owner prefers the previous project's interface
(`../old-service/web-ui`) for its attention to detail. These are settled;
the working plan with the reasoning is `docs/REDESIGN-PLAN.md`
(git-ignored, local only).

- **Type:** Geist Sans and Geist Mono, self-hosted through
  `@fontsource-variable` in `main.tsx`. Figures use `.tabular`.
- **A change is a `Delta`:** lucide `ArrowUpRight`/`ArrowDownRight` by
  default, a signed two-decimal percent, `text-gain`/`text-loss`
  (green-700/red-600, 500 in dark; green-600 was 3.3:1 on white), ASCII hyphen for a fall because a
  U+2212 minus breaks pasting into a spreadsheet. `badge` draws the tinted
  pill the index cards use; `arrow={false}` only where colour already says
  it (a tile, a pill beside a big arrow).
- **`--caution`** (amber) for streaks, "near 52-week" and stale data. Never
  write amber classes by hand.
- **Badge or column:** a label that classifies a row (category, type,
  exchange in search, tag, streak) is a badge; anything a reader sorts or
  compares by is a column. Index tables show the index's _name_, the
  exchange as plain text and the category as an outline badge (`N/A` when
  unknown).
- **Page furniture:** `PageHeader` has the gradient title (`text-page`,
  28px), a short orange brand rule under it and an optional `count` badge
  ("217 indices"); `SectionHeader` is `text-section` (20px) with an `h-5`
  icon; a panel's `CardTitle` is a real `h3` (`as="h2"` where a page has no
  sections) at `text-panel`. The four sizes are tokens in `index.css`;
  list pages offer `ViewModeToggle` (List · Grouped · Cards),
  remembered per page through `useViewMode(page)` in preferences.
- **A signed amount is a `Delta` too:** pass `format` (e.g. `formatSignedPrice`)
  for points or crore that read up or down the way a percentage does -- the
  instrument header's point move, FII/DII nets, index contributions. Never
  colour a figure by hand.
- **Bar strips without axes are inline SVG** (`FlowBars` for nets either
  side of nought, the delivery bars in the accent): `Chart`'s bar series is
  a volume overlay squeezed under the price and cannot draw them.
- **Earnings charts draw only what most of the population reported**
  (`src/lib/earningsCoverage.ts`, 2026-09-30): the platform groups
  statements by the exact period end, so a company whose year ends in
  January is a one-company "year" beside Marches of three thousand, and
  the totals line was a sawtooth. A period is drawn when at least half as
  many companies reported as in the best-covered one, and a growth point
  when its sample is at least half the largest of that figure's; the table
  lists every period end on request. Quarterly growth is drawn quarter on
  quarter, since the year-ago quarter is held for a handful of companies.
  The cleaner fix, grouping by financial year, belongs in the platform.
- **A chart's range and a return are the same window** (2026-09-30).
  `src/lib/priceRanges.ts` holds the ranges every price chart offers, one
  point more than the platform's return windows (22, 64, 127, 253, 1,261
  points for 21, 63, 126, 252 sessions and five such years), because a
  line of N points spans N - 1 sessions. The chart's "1Y" was 250 points,
  and a comparison's legend said -11.79% over "1Y" beside a table saying
  -13.36%. A stored older range is carried to its new value (`rangeFrom`).
  The platform's "1Y" is 252 sessions, about a week more than a calendar
  year of Indian sessions; the Returns are the platform's figures, not
  recomputed here.
- **A per-cent figure reads as a move, a distance or a size**
  (`writtenFigure` in `src/lib/figures.tsx`): the platform calls them all
  `percent`, so the distances (from a high, a low, an average, a swing
  low, the deepest fall) and the sizes (day's range, volatility, delivery,
  dividend yield) are named there; anything else is a move. Moving that
  into the platform's unit is logged as a follow-up.
- **Index contribution is approximate:** `lib/contribution.ts` weighs by
  market capitalisation, which the platform holds, not the free float an
  exchange uses, and every screen showing it says so.
- **Keyboard:** `/` or Ctrl+K searches, `?` lists shortcuts, `g` then a letter
  jumps (`KeyboardShortcuts`, `JUMPS`); none fire while typing in a field. On
  a chart, TradingView's drawing keys take a tool up (Alt+H horizontal line,
  Alt+J horizontal ray, Alt+V vertical, Alt+T trend line, Alt+Shift+R
  rectangle; again puts it down), matched by `code` so a Mac's Option works,
  named once in `src/lib/drawingTools.ts` with every tool's name. With the
  pointer over a chart a one-point tool's key draws it there at once, as
  TradingView's Alt+H does (the hook keeps the pointer's place from the
  crosshair); a two-point tool's key takes it up. Of several charts the one
  under the pointer takes the keys, the active one only when the pointer is
  over none (`POINTED`), and Delete only the active one (`takesKeys`).
- **Search rows:** name, then an outline Mono badge per exchange a company
  or index trades on (our BSE listings carry alphabetic symbols, so there
  is no numeric scrip code to show), an index's category, the kind unless
  it is a company, and the close with its `Delta` on the right.

## Test conventions learnt the hard way

- `stubPlatform` matches by longest path prefix and its `bodyFor` /
  `statusFor` also receive the method, so a refused `POST` beside a
  successful `GET` of the same address is a case a test can state. A
  prefix that is also the prefix of another endpoint (`/api/populations`
  and `…/valuation`) is answered with `bodyFor` on the suffix.
- `renderPage(ui, { at })` renders under a `MemoryRouter` at an address,
  for pages that read their state from it.
- `URLSearchParams` writes a space as `+`; decode _and_ replace before
  asserting on a requested path.
- Every canvas has a quiet `null` context in `src/test-setup.ts`; a test
  that needs one spies over `HTMLCanvasElement.prototype.getContext`.
- Preferences persist on purpose and are cleared before every test in
  the setup; a test that wants one sets `localStorage` and calls
  `forgetForTests()` before rendering.
- A form's buttons live inside the form, so Enter submits a two-field
  form; `Dialog`'s `actions` slot is for dialogs without a form.
- A component that reads a route parameter reads it itself
  (`useParams`) rather than taking it as a prop, or a test that changes
  the address changes nothing.

## What remains

The redesign in `docs/REDESIGN-PLAN.md` is largely built; its Context block
lists every commit. Remaining: market-cap buckets and a momentum score,
and fundamentals in the screener -- all waiting on a valuation
cache in the platform -- index membership changes, and participant-wise
open interest. Registration by invitation is built (`/?invite=`), and so
is a password reset by the owner's link (`/reset-password#code=`). Earlier
open items from `../UI-PLAN.md` (median-multiple history, movers as of a
day, saved screens, continuous futures, alerts) are folded into that plan.
