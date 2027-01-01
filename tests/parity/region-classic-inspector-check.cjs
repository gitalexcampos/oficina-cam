// Strict replay of the frozen classic inspector using observed mouse and keyboard input.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join, resolve, dirname} = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {endianness} = require('node:os');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');

const digests = {
 'region-classic-inspector': '55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca',
 'region-stop': '781e0ea66f703d6613be24a3d7c4204e708c8f0376efc5eb9f15c2d71f0e5002',
 'region-tablet-end': '3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e',
 'region-tablet-light': '5e3fcce96bc1572a4358a9147687b0f3a4ea838f624ce614297164879914e9b1',
 'region-tablet-view': '14eb312e387692f95219fb640755f6439564adb448f5d8adfb8324636d421760',
 'region-resume': '5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773'
};
const inputHash = '521cdc3c46faceb55c71ff64a5d01beb261477fd4e546f44db1faaa7a34dba26';
const packedHash = 'dc0fedfaa191f73f4d68ec23240a0f70ad50300202ec82c2a17d094077050542';
const renderer = 'src/ui/model-renderer.js';
const flow = 'region-classic-inspector';
const stem = 'classic-inspector';
const crop = [260, 188, 1180, 683];
const [left, top, width, height] = crop;
const artifacts = resolve('artifacts/131');
const source = (name, file) => fs.readFileSync(join(artifacts, name, 'reference', file));
const get = name => fs.readFileSync(join(dir, name));
const put = (name, bytes) => fs.writeFileSync(join(dir, name), bytes, {flag: 'wx'});
const scriptHash = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
function reference(name, mode) {
 const raw = source(name, 'report.json');
 assert.equal(hash(raw), digests[name], name);
 const ref = JSON.parse(raw);
 assert.equal(ref.sha, sha);
 assert.equal(ref.script, scriptHash(name));
 assert.equal(ref.producer, scriptHash('assembly-reference'));
 const run = ref.runs.find(row => row.mode === mode && row.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length, name + ' ' + mode);
 return {ref, run};
}

const actionOrder = [
 ['paths-on', 'click', 'paths'], ['focus-view', 'key', 'paths', 'Tab'],
 ['model', 'key', 'view', 'ArrowDown'], ['stock-return', 'key', 'view', 'ArrowUp'],
 ['focus-paths', 'key', 'view', 'Shift+Tab'], ['paths-off', 'key', 'paths', 'Space'],
 ['holder-on', 'click', 'transparent'], ['holder-off', 'key', 'transparent', 'Space'],
 ['scroll-lighting', 'wheel', 'scroll'], ['lighting-open', 'click', 'lighting'],
 ['tool-off', 'click', 'tool'], ['tool-on', 'key', 'tool', 'Space'],
 ['lighting-closed', 'click', 'lighting'], ['inspect-finish', 'click', 'inspect'],
 ['quality-focus', 'key', 'inspect', 'Shift+Tab'], ['return-detailed', 'key', 'quality', 'ArrowUp'],
 ['near-bottom', 'wheel', 'scroll'], ['near-end', 'click', 'end']
];
function actions(run) {
 assert.deepEqual([run.width, run.height, run.hasTouch], [1440, 900, false]);
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...actionOrder.map(row => row[0])]);
 assert.deepEqual(run.tape.map(({state, type, control, key}) => [state, type, control, ...(key ? [key] : [])]), actionOrder);
 const stop = run.states[0];
 assert.deepEqual(stop.canvas, [left, top + 0.296875, 820, height - 0.296875]);
 assert.ok(stop.events.some(event => event.trusted && event.type === 'keydown' &&
  event.key === 'End' && event.control === 'progress'));
 const lines = ['stop'];
 for (const [i, action] of run.tape.entries()) {
  const {state, type, key, control, center, delta} = action;
  const before = run.states[i], after = run.states[i + 1], node = before.nodes[control];
  const events = after.events.filter(event => event.trusted && event.phase === 'capture');
  assert.deepEqual(center, node.center, state);
  if (type === 'key') {
   assert.equal(before.focus.control, control, state);
   const domKey = {'Shift+Tab': 'Tab', Space: ' '}[key] ?? key;
   assert.ok(events.some(event => event.type === 'keydown' && event.control === control && event.key === domKey &&
    !!event.shift === (key === 'Shift+Tab')), state);
   lines.push([state, type, key].join(' '));
   continue;
  }
  const [x, y] = [center[0] - left, center[1] - top];
  assert.ok(node.visible && x >= 0 && x < width && y >= 0 && y < height, state);
  if (type === 'wheel') {
   assert.deepEqual(delta, [0, 3000], state);
   assert.ok(events.some(event => event.type === 'wheel' && event.insideScroll &&
    event.delta[0] === delta[0] && event.delta[1] === delta[1]), state);
   assert.equal(after.nodes.scroll.scroll[1], after.nodes.scroll.scroll[3] - after.nodes.scroll.client[1]);
   lines.push([state, type, x, y, delta[1]].join(' '));
  } else {
   assert.ok(!node.disabled && node.hit?.[4]?.[0], state);
   assert.ok(events.some(event => event.type === 'click' && event.pointer === 'mouse' && event.control === control &&
    event.point.every((point, axis) => Math.abs(point - center[axis]) < 1)), state);
   lines.push([state, type, x, y].join(' '));
  }
 }
 return lines.join('\n') + '\n';
}

