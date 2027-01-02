# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# threerowev — build rules
## Stack
- **Framework:** Next.js 16 App Router, React 19, TypeScript; statically generated pages plus one runtime route (`/og` images).
- **Hosting:** Vercel. `master` deploys to threerowev.com; every PR gets a preview deploy.
- **Data:** `lib/ev-data.json` (one row per trim, schema version 2); sources in `lib/ev-data.provenance.json`; loaded and enriched by `lib/data.ts`. Weekly refresh workflows live in `.github/workflows/` (see "Pre-owned pricing and provenance" below).

## Workflow (always follow)
1. Never commit to `master` (it is protected by the `protect-main` ruleset: PRs only, conversations resolved). Create a branch: `feature/<short-name>`; this repo also uses `fix/`, `docs/`, `ci/`, `chore/` and `build/` prefixes.
2. For any change bigger than a small fix, plan first:
   1. Write the plan to docs/plans/<name>.md and commit it to the feature branch.
   2. Run: codex exec "Review docs/plans/<name>.md as a senior architect.
      Follow the Plan Review Rules in AGENTS.md. List problems by severity." < /dev/null
      (The `< /dev/null` matters: without a terminal, `codex exec` otherwise waits
      forever for extra input on stdin. Same for `codex review` run from a tool.)
   3. Revise the plan based on the findings. Show the owner Codex's critique
      and your changes, then stop for the owner's go-ahead before building.
3. Before opening a PR, run the full check suite (CI runs the same on every PR; `/pr-ready` runs it, then the Codex review):
   `npm run validate && npm run lint && npm run typecheck && npm run test:refresh && npm run test:unit && npm run build && npm run test:output && npx playwright test`
4. Before opening a PR, run `codex review --base master < /dev/null`, fix the valid findings,
   and list any you disagree with (see rule 7).
5. Open a PR with `gh pr create`. Summarize what changed and why.
6. After Codex reviews the PR, read its comments (`gh pr view --comments`, and the
   review threads through the API), then fix or reply to each, and push. The
   owner resolves conversations and merges.
7. **Never silently dismiss a Codex finding.** Any finding you decline to fix goes
   to the owner with your reasoning, in the PR and in your summary.

## Data rules
- Every spec value needs a source: a record in `lib/ev-data.provenance.json`, keyed by the row's `id`, with `source_url`, `verified_on` and a quoted `evidence`. No source, no change.
- Units: miles, inches, lbs, kWh. No mixing.
- Schema version 2: unique permanent `id` per trim; `availability` (only `new` counts as sold new); `msrp` is a number or null (never text like "N/A" or "TBD"); `msrp_status` says what a price means. Details under "Data editing checklist".

## Commands

```bash
npm run dev      # Start dev server (localhost:3000)
npm run build    # Production build
npm run lint     # ESLint 9 flat config (eslint.config.mjs); Next 16 has no `next lint`
npm run typecheck          # next typegen (route types) + tsc --noEmit
npm run test:unit          # Vitest unit tests for app/domain code (tests/unit)
npm run test:output        # After a build: checks generated FAQ, structured data and metadata (tests/output)
npm run validate # Data checks (also runs before every build)
npm run refresh:preowned   # Pre-owned repricing from CarGurus; dry run unless --apply
npm run refresh:watch      # EPA range check + manufacturer price-page watch; report only
npm run test:refresh       # Unit tests for scripts/refresh (node --test)
node scripts/refresh/fetch-page.mjs <url> [--grep re]   # Page as text, allowlisted sites; used by the data agent
node scripts/refresh/probe-sources.mjs                  # Which research sites answer from this machine
node scripts/export-sheet.mjs <dir>                     # CSV per table for the backup Claude Sheet (/sync-sheet)
node scripts/validate-diff.mjs --base <sha> --head <sha> # The data contract between two revisions (CI runs it from the base revision); sensitive changes are flagged `needs-owner-review`, and the owner's merge approves them
node scripts/schema/gen-types.mjs [--check]             # Regenerate lib/ev-data.types.ts from the schema (CI checks it is current)
```

