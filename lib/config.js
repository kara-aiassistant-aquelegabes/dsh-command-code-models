/**
 * Configuration schema.
 *
 * The schema is also the settings form: the Plugins page renders the fields
 * marked `.volatile()`, and a volatile write is applied in place, so changing
 * the schedule does not remount the plugin. A non-volatile edit remounts it,
 * which would drop a running refresh, so anything the operator is expected to
 * touch while the plugin is live is declared volatile.
 *
 * @module @kara/dsh-command-code-models/config
 */

import z from '@deepseek-ai/schemastery';

/** What an automatic run may do with the generated block. */
export const POLICIES = ['additions-only', 'all', 'never'];

/** Default time zone: the same one every other plugin in this deployment uses. */
export const DEFAULT_TIME_ZONE = 'America/Sao_Paulo';

export const Config = z.object({
  schedule: z
    .object({
      enabled: z
        .boolean()
        .default(true)
        .description('Run the refresh on a weekly schedule. Off keeps the panel and the manual buttons, and never spends credit.')
        .volatile(),
      weekday: z
        .number()
        .min(0)
        .max(6)
        .default(0)
        .description('Day of the week the refresh runs: 0 is Sunday, 6 is Saturday.')
        .volatile(),
      time: z
        .string()
        .default('03:00')
        .description('Local wall-clock time the refresh runs, 24-hour HH:MM.')
        .volatile(),
      timeZone: z
        .string()
        .default(DEFAULT_TIME_ZONE)
        .description('IANA zone the weekday and time are read in, for example America/Sao_Paulo.')
        .volatile(),
      catchUp: z
        .boolean()
        .default(true)
        .description('When the harness was down at the scheduled time, run once shortly after it starts instead of waiting a whole week.')
        .volatile(),
      retryMinutes: z
        .number()
        .min(0)
        .max(1440)
        .default(60)
        .description(
          'Minutes between attempts while a due window has not succeeded yet. The window stays open until a run finishes, so without this a failing pipeline would be started on every tick. Zero retries immediately.',
        )
        .volatile(),
      maxRetries: z
        .number()
        .min(1)
        .max(20)
        .default(3)
        .description(
          'Consecutive failed runs after which the window is abandoned until the schedule produces the next one. Keeps a broken toolkit from spending proof credit on every attempt.',
        )
        .volatile(),
      policy: z
        .union([z.const('additions-only'), z.const('all'), z.const('never')])
        .default('additions-only')
        .description(
          'What an automatic run may write: additions-only writes the merger of the generated and live blocks, so additions enter and every removal, reduction or lost capability keeps its live value and is listed in the panel; all writes the generated block as it stands, except the removal of a pinned model; never only stages the result.',
        )
        .volatile(),
    })
    .description('When the refresh runs and what it may apply.'),
  run: z
    .object({
      prove: z
        .boolean()
        .default(true)
        .description('Prove new or broken models against the endpoint. Off makes a refresh free but no new model can enter the catalog.')
        .volatile(),
      timeoutMinutes: z
        .number()
        .min(5)
        .max(240)
        .default(45)
        .description('Minutes a single pipeline step may run before it is killed and the run is recorded as failed.')
        .volatile(),
      verifyAfterApply: z
        .boolean()
        .default(false)
        .description('After applying, run one real harness session per route. Costs credit and time, proves the routes actually answer.')
        .volatile(),
    })
    .description('How much a run may spend and how long it may take.'),
  paths: z
    .object({
      toolkitDir: z
        .string()
        .default('/app/data/command-code')
        .description('Directory that holds scripts/01..07 and the data/ artifacts.'),
      profilesDir: z
        .string()
        .default('/root/.dsh/profiles')
        .description('Directory that holds the DSH profiles whose patches carry the provider block.'),
      profile: z
        .string()
        .default('web,headless')
        .description(
          'Profiles whose llm-pi-ai block receives the generated catalog, comma separated. The first one is the profile the panel reads and compares; every name listed here is applied on each run.',
        ),
      stateDir: z
        .string()
        .default('')
        .description('Directory for the run log, the staged block and the logs. Empty uses $DSH_HOME/command-code-models.'),
    })
    .description('Where the toolkit, the profile and the plugin state live.'),
  panel: z
    .object({
      refreshSeconds: z
        .number()
        .min(5)
        .max(600)
        .default(30)
        .description('How often the open panel re-reads the run log.')
        .volatile(),
    })
    .description('Panel behaviour.'),
});

export default Config;