function sealInput(name, referenceBytes, optionalPeer, prepare) {
 if (optionalPeer && fs.existsSync(join(dir, optionalPeer))) assert.ok(get(optionalPeer).equals(referenceBytes), optionalPeer);
 if (prepare && !fs.existsSync(join(dir, name))) put(name, referenceBytes);
 assert.ok(get(name).equals(referenceBytes), name);
}
function inputs(run, ref, stop, resume, tablet, prepare) {
 assert.deepEqual(run.setup, stop.setup);
 assert.deepEqual(run.setup.motion, resume.setup.motion.slice(0, run.setup.motion.length));
 const [[feedsFile, feeds]] = require('./region-resume-ui.cjs').inputs(resume);
 sealInput(feedsFile, Buffer.from(feeds), undefined, prepare);
 // region-live-check supplies the original 88 values. Never add classic boxes or solver outcomes.
 const words = get('classic.input').toString().trim().split(/\s+/).map(Number);
 assert.ok(words.length === 88 && words.every(Number.isFinite));
 assert.deepEqual(words.slice(0, 4), [5, ...run.setup.size]);
 assert.deepEqual(words.slice(13, 15), run.states[0].canvas.slice(2));
 assert.deepEqual(words.slice(15, 21), run.states[0].camera.view);
 assert.deepEqual(words.slice(21, 36), [run.setup.diameter, run.setup.step, run.setup.duration,
  ...run.setup.components.flatMap(c => [c.low, c.high, c.radius]), ...run.setup.initial]);
 assert.equal(words[81], run.setup.resolution);

 const {mesh} = tablet.geometry;
 const raw = source('region-tablet-view', mesh.file);
 assert.equal(raw.length, mesh.bytes);
 assert.equal(hash(raw), mesh.hash);

 const readMotion = name => fs.readFileSync(join(artifacts, 'region-tablet-path-input', 'landscape-' + name));
 const oracle = JSON.parse(readMotion('motion-oracle.json'));
 const motion = readMotion('motion.bin');
 const provenance = oracle.source;
 assert.deepEqual([provenance.sha, provenance.bundle, provenance.browser, provenance.producer],
  [sha, ref.bundle, ref.browser, ref.producer]);
 assert.equal(oracle.inputHash, inputHash);
 assert.equal(hash(motion), inputHash);
 assert.equal(oracle.hash, packedHash);
 assert.deepEqual(oracle.categories, [104, 8831, 34]);
 assert.deepEqual([oracle.motionCount, oracle.segments, oracle.simplified], [8935, 8969, false]);
 assert.equal(oracle.bytes, 32 + 24 * oracle.segments);
 assert.equal(provenance.stock, run.states[0].grid.heights.hash);
 for (const state of run.states) {
  assert.equal(state.motion, provenance.pathsHash);
  assert.equal(state.project.paths, provenance.pathsHash);
  assert.deepEqual([state.mesh.hash, state.mesh.bytes, state.mesh.triangles, state.mesh.size, state.mesh.instances],
   [mesh.hash, mesh.bytes, tablet.geometry.triangles, tablet.geometry.size, tablet.geometry.instances]);
 }
 sealInput('classic-motion.bin', motion, 'landscape-motion.bin', prepare);
 sealInput('classic-mesh.f64', raw, 'landscape-mesh.f64', prepare);
 return {raw, oracle};
}

