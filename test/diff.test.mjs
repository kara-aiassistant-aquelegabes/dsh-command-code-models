import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decide,
  diffCatalog,
  entryConfig,
  generatedProviders,
  liveProviders,
  pinnedReferences,
  sliceEntry,
} from '../lib/diff.js';

const PATCH = `# profile patch
- id: agent-default-model
  name: '@deepseek-ai/dsh-agent-default-model'
  config:
    provider: command-code-goat
    model: deepseek/deepseek-v4.1-flash-fast
    reasoningEffort: high
- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      command-code-goat:
        displayName: Command Code
        apiKeyEnv: COMMAND_CODE_GOAT_API_KEY
        api: openai-completions
        baseURL: https://api.commandcode.ai/provider/v1
        models:
          - id: deepseek/deepseek-v4.1-flash-fast
            name: DeepSeek V4.1 Flash Fast
            contextWindow: 1000000
            maxTokens: 131072
            input:
              - text
              - image
            reasoningEfforts:
              off: off
              high: high
          - id: z-ai/glm-5.3-flashx
            name: GLM 5.3 FlashX
            contextWindow: 200000
            maxTokens: 32000
            input:
              - text
      command-code-goat-claude:
        displayName: Command Code (Claude)
        models:
          - id: claude-sonnet-5-5
            name: Claude Sonnet 5.5
            contextWindow: 1000000
            maxTokens: 128000
            input:
              - text
              - image
- id: other
  disabled: !!js process.platform === 'win32'
- id: subagent-model-selection-settings
  name: '@deepseek-ai/dsh-agent-preset'
  config:
    allowedModels:
      - provider: command-code-goat
        model: deepseek/deepseek-v4.1-flash-fast
      - provider: command-code-goat
        model: z-ai/glm-5.3-flashx
`;

const BLOCK = `llm-pi-ai:
  providers:
    command-code-goat:
      displayName: Command Code
      apiKeyEnv: COMMAND_CODE_GOAT_API_KEY
      api: openai-completions
      baseURL: https://api.commandcode.ai/provider/v1
      models:
        - id: deepseek/deepseek-v4.1-flash-fast
          name: DeepSeek V4.1 Flash Fast
          contextWindow: 1000000
          maxTokens: 131072
          input:
            - text
            - image
          reasoningEfforts:
            off: off
            high: high
        - id: z-ai/glm-5.3-flashx
          name: GLM 5.3 FlashX
          contextWindow: 200000
          maxTokens: 32000
          input:
            - text
        - id: deepseek/deepseek-v4.2-pro
          name: DeepSeek V4.2 Pro
          contextWindow: 1000000
          maxTokens: 65536
          input:
            - text
            - image
    command-code-goat-claude:
      displayName: Command Code (Claude)
      models:
        - id: claude-sonnet-5-5
          name: Claude Sonnet 5.5
          contextWindow: 1000000
          maxTokens: 128000
          input:
            - text
            - image
`;

const baseline = () =>
  diffCatalog({
    generated: generatedProviders(BLOCK),
    live: liveProviders(PATCH),
    pinned: pinnedReferences(PATCH),
  });

test('slicing an entry never reads a neighbouring !!js tag', () => {
  const slice = sliceEntry(PATCH, 'llm-pi-ai');
  assert.match(slice, /providers:/);
  assert.equal(slice.includes('!!js'), false);
  // The tagged row parses to a string rather than an expression, which is
  // exactly why nothing here parses a region that can carry one.
  assert.match(sliceEntry(PATCH, 'other'), /!!js/);
  assert.equal(entryConfig(PATCH, 'agent-default-model').model, 'deepseek/deepseek-v4.1-flash-fast');
});

test('both provider routes survive the read', () => {
  const providers = liveProviders(PATCH);
  assert.deepEqual(Object.keys(providers).sort(), ['command-code-goat', 'command-code-goat-claude']);
  assert.equal(providers['command-code-goat'].models.length, 2);
});

test('pinned references name the model and the rule that uses it', () => {
  const pins = pinnedReferences(PATCH);
  assert.deepEqual(pins, [
    { provider: 'command-code-goat', model: 'deepseek/deepseek-v4.1-flash-fast', by: 'agent-default-model' },
    { provider: 'command-code-goat', model: 'deepseek/deepseek-v4.1-flash-fast', by: 'subagent-model-selection-settings' },
    { provider: 'command-code-goat', model: 'z-ai/glm-5.3-flashx', by: 'subagent-model-selection-settings' },
  ]);
});

test('a model present only in the generated block is an addition', () => {
  const diff = baseline();
  assert.deepEqual(diff.added.map((item) => item.id), ['deepseek/deepseek-v4.2-pro']);
  assert.equal(diff.added[0].vision, true);
  assert.equal(diff.added[0].route, 'command-code-goat');
  assert.equal(diff.removed.length, 0);
  assert.equal(diff.destructive.length, 0);
  assert.deepEqual(decide({ diff, policy: 'additions-only' }), { apply: true, reason: 'nothing-removed', merge: true });
});

