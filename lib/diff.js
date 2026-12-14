/**
 * Catalog diff and the apply policy.
 *
 * The generated block and the live profile patch describe the same two provider
 * routes, and the only safe way to tell what a refresh would do is to compare
 * them field by field: an addition the operator wanted, a removal the provider
 * forced, and a smaller context window all look like "a new block" from outside.
 *
 * Reading the live patch is text surgery on purpose. The profile patch carries
 * `!!js` tags, and a parse-and-stringify round trip turns those into strings;
 * slicing the `llm-pi-ai` region first keeps the parse away from them. This is
 * the same argument `04-gera-settings.mjs` makes when it writes.
 *
 * @module @kara/dsh-command-code-models/diff
 */

import { createRequire } from 'node:module';

/**
 * Resolve the YAML parser.
 *
 * It is a dependency of the host, not of this plugin, so the plugin tree does
 * not carry it. Ask the plugin tree first, which lets a full install or a test
 * fixture pin its own copy, then the tree of the schemastery peer: inside the
 * host install that tree holds both `@deepseek-ai/schemastery` and `yaml`. No
 * absolute path, so the deployment and CI run the same code.
 */
function loadYaml() {
  const own = createRequire(import.meta.url);
  try {
    return own('yaml');
  } catch (error) {
    if (error?.code !== 'MODULE_NOT_FOUND') throw error;
  }
  let peer;
  try {
    peer = own.resolve('@deepseek-ai/schemastery');
  } catch (error) {
    throw new Error('yaml is missing and the schemastery peer cannot be resolved', { cause: error });
  }
  return createRequire(peer)('yaml');
}

const YAML = loadYaml();

const PROVIDER_ENTRY = 'llm-pi-ai';
const DEFAULT_MODEL_ENTRY = 'agent-default-model';
const SUBAGENT_ENTRY = 'subagent-model-selection-settings';

/**
 * Slice one top-level `- id: <id>` entry out of a patch file, as text.
 *
 * @param {string} text
 * @param {string} id
 * @returns {string | undefined}
 */
export function sliceEntry(text, id) {
  const lines = String(text ?? '').split('\n');
  const pattern = new RegExp(`^- id: ${id}\\s*$`);
  const start = lines.findIndex((line) => pattern.test(line));
  if (start === -1) return undefined;
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index += 1) {
    if (/^- /.test(lines[index])) {
      end = index;
      break;
    }
  }
  return lines.slice(start, end).join('\n');
}

/**
 * Parse one entry's config out of a patch file.
 *
 * @param {string} text
 * @param {string} id
 * @returns {object | undefined}
 */
export function entryConfig(text, id) {
  const slice = sliceEntry(text, id);
  if (slice === undefined) return undefined;
  const parsed = YAML.parse(slice);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  if (first === null || typeof first !== 'object') return undefined;
  return first.config ?? {};
}

/**
 * Provider profiles of the live patch, keyed by route.
 *
 * @param {string} text
 * @returns {Record<string, object>}
 */
export function liveProviders(text) {
  const config = entryConfig(text, PROVIDER_ENTRY);
  const providers = config?.providers;
  return providers !== null && typeof providers === 'object' ? providers : {};
}

/**
 * Provider profiles of the generated block.
 *
 * @param {string} text
 * @returns {Record<string, object>}
 */
export function generatedProviders(text) {
  const parsed = YAML.parse(String(text ?? ''));
  const providers = parsed?.[PROVIDER_ENTRY]?.providers;
  return providers !== null && typeof providers === 'object' ? providers : {};
}

/**
 * Models something outside the catalog points at.
 *
 * The default model and the subagent allowlist name model ids directly. Dropping
 * one of them from the route leaves a rule pointing at nothing.
 *
 * @param {string} patchText
 * @returns {{provider: string, model: string, by: string}[]}
 */
