/**
 * HTTP surface for the panel.
 *
 * The browser cannot reach a bundle's internals, so the panel reads and writes
 * one same-origin JSON route. The surface is deliberately narrow: the client
 * names an action from an allowlist, never a path, and every write goes through
 * the run log or the pipeline, both of which refuse invalid states.
 *
 * The host's `/api` trust fence does not cover a custom prefix, so this handler
 * does its own same-origin check, the way the other bundles here do.
 *
 * @module @kara/dsh-command-code-models/route
 */

import { POLICIES } from './config.js';

export const PREFIX = '/command-code-models';

/** Bodies are a few fields; anything larger is a mistake or an attack. */
const MAX_BODY_BYTES = 8 * 1024;

/** Shapes a run id may take, so a log read cannot become a path traversal. */
const RUN_ID = /^[A-Za-z0-9._-]{1,120}$/;

/**
 * @param {object} deps
 * @param {object} deps.runs
 * @param {object} deps.pipeline
 * @param {() => object} deps.configOf
 * @param {() => object} deps.scheduleOf
 * @param {() => object[]} deps.catalog
 * @param {() => object} deps.health
 * @param {string} deps.version
 * @param {object} [deps.logger]
 */
export function createRouteHandler(deps) {
  return async function handler(req, res) {
    let url;
    try {
      url = new URL(req.url ?? '/', 'http://localhost');
    } catch {
      return send(res, 400, { error: { code: 'bad-request', message: 'invalid URL' } });
    }
    if (!url.pathname.startsWith(PREFIX)) {
      return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
    }
    if (!trusted(req)) {
      return send(res, 403, { error: { code: 'forbidden', message: 'untrusted origin' } });
    }
    const route = url.pathname.slice(PREFIX.length) || '/';
    if (req.method === 'GET') return get(route, url, res, deps);
    if (req.method === 'POST') return post(route, req, res, deps);
    res.setHeader('Allow', 'GET, POST');
    return send(res, 405, { error: { code: 'method-not-allowed', message: 'use GET or POST' } });
  };
}

/**
 * @param {string} route @param {URL} url @param {object} res @param {object} deps
 */
async function get(route, url, res, deps) {
  try {
    if (route === '/health') return send(res, 200, { route: true, ...deps.health() });

    if (route === '/summary') {
      if (url.searchParams.get('fields') === 'badge') {
        return send(res, 200, badge(deps));
      }
      return send(res, 200, summary(deps));
    }

    if (route === '/log') {
      const id = url.searchParams.get('run') ?? '';
      if (!RUN_ID.test(id)) return send(res, 400, { error: { code: 'bad-request', message: 'invalid run id' } });
      const tail = Number(url.searchParams.get('tail') ?? 400);
      const text = deps.readLog?.(id, Number.isFinite(tail) ? Math.min(Math.max(tail, 20), 2000) : 400);
      if (text === undefined) return send(res, 404, { error: { code: 'not-found', message: 'log not found' } });
      return send(res, 200, { run: id, text });
    }

    return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
  } catch (error) {
    deps.logger?.warn?.(`route ${route} failed: ${error?.message ?? error}`);
    return send(res, 500, { error: { code: 'internal', message: 'could not build the response' } });
  }
}

/**
 * @param {string} route @param {object} req @param {object} res @param {object} deps
 */
