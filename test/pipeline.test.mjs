import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPipeline, lastJson } from '../lib/pipeline.js';
import { createRunLog } from '../lib/runs.js';

const PATCH = `- id: agent-default-model
  config:
    provider: command-code-goat
    model: deepseek/deepseek-v4.1-flash-fast
- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      command-code-goat:
        models:
          - id: deepseek/deepseek-v4.1-flash-fast
            name: DeepSeek V4.1 Flash Fast
            contextWindow: 1000000
            maxTokens: 131072
            input:
              - text
`;

const BLOCK_WITH_ADDITION = `llm-pi-ai:
  providers:
    command-code-goat:
      models:
        - id: deepseek/deepseek-v4.1-flash-fast
          name: DeepSeek V4.1 Flash Fast
          contextWindow: 1000000
          maxTokens: 131072
          input:
            - text
        - id: deepseek/deepseek-v4.2-pro
          name: DeepSeek V4.2 Pro
          contextWindow: 1000000
          maxTokens: 65536
          input:
            - text
`;

const BLOCK_WITH_REMOVAL = `llm-pi-ai:
  providers:
    command-code-goat:
      models: []
`;

const MIXED_PATCH = `- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      command-code-goat:
        models:
          - id: deepseek/deepseek-v4.1-flash-fast
            name: DeepSeek V4.1 Flash Fast
            contextWindow: 1000000
            maxTokens: 131072
            input:
              - text
          - id: dropped/model
            name: Dropped Model
            contextWindow: 200000
            maxTokens: 8000
            input:
              - text
`;

const MIXED_BLOCK = `llm-pi-ai:
  providers:
    command-code-goat:
      models:
        - id: deepseek/deepseek-v4.1-flash-fast
          name: DeepSeek V4.1 Flash Fast
          contextWindow: 1000000
          maxTokens: 131072
          input:
            - text
        - id: brand/new-model
          name: Brand New
          contextWindow: 200000
          maxTokens: 8000
          input:
            - text
`;

/** What the filtered write leaves in the profile: the block plus the model it kept. */
const MIXED_APPLIED = `- id: llm-pi-ai
  name: '@deepseek-ai/dsh-llm-pi-ai'
  config:
    providers:
      command-code-goat:
        models:
          - id: deepseek/deepseek-v4.1-flash-fast
            name: DeepSeek V4.1 Flash Fast
            contextWindow: 1000000
            maxTokens: 131072
            input:
              - text
          - id: brand/new-model
            name: Brand New
            contextWindow: 200000
            maxTokens: 8000
            input:
              - text
          - id: dropped/model
            name: Dropped Model
            contextWindow: 200000
            maxTokens: 8000
            input:
              - text
`;

function stub(file, body) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `#!/usr/bin/env node\n${body}\n`);
}

function fixture({ block = BLOCK_WITH_ADDITION, patch = PATCH } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-pipeline-'));
  const toolkitDir = path.join(root, 'toolkit');
  const skillScriptsDir = path.join(root, 'skill');
  const profilesDir = path.join(root, 'profiles');
  const stateDir = path.join(root, 'state');
  fs.mkdirSync(path.join(toolkitDir, 'data'), { recursive: true });
  fs.mkdirSync(path.join(profilesDir, 'web'), { recursive: true });
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(path.join(profilesDir, 'web', 'cordis.patch.yml'), patch);
  fs.writeFileSync(path.join(toolkitDir, 'data', 'bloco.yaml'), block);

  stub(
    path.join(skillScriptsDir, 'drift.mjs'),
    `console.log(process.env.FAKE_DRIFT_JSON ?? '{"needsAction":1}');\nprocess.exit(Number(process.env.FAKE_DRIFT_EXIT ?? 1));`,
  );
  const refresh = path.join(skillScriptsDir, 'refresh.mjs');
  stub(
    refresh,
    `import fs from 'node:fs';
const from=process.env.FAKE_REFRESH_WRITE;
if(from){fs.copyFileSync(from, process.env.FAKE_BLOCK_TARGET);}
const sleep=Number(process.env.FAKE_REFRESH_SLEEP ?? 0);
if(sleep>0){const end=Date.now()+sleep;while(Date.now()<end){/* hold the child open */}}
console.log('refresh ok');
process.exit(Number(process.env.FAKE_REFRESH_EXIT ?? 0));`,
  );
  stub(
    path.join(toolkitDir, 'scripts', '04-gera-settings.mjs'),
    `import fs from 'node:fs';
const from=process.env.FAKE_APPLY_FROM;const to=process.env.FAKE_APPLY_TARGET;
if(from&&to){fs.copyFileSync(from,to);console.log('applied');}
// A filtered write also leaves its artifact behind, which the pipeline reads
// back to know what the merge kept.
const artifact=process.env.FAKE_MERGE_JSON;
if(artifact&&process.argv.includes('--merge')){
  fs.writeFileSync(process.env.FAKE_MERGE_TARGET, artifact);
  console.log('mesclagem: artefato escrito');
}
const envOut=process.env.FAKE_ENV_OUT;
if(envOut) fs.writeFileSync(envOut, String(process.env.CC_PROFILES ?? ''));
process.exit(Number(process.env.FAKE_APPLY_EXIT ?? 0));`,
  );
  stub(path.join(toolkitDir, 'scripts', '06-verify-dsh.mjs'), `console.log('verified');process.exit(0)`);

  const runs = createRunLog({ file: path.join(stateDir, 'runs.ndjson'), seenFile: path.join(stateDir, 'seen.json') });
  let config = {
    schedule: { enabled: true, policy: 'additions-only' },
    run: { prove: true, timeoutMinutes: 10, verifyAfterApply: false },
    paths: { profile: 'web' },
  };
  const pipeline = createPipeline({
    toolkitDir,
    skillScriptsDir,
    profilesDir,
    profile: 'web',
    stateDir,
    runs,
    configOf: () => config,
  });
  return {
    root,
    runs,
    pipeline,
    patchFile: path.join(profilesDir, 'web', 'cordis.patch.yml'),
    pendingFile: path.join(stateDir, 'pending.json'),
    setConfig(next) {
      config = { ...config, ...next };
    },
    env(vars) {
      Object.assign(process.env, vars);
    },
  };
}

