/**
 * Host half of the Command Code model catalog bundle.
 *
 * Three responsibilities:
 *
 * 1. Run the refresh on a schedule the operator edits, through the scripts that
 *    already exist, and decide whether the generated block may be written.
 * 2. Keep the run log: when it ran, what entered, what was held back.
 * 3. Serve the panel and the configuration form.
 *
 * Nothing here talks to the provider: the toolkit does, with its own proofs. The
 * only cost this plugin can incur is the one a pipeline run costs.
 *
 * @module @kara/dsh-command-code-models
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Config } from './config.js';
import { liveConfig } from './live.js';
import { createPipeline } from './pipeline.js';
import { primaryProfile } from './profiles.js';
import { createRunLog, seedFromToolkit } from './runs.js';
import { createRouteHandler, PREFIX } from './route.js';
import { nextOccurrence, planTick } from './schedule.js';
import { liveProviders } from './diff.js';
import { attachPrices, loadPrices } from './prices.js';

export { Config };

/** Profile entry id; also the settings namespace and the panel id. */
export const name = 'command-code-models';

/**
 * Services without which the plugin cannot serve anything.
 *
 * `std:timer` is not optional: `ctx.interval` reads the std:timer service as a property,
 * and cordis refuses an undeclared one with `cannot get property "timer"
 * without inject`. Naming it here also keeps the row pending until the timer
 * plugin is mounted instead of failing after the route is registered.
 */
export const inject = ['webServer', 'std:timer'];

/** How often the scheduler asks whether the run is due. */
const TICK_MS = 30_000;

/** A due instant older than this is a window the harness was down for. */
const CATCHUP_GRACE_MS = 10 * 60_000;

const VERSION = (() => {
  try {
    return JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version ?? 'unknown';
  } catch {
    return 'unknown';
  }
})();

/** @returns {string} */
function dshHome() {
  const configured = process.env.DSH_HOME;
  if (typeof configured === 'string' && configured.length > 0) return configured;
  return path.join(os.homedir(), '.dsh');
}

/**
 * Whether the credential the toolkit reads is present. Never returns the value.
 *
 * @param {string} file
 * @returns {boolean}
 */
function credentialPresent(file) {
  try {
    return /COMMAND_CODE_GOAT_API_KEY:\s*\S+/.test(fs.readFileSync(file, 'utf8'));
  } catch {
    return false;
  }
}

