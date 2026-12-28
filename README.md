# Command Code models for DSH

Puts the Command Code model catalogue on a schedule inside DeepSeek Harness: a
sidebar panel with when the catalogue was last refreshed and what entered it, and
a configuration form that edits when the refresh runs.

It does not replace the routine, it drives it. The collection, the per-model
proofs and the generator stay in the directory set by `paths.toolkitDir`, and the drift check
and the wrapper stay in the `command-code-models` skill. This bundle sequences
those scripts, decides whether the generated block may be written, and records
what each run did.

## What it answers

| Question | Where |
|---|---|
| When did the catalogue last change, and what entered? | sidebar panel, "Last refresh" and "Changes" |
| What does the provider serve today, and what does it cost? | the panel's model table: Context, Input, Output, Cache read, Cache write and Capabilities, from the live profile patch and `data/prices.json` |
| When does it run next? | the panel header, and the bundle settings page under Settings → Plugins |
| Why was nothing applied? | the held-block banner names the model, the reduction and the rule that uses it |

The price columns follow the plan page, in USD per million tokens. Zero means the
model is Free, an absent or invalid field is a dash, and the input cell carries a
`*` when a peak window or a deal changes the bill. Clicking a header sorts by that
column, in both directions, with the pending value last.

## The run

1. `drift.mjs --json`. Free: two GET requests, no credit. Exit 0 means the plan
   and the configured routes agree, and the run stops here.
2. `refresh.mjs` without `--apply`: collect, prove only the models without a
   proof, catalogue, dialects, generate the block, regenerate the report.
3. Compare the generated block with the live `llm-pi-ai` block: added, removed,
   changed, and which removals are pinned.
4. Apply only when the policy allows it, through `04-gera-settings.mjs --apply`,
   which validates against the adapter schema, backs the patch up and proves the
   result with `--dump-config`.

In steady state a run costs nothing and takes seconds. A run that finds a new
model spends credit on that model's proofs, cents.

## The policy

`additions-only` (default) writes the *merger* of the generated and live blocks.
A new model enters. A removal, a smaller context window, a lost image input or a
shorter effort ladder keeps its live value and is listed in the panel, with a
button that reruns the refresh under `all` to accept the change. The merge is
done by the generator (`04-gera-settings.mjs --merge`), so the patch still has one
writer.

A removal of a model that `agent-default-model` or the subagent allowlist names is
kept by the merge anyway, and `all` refuses to write it, because applying leaves a
rule pointing at a model the route no longer serves.

| Diff | `additions-only` | `all` | `never` |
|---|---|---|---|
| only additions, or additive changes | applies | applies | staged |
| removal or reduction, with something to add | applies, keeping the live values | applies | staged |
| removal or reduction, nothing to add | nothing-to-add, no write | applies | staged |
| removal of a pinned model | applies, pinning kept | staged | staged |

## Configuration

The form exposes the volatile settings, so a volatile change applies without
remounting the plugin; a non-volatile edit such as the profile list may remount
it. The form now lives on the bundle settings page for `@kara/dsh-command-code-models`
under Settings → Plugins, and writes the profile patch override. The former row
`command-code-models` Configure button moved to the bundle page, and the sidebar
page carries a gear shortcut in the top-right header that opens the same page.
The settings are split into three tabs (`Schedule`, `Run` and `System`); boolean
fields use native switches, weekday and policy use searchable selects, and the
time zone is a free-text IANA name. The interface copy ships in English,
Portuguese, Spanish and Chinese.

| Field | Meaning |
|---|---|
| `schedule.enabled` | run on the schedule at all |
| `schedule.weekday`, `schedule.time`, `schedule.timeZone` | local wall clock of the weekly run |
| `schedule.catchUp` | run once after a window the harness was down for |
| `schedule.retryMinutes` | spacing between attempts while a due window has not succeeded |
| `schedule.maxRetries` | consecutive failures after which the window waits for the next one |
| `schedule.policy` | what an automatic run may apply |
| `run.prove` | prove new models against the endpoint (off makes a refresh free and useless for new models) |
| `run.timeoutMinutes` | per-step timeout |
| `run.verifyAfterApply` | one real harness session per route after applying |
| `paths.*` | toolkit, profiles, the profile list that receives the catalog, state directory |
| `panel.refreshSeconds` | how often the open panel re-reads |

## State

Everything the panel shows comes from `$DSH_HOME/command-code-models/`:

- `runs.ndjson`, one line per run: trigger, mode, steps with exit codes, drift
  summary, diff, decision, applied, error. Capped and trimmed.
