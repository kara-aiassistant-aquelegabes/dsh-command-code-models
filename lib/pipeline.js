/**
 * Pipeline orchestration.
 *
 * The plugin does not collect or prove anything itself: the scripts in the
 * toolkit and in the `command-code-models` skill remain the single source of
 * truth, and this module sequences them, decides whether the generated block may
 * be written, and records what happened.
 *
 * The order is the documented one. The plugin runs `refresh.mjs` for it and only
 * takes over at the apply point, which is where the policy applies.
 *
 * @module @kara/dsh-command-code-models/pipeline
 */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { diffCatalog, decide, generatedProviders, liveProviders, pinnedReferences } from './diff.js';
import { profileList } from './profiles.js';

const MAX_CAPTURE = 400_000;
const KILL_GRACE_MS = 5_000;

/**
 * Last JSON object printed by a step.
 *
 * @param {string} text
 * @returns {object | undefined}
 */
export function lastJson(text) {
  const trimmed = String(text ?? '').trim();
  if (trimmed.length === 0) return undefined;
  try {
    return JSON.parse(trimmed);
  } catch {
    /* the step prints progress before the payload */
  }
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end <= start) return undefined;
  try {
    return JSON.parse(trimmed.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

/**
 * @param {object} options
 * @param {string} options.toolkitDir
 * @param {string} options.skillScriptsDir
 * @param {string} options.profilesDir
 * @param {string} options.profile
 * @param {string} options.stateDir
 * @param {object} options.runs - run log
 * @param {() => object} options.configOf
 * @param {object} [options.logger]
 */
export function createPipeline({ toolkitDir, skillScriptsDir, profilesDir, profile, stateDir, runs, configOf, logger }) {
  const logsDir = path.join(stateDir, 'logs');
  const pendingFile = path.join(stateDir, 'pending.json');
  let current;
  let cancelled = false;

  const toolkitScript = (name) => path.join(toolkitDir, 'scripts', name);
  const skillScript = (name) => path.join(skillScriptsDir, name);
  const profilePatch = () => path.join(profilesDir, profile, 'cordis.patch.yml');

  /**
   * Run one child and stream it into the run's log file.
   *
   * @param {object} input
   * @returns {Promise<{exit: number | null, seconds: number, timedOut: boolean, output: string}>}
   */
  function runStep({ file, args = [], env = {}, timeoutMs, write }) {
    return new Promise((resolve) => {
      const started = Date.now();
      let child;
      try {
        child = spawn(process.execPath, [file, ...args], {
          cwd: toolkitDir,
          env: { ...process.env, ...env },
          stdio: ['ignore', 'pipe', 'pipe'],
        });
      } catch (error) {
        resolve({ exit: null, seconds: 0, timedOut: false, output: String(error?.message ?? error) });
        return;
      }
      current = child;
      let output = '';
      let timedOut = false;
      const collect = (chunk) => {
        const text = String(chunk);
        write(text);
        output += text;
        if (output.length > MAX_CAPTURE) output = output.slice(-MAX_CAPTURE);
      };
      child.stdout?.on('data', collect);
      child.stderr?.on('data', collect);
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGTERM');
        setTimeout(() => child.kill('SIGKILL'), KILL_GRACE_MS).unref?.();
      }, timeoutMs);
      timer.unref?.();
      child.on('error', (error) => {
        clearTimeout(timer);
        current = undefined;
        resolve({ exit: null, seconds: (Date.now() - started) / 1000, timedOut, output: `${output}\n${error.message}` });
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        current = undefined;
        resolve({ exit: code, seconds: (Date.now() - started) / 1000, timedOut, output });
      });
    });
  }

  /** @param {object} entry */
  function writePending(entry) {
    fs.mkdirSync(stateDir, { recursive: true });
    fs.writeFileSync(
      pendingFile,
      JSON.stringify({ runId: entry.id, at: entry.finishedAt ?? entry.startedAt, reason: entry.decision?.reason ?? null, diff: entry.diff }, null, 1),
    );
  }

  function clearPending() {
    try {
      fs.unlinkSync(pendingFile);
    } catch {
      /* already gone */
    }
  }

  function readPending() {
    try {
      return JSON.parse(fs.readFileSync(pendingFile, 'utf8'));
    } catch {
      return null;
    }
  }

  /** Diff of the generated block against the live profile. */
  function compareBlock() {
    const blockText = fs.readFileSync(path.join(toolkitDir, 'data', 'bloco.yaml'), 'utf8');
    const generated = generatedProviders(blockText);
    const patchText = fs.readFileSync(profilePatch(), 'utf8');
    return {
      diff: diffCatalog({ generated, live: liveProviders(patchText), pinned: pinnedReferences(patchText) }),
      expected: Object.fromEntries(
        Object.entries(generated).map(([route, value]) => [route, Array.isArray(value?.models) ? value.models.length : 0]),
      ),
    };
  }

  /** Model counts per route of the live patch. */
  function liveCounts() {
    const providers = liveProviders(fs.readFileSync(profilePatch(), 'utf8'));
    return Object.fromEntries(
      Object.entries(providers).map(([route, value]) => [route, Array.isArray(value?.models) ? value.models.length : 0]),
    );
  }

  /** The last merge artifact, when the generator wrote one. */
  function readMergeArtifact() {
    try {
      return JSON.parse(fs.readFileSync(path.join(toolkitDir, 'data', 'bloco-aplicado.json'), 'utf8'));
    } catch {
      return undefined;
    }
  }

  /** Per-route counts of the merge artifact, when it carries them. */
  function expectedByRoute(artifact) {
    const routes = artifact?.routes;
    if (routes === null || typeof routes !== 'object') return {};
    return Object.fromEntries(Object.entries(routes).map(([route, count]) => [route, Number(count)]));
  }

  /**
   * Apply the generated block to the profile patch.
   *
   * `04-gera-settings.mjs --apply` regenerates from the same artifacts, validates
   * against the adapter schema, backs the patch up and proves the result with
   * `--dump-config`. With `merge`, it first keeps every model the plan dropped and
   * every capability that would shrink. It is the only writer of the patch, which
   * is why the filtered apply lives here and not in a second implementation.
   */
  function applyBlock({ write, timeoutMs, merge = false }) {
    const config = configOf();
    return runStep({
      file: toolkitScript('04-gera-settings.mjs'),
      args: merge ? ['--apply', '--merge'] : ['--apply'],
      env: { CC_PROFILES: profileList(config.paths?.profile ?? profile).join(',') },
      timeoutMs,
      write,
    });
  }

  /**
   * Open a run: log entry, log file, step runner and a closer.
   *
   * @param {{mode: string, trigger: string}} input
   */
  function beginRun({ mode, trigger }) {
    const startedAt = new Date().toISOString();
    const id = `run-${startedAt.replace(/[-:.]/g, '')}-${process.pid.toString(36)}`;
    const entry = {
      id,
      startedAt,
      trigger,
      mode,
      status: 'running',
      pid: process.pid,
      steps: [],
      drift: null,
      diff: null,
      decision: null,
      applied: null,
      staged: false,
      verify: null,
      error: null,
    };
    runs.append(entry);
    fs.mkdirSync(logsDir, { recursive: true });
    const stream = fs.createWriteStream(path.join(logsDir, `${id}.log`), { flags: 'a' });
    // A killed child can deliver a last chunk after the run wrote its summary;
    // the log must not throw from a write to a closed stream.
    const write = (text) => {
      if (stream.writable) stream.write(text);
    };
    write(`# ${mode} run started ${startedAt} (${trigger})\n`);
    cancelled = false;
    const timeoutMs = Number(configOf().run?.timeoutMinutes ?? 45) * 60_000;

    const step = async (name, file, args, options = {}) => {
      if (cancelled) return { exit: null, seconds: 0, timedOut: false, output: 'cancelled' };
      write(`\n=== ${name}\n$ node ${path.basename(file)} ${args.join(' ')}\n`);
      const result = await runStep({ file, args, timeoutMs, write, env: options.env });
      entry.steps.push({ name, exit: result.exit, seconds: Math.round(result.seconds), timedOut: result.timedOut });
      write(`--- ${name}: exit ${result.exit ?? 'signal'}${result.timedOut ? ' (timeout)' : ''}\n`);
      runs.update(id, { steps: entry.steps });
      return result;
    };

    const finish = (patch) => {
      const finished = { ...entry, ...patch, finishedAt: new Date().toISOString() };
      runs.update(id, finished);
      stream.end();
      return finished;
    };

    return { id, entry, write, step, finish, timeoutMs };
  }

  /**
   * Start a run. The returned promise resolves when the run finishes.
   *
   * @param {object} input
   * @param {'check' | 'refresh'} input.mode
   * @param {'schedule' | 'manual' | 'catchup'} [input.trigger]
   * @param {string} [input.policy] - one-shot policy, for the panel's actions
   * @returns {Promise<object>} the finished run entry
   */
  async function start({ mode, trigger = 'manual', policy }) {
    if (current !== undefined) {
      const error = new Error('a run is already in progress');
      error.code = 'run-in-progress';
      throw error;
    }
    const config = configOf();
    const { id, entry, write, step, finish } = beginRun({ mode, trigger });

    try {
      const drift = await step('drift', skillScript('drift.mjs'), ['--json', `--toolkit=${toolkitDir}`]);
      const report = lastJson(drift.output);
      entry.drift = report ?? null;
      runs.update(id, { drift: entry.drift });

      if (drift.exit === 2 || (report?.error !== undefined && report?.needsAction === undefined)) {
        entry.error = report?.error ?? `drift exited ${drift.exit ?? 'signal'}`;
        return finish({ status: 'failed' });
      }

      if (mode === 'check') return finish({ status: 'ok', decision: null });

      if (report?.needsAction === 0) {
        write('\nnothing to do: the plan and the configured routes agree\n');
        return finish({ status: 'ok', decision: { apply: false, reason: 'in-sync' } });
      }

      const refreshArgs = [`--toolkit=${toolkitDir}`];
      if (config.run?.prove === false) refreshArgs.push('--skip-proofs');
      const refresh = await step('refresh', skillScript('refresh.mjs'), refreshArgs);
      if (refresh.exit !== 0) {
        entry.error = `refresh exited ${refresh.exit ?? 'signal'}${refresh.timedOut ? ' (timeout)' : ''}`;
        return finish({ status: 'failed' });
      }

      let compared;
      try {
        compared = compareBlock();
      } catch (error) {
        entry.error = `could not compare the generated block with the profile: ${error.message}`;
        return finish({ status: 'failed' });
      }
      const { diff } = compared;
      const decision = decide({ diff, policy: policy ?? config.schedule?.policy ?? 'additions-only' });
      entry.diff = diff;
      entry.decision = decision;
      runs.update(id, { diff, decision });

      if (!decision.apply) {
        entry.staged = true;
        write(`\nheld: ${decision.reason}; the generated block stays staged in data/bloco.yaml\n`);
        const finished = finish({ status: 'ok' });
        writePending(finished);
        return finished;
      }

      const before = liveCounts();
      const applied = await applyBlock({
        write,
        timeoutMs: Number(config.run?.timeoutMinutes ?? 45) * 60_000,
        merge: decision.merge === true,
      });
      if (applied.exit !== 0) {
        entry.error = `apply exited ${applied.exit ?? 'signal'}`;
        return finish({ status: 'failed', applied: false });
      }
      const after = liveCounts();
      // A filtered write keeps models the plan dropped, so the expectation comes
      // from the merge artifact, not from the generated block alone.
      const mergedCounts = readMergeArtifact();
      const expected = mergedCounts === undefined ? compared.expected : expectedByRoute(mergedCounts);
      const mismatched = Object.entries(expected).filter(([route, count]) => after[route] !== count);
      entry.applied = true;
      entry.filtered = decision.merge === true;
      entry.kept = mergedCounts?.kept ?? [];
      entry.reduced = mergedCounts?.reduced ?? [];
      entry.routes = { expected, before, after };
      if (mismatched.length > 0) {
        write(`warning: routes after apply differ from what was written: ${JSON.stringify(mismatched)}\n`);
        entry.error = `applied, but routes differ from what was written: ${mismatched
          .map(([route, count]) => `${route}=${after[route] ?? 0} (expected ${count})`)
          .join(', ')}`;
      }

      if (config.run?.verifyAfterApply === true) {
        const verify = await step('verify', toolkitScript('06-verify-dsh.mjs'), []);
        entry.verify = { exit: verify.exit, seconds: Math.round(verify.seconds) };
      }
      clearPending();
      return finish({ status: 'ok' });
    } catch (error) {
      entry.error = String(error?.message ?? error);
      logger?.warn?.(`run ${id} failed: ${entry.error}`);
      return finish({ status: 'failed' });
    }
  }

  /**
   * Write the staged block to the profile, on request from the panel.
   *
   * The staged block is the one the last run generated, so this does not
   * collect or prove anything: it re-runs the generator over the same artifacts,
   * which validates and backs up.
   *
   * @returns {Promise<{ok: boolean, reason?: string, entry?: object}>}
   */
  async function applyPending() {
    if (current !== undefined) return { ok: false, reason: 'run-in-progress' };
    const pending = readPending();
    if (pending === null) return { ok: false, reason: 'nothing-pending' };
    const { write, step, finish } = beginRun({ mode: 'apply', trigger: 'manual' });
    try {
      const applied = await step('apply', toolkitScript('04-gera-settings.mjs'), ['--apply'], {
        env: { CC_PROFILES: profileList(configOf().paths?.profile ?? profile).join(',') },
      });
      if (applied.exit !== 0) return { ok: false, reason: `apply exited ${applied.exit ?? 'signal'}`, entry: finish({ status: 'failed', applied: false, error: `apply exited ${applied.exit ?? 'signal'}` }) };
      let compared;
      try {
        compared = compareBlock();
      } catch {
        compared = { expected: {} };
      }
      const after = liveCounts();
      clearPending();
      write('\nstaged block applied on request\n');
      const entry = finish({ status: 'ok', applied: true, decision: { apply: true, reason: 'confirmed-by-operator' }, routes: { after, expected: compared.expected } });
      return { ok: true, entry };
    } catch (error) {
      return { ok: false, reason: String(error?.message ?? error), entry: finish({ status: 'failed', error: String(error?.message ?? error) }) };
    }
  }

  /** Kill the running child, if any. */
  function cancel() {
    cancelled = true;
    current?.kill('SIGTERM');
  }

  return {
    start,
    applyPending,
    cancel,
    pending: readPending,
    clearPending,
    isRunning: () => current !== undefined,
    currentRun: () => runs.running(),
    readLog(id, tail) {
      const file = path.join(logsDir, `${id}.log`);
      let text;
      try {
        text = fs.readFileSync(file, 'utf8');
      } catch {
        return undefined;
      }
      const lines = text.split('\n');
      return lines.length > tail ? lines.slice(-tail).join('\n') : text;
    },
    files: { logsDir, pendingFile, profilePatch },
  };
}