/** @param {string} dir @returns {boolean} */
function writable(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/** @param {object} ctx @param {string} ns */
function settingsReport(ctx, ns) {
  try {
    const settings = typeof ctx.get === 'function' ? ctx.get('settings') : undefined;
    if (settings === undefined || typeof settings.describe !== 'function') return { available: false };
    const described = settings.describe({ redactSecrets: true });
    const list = Array.isArray(described) ? described : [];
    const ours = list.find((item) => item?.ns === ns);
    return {
      available: true,
      namespace: ours?.ns ?? null,
      fields: ours === undefined ? [] : Object.keys(ours.value ?? {}),
      revision: ours?.revision ?? null,
    };
  } catch (error) {
    return { available: false, error: String(error?.message ?? error) };
  }
}

/**
 * @param {object} ctx
 * @param {object} applied - configuration from the patch row.
 */
export function apply(ctx, applied) {
  const logger = ctx.logger?.('command-code-models');
  const configOf = () => {
    const value = liveConfig(ctx, name, applied ?? {});
    return value;
  };
  const start = configOf();
  const paths = start.paths ?? {};
  const toolkitDir = paths.toolkitDir;
  if (typeof toolkitDir !== 'string' || !toolkitDir.trim()) {
    throw new Error('Set paths.toolkitDir in the command-code-models profile patch to the directory containing scripts/ and data/.');
  }
  const stateDir = typeof paths.stateDir === 'string' && paths.stateDir.length > 0 ? paths.stateDir : path.join(dshHome(), 'command-code-models');
  const profilesDir = paths.profilesDir || path.join(dshHome(), 'profiles');
  const skillScriptsDir = process.env.COMMAND_CODE_SKILL_SCRIPTS || path.join(dshHome(), 'skills', 'command-code-models', 'scripts');

  const runs = createRunLog({
    file: path.join(stateDir, 'runs.ndjson'),
    seenFile: path.join(stateDir, 'seen.json'),
    logger,
  });
  runs.markInterrupted();
  if (runs.all().length === 0) {
    const seed = seedFromToolkit({
      dataDir: path.join(toolkitDir, 'data'),
      reportFile: path.join(toolkitDir, 'report.md'),
    });
    if (seed !== null) {
      runs.append(seed);
      runs.markSeen(seed.id);
      logger?.info?.(`seeded the run log from ${seed.startedAt}`);
    }
  }

  const pipeline = createPipeline({
    toolkitDir,
    skillScriptsDir,
    profilesDir,
    profile: primaryProfile(paths.profile),
    stateDir,
    runs,
    configOf,
    logger,
  });

  let lastSkipped;

  /** Effective schedule plus the derived instants the panel shows. */
  function scheduleOf() {
    const config = configOf();
    const schedule = config.schedule ?? {};
    const lastRefreshAt = runs.lastRefreshAt();
    const lastAttempt = runs.lastAttempt();
    const next = nextOccurrence(schedule, new Date());
    const fromLast = nextOccurrence(schedule, lastRefreshAt === undefined ? new Date(0) : new Date(lastRefreshAt));
    return {
      enabled: schedule.enabled === true,
      weekday: Number(schedule.weekday ?? 0),
      time: String(schedule.time ?? '03:00'),
      timeZone: String(schedule.timeZone ?? 'America/Sao_Paulo'),
      policy: String(schedule.policy ?? 'additions-only'),
      catchUp: schedule.catchUp !== false,
      retryMinutes: Number(schedule.retryMinutes ?? 60),
      maxRetries: Number(schedule.maxRetries ?? 3),
      failures: runs.consecutiveFailures(),
      lastAttemptAt: lastAttempt?.finishedAt ?? lastAttempt?.startedAt ?? null,
      lastAttemptStatus: lastAttempt?.status ?? null,
      nextRunAt: schedule.enabled === true && next !== undefined ? next.toISOString() : null,
      lastRefreshAt: lastRefreshAt ?? null,
      dueAt: fromLast === undefined ? null : fromLast.toISOString(),
      lastSkipped: lastSkipped ?? null,
    };
  }

  /**
   * The models the live profile serves, flattened for the panel, with the price
   * the toolkit last collected for each one.
   */
  function catalog() {
    const file = path.join(profilesDir, primaryProfile(paths.profile), 'cordis.patch.yml');
    const providers = liveProviders(fs.readFileSync(file, 'utf8'));
    const models = [];
    for (const [route, value] of Object.entries(providers)) {
      for (const model of Array.isArray(value?.models) ? value.models : []) {
        const input = Array.isArray(model?.input) ? model.input : [];
        const efforts = model?.reasoningEfforts;
        models.push({
          id: String(model?.id ?? ''),
          route,
          name: String(model?.name ?? model?.id ?? ''),
          contextWindow: Number(model?.contextWindow ?? 0),
          maxTokens: Number(model?.maxTokens ?? 0),
          vision: input.includes('image'),
          ladder: efforts === false ? false : Object.keys(efforts ?? {}),
        });
      }
    }
    models.sort((a, b) => `${a.route}|${a.id}`.localeCompare(`${b.route}|${b.id}`));
    const attached = attachPrices(models, loadPrices(toolkitDir));
    return {
      models: attached.models,
      prices: { missing: attached.missing, currency: attached.currency, unit: attached.unit },
    };
  }

  function health() {
    const config = configOf();
    const required = ['01-collect.mjs', '02-provas.mjs', '03-catalogo.mjs', '04-gera-settings.mjs', '05-dialeto.mjs', '06-verify-dsh.mjs', '07-report.mjs'];
    const missingToolkit = required.filter((script) => !fs.existsSync(path.join(toolkitDir, 'scripts', script)));
    const skillScripts = ['drift.mjs', 'refresh.mjs'].filter((script) => !fs.existsSync(path.join(skillScriptsDir, script)));
    const patch = path.join(profilesDir, primaryProfile(config.paths?.profile), 'cordis.patch.yml');
    let modelsReadable = false;
    let modelCount = 0;
    let pricedCount = 0;
    try {
      const view = catalog();
      modelCount = view.models.length;
      pricedCount = modelCount - view.prices.missing.length;
      modelsReadable = modelCount > 0;
    } catch {
      modelsReadable = false;
    }
    return {
      version: VERSION,
      clientPresent: clientPresent(ctx),
      settings: settingsReport(ctx, name),
      stateDir: { path: stateDir, writable: writable(stateDir) },
      toolkit: { path: toolkitDir, missing: missingToolkit },
      skillScripts: { path: skillScriptsDir, missing: skillScripts },
      profile: { path: patch, readable: modelsReadable, models: modelCount },
      prices: { priced: pricedCount, total: modelCount },
      credential: { configured: credentialPresent(path.join(dshHome(), '.credentials.yaml')) },
      running: pipeline.isRunning(),
    };
  }

  const handler = createRouteHandler({
    runs,
    pipeline,
    configOf,
    scheduleOf,
    catalog,
    health,
    readLog: (id, tail) => pipeline.readLog(id, tail),
    version: VERSION,
    logger,
  });
  const disposeRoute = ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler });

  /**
   * One scheduler tick: run when the schedule has come due and nothing else is
   * running. A window the harness was asleep for is caught up once, unless the
   * operator turned catch-up off. A window that failed stays due until it
   * succeeds, so the retry policy lives in `planTick`: this function only
   * records the verdict and starts the run.
   */
  function tick() {
    try {
      if (pipeline.isRunning()) return;
      const config = configOf();
      const schedule = config.schedule ?? {};
      const plan = planTick({
        schedule,
        lastOkAt: runs.lastRefreshAt(),
        lastAttempt: runs.lastAttempt(),
        failures: runs.consecutiveFailures(),
        grace: CATCHUP_GRACE_MS,
        now: new Date(),
      });
      if (!plan.run) {
        if (plan.reason === 'backoff' || plan.reason === 'gave-up' || plan.reason === 'catch-up-off') {
          lastSkipped = {
            at: new Date().toISOString(),
            reason: plan.reason,
            dueAt: plan.dueAt?.toISOString() ?? null,
            retryAt: plan.retryAt?.toISOString() ?? null,
          };
          logger?.info?.(`not starting a refresh: ${plan.reason}`);
        }
        return;
      }
      logger?.info?.(`starting a ${plan.trigger} refresh`);
      pipeline
        .start({ mode: 'refresh', trigger: plan.trigger })
        .catch((error) => logger?.warn?.(`scheduled refresh failed: ${error?.message ?? error}`));
    } catch (error) {
      logger?.warn?.(`scheduler tick failed: ${error?.message ?? error}`);
    }
  }

  const disposeTimer = typeof ctx.interval === 'function' ? ctx.interval(tick, TICK_MS) : undefined;
  const fallbackTimer = disposeTimer === undefined ? setInterval(tick, TICK_MS) : undefined;
  fallbackTimer?.unref?.();
  const warm = setTimeout(tick, 5_000);
  warm.unref?.();

  ctx.effect?.(() => () => {
    try {
      if (typeof disposeTimer === 'function') disposeTimer();
      else disposeTimer?.dispose?.();
      if (fallbackTimer !== undefined) clearInterval(fallbackTimer);
      clearTimeout(warm);
      pipeline.cancel();
      disposeRoute?.();
    } catch (error) {
      logger?.warn?.(`teardown failed: ${error?.message ?? error}`);
    }
  }, 'command-code-models: teardown');

  const mounted = scheduleOf();
  logger?.info?.(
    `mounted v${VERSION} state=${stateDir} toolkit=${toolkitDir} schedule=${mounted.time} ${mounted.timeZone} weekday=${mounted.weekday} enabled=${mounted.enabled}`,
  );
}

/** @param {object} ctx @returns {boolean} */
function clientPresent(ctx) {
  try {
    const clientModules = typeof ctx.get === 'function' ? ctx.get('clientModules') : undefined;
    return typeof clientModules?.clientPath === 'function' && clientModules.clientPath('@kara/dsh-command-code-models') !== undefined;
  } catch {
    return false;
  }
}
