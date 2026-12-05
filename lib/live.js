/**
 * Live configuration.
 *
 * The Plugins form writes an override into the profile patch, and a volatile
 * field is applied in place, but the listener mounted at `apply` keeps the
 * object it was handed. Reading the entry's current value from the settings
 * service on demand is what makes "move the run to Sunday" take effect without
 * a restart.
 *
 * The service returns only the fields its form projects, so a section can come
 * back holding a single key. Nested objects merge, arrays and scalars replace.
 *
 * @module @kara/dsh-command-code-models/live
 */

const TTL_MS = 500;
const cache = new Map();

/** @param {unknown} value */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {unknown} base @param {unknown} live
 * @returns {unknown}
 */
function merge(base, live) {
  if (!isPlainObject(base) || !isPlainObject(live)) return live;
  const result = { ...base };
  for (const [key, value] of Object.entries(live)) {
    if (value === undefined) continue;
    result[key] = merge(base[key], value);
  }
  return result;
}

/**
 * Resolve the live references a volatile schema field parses into.
 *
 * A field marked `.volatile()` is what makes the Plugins page render it, and the
 * value it parses to is a stable reference read with `.get()`. Every consumer
 * here wants the plain value, so the unwrapping happens once.
 *
 * @param {unknown} value
 * @returns {unknown}
 */
export function plain(value) {
  if (value === null || typeof value !== 'object') return value;
  if (typeof value.get === 'function') return plain(value.get());
  if (Array.isArray(value)) return value.map(plain);
  return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, plain(child)]));
}

/**
 * Effective configuration for this plugin.
 *
 * @param {object} ctx - plugin context; `settings` is optional.
 * @param {string} ns - profile entry id.
 * @param {object} fallback - configuration handed to `apply`.
 * @returns {object}
 */
export function liveConfig(ctx, ns, fallback) {
  const now = Date.now();
  const hit = cache.get(ns);
  if (hit !== undefined && now - hit.at < TTL_MS) return hit.value;
  let value = fallback;
  try {
    const settings = typeof ctx.get === 'function' ? ctx.get('settings') : undefined;
    const described = typeof settings?.describe === 'function' ? settings.describe({ redactSecrets: true }) : undefined;
    const entry = Array.isArray(described) ? described.find((item) => item?.ns === ns) : undefined;
    if (entry?.value !== null && typeof entry?.value === 'object') value = merge(fallback, entry.value);
  } catch {
    /* settings unavailable: keep the configuration from apply */
  }
  const resolved = plain(value);
  cache.set(ns, { at: now, value: resolved });
  return resolved;
}

/** Clear the cache (tests and after a settings write). */
export function resetLiveConfig() {
  cache.clear();
}