`tests/unit` holds Vitest unit tests for app and domain code; `tests/e2e` holds the Playwright smoke suite. `.github/workflows/ci.yml` runs lint, type check, both test suites, the build and Playwright (against `next start`) on every PR and push to master. Use Node 22 (`.nvmrc`).

## Architecture

This is a **Next.js 16 App Router** app (React 19, TypeScript) focused on comparing 3-row AWD electric SUVs.

### Data flow

All vehicle data lives in **`lib/ev-data.json`** and is typed + exported via **`lib/data.ts`** as a single `DATA` object:
- `DATA.details` — array of `DetailRow` (one entry per trim)
- `DATA.counts` / `DATA.count_totals` — sales counts by model year
- `DATA.glossary` — field definitions
- `VEHICLE_CLASSES` — map of vehicle name → CSS class (for color-coded badges)

`lib/utils.ts` exports `fmtMoney` and `fmtNum`, which return `{ text, className }` objects used across all table/card rendering, and `fmtDate` for display dates.

### Component structure

Each former dashboard tab is a real route (thin server page with metadata wrapping a small client component in `components/pages/`):

```
app/
├── page.tsx            → HomeClient (OverviewTab — Speed Dating + chart teaser — and VehicleSummaryPanel)
├── news-radar/         → WatchListTab (arrivals, model-year news, departures)
├── comparison/         → ComparisonClient (ComparisonV2Tab + DetailPanel)
├── side-by-side/       → SideBySideTab
├── spec-select/        → SpecSelectClient (SpecSelectTab + DetailPanel)
├── buying-guide/       → BuyingGuideClient (six steps: the shopper's top three matches against their own answers)
├── glossary/           → GlossaryTab
├── market-insights/    → DataStories (four chart stories) + DataExplorer (scatter chart); the "Market Insights" tab
├── vehicles/[slug]/    → static per-vehicle page
└── compare/[slug]/     → static pairwise comparison page
```

The buying guide's decision logic (limits, sourced rates, cost math, verdicts) is pure code in `lib/buying-guide.ts`; its steps are in `components/guide/`. The URL holds the search, the three row ids and the step; the shopper's answers and quotes stay in `localStorage` (`components/guide/store.ts`), never in the URL. Design and reasoning: `docs/plans/buying-guide.md`. Car-seat test results, with sources, are in `lib/car-seats.ts` (`docs/plans/buying-guide-car-seats.md`); widths with mirrors out, for the garage check, are in `lib/mirror-widths.ts`.

Speed Dating ranking logic lives in `lib/speed-dating.ts` (scores only the trims that fit the chosen budget); chart data and headlines for the Market Insights tab live in `lib/data-stories.ts`. Old `/watch-list`, `/explore` and `/data` URLs redirect to `/news-radar` and `/market-insights`.

**Filter state is mostly URL-driven.** Most route clients read filter values from `useSearchParams()` and apply updates via `router.replace()` (no history entry per filter click); Side-by-Side uses `router.push()`, and the Market Insights Data Explorer keeps its filters in local state. Filters survive refresh and are shareable. Old `/?tab=X` URLs 301-redirect to the routes (see `redirects()` in `next.config.mjs`).

`DetailPanel` is controlled by local `detailIdx` state (index into `DATA.details`) since it doesn't need to be shareable.

### Responsive layout pattern

`ComparisonV2Tab` uses a dual-render pattern: a desktop `<table>` (`.cmp-table-view`) and a mobile card grid (`.cmp-card-view`). On mobile, a Cards/Table toggle button controls which is visible via CSS classes (`.cmp-table-forced` / `.cmp-card-hidden`). All styles are in `app/globals.css`.

### Runtime endpoints