async function post(route, req, res, deps) {
  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    return send(res, error?.code === 'too-large' ? 413 : 400, { error: { code: 'bad-body', message: String(error?.message ?? error) } });
  }

  try {
    if (route === '/run') {
      const mode = body.mode === 'check' ? 'check' : body.mode === 'refresh' ? 'refresh' : undefined;
      if (mode === undefined) return send(res, 400, { error: { code: 'bad-request', message: 'mode must be check or refresh' } });
      // A one-shot policy lets the panel drop the models the filtered write kept,
      // without making the operator change the schedule first.
      const policy = body.policy === undefined ? undefined : String(body.policy);
      if (policy !== undefined && !POLICIES.includes(policy)) {
        return send(res, 400, { error: { code: 'bad-request', message: `policy must be ${POLICIES.join(', ')}` } });
      }
      if (deps.pipeline.isRunning()) {
        return send(res, 409, { error: { code: 'run-in-progress', message: 'a run is already in progress' } });
      }
      // The run is recorded and then continues in the background; the panel
      // follows it through /summary.
      const promise = deps.pipeline.start({ mode, trigger: 'manual', policy });
      promise.catch((error) => deps.logger?.warn?.(`manual run failed: ${error?.message ?? error}`));
      const running = deps.runs.running();
      return send(res, 202, { started: true, mode, policy: policy ?? null, runId: running?.id ?? null });
    }

    if (route === '/pending') {
      const action = body.action;
      if (action !== 'apply' && action !== 'discard') {
        return send(res, 400, { error: { code: 'bad-request', message: 'action must be apply or discard' } });
      }
      if (deps.pipeline.pending() === null) {
        return send(res, 409, { error: { code: 'nothing-pending', message: 'nothing is pending' } });
      }
      if (action === 'discard') {
        deps.pipeline.clearPending();
        return send(res, 200, { discarded: true });
      }
      if (deps.pipeline.isRunning()) {
        return send(res, 409, { error: { code: 'run-in-progress', message: 'a run is already in progress' } });
      }
      const result = await deps.pipeline.applyPending();
      return send(res, result.ok ? 200 : 500, result);
    }

    if (route === '/seen') {
      const last = deps.runs.last();
      deps.runs.markSeen(last?.id);
      return send(res, 200, { seen: last?.id ?? null });
    }

    return send(res, 404, { error: { code: 'not-found', message: 'unknown route' } });
  } catch (error) {
    deps.logger?.warn?.(`route ${route} failed: ${error?.message ?? error}`);
    return send(res, 500, { error: { code: 'internal', message: 'the action failed' } });
  }
}

/** @param {object} deps */
function badge(deps) {
  const last = deps.runs.last();
  return {
    unread: last !== undefined && deps.runs.seenId() !== last.id,
    running: deps.pipeline.isRunning(),
    pending: deps.pipeline.pending() !== null,
  };
}

/** @param {object} deps */
function summary(deps) {
  const last = deps.runs.last();
  const schedule = deps.scheduleOf();
  // What a filtered write kept from the last applied block: models the plan no
  // longer lists, still served because the operator has not accepted the drop.
  const appliedRun = deps.runs.all().reduce((found, entry) => (entry.applied === true ? entry : found), undefined);
  const catalog = deps.catalog();
  return {
    version: deps.version,
    schedule,
    lastRun: last ?? null,
    runs: deps.runs.read({ limit: 10 }).entries,
    models: catalog.models,
    prices: catalog.prices,
    held: Array.isArray(appliedRun?.kept) ? appliedRun.kept : [],
    pending: deps.pipeline.pending(),
    unread: last !== undefined && deps.runs.seenId() !== last.id,
    running: deps.pipeline.isRunning() ? { runId: deps.runs.running()?.id ?? null } : null,
    health: deps.health(),
    config: deps.configOf(),
  };
}

/**
 * Read and parse a JSON body with a hard size cap.
 *
 * @param {object} req
 * @returns {Promise<object>}
 */
function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        const error = new Error(`body above ${MAX_BODY_BYTES} bytes`);
        error.code = 'too-large';
        reject(error);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (text.length === 0) return resolve({});
      try {
        const value = JSON.parse(text);
        if (value === null || typeof value !== 'object' || Array.isArray(value)) {
          return reject(new Error('the body must be a JSON object'));
        }
        return resolve(value);
      } catch {
        return reject(new Error('the body is not valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Reject cross-site callers. A same-origin fetch from the panel carries either
 * no Origin or the host's own, and `sec-fetch-site: cross-site` is a browser
 * fact a script cannot forge.
 *
 * @param {object} req
 * @returns {boolean}
 */
export function trusted(req) {
  const site = req.headers['sec-fetch-site'];
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false;
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * @param {object} res @param {number} status @param {unknown} payload
 */
function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(body);
}