export function pinnedReferences(patchText) {
  const pins = [];
  const defaultConfig = entryConfig(patchText, DEFAULT_MODEL_ENTRY) ?? {};
  if (typeof defaultConfig.provider === 'string' && typeof defaultConfig.model === 'string') {
    pins.push({ provider: defaultConfig.provider, model: defaultConfig.model, by: DEFAULT_MODEL_ENTRY });
  }
  const subagentConfig = entryConfig(patchText, SUBAGENT_ENTRY) ?? {};
  const allowed = subagentConfig.allowedModels;
  if (Array.isArray(allowed)) {
    for (const item of allowed) {
      if (item === null || typeof item !== 'object') continue;
      if (typeof item.provider === 'string' && typeof item.model === 'string') {
        pins.push({ provider: item.provider, model: item.model, by: SUBAGENT_ENTRY });
      }
    }
  }
  return pins;
}

/**
 * Effort ladder of one model, as a comparable set.
 *
 * @param {unknown} efforts
 * @returns {string[] | false}
 */
function ladder(efforts) {
  if (efforts === false) return false;
  if (efforts === null || typeof efforts !== 'object') return [];
  return Object.keys(efforts).sort();
}

/**
 * One model reduced to the fields a diff cares about.
 *
 * @param {object} model
 * @returns {object}
 */
function shape(model) {
  const input = Array.isArray(model?.input) ? model.input : [];
  return {
    id: String(model?.id ?? ''),
    name: typeof model?.name === 'string' ? model.name : String(model?.id ?? ''),
    contextWindow: Number(model?.contextWindow ?? 0),
    maxTokens: Number(model?.maxTokens ?? 0),
    vision: input.includes('image'),
    ladder: ladder(model?.reasoningEfforts),
  };
}

/**
 * Whether a ladder lost rungs.
 *
 * @param {string[] | false} before
 * @param {string[] | false} after
 * @returns {boolean}
 */
function ladderShrank(before, after) {
  if (before === false) return false;
  if (after === false) return true;
  return before.some((level) => !after.includes(level));
}

/**
 * @param {string[] | false} value
 * @returns {string | false}
 */
function ladderLabel(value) {
  return value === false ? false : value.join('/');
}

/**
 * Compare what the pipeline generated with what the profile serves.
 *
 * @param {object} input
 * @param {Record<string, object>} input.generated
 * @param {Record<string, object>} input.live
 * @param {{provider: string, model: string, by: string}[]} [input.pinned]
 * @returns {{added: object[], removed: object[], changed: object[], destructive: object[], counts: object}}
 */