Pages are statically generated, but the deployment is not purely static: `app/og/route.tsx` renders Open Graph images on the edge at request time. There is no API route (the old news proxy was removed).

## Data editing checklist

When modifying `lib/ev-data.json`, always verify:
- **Schema version 2** (`schema_version` at the top; `scripts/refresh/compat.json` lists what the code accepts). Every row has a unique stable **`id`**: the key for `lib/ev-data.provenance.json`, `scripts/refresh/accepted.json` and range fixes. `name` is a display label shared by seat variants: never a key
- **`availability`** (`new`/`used_only`/`announced`/`needs_review`) says whether a configuration is sold new today; only `new` rows appear in new-car results. **`msrp`** is a number or null (no text), and **`msrp_status`** (`current`/`historical`/`announced`/`unknown`) says what it means. Changing availability is the owner's decision
- **`range_basis`**: `manufacturer_estimate` (listed in accepted.json), `unverified` (default), or `epa` (only with a reviewed EPA mapping; none yet); generated text says "EPA" only for `epa`
- `name` is **not unique**: seat variants of a trim (e.g. Model X 5/6/7-seat) share one name, so never use it alone as a key. A row's used price is its own `preowned_range` (a `$low - $high` range or `"No used market yet"`); there is no separate `preowned` array
- `count_data` matches the detail rows per vehicle/year, and `count_totals` matches the `count_data` sums (`npm run validate` checks both)
- Never store `otd_new` / `otd_preowned` in the JSON — they are computed at load in `lib/data.ts` (the validator errors if a stored OTD field appears)
- `VEHICLE_CLASSES` + `CLASS_THEMES` in `lib/vehicle-theme.ts` have entries for any new vehicle
- CSS class exists in `globals.css` for any new vehicle class (colors must match `CLASS_THEMES`)
- No hardcoded model/vehicle counts anywhere (always derive from DATA at runtime)
- `last_updated` (root-level key in `ev-data.json`) bumped to today's date on any data change — drives sitemap `lastModified`

### Pre-owned pricing and provenance

Pre-owned ranges are repriced by `scripts/refresh/preowned.mjs`, not by hand or by web research. It runs every Monday in GitHub Actions (`.github/workflows/preowned-refresh.yml`), which opens a data-only PR. Every repriced row carries a CarGurus source record (`derivation: cargurus_scaled`) that the data contract recomputes. `scripts/refresh/watch.mjs` runs alongside it (`.github/workflows/data-watch.yml`): it checks stored ranges against the EPA vehicle file (automatic range fixes are off; mismatches go to the inbox), watches manufacturer pages for price changes, and publishes what it last saw (`scripts/refresh/state/watch.json`); `vercel.json` skips the deploy for commits that only touch bookkeeping. **All three data workflows publish the same way** (`scripts/refresh/publish-pr.sh`; docs/plans/resume-publishing.md): a PR opened with the owner's `DATA_PUBLISH_TOKEN` secret (so its own checks, `build` and `data-contract`, start without approval), which merges itself (with `GITHUB_TOKEN`) when both pass and nothing is flagged `needs-owner-review`; agent PRs that change site data always wait for the owner. They run one at a time (`concurrency: data-publish`), and `scripts/refresh/tidy-prs.sh` replaces leftover bot PRs and keeps owner PRs up to date. Publication can be paused with `scripts/refresh/publish-control.json`.

