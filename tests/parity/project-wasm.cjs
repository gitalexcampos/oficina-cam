// Offline F3 differential. Only the synthetic pre-edit example is sent to
// Edge. Expected documents, Worker results and the JS reader stay in Node.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {chromium} = require('playwright-core');
const {command} = require('./preview-fixture.cjs');
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const read = name => fs.readFileSync(join('artifacts/131', name));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const stages = ['before', 'typed', 'preview', 'committed', 'opened', 'recalculated'];
const directory = 'project-wasm/';
const sample = 'project-oracle/sample/';
const decode = text => Buffer.from(text, 'base64');
const check = (actual, expected, label) => {
  assert.equal(actual.length, expected.length, label + ' length');
  assert.ok(actual.equals(expected), label + ' ' + hash(actual) + ' != ' + hash(expected));
  return {size: actual.length, sha256: hash(actual)};
};

// Runs in the isolated page. No server, file URL, filesystem, storage or fetch.
async function execute({js, wasm, input, count}) {
  const from64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  const to64 = view => {
    const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192)
      text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(text);
  };
  const url = URL.createObjectURL(new Blob([js], {type: 'text/javascript'}));
  try {
    const {default: init, BrowserProject, check_copy} = await import(url);
    await init({module_or_path: from64(wasm)});
    const before = from64(input);
    const run = new BrowserProject(before, 6.5);
    try {
      const documents = Array.from({length: count}, (_, i) => to64(run.document(i)));
      const projections = [false, true].map(reopened => ({
        counts: Array.from(run.counts(reopened)),
        ordinals: to64(run.ordinals(reopened)),
        categories: to64(run.categories(reopened)),
        coordinates: to64(run.coordinates(reopened)),
        packed: to64(run.packed(reopened))
      }));
      const altered = (bytes, change) => {
        const doc = JSON.parse(new TextDecoder().decode(bytes));
        change(doc);
        return new TextEncoder().encode(JSON.stringify(doc));
      };
      const status = f => {
        try { f()?.free(); return 'accepted'; }
        catch (e) { return String(e); }
      };
      const copy = run.document(4);
      check_copy(before, copy);
      const rejected = {
        version: status(() => new BrowserProject(altered(before, d => d.version = 3), 6.5)),
        different: status(() => new BrowserProject(altered(before, d => d.name += 'x'), 6.5)),
        diameter: status(() => new BrowserProject(before, 7)),
        machine: status(() => check_copy(before, altered(copy, d => d.machine.holderLength++))),
        fixture: status(() => check_copy(before, altered(copy, d => d.fixtures.push({})))),
        tool: status(() => check_copy(before, altered(copy, d => d.operations[0].toolNumber++))),
        trajectory: status(() => check_copy(before, altered(copy, d => d.operations[0].paths = [])))
      };
      return {documents, projections, rejected, offline: !navigator.onLine,
              size: [innerWidth, innerHeight], dpr: devicePixelRatio};
    } finally { run.free(); }
  } finally { URL.revokeObjectURL(url); }
}

// Compare each f64 bit pattern, ordinal and category to the transport already
// verified against the F0 Worker. Compare the separate f32 draw buffer as well.
function verifyProjection(actual, expected, label) {
  const [total, motions, n] = [0, 4, 8].map(i => expected.readUInt32LE(i));
  assert.deepEqual([total, motions, n], [293, 147, 293]);
  assert.deepEqual(actual.counts, [total, motions, n]);
  const indices = decode(actual.ordinals);
  const kinds = decode(actual.categories);
  const xyz = decode(actual.coordinates);
  assert.deepEqual([indices.length, kinds.length, xyz.length], [4*n, n, 48*n]);
  for (let i = 0; i < n; i++) {
    const offset = 12 + 53*i;
    assert.equal(indices.readUInt32LE(4*i), expected.readUInt32LE(offset), label + ' ordinal ' + i);
    assert.equal(kinds[i], expected[offset + 4], label + ' category ' + i);
    assert.ok(xyz.subarray(48*i, 48*(i+1)).equals(expected.subarray(offset+5, offset+53)),
      label + ' coordinates ' + i);
  }
  const packed = check(decode(actual.packed), expected.subarray(12 + 53*n), label + ' packed');
  return {counts: actual.counts, ordinals: hash(indices), categories: hash(kinds),
          coordinates: hash(xyz), packed, oracle: hash(expected)};
}