/** Run the environment variables the stubs read, reset afterwards. */
function withEnv(vars, fn) {
  const saved = {};
  for (const [key, value] of Object.entries(vars)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = String(value);
  }
  const restore = () => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  return Promise.resolve(fn()).finally(restore);
}

test('a check run stops after drift and records one step', async () => {
  const context = fixture();
  const entry = await withEnv({ FAKE_DRIFT_EXIT: 1, FAKE_DRIFT_JSON: '{"needsAction":2}' }, () =>
    context.pipeline.start({ mode: 'check', trigger: 'manual' }),
  );
  assert.equal(entry.status, 'ok');
  assert.deepEqual(entry.steps.map((step) => step.name), ['drift']);
  assert.equal(entry.drift.needsAction, 2);
  assert.equal(entry.decision, null);
});

test('a refresh that finds nothing to do never spends credit on proofs', async () => {
  const context = fixture();
  const entry = await withEnv({ FAKE_DRIFT_EXIT: 0, FAKE_DRIFT_JSON: '{"needsAction":0}' }, () =>
    context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'ok');
  assert.deepEqual(entry.steps.map((step) => step.name), ['drift']);
  assert.equal(entry.decision.reason, 'in-sync');
});

test('drift that cannot run fails the run with the reason', async () => {
  const context = fixture();
  const entry = await withEnv({ FAKE_DRIFT_EXIT: 2, FAKE_DRIFT_JSON: '{"error":"key missing"}' }, () =>
    context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'failed');
  assert.match(entry.error, /key missing/);
  assert.deepEqual(entry.steps.map((step) => step.name), ['drift']);
});

test('an addition is applied and the staged marker is cleared', async () => {
  const context = fixture();
  fs.writeFileSync(context.pendingFile, JSON.stringify({ runId: 'old' }));
  const entry = await withEnv(
    {
      FAKE_DRIFT_EXIT: 1,
      FAKE_DRIFT_JSON: '{"needsAction":1}',
      FAKE_REFRESH_EXIT: 0,
      FAKE_APPLY_EXIT: 0,
      FAKE_APPLY_FROM: path.join(context.root, 'toolkit', 'data', 'bloco.yaml'),
      FAKE_APPLY_TARGET: context.patchFile,
    },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'ok');
  assert.equal(entry.applied, true);
  assert.equal(entry.staged, false);
  assert.deepEqual(entry.steps.map((step) => step.name), ['drift', 'refresh']);
  assert.equal(entry.diff.added[0].id, 'deepseek/deepseek-v4.2-pro');
  assert.equal(fs.existsSync(context.pendingFile), false);
  const patch = fs.readFileSync(context.patchFile, 'utf8');
  assert.match(patch, /deepseek-v4\.2-pro/);
});

test('the apply step is handed every configured profile, normalized', async () => {
  const context = fixture();
  const envFile = path.join(context.root, 'cc-profiles.txt');
  context.setConfig({ paths: { profile: ' web , headless ' } });
  const entry = await withEnv(
    {
      FAKE_DRIFT_EXIT: 1,
      FAKE_DRIFT_JSON: '{"needsAction":1}',
      FAKE_REFRESH_EXIT: 0,
      FAKE_APPLY_EXIT: 0,
      FAKE_APPLY_FROM: path.join(context.root, 'toolkit', 'data', 'bloco.yaml'),
      FAKE_APPLY_TARGET: context.patchFile,
      FAKE_ENV_OUT: envFile,
    },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'ok');
  assert.equal(fs.readFileSync(envFile, 'utf8'), 'web,headless');
});

