# Changelog

Every release is an annotated tag `v<version>` with a GitHub Release whose notes
come from the matching section of this file. The profile pins
`github:owner/repo#v<version>`, so the running code is always a named release.

## 0.6.0 — 2026-12-27

- Migrated timer injection from `'timer'` to `'std:timer'` to match DSH 0.4
  where the timer plugin changed its service name (guide v0.4.0-alpha.2,
  cordis-std-timer). Updated lib/index.js inject array, test assertions and
  SERVICE_PROPERTY values accordingly.
- Requires DSH 0.4.0-rc.1 or newer, reflected in `package.json` engines.dsh.

## 0.5.0 — 2026-12-16

- The settings page moved from the row slot (`plugins.row.config`) to the
  bundle slot (`plugins.bundle.config`) keyed by `@kara/dsh-command-code-models`.
  The row `command-code-models` Configure button moves to the bundle page; the
  page reads and writes the `command-code-models` settings namespace through
  `ctx.get('configForms')` with `subscribe`, `getSnapshot` and
  `mutate(ops, revision)`. The root carries `data-plugin-settings` while
  loading, ready and unavailable.
- The sidebar page gained a top-right gear shortcut, the last control in the
  header action group, built with the native `Button`, `Tooltip` and
  `IconSettingsOutlineRegular`, with a localized `aria-label` and
  `data-plugin-settings-shortcut`. It routes through the adapted
  `openPluginSettings` helper and shows a localized unavailable message when
  plugin navigation is missing or refuses the bundle.
- The settings form is split with the native `SegmentedTabs` into `Schedule`,
  `Run` and `System` categories. Booleans use the native `Switch`, weekday and
  policy use the adapted `SearchableSelect` with a searchable `Menu`, the time
  zone is a free-text native `Input` (no datalist), and the other fields and
  actions use native `Input` and `Button` controls. Labels sit above controls,
  helper text below, and drafts survive tab switches.
- The fixed-height `<pre>` log viewer became the adapted `ResizableLog` with a
  vertically resizable textarea, localized labels and taller/shorter buttons,
  and a forwarded textarea ref that keeps the live log anchored at its newest
  line while a run is in flight.
- Removed hardcoded colors and invalid tokens from the plugin styles in favor
  of `--dsw-alias-*` tokens. Visible fixed strings (capabilities, context
  label, run modes and statuses, route error details) are localized, and the
  client registers dictionaries under the exact ids `en`, `pt`, `es` and `zh`.
  Package metadata locales `locale/en.json`, `pt.json`, `es.json` and
  `zh.json` are exported by `./locale/*.json` and included in `files`.
- Tests updated for the bundle slot, native controls, resizable log and
  localized keys, with new coverage for the gear shortcut, tab semantics,
  configForms subscription/mutation and locale key/placeholder parity.

## 0.4.2 — 2026-12-12

- `paths.profile` takes a comma-separated list and defaults to `web,headless`.
  The apply step used to hand `04-gera-settings.mjs` a single profile, so a
  scheduled refresh rewrote `web` and left `headless` serving the catalog of a
  previous generation: on 2026-12-12 the headless patch still carried
  `stealth/crouton-alpha` and `reflection/beam:free` while web already served
  `stealth/crux-alpha:free` and `recursive/flint-v1.1:free`. Headless is the
  profile the harness check drives, so a stale one proved the wrong catalog.
- The first name in the list is the profile the panel reads and compares;
  `lib/profiles.js` holds both rules in one place.
- The config form gains the field, so the list is editable from the panel
  instead of only in the profile patch.

## 0.4.1 — 2026-12-12

- A due window that fails no longer retries on every tick. The pipeline failed
  five times in two and a half minutes on 2026-12-12 because the window stays
  due until a refresh succeeds. `schedule.retryMinutes` (default 60) spaces the
  attempts and `schedule.maxRetries` (default 3) abandons the window until the
  schedule produces the next one, so a broken toolkit costs three attempts a
  week instead of thousands of runs that spend proof credit.
- The decision moved to `planTick` in `lib/schedule.js`, a pure function; the
  tick now only records the verdict and starts the run.
- The "next run" card says when the last attempt failed, how many attempts
  failed and when the next one is allowed.
- The panel stops writing a field whose stored config is absent when the draft
  still holds the schema default, so the first save after a schema upgrade
  writes only the field the operator touched.

## 0.4.0 — 2026-12-06

- The model table follows the plan page: Context, Input, Output, Cache read,
  Cache write and Capabilities, with Route and Levels kept because they change
  the choice. Vision leaves its own column and joins Capabilities as `text ·
  vision · reasoning`, read from what each model proved.
- Prices come from `data/prices.json`, which the toolkit's catalogue step writes
  from the registry it already collects. Zero is Free, an absent field is a dash,
  and the input cell marks a peak window or a deal.
- Columns sort on click, both directions, with the pending value last.
- The plugin follows the renamed toolkit: `data/` instead of `dados/`,
  `01-collect.mjs`, `06-verify-dsh.mjs`, `07-report.mjs`, `summary.json`.

## 0.3.0 — 2026-12-05

- `additions-only` now writes a *filtered* block instead of holding everything:
  the generator merges the generated catalogue with the live one, so a new model
  enters and every removal, smaller context window, lost image input or shorter
  effort ladder keeps its live value. The write still happens through the single
  patch writer.
- The panel lists what the write kept, with the reason and a button that reruns
  the refresh under the `all` policy to drop them.
- A diff with nothing additive is no longer worth a write: it is recorded as
  `nothing-to-add` and the profile is untouched.
- `POST /run` accepts a one-shot `policy`, validated against the allowlist, so the
  panel can drop kept models without changing the schedule first.

## 0.2.0 — 2026-12-05

- The log view keeps a fixed height and refuses to shrink inside the page's flex
  column. It opens anchored on the newest line, follows a running run every
  2.5 s, asks for 1200 lines instead of 400, and names the run in a header.
- A seeded run says it predates the plugin once, and the "Changed" section
  explains why there is no diff instead of claiming nothing changed.
- The page owns its scroll container (`height: 100%; overflow: auto`), because
  `main` panels sit in a track that clips overflow.
- `scripts/install.mjs --pin` writes the latest release tag into a profile's
  dependency line, so updating is one command plus `pnpm install`.

## 0.1.0 — 2026-12-05

First published state.

- Weekly refresh of the Command Code plan catalog driven through the toolkit and
  the `command-code-models` skill: drift, collect, prove what is missing,
  catalogue, dialects, generate, apply.
- Policy on what an automatic run may write: additions only, everything, never.
  A removal, a smaller context window, a lost capability, or the removal of a
  model that `agent-default-model` or the subagent allowlist names is held for
  the operator.
- Panel with the last refresh, the models that entered or left, the configured
  models, and a log per run.
- Configuration form on the Plugins page for the schedule, the policy and the
  probe switches.
