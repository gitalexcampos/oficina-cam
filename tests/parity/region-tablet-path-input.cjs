// Round-trip the paused XYZ assembly through the frozen display modules.
// node tests/parity/region-tablet-path-input.cjs --capture records metadata only.
// --probe landscape --stream replays it once in Edge and saves only pre-clip motions.
// prepare(dir, mode) sends no sampled vertices or clipped geometry to Rust.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const {join, resolve} = require('node:path');
const {endianness} = require('node:os');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const name = 'region-tablet-path-input';
const metadataReport = '104e939e2bb8a1c84195f829fd5e586b8bd5de59e61ab7cea94c74a495f5c006';
const captureScript = '3d9644a78d31e84a48f69a4a4a4e18999d2d6a42a3435615ef0c735aa65a0ace';
const dockHash = 'd30a11cbfed8594d4fee7f887c2c90b291e646caddfa7cb5cc7c527a95d3bb3b';
const pathsHash = 'af92c706f412c3376f20090a9b0d2c9ef49cacd6a6901eae8b2ec0bbec3e9b23';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const script = file => hash(fs.readFileSync(join(__dirname, file + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
const root = producer => resolve('artifacts/131', producer, 'reference');
const read = (producer, file) => fs.readFileSync(join(root(producer), file));
const write = (dir, file, bytes) => fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
const kinds = ['travel', 'cut', 'entry'];

function reference(producer, mode, expected) {
 const bytes = read(producer, 'report.json');
 const digest = hash(bytes);
 if (expected) assert.equal(digest, expected);
 const report = JSON.parse(bytes);
 assert.equal(report.sha, sha);
 assert.equal(report.producer, script('assembly-reference'));
 if (producer === name && digest === metadataReport) assert.equal(report.script, captureScript);
 else assert.equal(report.script, script(producer));
 assert.ok(['landscape', 'portrait'].includes(mode));
 const run = report.runs.find(r => r.mode === mode);
 assert.ok(run?.passed && run.hasTouch && run.op === 'parallel' && !run.errors.length);
 return {run, digest, bundle: report.bundle, browser: report.browser, script: report.script};
}

function original(mode) {
 const dock = reference('region-tablet-dock', mode, dockHash);
 const stop = dock.run.states[0];
 assert.equal(stop.state, 'stop');
 assert.equal(stop.project.paths, pathsHash);
 const inspector = 'region-tablet-inspector';
 const file = mode + '-paths.json';
 const bytes = read(inspector, file);
 assert.equal(hash(bytes), pathsHash);
 const paths = JSON.parse(bytes);
 assert.equal(paths.length, 68);
 assert.equal(paths.reduce((n, row) => n + row.length, 0), 10474);
 const inspectorHash = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
 const ref = reference(inspector, mode, inspectorHash);
 assert.equal(ref.bundle, dock.bundle);
 assert.equal(ref.run.paths.file, file);
 assert.equal(ref.run.paths.hash, pathsHash);
 assert.equal(ref.run.paths.jobHash, pathsHash);
 assert.equal(ref.run.paths.bytes, bytes.length);
 assert.ok(ref.run.states.some(s => s.state === 'paths-on' && s.visibility.paths && s.project.paths === pathsHash));
 return {dock, stop, paths, inspectorHash};
}

// Hash the live motion stream and cached sample independently, without exporting
// either as a substitute for the unclipped input to path_preview::sample.
async function observe() {
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  b => b.toString(16).padStart(2, '0')).join('');
 const json = value => digest(new TextEncoder().encode(JSON.stringify(value)));
 const current = sim.result;
 const display = pathDisplayCache.get(current);
 const motions = Array.from(simulationMotionSegments(current));
 const {paths, ...metadata} = current;
 return {
  checked: document.getElementById('sim-show-paths').checked, owner: visibleToolpathResults()[0] === current,
  jobHash: await json(result.paths), pathsHash: await json(paths), metadata: JSON.stringify(metadata),
  motions: await json(motions), sample: await json(display.segments), motionCount: motions.length,
  count: display.count, segments: display.segments.length, simplified: display.simplified,
  stock: await digest(sim.stock.heights), paused: sim.safety.paused, acknowledged: !!sim.safety.checkpoint().acknowledged,
  placement: [sim.index, sim.position.slice()], time: sim.time
 };
}

function match(data, stop) {
 assert.ok(data.checked && data.owner && data.paused && !data.acknowledged);
 assert.equal(data.pathsHash, pathsHash);
 assert.equal(data.jobHash, pathsHash);
 assert.equal(data.time, stop.clock[0]);
 assert.deepEqual(data.placement, stop.placement);
 assert.equal(data.stock, stop.stock[6]);
}

async function capture({record, mode, hasTouch, by, region, progress, page, hit, dir, probe}) {
 if (!hasTouch) return;
 const {stop} = original(mode);
 await by('#sim-speed').press('Home');
 await region.scrollIntoViewIfNeeded();
 await progress.press('End');
 await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
 await hit('#sim-show-paths');
 const {metadata, ...data} = await page.evaluate(observe);
 match(data, stop);
 const file = mode + '-metadata.json';
 record.display = {...data, file, metadataHash: hash(metadata), dockHash};
 if (!probe) write(dir, file, metadata);
 console.log(mode, JSON.stringify(record.display));
}

// Instrument the real renderer's upload as in tests/auto/ui/path-renderer.test.mjs.
// This checks byte packing only, not hardware rendering or pixel parity.
function packed(createPathRenderer, display) {
 assert.equal(endianness(), 'LE');
 const uploads = [];
 const draws = [];
 const gl = new Proxy({
  getParameter: () => 4, getShaderParameter: () => true, getProgramParameter: () => true,
  isContextLost: () => false, NO_ERROR: 0, getError: () => 0,
  get drawingBufferWidth() { return canvas.width; },
  get drawingBufferHeight() { return canvas.height; },
  bufferData: (_, vertices) => uploads.push(Buffer.from(vertices.buffer, vertices.byteOffset, vertices.byteLength)),
  drawArraysInstanced: (_, start, vertices, count) => draws.push(count)
 }, {get(target, key) {
  if (key in target) return target[key];
  if (key === key.toUpperCase()) return key;
  return () => key.startsWith('create') ? {} : undefined;
 }});
 const canvas = {getContext: type => type === 'webgl2' ? gl : null, addEventListener() {}, removeEventListener() {}};
 const renderer = createPathRenderer({canvas});
 const ctx = {canvas: {width: 1, height: 1}, globalAlpha: 1, lineCap: 'butt', globalCompositeOperation: 'source-over',
  getTransform: () => ({a: 1, b: 0, c: 0, d: 1, e: 0, f: 0}), drawImage() {}};
 try {
  assert.equal(renderer.draw(ctx, display, point => point, 1, 1), true, renderer.getStats().reason);
  assert.equal(uploads.length, 1);
  const categories = kinds.map(kind => display.segments.filter(s => s.kind === kind).length);
  assert.deepEqual(draws, categories.filter(Boolean));
  assert.equal(uploads[0].length, 32 + 24 * display.segments.length);
  return {hash: hash(uploads[0]), bytes: uploads[0].length, categories};
 } finally {
  renderer.dispose();
 }
}

// Same pre-clip category predicate as motionDisplayParts, for this single operation.
function category(move, job) {
 if (move.kind === 'rapid') return 0;
 if (move.kind === 'plunge') return 2;
 assert.equal(move.kind, 'cut');
 const end = job.pathRampEnds?.[move.localPathIndex ?? move.pathIndex] ?? 0;
 return Number.isInteger(move.pointIndex) && move.pointIndex > 0 && move.pointIndex <= end ? 2 : 1;
}

async function input(job, moves) {
 const {stockMargins, stockBottom} = await import('../../src/geometry/stock.js');
 const {cutterProfile} = await import('../../src/tools/cutter.js');
 const {modelSize, p} = job;
 assert.equal(p.operation, 'parallel');
 assert.ok(!job.operations && !p.rotaryFinish && !p.cylinderTrace);
 const [mx, my] = stockMargins(p);
 const [w, d] = modelSize;
 const radius = cutterProfile(p).radius;
 const low = [-mx - radius, -my - radius, stockBottom(modelSize, p) - (p.flute ?? 0)];
 const high = [w + mx + radius, d + my + radius, p.top ?? 0];
 const bytes = Buffer.alloc((6 + 7 * moves.length) * 8);
 let offset = 0;
 function push(values) {
  for (const value of values) {
   assert.ok(Number.isFinite(value));
   offset = bytes.writeDoubleLE(value, offset);
  }
 }
 push([...low, ...high]);
 for (const m of moves) {
  assert.equal(m.a.length, 3);
  assert.equal(m.b.length, 3);
  push([...m.a, ...m.b, category(m, job)]);
 }
 assert.equal(offset, bytes.length);
 return bytes;
}

function sourceFor(mode) {
 execFileSync('git', ['diff', '--quiet', sha, '--', 'src', 'scripts/build', 'package.json', 'package-lock.json'], {windowsHide: true});
 const {dock, stop, paths, inspectorHash} = original(mode);
 const recorded = reference(name, mode);
 assert.equal(recorded.bundle, dock.bundle);
 assert.equal(recorded.browser, dock.browser);
 const {display: data} = recorded.run;
 match(data, stop);
 assert.equal(data.dockHash, dockHash);
 assert.equal(data.file, mode + '-metadata.json');
 const raw = read(name, data.file);
 assert.equal(hash(raw), data.metadataHash);
 const job = {...JSON.parse(raw), paths};
 return {recorded, data, job, inspectorHash};
}

// Node and Edge disagree on the full-precision arc stream. Use the engine that
// produced the reference. Both tablet modes must authenticate these exact motions.
async function stream({page, mode, probe}) {
 assert.ok(probe && mode === 'landscape');
 const {data, job} = sourceFor(mode);
 const result = await page.evaluate(job => {
  const motions = Array.from(simulationMotionSegments(job));
  const display = toolpathDisplay(job);
  return {moves: JSON.stringify(motions), sample: JSON.stringify(display.segments)};
 }, job);
 for (const orientation of ['landscape', 'portrait']) {
  const source = sourceFor(orientation);
  assert.equal(source.data.metadataHash, data.metadataHash);
  assert.equal(hash(result.moves), source.data.motions);
  assert.equal(hash(result.sample), source.data.sample);
 }
 write(root(name), 'unclipped.json', result.moves);
 console.log('Edge', hash(result.moves), hash(result.sample));
}

async function prepare(dir, mode) {
 const {recorded, data, job, inspectorHash} = sourceFor(mode);
 const raw = read(name, 'unclipped.json');
 assert.equal(hash(raw), data.motions);
 const moves = JSON.parse(raw);
 assert.equal(moves.length, data.motionCount);
 const bytes = await input(job, moves);
 const {motionDisplayParts} = await import('../../src/ui/path-display.js');
 const {createPathRenderer} = await import('../../src/ui/path-renderer.js');
 // Every fragment is retained here. Reject a simplified fixture rather than
 // duplicating the sampling budgets. Check against the live cached sample.
 assert.equal(data.simplified, false);
 const parts = moves.flatMap(move => motionDisplayParts(move, job));
 const display = {segments: parts, count: parts.length, simplified: false};
 const {count, simplified, segments} = display;
 assert.equal(hash(JSON.stringify(segments)), data.sample);
 assert.deepEqual([count, simplified, segments.length], [data.count, data.simplified, data.segments]);
 assert.equal(hash(JSON.stringify(job.paths)), pathsHash);
 const source = {sha, mode, bundle: recorded.bundle, browser: recorded.browser, producer: script('assembly-reference'),
  script: recorded.script, generator: script(name), report: recorded.digest, dockHash, inspectorHash, pathsHash,
  metadataHash: data.metadataHash, motions: data.motions, sample: data.sample, stock: data.stock};
 const oracle = {source, inputHash: hash(bytes), motionCount: moves.length, count, simplified, segments: segments.length,
  ...packed(createPathRenderer, display)};
 write(dir, mode + '-motion.bin', bytes);
 write(dir, mode + '-motion-oracle.json', JSON.stringify(oracle, null, 2) + '\n');
 return oracle;
}

module.exports = prepare;
module.exports.prepare = prepare;
if (require.main === module) {
 const check = process.argv.includes('--stream') ? stream : capture;
 if (check === stream) assert.deepEqual(process.argv.slice(2), ['--probe', 'landscape', '--stream']);
 else assert.deepEqual(process.argv.slice(2), ['--capture']);
 require('./assembly-reference.cjs')({name, file: __filename, ops: ['parallel'], check}).catch(error => {
  console.error(error);
  process.exitCode = 1;
 });
}