- `pending.json`, the staged block's diff and the reason it was held.
- `logs/<run>.log`, the raw output of every script in the run.
- `seen.json`, the unread marker of the sidebar dot.

A run that started and never finished is recorded as `interrupted` on the next
mount, never resumed.

## Install

From a checkout of this repository, in the profile directory:

```sh
cd /root/.dsh/profiles/web
node /usr/local/lib/node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add link:$PWD/../path/to/dsh-command-code-models
node scripts/install.mjs --dry-run   # what it would change
node scripts/install.mjs             # declare the bundle, set the override, verify
```

Or straight from GitHub, without an npm release, pinned to a commit so a push to
the default branch cannot swap the code under a running host:

```sh
cd /root/.dsh/profiles/web
node /usr/local/lib/node_modules/@deepseek-ai/dsh/lib/bin.js plugin --profile web add \
  'github:kara-aiassistant-aquelegabes/dsh-command-code-models#<commit-sha>'
pnpm install
```

`dsh plugin ... add` only edits the manifest; `pnpm install` is what fetches the
tarball into `node_modules`, and the lockfile records the resolved codeload URL.
Bumping the pin is the same flow: commit, push, new SHA in the dependency,
`pnpm install`, restart. This is the arrangement the container runs today, with
the SHA of the commit that published this file.

`scripts/install.mjs` appends the bundle to `dsh.profile.bundles`, sets
`schedule.enabled: false` in the profile patch so the first boot does not start a
refresh on its own, and verifies the row in `--dump-config`.

Before starting or restarting `dsh web`, set `paths.toolkitDir` in the
`command-code-models` row of the profile's `cordis.patch.yml`. Merge this
setting into the existing config, preserving your schedule and other paths:

```yaml
- id: command-code-models
  config:
    paths:
      toolkitDir: /path/to/your/toolkit
```

Use the directory containing `scripts/` and `data/`. The plugin will not
mount without it. If you relied on the old default, set this path before
upgrading. Restarting `dsh web` ends the sessions running in the host.

The bundle needs the web profile: it depends on `webServer`, which the headless
profile does not mount. It requires DSH 0.4.0-rc.1 or newer (std:timer replaced
timer). Turn the schedule on from the form once a manual check has proved the
pipeline.

Peer resolution uses the local `node_modules/@deepseek-ai/schemastery` symlink to
the host's copy, the same arrangement the other local bundles use; the directory
is git-ignored and survives a container recreate.

The YAML parser is resolved the same way, without an absolute path: `lib/diff.js`
asks the plugin tree first, then the tree of the schemastery peer, which inside
the host holds `yaml` as well. The test workflow installs both packages, so the
suite runs where no host installation exists.

## Releases

Every release is an annotated tag `v<version>` plus a GitHub Release whose notes
come from `CHANGELOG.md`. The profile pins `github:owner/repo#v<version>`, so the
host runs a named release and a push to `main` cannot swap the code underneath a
scheduled refresh.

```sh
git tag -a v0.2.0 -m "v0.2.0"
git push origin v0.2.0
node scripts/install.mjs --pin            # writes the newest tag into the profile
pnpm -C ~/.dsh/profiles/web install       # fetches that tag
```

`--pin` refuses a checkout with no tag. It takes `--tag=vX.Y.Z` when the newest
tag is not the one to run, `--dry-run` to show the change, and `--profile=` for a
profile other than `web`.

## Tests

```sh
node --test test/*.test.mjs
```

The deployment-only mount test requires `COMMAND_CODE_TEST_TOOLKIT_DIR`
and the deployment profiles. It is skipped when either is absent.

The suite covers schedule arithmetic across a DST transition, the retry policy of a
failed window, the policy matrix, the profile list parsing, the apply step's
profile handoff, the run log with its caps and interrupted detection, the
pipeline against stub scripts (order, exit propagation, timeout, concurrency),
the HTTP surface (origin check, body cap, allowlist, 409), the installer's pin
and bundle helpers, the price fields, and the three client slots rendered
against a real payload: the sidebar and main panel, the gear shortcut, the
resizable log viewer, the bundle settings page with its tabs and configForms
subscription, and the four-locale dictionary parity.


## Limits

- The panel reads one profile: the first name in `paths.profile`. Every profile
  listed there receives the catalog on each run, so `web,headless` is the default
  and a deployment that serves another profile edits that same field.
- The proofs step can take minutes; the run is a child process with a per-step
  timeout, and the panel follows it instead of blocking.
- A patch applied while a turn is in flight is picked up between turns by the
  live patch reload; the default schedule is 03:00 for that reason.
- Nothing here is published to npm; the repository is local.

