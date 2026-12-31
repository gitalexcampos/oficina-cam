// F0 default Faceamento. Only the immutable source records supply expectations.
// --measure may collect visual differences. All functional checks remain strict.
'use strict';
const fs = require('node:fs');
const {join, resolve} = require('node:path');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');
const {compare} = require('./add-check.cjs');
const {expected} = require('./preview-fixture.cjs');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const source = 'default-face/reference';
const root = resolve(__dirname, '../../artifacts/131', source);
const manifest = '9ce2afb77b64a6a6b2aab7ad08d2686b43f2dd8497267f58271745e6a08153ca';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => hash(JSON.stringify(value));

function verified(name, checksum) {
  const bytes = fs.readFileSync(join(root, name));
  assert.equal(hash(bytes), checksum, 'F0 digest changed: ' + name);
  return bytes;
}

function references(mode) {
  assert.ok(['classic', 'landscape', 'portrait'].includes(mode));
  const report = JSON.parse(verified('report.json', manifest));
  assert.equal(report.sha, sha);
  const run = report.runs.find(r => r.variant === mode);
  assert.ok(run?.passed && !run.blocked);
  assert.deepEqual(run.errors, []);
  const viewport = [run.width, run.height];
  function read(stage) {
    const meta = run.stages.find(s => s.stage === stage);
    const name = mode + '-' + stage;
    const data = JSON.parse(verified(name + '.json', meta.json));
    const image = verified(name + '.png', meta.png);
    assert.deepEqual([data.sha, data.bundle, data.variant, data.stage, data.png], [sha, report.bundle, mode, stage, meta.png]);
    assert.deepEqual([data.state.viewport, data.state.dpr, data.state.offline], [viewport, 1, true]);
    assert.deepEqual(data.trace.edits.filter(e => e.trusted), []);
    assert.equal(data.ui.message, meta.message);
    assert.equal(data.controls['machining-estimate'].text, meta.total);
    const {raw, ...document} = data.document;
    assert.deepEqual(document, meta.document);
    assert.equal(Buffer.byteLength(raw), document.bytes);
    assert.equal(hash(raw), document.hash);
    return {name, data, image, meta};
  }
  const tool = read('tool');
  const draft = read('draft');
  const saved = read('saved');
  const generate = tool.data.controls.generate;
  const add = draft.data.controls['save-operation'];
  assert.equal(tool.data.controls.diameter.value, '4');
  assert.equal(tool.data.controls['save-operation'].disabled, true);
  for (const button of [generate, add]) assert.ok(button.visible && button.hit && !button.disabled);
  assert.deepEqual([tool.data.state.draftPending, draft.data.state.draftPending, saved.data.state.draftPending],
    [false, true, false]);
  assert.equal(draft.data.click.trusted, true);
  assert.deepEqual([draft.data.observed.calls, saved.data.observed.calls], [1, 1]);
  const {request, reply} = draft.data.worker;
  const {result, preview, estimate} = reply;
  const meta = draft.meta;
  assert.equal(digest(request), meta.request);
  assert.equal(digest(request.p), meta.resolved);
  assert.deepEqual([request.p.operation, request.p.diameter, result.p.diameter], ['face', 4, 4]);
  assert.equal(digest(result), meta.result);
  assert.equal(digest(result.paths), meta.paths);
  assert.deepEqual(result, draft.data.appResult);
  assert.deepEqual(result, saved.data.result);
  assert.deepEqual(saved.data.parameters, result.p);
  assert.deepEqual(saved.data.ui.rows, ['ready']);
  assert.deepEqual(preview.ticket, request.preview);
  assert.deepEqual({hash:digest(preview), count:preview.count, motionCount:preview.motionCount,
    simplified:preview.simplified}, meta.preview);
  assert.deepEqual({hash:digest(estimate), duration:estimate.duration, post:estimate.post}, meta.estimate);
  assert.ok(Number.isFinite(estimate.duration) && estimate.duration > 0);
  const seconds = estimate.duration;
  const oracle = expected(preview);
  const document = {bytes:saved.meta.document.bytes, hash:saved.meta.document.hash};
  return {viewport, tool, draft, saved, generate:generate.box, add:add.box, document, seconds, oracle};
}