function stock(entry, recorded) {
 const {file, ...metadata} = recorded;
 assert.deepEqual(entry, metadata);
 assert.equal(entry.type, 'Float64Array');
 const bytes = source('region-tablet-end', file);
 assert.equal(bytes.length, entry.length * 8);
 assert.equal(bytes.length, entry.bytes);
 assert.equal(hash(bytes), entry.hash, file);
 return bytes;
}

const rectOrder = ['viewport', 'scroll', 'paths', 'pathsLabel', 'view', 'transparent', 'transparentLabel', 'material',
 'lighting', 'lightingSelect', 'angle', 'contrast', 'tool', 'toolLabel', 'simulateSelected', 'timeline', 'progress', 'play'];
const focusCode = {paths: 1, lighting: 2, tool: 3, transparent: 4};
function expected(state, end, light, cut) {
 const {clock, grid, nodes, camera, project, visibility, focus} = state;
 const profile = end.states.find(row => row.state === state.profile);
 assert.ok(profile && clock.active && clock.panel && !clock.playing && !clock.raf && !clock.acknowledged);
 assert.deepEqual([clock.time, clock.target, clock.duration, clock.paused], [profile.clock.time, profile.clock.target,
  profile.clock.duration, profile.clock.paused], state.state);
 const [index, position] = state.sim.cursor;
 const hit = state.sim.collision;
 assert.deepEqual([hit, index, position], [profile.hit, profile.index, profile.position], state.state);
 const initial = stock(grid.initial, profile.stock.initial);
 const heights = stock(grid.heights, profile.stock.heights);
 assert.equal(grid.heights.length, grid.size[0] * grid.size[1]);
 assert.equal(initial.length, heights.length);
 let max = -Infinity;
 for (let offset = 0; offset < initial.length; offset += 8) max = Math.max(max, initial.readDoubleLE(offset));
 const uniforms = light.states.find(row => JSON.stringify(row.light.appearance) === JSON.stringify(state.appearance))?.uniforms;
 assert.ok(uniforms?.length === 5 && state.appearance.material === 'default', state.state);
 const quality = ['standard', 'detail', 'finish'].indexOf(grid.quality);
 assert.ok(quality >= 0 && state.quality.choice === grid.quality && !grid.region);
 assert.ok(state.view.choice === 'model' || state.view.choice === 'stock');
 const model = state.view.choice === 'model';
 const rect = name => {
  if (!nodes[name].visible) return [-1, -1, -1, -1];
  const [x, y, w, h] = nodes[name].box;
  assert.ok(w > 0 && h > 0, state.state + ' ' + name);
  return [x - left, y - top, w, h];
 };
 const focusOf = key => [+(focus.control === key), +(focus.control === key && focus.ring)];
 const panel = focusCode[focus.control] ?? 0;
 const port = nodes.scroll;
 const values = [clock.time, clock.target, clock.duration, +clock.playing, +clock.paused, +clock.acknowledged,
  index, ...position, +hit[2], hit[3], hit[4], ...grid.size, ...grid.pitch, ...grid.origin, grid.boundsZ[0], max,
  grid.revision, grid.removed, quality, Number(nodes.progress.value), project.revision, project.edits, +project.dirty,
  project.version, +visibility.tool, +visibility.paths, +visibility.limits, +visibility.transparent,
  +visibility.transparencyDisabled, 0, +(state.appearance.lighting === 'raking'), Number(nodes.angle.value),
  Number(nodes.contrast.value), ...focusOf('inspect'), ...focusOf('quality'),
  port.scroll[1], port.scroll[3], port.client[1], ...rect('inspect'), ...rect('quality'), ...rect('region'), ...rect('alert'),
  ...camera.view, ...camera.projected.flat(), ...uniforms, ...focusOf('end'), ...rect('end'), ...rect('note')];
 assert.equal(values.length, 88);
 // The reference records the renderer counters cumulatively. A selected model uses its own draw and
 // still observes the path flag. The holder's overlay flag means transparency in the painted frame.
 values.push(+state.lightingOpen, +model, +model, +visibility.paths, +visibility.tool,
  +(visibility.transparent && visibility.tool), panel, +(!!panel && focus.ring), ...focusOf('view'),
  ...rectOrder.flatMap(rect));
 assert.ok(values.length === 170 && values.every(Number.isFinite), state.state);

 const warning = state.sim.warning;
 // The separate movement label is derived from the frozen motion prefix, not DOM text.
 assert.ok(cut.kind === 'cut' && clock.time >= cut.start && clock.time < cut.end, state.state);
 const labels = [nodes.time.text, nodes.position.text, nodes.volume.text, nodes.state.text, nodes.play.text,
  warning[1], warning[2], nodes.percent.text, warning[6], 'G1 · corte', nodes.detail.text, nodes.note.text, state.view.text];
 assert.ok(labels.every(label => typeof label === 'string'));
 return {values, labels};
}