Whatever the scripts cannot settle goes to one open GitHub issue labelled `data-inbox`. `.github/workflows/data-agent.yml` runs Claude Code unattended on it every Monday after the watch, and does a full pass on the 1st of the month; its instructions are `.claude/commands/refresh-ci.md`. The agent only edits data files, and its PR is the one thing a person reviews; the publisher assigns it to the repo owner and @-mentions them in a comment. GitHub's cron is best effort, so every scheduled job runs off the hour and has a backup schedule a day later that runs only if the first never succeeded (`scripts/refresh/ran-since.sh`). Items it cannot settle go in `scripts/refresh/state/deferred.json`, which keeps them out of the inbox until their date (`needs_local` ones need a session on a home connection, because the source blocks cloud runners). The watch also tracks each model's headline MSRP on Car and Driver as a tripwire (a prompt to check the manufacturer). Car and Driver is a price source only for manufacturers that block automated requests (Tesla), from its per-trim specs pages; see "Prices when the manufacturer blocks automated requests" in `.claude/commands/refresh.md`. Rows whose range is knowingly a manufacturer estimate are listed in `scripts/refresh/accepted.json`. `lib/ev-data.provenance.json` holds the CarGurus baselines the script compares against (`preowned`) and per-row, per-field sources with a last-verified date (`fields`). The site imports it only server-side, in `lib/msrp-sources.ts`, to check which stored MSRPs have a matching source record (the Market Insights "Keeps" story); never import it from a client component. See `.claude/commands/refresh.md` for the rules.

A browsable backup of every table (sources included) lives in the Claude Sheet "ThreeRowEV Data"; `/sync-sheet` refreshes it. The old Google Sheets sync is retired.

### Self-driving rank (computed at load)

`self_driving_tier` is what the car's system does today. `adas_hardware` / `adas_hardware_gen` / `adas_hardware_note` record the driver-assist hardware generation where it matters (Tesla HW3 vs HW4, Rivian Gen 1 vs Gen 2). `rankSelfDriving()` in `lib/data.ts` turns these into `self_driving_rank` (and `adas_downgraded`): older hardware with the same tier as that vehicle's current hardware ranks one tier lower. Every view (spec tables, Speed Dating, Data Explorer) ranks by `self_driving_rank`; `TIER_RANK` in `lib/data.ts` is the only tier ordering. Every detail row carries the three `adas_*` keys (null when not applicable); the validator checks them.

### OTD formula (computed at load, never stored)

`otd_new`, `otd_preowned`, `preowned_low`, and `preowned_high` are derived in `lib/data.ts` (`enrich()`) — the JSON stores only `msrp`, `destination`, and `preowned_range`:

```
otd_new      = (msrp + destination) * 1.06 + 905
otd_preowned = price * 1.06 + 905   (applied to both ends of preowned_range)
```

Assumptions (from `ev-data.json` → `assumptions` array): PA sales tax 6%, doc fee $422, title+reg $233, EV road-use fee $250. Total fees = $905. The constants live in `lib/data.ts` as `OTD_TAX_RATE` / `OTD_FIXED_FEES`.

### Protected fields

Never auto-modify these — they are intentionally set per seat configuration:
`seats`, `cargo_behind_3rd_cu_ft`, `cargo_behind_2nd_cu_ft`, `cargo_behind_1st_cu_ft`, `fold_flat`, `cargo_floor_width_in`

## Approved web sources for data research

When refreshing or auditing vehicle data, Claude is pre-approved to fetch from these sources without requiring per-site confirmation:

- **OEM sites**: rivian.com, tesla.com, kia.com, hyundaiusa.com, cadillac.com, mbusa.com, volvocars.com, lucidmotors.com, vw.com, subaru.com, toyota.com
- **Automotive reference**: edmunds.com, kbb.com, cars.com, caranddriver.com, truecar.com, carfax.com, carbuzz.com, insideevs.com, electrek.co, topspeed.com
- **Specs databases**: evkx.net, evspecifications.com, fueleconomy.gov
- **General reference**: en.wikipedia.org, usnews.com (cars section)

# Git workflow

IMPORTANT: Maintain clean git hygiene throughout the session.
Aim to create a checkpoint commit roughly every 30–60 minutes of active coding, or sooner when a meaningful milestone is completed.

# Codex Reviews

Before opening a PR, run `codex review --base master < /dev/null` (or `/codex:review` if the plugin is available), fix valid findings, and list any you disagree with. Codex also reviews every PR automatically on GitHub; its review rules are in `AGENTS.md`.