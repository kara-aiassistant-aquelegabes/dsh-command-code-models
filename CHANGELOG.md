# Changelog

Every release is an annotated tag `v<version>` with a GitHub Release whose notes
come from the matching section of this file. The profile pins
`github:owner/repo#v<version>`, so the running code is always a named release.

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