function checkLine(name, line, oracle) {
 const parts = line.split('|');
 assert.equal(parts.length, 3, name);
 assert.equal(parts[0], name);
 const fields = parts[1].split(' ');
 const values = fields.map(Number);
 const labels = parts[2].split('\t');
 assert.ok(fields.every(Boolean) && values.every(Number.isFinite), name);
 assert.equal(values.length, 170, name);
 assert.equal(labels.length, 13, name);
 const differences = oracle.values.flatMap((v, n) => values[n] === v ? [] : [[n, v, values[n]]]);
 for (const [i, text] of oracle.labels.entries()) {
  if (labels[i] !== text) differences.push(['text' + i, text, labels[i]]);
 }
 if (differences.length) console.log('DRIFT', name, differences.length, differences.slice(0, 14));
 return {state: name, values, labels, differences};
}

function referenceImage(state, PNG) {
 const bytes = source(flow, state.shot.file);
 assert.equal(hash(bytes), state.shot.hash, state.state);
 const image = PNG.sync.read(bytes);
 assert.deepEqual([image.width, image.height, 1], state.screen);
 return image;
}

function pairs(run, route, PNG) {
 return run.states.map(state => {
  const image = referenceImage(state, PNG);
  const area = new PNG({width, height});
  PNG.bitblt(image, area, ...crop, 0, 0);
  const leftBytes = PNG.sync.write(area);
  return pair({ref: () => leftBytes, get, put, hash, PNG}, 'Classic-Inspector', stem + '-' + state.state + '.' + route,
   {file: state.shot.file, hash: hash(leftBytes)});
 });
}

function canvasChanges(run, route, PNG) {
 const transitions = [['focus-view', 'model'], ['model', 'stock-return'], ['stop', 'paths-on'],
  ['paths-on', 'paths-off'], ['paths-off', 'holder-on'], ['holder-on', 'holder-off'],
  ['lighting-open', 'tool-off'], ['tool-off', 'tool-on'], ['lighting-closed', 'inspect-finish']];
 return transitions.map(([from, to]) => {
  const [a, b] = [from, to].map(key => run.states.find(state => state.state === key));
  assert.notEqual(a.frame[2], b.frame[2], from + ' → ' + to);
  // Only canvas RGB, above the timeline and before the right inspector edge.
  const roi = [0, 0, Math.floor(a.canvas[2]), Math.floor(a.nodes.timeline.box[1] - top)];
  const count = (images, x, y) => {
   const [first, second] = images.map(image => {
    const sub = new PNG({width: roi[2], height: roi[3]});
    PNG.bitblt(image, sub, x, y, roi[2], roi[3], 0, 0);
    return sub.data;
   });
   let changed = 0;
   for (let i = 0; i < first.length; i += 4) {
    if ((first.readUInt32LE(i) & 0xffffff) !== (second.readUInt32LE(i) & 0xffffff)) changed++;
   }
   return changed;
  };
  const original = count([a, b].map(state => referenceImage(state, PNG)), left, top);
  const candidate = count([from, to].map(state => {
   const img = PNG.sync.read(get(stem + '-' + state + '.' + route + '.png'));
   assert.deepEqual([img.width, img.height], [width, height]);
   return img;
  }), 0, 0);
  assert.ok(original > 0 && candidate > 0, from + ' → ' + to + ' canvas RGB');
  return {from, to, roi, original, candidate};
 });
}