export function diffCatalog({ generated, live, pinned = [] }) {
  const added = [];
  const removed = [];
  const changed = [];
  const destructive = [];

  const routes = new Set([...Object.keys(generated ?? {}), ...Object.keys(live ?? {})]);
  for (const route of routes) {
    const before = new Map(
      (live?.[route]?.models ?? []).map((model) => [String(model?.id ?? ''), shape(model)]),
    );
    const after = new Map(
      (generated?.[route]?.models ?? []).map((model) => [String(model?.id ?? ''), shape(model)]),
    );

    for (const [id, model] of after) {
      if (id.length === 0) continue;
      const previous = before.get(id);
      if (previous === undefined) {
        added.push({
          id,
          route,
          name: model.name,
          contextWindow: model.contextWindow,
          maxTokens: model.maxTokens,
          vision: model.vision,
          ladder: ladderLabel(model.ladder),
        });
        continue;
      }
      const fields = [];
      if (previous.name !== model.name) {
        fields.push({ field: 'name', before: previous.name, after: model.name, reduction: false });
      }
      if (previous.contextWindow !== model.contextWindow) {
        const reduction = model.contextWindow < previous.contextWindow;
        fields.push({ field: 'contextWindow', before: previous.contextWindow, after: model.contextWindow, reduction });
        if (reduction) {
          destructive.push({
            kind: 'context-shrunk',
            id,
            route,
            reason: `context window ${previous.contextWindow} -> ${model.contextWindow}`,
          });
        }
      }
      if (previous.maxTokens !== model.maxTokens) {
        const reduction = model.maxTokens < previous.maxTokens;
        fields.push({ field: 'maxTokens', before: previous.maxTokens, after: model.maxTokens, reduction });
        if (reduction) {
          destructive.push({ kind: 'max-tokens-shrunk', id, route, reason: `output ceiling ${previous.maxTokens} -> ${model.maxTokens}` });
        }
      }
      if (previous.vision !== model.vision) {
        fields.push({ field: 'input', before: previous.vision ? 'text,image' : 'text', after: model.vision ? 'text,image' : 'text', reduction: !model.vision });
        if (!model.vision) destructive.push({ kind: 'vision-lost', id, route, reason: 'the proven image input is gone' });
      }
      if (ladderLabel(previous.ladder) !== ladderLabel(model.ladder)) {
        const reduction = ladderShrank(previous.ladder, model.ladder);
        fields.push({ field: 'reasoningEfforts', before: ladderLabel(previous.ladder), after: ladderLabel(model.ladder), reduction });
        if (reduction) {
          destructive.push({ kind: 'effort-lost', id, route, reason: `effort ladder ${ladderLabel(previous.ladder)} -> ${ladderLabel(model.ladder)}` });
        }
      }
      if (fields.length > 0) changed.push({ id, route, name: model.name, fields });
    }

    for (const [id, model] of before) {
      if (id.length === 0 || after.has(id)) continue;
      const owners = pinned.filter((pin) => pin.model === id && pin.provider === route).map((pin) => pin.by);
      removed.push({ id, route, name: model.name, pinnedBy: [...new Set(owners)] });
      destructive.push({
        kind: owners.length > 0 ? 'pinned' : 'removed',
        id,
        route,
        reason: owners.length > 0 ? `still used by ${[...new Set(owners)].join(', ')}` : 'the provider no longer serves it',
        pinnedBy: [...new Set(owners)],
      });
    }
  }

  const sortKey = (item) => `${item.route}|${item.id}`;
  added.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  removed.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  changed.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

  return {
    added,
    removed,
    changed,
    destructive,
    counts: {
      added: added.length,
      removed: removed.length,
      changed: changed.length,
      destructive: destructive.length,
      live: [...routes].reduce((total, route) => total + (live?.[route]?.models?.length ?? 0), 0),
      generated: [...routes].reduce((total, route) => total + (generated?.[route]?.models?.length ?? 0), 0),
    },
  };
}

/**
 * Whether an automatic run may write this diff, and how.
 *
 * `additions-only` writes the *merger* of the generated and live blocks: new
 * models enter, and anything that would disappear or shrink keeps its live value
 * (the generator does that with `--merge`). That is why a destructive diff no
 * longer blocks it, and why a diff with nothing additive is not worth a write.
 *
 * `all` writes the generated block as it stands. A pinned removal is still held
 * under `all`, because applying it leaves `agent-default-model` or the subagent
 * allowlist naming a model the route no longer serves.
 *
 * `never` only stages.
 *
 * @param {object} input
 * @param {{added?: object[], changed?: object[], destructive?: object[]}} input.diff
 * @param {string} input.policy
 * @returns {{apply: boolean, reason: string, merge?: boolean}}
 */
export function decide({ diff, policy }) {
  const destructive = Array.isArray(diff?.destructive) ? diff.destructive : [];
  if (policy === 'never') return { apply: false, reason: 'policy-never' };

  const added = Array.isArray(diff?.added) ? diff.added : [];
  const changed = Array.isArray(diff?.changed) ? diff.changed : [];
  const additive =
    added.length + changed.filter((item) => (item.fields ?? []).some((field) => field.reduction !== true)).length;

  if (policy === 'all') {
    if (destructive.some((item) => item.kind === 'pinned')) return { apply: false, reason: 'pinned-model' };
    return { apply: true, reason: 'policy-all' };
  }

  if (additive === 0) return { apply: false, reason: 'nothing-to-add' };
  return { apply: true, reason: destructive.length > 0 ? 'filtered' : 'nothing-removed', merge: true };
}