function prepare(mode, folder) {
  const {draft, saved, generate, add, document, seconds, oracle} = references(mode);
  const write = (suffix, bytes) => fs.writeFileSync(join(folder, mode + '-default' + suffix), bytes);
  write('.oracle', oracle);
  write('-generate.box', Float32Array.from(generate));
  write('-add.box', Float32Array.from(add));
  write('.bin', Buffer.from(saved.data.document.raw, 'utf8'));
  const lines = [draft.meta.message, draft.meta.total, saved.meta.message, saved.meta.total];
  assert.ok(lines.every(s => typeof s === 'string' && !/[\r\n]/.test(s)));
  write('.bar', lines.join('\n'));
  const duration = Buffer.alloc(8);
  duration.writeDoubleLE(seconds);
  write('.seconds', duration);
  return {mode, source, oracle:hash(oracle), generate, add, document, seconds};
}

async function checkDefault({page, mode, folder, click, route, typed}) {
  assert.match(route, /^[A-Za-z0-9_-]+$/);
  const ref = references(mode);
  const measure = process.argv.includes('--measure');
  assert.deepEqual(await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [...ref.viewport, 1]);
  async function capture(stage, rect) {
    const {name, meta, image} = ref[stage];
    const {state, bar} = await page.evaluate(async () => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      const c = window.command131;
      return {state:c.state(), bar:{message:c.statusText(), total:c.statusTotal(), seconds:c.statusSeconds() ?? null}};
    });
    assert.deepEqual(bar, {message:meta.message, total:meta.total, seconds:stage === 'tool' ? null : ref.seconds});
    const file = ['default', route, mode, stage].join('-') + '.png';
    const actual = await page.screenshot({path:join(folder, file)});
    if (typed) await typed.check(stage, actual);
    return {file, hash:hash(actual), reference:name, referenceHash:meta.png, json:meta.json,
      state, bar, diff:compare(image, actual, rect)};
  }
  function checkedOutput(values, stage) {
    const bytes = Buffer.from(values);
    assert.ok(bytes.equals(ref.oracle), stage + ' preview mismatch: ' + hash(bytes) + ' expected ' + hash(ref.oracle));
    return hash(bytes);
  }
  const tool = await capture('tool', ref.generate);
  assert.ok(tool.state.endsWith('|4|2|None|idle'), tool.state);
  assert.deepEqual(await page.evaluate(() => {
    const c = window.command131;
    return [c.addState(), c.output().length, c.documentBytes().length, c.operationPreview().length];
  }), ['', 0, 0, 0]);

  if (typed) await typed.edit();
  await click(ref.generate);
  await page.waitForFunction(() => window.command131.state().endsWith('|ok'), null, {timeout:5500});
  const draft = await capture('draft', ref.add);
  assert.ok(draft.state.endsWith('|4|2|None|ok'), draft.state);
  assert.equal(await page.evaluate(() => window.command131.addState()), '');
  const output = checkedOutput(await page.evaluate(() => Array.from(window.command131.output())), 'draft');

  await click(ref.add);
  await page.waitForFunction(() => window.command131.addState() !== '', null, {timeout:5500});
  const saved = await capture('saved', ref.saved.data.controls['save-operation'].box);
  const record = await page.evaluate(async () => {
    const c = window.command131;
    const bytes = c.documentBytes();
    if (!(bytes instanceof Uint8Array)) throw Error('documentBytes() did not return a Uint8Array');
    const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
    const hash = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
    return {state:c.addState(), message:c.addMessage(), outputLength:c.output().length,
      selection:Array.from(c.operationSelection()), retained:Array.from(c.operationPreview()),
      document:{bytes:bytes.length, hash}};
  });
  const data = ref.saved.data;
  assert.ok(saved.state.endsWith('|added|ready'), saved.state);
  assert.equal(record.state, data.ui.rows[0]);
  assert.equal(record.message, data.ui.message);
  assert.equal(record.outputLength, 0);
  const {selection, document} = record;
  assert.deepEqual(selection, [data.state.selectedOperationId, data.state.nextOperationId, Number(data.selected)]);
  assert.deepEqual(document, ref.document);
  const retained = checkedOutput(record.retained, 'saved');
  const visualEqual = [tool, draft, saved].every(s => s.diff.changed === 0);
  const result = {mode, route, source, manifest, measure, visualEqual, tool, draft, saved, output, retained,
    selection, document, seconds:draft.bar.seconds};
  if (!measure) assert.ok(visualEqual, JSON.stringify(result));
  return result;
}

module.exports = {prepare, checkDefault, references};