async function main() {
 assert.equal(endianness(), 'LE');
 const {run, ref} = reference(flow, 'classic');
 const linked = (name, mode) => {
  const prior = reference(name, mode);
  for (const key of ['bundle', 'producer', 'browser']) assert.equal(prior.ref[key], ref[key], name);
  return prior.run;
 };
 const end = linked('region-tablet-end', 'landscape');
 const light = linked('region-tablet-light', 'landscape');
 const view = linked('region-tablet-view', 'landscape');
 const tape = actions(run);
 const rows = run.states.map(state => expected(state, end, light, run.setup.motion[2]));
 const prepare = process.argv.includes('--prepare');
 const {raw, oracle} = inputs(run, ref, linked('region-stop', 'classic'), linked('region-resume', 'classic'), view, prepare);
 if (prepare) {
  put(stem + '.actions', tape);
  console.log(stem, rows.length, 'states', hash(tape));
  return;
 }
 assert.equal(get(stem + '.actions').toString(), tape);
 execFileSync('git', ['diff', '--quiet', sha, '--', renderer], {windowsHide: true});
 const {modelRendererMesh} = await import(pathToFileURL(resolve(renderer)).href);
 const triangles = Array.from({length: view.geometry.triangles}, (_, i) =>
  Array.from({length: 9}, (_, j) => raw.readDoubleLE((i * 9 + j) * 8)));
 const model = modelRendererMesh({triangles});
 const mesh = Buffer.from(model.vertices.buffer, model.vertices.byteOffset, model.vertices.byteLength);
 assert.equal(model.vertexCount, 3 * triangles.length);
 assert.equal(mesh.length, model.vertexCount * 24);
 const web = process.argv.includes('--web-samples');
 const probe = process.argv.includes('--probe');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 assert.ok(['native', 'web', 'gl', 'absent'].includes(route) && (route !== 'native') === web);
 const extension = '.' + route;
 const gpu = get(stem + extension + '.packed');
 assert.equal(gpu.length, oracle.bytes);
 assert.equal(hash(gpu), oracle.hash);
 assert.ok(get(stem + extension + '.mesh').equals(mesh), 'uploaded mesh vertices and normals');
 const lines = get(stem + extension + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
 assert.equal(lines.length, rows.length);
 const observations = run.states.map((state, i) => {
  const raw = get(stem + '-' + state.state + extension + (web ? '.sha256' : '.bin'));
  if (!web) assert.equal(raw.length, state.grid.heights.bytes, state.state);
  const heights = web ? raw.toString() : hash(raw);
  assert.equal(heights, state.grid.heights.hash, state.state);
  return {...checkLine(state.state, lines[i], rows[i]), heights};
 });
 if (!probe) {
  const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
  const images = pairs(run, route, PNG);
  const colors = canvasChanges(run, route, PNG);
  put(stem + extension + '.json', JSON.stringify({sha, route, crop, mesh: hash(mesh), packed: packedHash,
   references: digests, observations, images, colors}, null, 2) + '\n');
 }
 assert.equal(observations.filter(row => row.differences.length).length, 0, 'classic states with divergences');
 console.log(stem, route, observations.length, 'states');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