async function run(browser, source, payload, api) {
  const {mode, width, height, touch, records} = source;
  const stagesByName = new Map(records.map(r => [r.stage, r]));
  const reference = stage => {
    const r = stagesByName.get(stage);
    assert.equal(r.file, mode + '-' + stage + '.ofcam');
    const bytes = read(sample + r.file);
    assert.equal(hash(bytes), r.hash);
    return bytes;
  };
  const context = await browser.newContext({viewport:{width,height}, hasTouch:touch,
    locale:'pt-BR', deviceScaleFactor:1, serviceWorkers:'block', offline:true, acceptDownloads:false});
  try {
    const errors = [];
    await context.route('**/*', route => { errors.push('unexpected request'); return route.abort(); });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    page.on('download', () => errors.push('download'));
    const result = await page.evaluate(execute, {...payload, input:reference('before').toString('base64'),
      count:stages.length});
    assert.deepEqual(errors, []);
    assert.equal(result.offline, true);
    assert.deepEqual(result.size, [width,height]);
    assert.equal(result.dpr, 1);
    assert.deepEqual(result.rejected, {version:'WrongVersion', different:'OutsideFixture',
      diameter:'UnsupportedDiameter', machine:'IncompatibleMachine', fixture:'IncompatibleFixtures',
      tool:'InconsistentCopy', trajectory:'UnexpectedTrajectory'});
    const documents = {};
    for (const [i, stage] of stages.entries()) {
      const bytes = decode(result.documents[i]);
      const label = mode + ' ' + stage;
      documents[stage] = check(bytes, reference(stage), label);
      for (const lazyConfigurations of [true,false]) {
        const parsed = api.parseProject(bytes.toString('utf8'), {lazyConfigurations});
        check(Buffer.from(api.serializeProject(parsed)), bytes, label + ' main round-trip');
      }
      if (i >= 3)
        check(bytes, read('project-oracle/candidate/classic-' + stage + '.ofcam'), label + ' Windows');
    }
    const {oracle} = command(mode, 'draft', sha);
    check(oracle, read('command/' + mode + '-draft.oracle'), mode + ' Worker');
    const [preview, recalculated] = result.projections.map((p,i) =>
      verifyProjection(p, oracle, mode + (i ? ' reopened' : ' preview')));
    assert.deepEqual(preview, recalculated);
    return {mode, width, height, touch, offline:result.offline, dpr:result.dpr,
            documents, preview, recalculated, rejected:result.rejected, errors};
  } finally { await context.close(); }
}

(async () => {
  assert.ok(process.env.CAM_BROWSER, 'Set CAM_BROWSER to the local Edge executable');
  execFileSync('git', ['diff','--exit-code',sha,'--','src','scripts/build','package.json','package-lock.json']);
  const manifest = read(sample + 'report.json');
  const worker = read('face-command/reference/report.json');
  assert.equal(hash(manifest), '2470cfc4e5e839dc21f517d41e8f405cc49d389e4b70eee648bd349da525cb08');
  assert.equal(hash(worker), '7bf91abad927dfb781974f51c9483502e71063c3cc22f3a34e02ead5f5948859');
  const source = JSON.parse(manifest);
  assert.equal(source.sha, sha);
  assert.deepEqual(source.runs.map(r => r.mode), ['classic','landscape','portrait']);
  const api = await import('../../src/projects/project.js');
  const js = read(directory + 'project_web.js');
  const wasm = read(directory + 'project_web_bg.wasm');
  const browser = await chromium.launch({headless:true, executablePath:process.env.CAM_BROWSER,
    args:['--disable-background-networking']});
  try {
    const payload = {js:js.toString('utf8'), wasm:wasm.toString('base64')};
    const report = {sha, browser:browser.version(), manifest:hash(manifest), worker:hash(worker),
      lock:hash(fs.readFileSync('native/project/Cargo.lock')), js:hash(js), wasm:hash(wasm), runs:[]};
    for (const profile of source.runs) {
      const row = await run(browser, profile, payload, api);
      report.runs.push(row);
      console.log(row.mode, Object.keys(row.documents).length, row.recalculated.counts, row.recalculated.oracle);
    }
    const text = JSON.stringify(report,null,2) + '\n';
    const name = join('artifacts/131',directory,'report-' + hash(text) + '.json');
    if (fs.existsSync(name)) assert.equal(fs.readFileSync(name,'utf8'), text);
    else fs.writeFileSync(name, text, {flag:'wx'});
    console.log('project-wasm OK', browser.version(), name);
  } finally { await browser.close(); }
})().catch(error => {
  console.error(String(error.stack || error).slice(0,950));
  process.exitCode = 1;
});