test('a removal with nothing to add is staged and the profile is untouched', async () => {  const context = fixture({ block: BLOCK_WITH_REMOVAL, patch: PATCH });
  const patchBefore = fs.readFileSync(context.patchFile, 'utf8');
  const entry = await withEnv(
    { FAKE_DRIFT_EXIT: 1, FAKE_DRIFT_JSON: '{"needsAction":1}', FAKE_REFRESH_EXIT: 0, FAKE_APPLY_EXIT: 0 },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'ok');
  assert.equal(entry.staged, true);
  assert.equal(entry.applied, null);
  assert.equal(entry.decision.reason, 'nothing-to-add');
  assert.equal(fs.readFileSync(context.patchFile, 'utf8'), patchBefore);
  const pending = JSON.parse(fs.readFileSync(context.pendingFile, 'utf8'));
  assert.equal(pending.runId, entry.id);
  assert.ok(pending.diff.destructive.length > 0);
});

test('policy never stages even a pure addition', async () => {
  const context = fixture();
  context.setConfig({ schedule: { enabled: true, policy: 'never' } });
  const entry = await withEnv(
    { FAKE_DRIFT_EXIT: 1, FAKE_DRIFT_JSON: '{"needsAction":1}', FAKE_REFRESH_EXIT: 0, FAKE_APPLY_EXIT: 0 },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.staged, true);
  assert.equal(entry.decision.reason, 'policy-never');
});

test('an addition with a removal is written filtered and records what it kept', async () => {
  const context = fixture({ block: MIXED_BLOCK, patch: MIXED_PATCH });
  const applied = path.join(context.root, 'applied.yaml');
  fs.writeFileSync(applied, MIXED_APPLIED);
  const entry = await withEnv(
    {
      FAKE_DRIFT_EXIT: 1,
      FAKE_DRIFT_JSON: '{"needsAction":1}',
      FAKE_REFRESH_EXIT: 0,
      FAKE_APPLY_EXIT: 0,
      FAKE_APPLY_FROM: applied,
      FAKE_APPLY_TARGET: context.patchFile,
      FAKE_MERGE_TARGET: path.join(context.root, 'toolkit', 'data', 'bloco-aplicado.json'),
      FAKE_MERGE_JSON: JSON.stringify({
        counts: { merged: 3, kept: 1, reduced: 0 },
        routes: { 'command-code-goat': 3 },
        kept: [{ id: 'dropped/model', route: 'command-code-goat', why: 'the plan no longer lists it' }],
        reduced: [],
      }),
    },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'ok');
  assert.equal(entry.applied, true);
  assert.equal(entry.filtered, true);
  assert.equal(entry.decision.reason, 'filtered');
  assert.deepEqual(entry.kept.map((item) => item.id), ['dropped/model']);
  assert.equal(entry.error, null, 'the kept model made the route counts match what was written');
  const patch = fs.readFileSync(context.patchFile, 'utf8');
  assert.match(patch, /brand\/new-model/);
  assert.match(patch, /dropped\/model/, 'the model the plan dropped is still in the profile');
});

test('a failing refresh stops before the comparison and records the exit', async () => {
  const context = fixture();
  const entry = await withEnv(
    { FAKE_DRIFT_EXIT: 1, FAKE_DRIFT_JSON: '{"needsAction":1}', FAKE_REFRESH_EXIT: 3 },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'failed');
  assert.match(entry.error, /refresh exited 3/);
  assert.equal(entry.diff, null);
});

test('a failing apply leaves the run failed and says so', async () => {
  const context = fixture();
  const entry = await withEnv(
    { FAKE_DRIFT_EXIT: 1, FAKE_DRIFT_JSON: '{"needsAction":1}', FAKE_REFRESH_EXIT: 0, FAKE_APPLY_EXIT: 5 },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  assert.equal(entry.status, 'failed');
  assert.equal(entry.applied, false);
  assert.match(entry.error, /apply exited 5/);
});

test('a step that runs past the timeout is killed and the run fails', async () => {
  const context = fixture();
  context.setConfig({ run: { prove: true, timeoutMinutes: 0.002, verifyAfterApply: false } });
  const entry = await withEnv(
    {
      FAKE_DRIFT_EXIT: 1,
      FAKE_DRIFT_JSON: '{"needsAction":1}',
      FAKE_REFRESH_EXIT: 0,
      FAKE_REFRESH_SLEEP: 3000,
    },
    () => context.pipeline.start({ mode: 'refresh' }),
  );
  const refresh = entry.steps.find((step) => step.name === 'refresh');
  assert.equal(refresh.timedOut, true);
  assert.equal(entry.status, 'failed');
});

test('a second run is refused while the first is in flight', async () => {
  const context = fixture();
  await withEnv(
    { FAKE_DRIFT_EXIT: 1, FAKE_DRIFT_JSON: '{"needsAction":1}', FAKE_REFRESH_EXIT: 0, FAKE_REFRESH_SLEEP: 1500 },
    async () => {
      const first = context.pipeline.start({ mode: 'refresh' });
      await new Promise((resolve) => setTimeout(resolve, 200));
      await assert.rejects(() => context.pipeline.start({ mode: 'check' }), /already in progress/);
      await first;
    },
  );
});

test('lastJson reads the payload after progress output', () => {
  assert.deepEqual(lastJson('building...\n{"needsAction":1}\n'), { needsAction: 1 });
  assert.deepEqual(lastJson('  {"a":1}  '), { a: 1 });
  assert.equal(lastJson('no json here'), undefined);
  assert.equal(lastJson(''), undefined);
});