test('a model the provider dropped is destructive and names its owner', () => {
  const generated = generatedProviders(BLOCK);
  generated['command-code-goat'].models = generated['command-code-goat'].models.filter(
    (model) => model.id !== 'z-ai/glm-5.3-flashx',
  );
  const diff = diffCatalog({ generated, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  const removed = diff.removed.find((item) => item.id === 'z-ai/glm-5.3-flashx');
  assert.deepEqual(removed.pinnedBy, ['subagent-model-selection-settings']);
  assert.equal(diff.destructive[0].kind, 'pinned');
  // The filtered write keeps the pinned model, so whatever else is newer still enters.
  assert.deepEqual(decide({ diff, policy: 'additions-only' }), { apply: true, reason: 'filtered', merge: true });
  // Writing the generated block whole would drop it, so `all` refuses.
  assert.deepEqual(decide({ diff, policy: 'all' }), { apply: false, reason: 'pinned-model' });
});

test('a removal with nothing to add is not worth a write', () => {
  // Start from the live block, so the only difference is the removal.
  const generated = structuredClone(liveProviders(PATCH));
  generated['command-code-goat-claude'].models = [];
  const diff = diffCatalog({ generated, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.equal(diff.added.length, 0);
  assert.equal(diff.removed[0].id, 'claude-sonnet-5-5');
  assert.equal(diff.destructive[0].kind, 'removed');
  assert.deepEqual(decide({ diff, policy: 'additions-only' }), { apply: false, reason: 'nothing-to-add' });
  assert.deepEqual(decide({ diff, policy: 'all' }), { apply: true, reason: 'policy-all' });
  assert.deepEqual(decide({ diff, policy: 'never' }), { apply: false, reason: 'policy-never' });
});

test('a removal plus an addition is written filtered, keeping what left the plan', () => {
  const generated = structuredClone(liveProviders(PATCH));
  generated['command-code-goat-claude'].models = [];
  generated['command-code-goat'].models.push({
    id: 'brand/new-model',
    name: 'Brand New',
    contextWindow: 200000,
    maxTokens: 8192,
    input: ['text'],
  });
  const diff = diffCatalog({ generated, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.equal(diff.added.length, 1);
  assert.equal(diff.removed.length, 1);
  assert.deepEqual(decide({ diff, policy: 'additions-only' }), { apply: true, reason: 'filtered', merge: true });
});

test('a smaller context window counts as a reduction, a bigger one does not', () => {
  const smaller = generatedProviders(BLOCK);
  smaller['command-code-goat'].models[0].contextWindow = 128000;
  const diff = diffCatalog({ generated: smaller, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.equal(diff.destructive[0].kind, 'context-shrunk');
  assert.equal(diff.changed[0].fields[0].reduction, true);

  const bigger = generatedProviders(BLOCK);
  bigger['command-code-goat'].models[0].contextWindow = 2000000;
  const grown = diffCatalog({ generated: bigger, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.equal(grown.destructive.length, 0);
  assert.equal(grown.changed[0].fields[0].reduction, false);
  assert.deepEqual(decide({ diff: grown, policy: 'additions-only' }).apply, true);
});

test('losing image input or an effort rung is destructive', () => {
  const noVision = generatedProviders(BLOCK);
  noVision['command-code-goat'].models[0].input = ['text'];
  const visionDiff = diffCatalog({ generated: noVision, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.ok(visionDiff.destructive.some((item) => item.kind === 'vision-lost'));

  const noRung = generatedProviders(BLOCK);
  noRung['command-code-goat'].models[0].reasoningEfforts = { off: 'off' };
  const ladderDiff = diffCatalog({ generated: noRung, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.ok(ladderDiff.destructive.some((item) => item.kind === 'effort-lost'));
  // The addition in the block is still worth writing; the lost rung stays live.
  assert.equal(decide({ diff: ladderDiff, policy: 'additions-only' }).reason, 'filtered');
  assert.equal(decide({ diff: ladderDiff, policy: 'additions-only' }).merge, true);
});

test('a renamed display name is a change, never a blocker', () => {
  const renamed = generatedProviders(BLOCK);
  renamed['command-code-goat'].models[0].name = 'DeepSeek V4.1 Flash Fast (latest)';
  const diff = diffCatalog({ generated: renamed, live: liveProviders(PATCH), pinned: pinnedReferences(PATCH) });
  assert.equal(diff.changed[0].fields[0].field, 'name');
  assert.equal(diff.destructive.length, 0);
  assert.equal(decide({ diff, policy: 'additions-only' }).apply, true);
});

test('an empty live block is all additions, not a removal storm', () => {
  const diff = diffCatalog({ generated: generatedProviders(BLOCK), live: {}, pinned: [] });
  assert.equal(diff.added.length, 4);
  assert.equal(diff.removed.length, 0);
  assert.equal(decide({ diff, policy: 'additions-only' }).apply, true);
});
