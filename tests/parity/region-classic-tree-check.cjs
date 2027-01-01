// Compare the classic project tree while the real assembly simulation stays at its first pause.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join, resolve, dirname} = require('node:path');
const {pathToFileURL} = require('node:url');
const {execFileSync} = require('node:child_process');
const {endianness} = require('node:os');
const {dir, sha, hash} = require('./region-origin-surface-input.cjs');
const pair = require('./viewport-pair.cjs');

const stem = 'classic-tree';
const flow = 'region-' + stem;
const crop = [0, 153, 1440, 718];
const [left, top, width, height] = crop;
const artifacts = resolve('artifacts/131');
const renderer = 'src/ui/model-renderer.js';
const expectedPacked = 'dc0fedfaa191f73f4d68ec23240a0f70ad50300202ec82c2a17d094077050542';
const expectedMotionInput = '521cdc3c46faceb55c71ff64a5d01beb261477fd4e546f44db1faaa7a34dba26';
const unitsDigest = 'b31a54510cd353185cb07ea11caeb6323f7966c9a56769101db9db3672579527';
const digests = {
 'region-classic-tree': '816081e5ce13b0b785d0a354ee3437e19a195bac6b9fb43a939b7732fc03e260',
 'region-classic-inspector': '55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca',
 'region-tablet-view': '14eb312e387692f95219fb640755f6439564adb448f5d8adfb8324636d421760',
 'region-tablet-end': '3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e',
 'region-tablet-light': '5e3fcce96bc1572a4358a9147687b0f3a4ea838f624ce614297164879914e9b1',
 'region-resume': '5f710957d2efac1c5d289fe38ded30d9b6673b2bd67f71bf07e5e0f33cc54773'
};
const source = (name, file) => fs.readFileSync(join(artifacts, name, 'reference', file));
const get = name => fs.readFileSync(join(dir, name));
const put = (name, buffer) => fs.writeFileSync(join(dir, name), buffer, {flag: 'wx'});
const scriptHash = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));

function reference(name, mode) {
 const bytes = source(name, 'report.json');
 assert.equal(hash(bytes), digests[name], name);
 const report = JSON.parse(bytes);
 assert.deepEqual([report.sha, report.producer, report.script], [sha, scriptHash('assembly-reference'), scriptHash(name)]);
 const run = report.runs.find(item => item.mode === mode && item.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length, name);
 return {report, run};
}

const sections = ['root', 'config', 'models', 'operations'];
const actionsOrder = [
 ['root-close', 'click', 'root'], ['root-open', 'key', 'root', 'Enter'],
 ['unit-focus', 'key', 'root', 'Tab'], ['root-focus', 'key', 'unit', 'Shift+Tab'],
 ['models-close', 'click', 'models'], ['operations-close', 'click', 'operations'],
 ['config-close', 'click', 'config'], ['nested-close', 'click', 'root'],
 ['nested-open', 'key', 'root', 'Enter'], ['config-open', 'click', 'config'],
 ['config-reclose', 'key', 'config', 'Space'], ['config-reopen', 'key', 'config', 'Enter'],
 ['models-open', 'click', 'models'], ['models-reclose', 'key', 'models', 'Enter'],
 ['models-reopen', 'key', 'models', 'Space'], ['operations-open', 'click', 'operations'],
 ['operations-reclose', 'key', 'operations', 'Space'], ['operations-reopen', 'key', 'operations', 'Enter']
];

const unitOrder = [
 ['unit-root-close', 'click', 'root'], ['unit-root-open', 'key', 'root', 'Enter'],
 ['unit-ready', 'key', 'root', 'Tab'], ['unit-in', 'key', 'unit', 'ArrowDown'],
 ['unit-mm', 'key', 'unit', 'ArrowUp']
];

function includeUnits(run) {
 const bytes = source(flow, 'units.json');
 assert.equal(hash(bytes), unitsDigest);
 const appendix = JSON.parse(bytes);
 assert.deepEqual([appendix.mode, appendix.reference, appendix.from], ['classic', run.reference, run.states.at(-1).state]);
 assert.ok(appendix.states.every(row => !row.dialogs.length && !row.output.length));
 return {...run, tape: [...run.tape, ...appendix.tape], states: [...run.states, ...appendix.states]};
}

function tape(run) {
 assert.deepEqual([run.width, run.height, run.hasTouch], [1440, 900, false]);
 const order = [...actionsOrder, ...unitOrder];
 assert.deepEqual(run.tape.map(({state, type, control, key}) => [state, type, control, ...(key ? [key] : [])]), order);
 assert.deepEqual(run.states.map(row => row.state), ['stop', ...order.map(row => row[0])]);
 const stop = run.states[0];
 assert.ok(stop.events.some(event => event.trusted && event.type === 'keydown' && event.key === 'End' &&
  event.control === 'progress'));
 const actions = ['stop'];
 const final = run.states.at(-1);
 assert.deepEqual(final.disclosure, stop.disclosure);
 for (const key of sections) assert.deepEqual(final.nodes[key].box, stop.nodes[key].box, key);
 assert.deepEqual(run.states.slice(-5).map(row => row.project.revision - stop.project.revision), [0, 0, 0, 1, 2]);
 for (const [i, entry] of run.tape.entries()) {
  const {state, type, key, control, center} = entry;
  const previous = run.states[i], current = run.states[i + 1];
  const node = previous.nodes[control];
  assert.deepEqual(center, node.center, state);
  const disclosure = [...previous.disclosure];
  if (type === 'click' || ['Space', 'Enter'].includes(key)) {
   const index = sections.indexOf(control);
   assert.ok(index >= 0, state);
   disclosure[index] = !disclosure[index];
  }
  assert.deepEqual(current.disclosure, disclosure, state);
  const focused = ['unit-focus', 'unit-ready'].includes(state) ? 'unit' : state === 'root-focus' ? 'root' : control;
  assert.deepEqual([current.focus.control, current.focus.ring], [focused, type === 'key'], state);
  const units = state === 'unit-in' ? 'in' : 'mm';
  assert.equal(current.nodes.unit.value, units, state);
  const events = current.events.filter(event => event.phase === 'capture' && event.trusted);
  const switches = current.events.filter(event => ['input', 'change'].includes(event.type));
  if (['unit-in', 'unit-mm'].includes(state)) {
   assert.deepEqual(switches.map(event => [event.type, event.phase, event.control, event.value, event.trusted]),
    ['input', 'change'].flatMap(type => ['capture', 'bubble'].map(phase => [type, phase, 'unit', units, true])), state);
   assert.deepEqual([current.nodes.treeUnits.text, current.nodes.workUnits.text], [units, units.toUpperCase()], state);
  } else {
   assert.deepEqual(switches, [], state);
  }
  const keys = {'Shift+Tab': 'Tab', Space: ' '};
  if (type === 'key') {
   assert.equal(previous.focus.control, control, state);
   assert.ok(events.some(event => event.control === control && event.type === 'keydown' &&
    event.key === (keys[key] ?? key) && !!event.shift === (key === 'Shift+Tab')), state);
   actions.push([state, type, key].join(' '));
  } else {
   assert.equal(type, 'click');
   const x = center[0] - left, y = center[1] - top;
   assert.ok(node.visible && !node.disabled && node.hit?.[4]?.[0] && x >= 0 && y >= 0 && x < width && y < height, state);
   assert.ok(events.some(event => event.control === control && event.type === 'click' && event.pointer === 'mouse' &&
    event.point.every((value, axis) => Math.abs(value - center[axis]) < 1)), state);
   actions.push([state, type, x, y].join(' '));
  }
 }
 return actions.join('\n') + '\n';
}

function sealInput(name, bytes, peer, prepare) {
 if (peer && fs.existsSync(join(dir, peer))) assert.ok(get(peer).equals(bytes), peer);
 if (prepare && !fs.existsSync(join(dir, name))) put(name, bytes);
 assert.ok(get(name).equals(bytes), name);
}

function checkedInputs(run, report, inspector, view, resume, prepare) {
 assert.deepEqual(run.setup, inspector.setup);
 assert.deepEqual(run.setup.motion, resume.setup.motion.slice(0, run.setup.motion.length));
 const [[feedsFile, feeds]] = require('./region-resume-ui.cjs').inputs(resume);
 sealInput(feedsFile, Buffer.from(feeds), undefined, prepare);
 // Original 88-field region-live fixture. Keep the frozen logic inputs independent of tree actions.
 const input = get('classic.input').toString().trim().split(/\s+/).map(Number);
 assert.ok(input.length === 88 && input.every(Number.isFinite));
 assert.deepEqual(input.slice(0, 4), [5, ...run.setup.size]);
 assert.deepEqual(input.slice(13, 21), [...run.states[0].canvas.slice(2), ...run.states[0].camera.view]);
 assert.deepEqual(input.slice(21, 36), [run.setup.diameter, run.setup.step, run.setup.duration,
  ...run.setup.components.flatMap(component => [component.low, component.high, component.radius]), ...run.setup.initial]);
 assert.equal(input[81], run.setup.resolution);
 const mesh = view.geometry.mesh;
 const raw = source('region-tablet-view', mesh.file);
 assert.equal(raw.length, mesh.bytes);
 assert.equal(hash(raw), mesh.hash);
 const motion = ext => fs.readFileSync(join(artifacts, 'region-tablet-path-input', 'landscape-motion' + ext));
 const oracle = JSON.parse(motion('-oracle.json'));
 const data = motion('.bin');
 assert.equal(oracle.hash, expectedPacked);
 assert.equal(oracle.inputHash, expectedMotionInput);
 assert.equal(hash(data), expectedMotionInput);
 assert.deepEqual(oracle.categories, [104, 8831, 34]);
 assert.deepEqual([oracle.segments, oracle.simplified], [8969, false]);
 assert.equal(oracle.bytes, oracle.segments * 24 + 32);
 const provenance = oracle.source;
 assert.deepEqual([provenance.sha, provenance.bundle, provenance.browser, provenance.producer],
  [sha, report.bundle, report.browser, report.producer]);
 const [stop] = run.states;
 assert.equal(stop.grid.heights.hash, provenance.stock);
 for (const row of run.states) {
  assert.deepEqual(row.mesh, stop.mesh, row.state);
  assert.equal(row.motion, provenance.pathsHash, row.state);
  assert.equal(row.project.paths, provenance.pathsHash, row.state);
  assert.deepEqual([row.mesh.hash, row.mesh.bytes, row.mesh.triangles, row.mesh.size, row.mesh.instances],
   [mesh.hash, mesh.bytes, view.geometry.triangles, view.geometry.size, view.geometry.instances]);
 }
 sealInput('classic-motion.bin', data, 'landscape-motion.bin', prepare);
 sealInput('classic-mesh.f64', raw, 'landscape-mesh.f64', prepare);
 return {raw, oracle};
}

function checkedStock(entry, prior) {
 const {file, ...metadata} = prior;
 assert.deepEqual(entry, metadata);
 const bytes = source('region-tablet-end', file);
 assert.equal(entry.type, 'Float64Array');
 assert.equal(bytes.length, entry.bytes);
 assert.equal(bytes.length, entry.length * 8);
 assert.equal(hash(bytes), entry.hash);
 return bytes;
}

const inspectorRects = ['viewport', 'scroll', 'paths', 'pathsLabel', 'view', 'transparent', 'transparentLabel', 'material',
 'lighting', 'lightingSelect', 'angle', 'contrast', 'tool', 'toolLabel', 'simulateSelected', 'timeline', 'progress', 'play'];
function rect(node) {
 if (!node.visible) return [-1, -1, -1, -1];
 const [x, y, w, h] = node.box;
 assert.ok(w > 0 && h > 0);
 return [x - left, y - top, w, h];
}
function scroll(node) {
 return [node.scroll[1], node.scroll[3], node.client[1]];
}
function translatedState(row, baseline, max, uniforms) {
 const {clock, sim, nodes, focus, grid, camera, project, visibility} = row;
 assert.deepEqual(clock, baseline.clock, row.state + ' clock');
 assert.deepEqual(sim.cursor, baseline.sim.cursor, row.state + ' cursor');
 assert.deepEqual(sim.collision, baseline.sim.collision, row.state + ' collision');
 const unitChange = ['unit-in', 'unit-mm'].includes(row.state);
 if (row.state === 'unit-in') {
  const [level, title, , missing, , activity, contact] = sim.warning;
  const [baseLevel, baseTitle, , baseMissing, , baseActivity, baseContact] = baseline.sim.warning;
  assert.deepEqual([level, title, missing, activity, contact], [baseLevel, baseTitle, baseMissing, baseActivity, baseContact]);
  assert.notEqual(sim.warning[2], baseline.sim.warning[2]);
  assert.notEqual(sim.warning[4], baseline.sim.warning[4]);
 } else {
  assert.deepEqual(sim.warning, baseline.sim.warning, row.state + ' alert');
 }
 assert.deepEqual(grid, baseline.grid, row.state + ' grid');
 for (const key of ['camera', 'appearance', 'quality', 'view', 'visibility']) {
  assert.deepEqual(row[key], baseline[key], row.state + ' ' + key);
 }
 assert.deepEqual(project, {...baseline.project,
  revision: baseline.project.revision + (unitChange ? (row.state === 'unit-in' ? 1 : 2) : 0)}, row.state + ' project');
 assert.deepEqual(row.frame.slice(0, 2), baseline.frame.slice(0, 2), row.state + ' canvas size');
 assert.ok(clock.paused && !clock.acknowledged && !clock.playing && !clock.raf);
 assert.ok(row.identity.every(Boolean), row.state);
 assert.ok(!visibility.paths && visibility.tool && visibility.limits && !visibility.transparent &&
  !visibility.transparencyDisabled && row.view.choice === 'stock' && !row.lightingOpen);
 assert.equal(grid.quality, 'detail');
 const [index, position] = sim.cursor;
 const hit = sim.collision;
 const focusOf = name => [+(focus.control === name), +(focus.control === name && focus.ring)];
 const values = [
  clock.time, clock.target, clock.duration, +clock.playing, +clock.paused, +clock.acknowledged,
  index, ...position, +hit[2], hit[3], hit[4], ...grid.size, ...grid.pitch, ...grid.origin, grid.boundsZ[0], max,
  grid.revision, grid.removed, 1, Number(nodes.progress.value), project.revision, project.edits, +project.dirty,
  project.version, +visibility.tool, +visibility.paths, +visibility.limits, +visibility.transparent,
  +visibility.transparencyDisabled, 0, +(row.appearance.lighting === 'raking'), Number(nodes.angle.value),
  Number(nodes.contrast.value), ...focusOf('inspect'), ...focusOf('quality'), ...scroll(nodes.scroll),
  ...['inspect', 'quality', 'region', 'alert'].flatMap(key => rect(nodes[key])),
  ...camera.view, ...camera.projected.flat(), ...uniforms, ...focusOf('end'), ...rect(nodes.end), ...rect(nodes.note)
 ];
 assert.equal(values.length, 88);
 // This route leaves the inspector untouched: stock and opaque tool remain visible.
 values.push(0, 0, 0, 0, 1, 0, 0, 0, ...focusOf('view'), ...inspectorRects.flatMap(key => rect(nodes[key])));
 assert.equal(values.length, 170);
 assert.ok(row.disclosure.length === sections.length && row.disclosure.every(value => typeof value === 'boolean'));
 const treeFocus = [...sections, 'unit'].indexOf(focus.control) + 1;
 assert.ok(treeFocus > 0 || focus.control === 'progress', row.state + ' ' + focus.control);
 values.push(...row.disclosure.map(Number), treeFocus, +(treeFocus > 0 && focus.ring), ...scroll(nodes.treeScroll),
  ...['treeScroll', ...sections].flatMap(key => rect(nodes[key])));
 assert.ok(values.length === 199 && values.every(Number.isFinite), row.state);
 const warning = sim.warning;
 const labels = [nodes.time.text, nodes.position.text, nodes.volume.text, nodes.state.text, nodes.play.text,
  warning[1], warning[2], nodes.percent.text, warning[6], 'G1 · corte', nodes.detail.text, nodes.note.text, row.view.text];
 assert.ok(labels.every(label => typeof label === 'string'));
 return {values, labels};
}

function compare(state, line, oracle) {
 const chunks = line.split('|');
 assert.equal(chunks.length, 3, state);
 assert.equal(chunks[0], state);
 const fields = chunks[1].split(' ');
 const values = fields.map(Number);
 const labels = chunks[2].split('\t');
 assert.ok(fields.every(Boolean) && values.length === 199 && values.every(Number.isFinite), state);
 assert.equal(labels.length, 13, state);
 const differences = oracle.values.flatMap((value, i) => value === values[i] ? [] : [[i, value, values[i]]]);
 differences.push(...oracle.labels.flatMap((value, i) => value === labels[i] ? [] : [['label-' + i, value, labels[i]]]));
 if (differences.length) console.log('DRIFT', state, differences.length, differences.slice(0, 14));
 return {state, values, labels, differences};
}

function images(run, route, PNG) {
 return run.states.map(state => {
  const bytes = source(flow, state.shot.file);
  assert.equal(hash(bytes), state.shot.hash);
  const full = PNG.sync.read(bytes);
  assert.deepEqual([full.width, full.height, 1], state.screen);
  const cut = new PNG({width, height});
  PNG.bitblt(full, cut, ...crop, 0, 0);
  const buffer = state.workspace ? source(flow, state.workspace.file) : PNG.sync.write(cut);
  if (state.workspace) {
   assert.equal(hash(buffer), state.workspace.hash, state.state);
   const workspace = PNG.sync.read(buffer);
   assert.deepEqual([workspace.width, workspace.height], [width, height], state.state);
   assert.ok(workspace.data.equals(cut.data), state.state + ' workspace crop');
  }
  return pair({ref: () => buffer, get, put, hash, PNG}, 'Classic-Tree', stem + '-' + state.state + '.' + route,
   {file: state.workspace?.file ?? state.shot.file, hash: hash(buffer)});
 });
}

function unitImages(run, route, PNG) {
 const states = run.states.slice(-3);
 const originals = states.map(state => {
  const bytes = source(flow, state.shot.file);
  assert.equal(hash(bytes), state.shot.hash);
  return PNG.sync.read(bytes);
 });
 const actual = states.map(state => PNG.sync.read(get(stem + '-' + state.state + '.' + route + '.png')));
 const comparePixels = (first, second, [x, y, w, h]) => {
  let different = 0;
  for (let row = y; row < y + h; row++) {
   for (let column = x; column < x + w; column++) {
    const i = (row * first.width + column) * 4;
    const j = (row * second.width + column) * 4;
    if ((first.data.readUInt32LE(i) & 0xffffff) !== (second.data.readUInt32LE(j) & 0xffffff)) different++;
   }
  }
  return different;
 };
 return ['unit', 'treeUnits', 'workUnits', 'treeTitle', 'worktitle'].map(control => {
  const boxes = states.map(state => state.nodes[control].box);
  assert.ok(states.every(state => state.nodes[control].visible && state.nodes[control].text));
  const x = Math.floor(Math.min(...boxes.map(box => box[0])));
  const y = Math.floor(Math.min(...boxes.map(box => box[1])));
  const r = Math.ceil(Math.max(...boxes.map(box => box[0] + box[2])));
  const b = Math.ceil(Math.max(...boxes.map(box => box[1] + box[3])));
  const screen = [x, y, r - x, b - y];
  const workspace = [x - left, y - top, r - x, b - y];
  assert.ok(x >= left && r <= left + width && y >= top && b <= top + height);
  const transitions = [1, 2].map(i => {
   const reference = comparePixels(originals[i - 1], originals[i], screen);
   const candidate = comparePixels(actual[i - 1], actual[i], workspace);
   // These three controls change their displayed unit. Titles have separate measurements
   // because a genuine layout difference is more informative than a pixel threshold.
   if (['unit', 'treeUnits', 'workUnits'].includes(control)) {
    assert.ok(reference > 0 && candidate > 0, control + ' ' + states[i].state + ' visible unit change');
   }
   return {state: states[i].state, reference, candidate};
  });
  return {control, workspace, text: states.map(state => state.nodes[control].text),
   selected: states.map(state => state.nodes[control].value), transitions};
 });
}

async function main() {
 assert.equal(endianness(), 'LE');
 const {run: tree, report} = reference(flow, 'classic');
 const run = includeUnits(tree);
 const linked = (name, mode) => {
  const prior = reference(name, mode);
  for (const key of ['browser', 'bundle', 'producer']) assert.equal(prior.report[key], report[key], name);
  return prior.run;
 };
 const inspector = linked('region-classic-inspector', 'classic');
 const end = linked('region-tablet-end', 'landscape').states.find(row => row.state === 'stop');
 const light = linked('region-tablet-light', 'landscape');
 const view = linked('region-tablet-view', 'landscape');
 const resume = linked('region-resume', 'classic');
 const [stop] = run.states;
 const [baseline] = inspector.states;
 assert.deepEqual([stop.nodes.main.box[0], Math.floor(stop.nodes.main.box[1]), stop.nodes.main.box[2],
  Math.ceil(stop.nodes.main.box[1] + stop.nodes.main.box[3]) - top], crop);
 assert.deepEqual(stop.canvas, baseline.canvas);
 // The first mouse click leaves the canvas. All subsequent tree actions share the same scene pixels.
 const exitHash = run.states[1].frame[2];
 assert.notEqual(stop.frame[2], exitHash);
 assert.ok(run.states.slice(1, -2).every(row => row.frame[2] === exitHash));
 assert.notEqual(run.states.at(-2).frame[2], exitHash);
 assert.notEqual(run.states.at(-1).frame[2], run.states.at(-2).frame[2]);
 assert.equal(stop.grid.heights.length, stop.grid.size[0] * stop.grid.size[1]);
 checkedStock(stop.grid.heights, end.stock.heights);
 const initial = checkedStock(stop.grid.initial, end.stock.initial);
 let max = -Infinity;
 for (let offset = 0; offset < initial.length; offset += 8) max = Math.max(max, initial.readDoubleLE(offset));
 const uniforms = light.states.find(row => JSON.stringify(row.light.appearance) === JSON.stringify(stop.appearance))?.uniforms;
 assert.ok(Number.isFinite(max) && uniforms?.length === 5 && stop.appearance.material === 'default');
 const cut = run.setup.motion[2];
 assert.ok(cut.kind === 'cut' && stop.clock.time >= cut.start && stop.clock.time < cut.end);
 const expected = run.states.map(state => translatedState(state, baseline, max, uniforms));
 const recording = tape(run);
 const prepare = process.argv.includes('--prepare');
 const {raw, oracle} = checkedInputs(run, report, inspector, view, resume, prepare);
 if (prepare) {
  put(stem + '.actions', recording);
  console.log(stem, expected.length, 'states', hash(recording));
  return;
 }
 assert.equal(get(stem + '.actions').toString(), recording);
 const web = process.argv.includes('--web-samples');
 const route = web ? process.env.OFICINA_LIVE_BACKEND : 'native';
 const probe = process.argv.includes('--probe');
 assert.ok(web ? ['web', 'gl', 'absent'].includes(route) : route === 'native');
 const output = stem + '.' + route;
 const heights = get(output + (web ? '.sha256' : '.bin'));
 if (!web) assert.equal(heights.length, stop.grid.heights.bytes);
 const stockHash = web ? heights.toString() : hash(heights);
 assert.equal(stockHash, stop.grid.heights.hash);
 const packed = get(output + '.packed');
 assert.equal(packed.length, oracle.bytes);
 assert.equal(hash(packed), expectedPacked);
 execFileSync('git', ['diff', '--quiet', sha, '--', renderer], {windowsHide: true});
 const {modelRendererMesh} = await import(pathToFileURL(resolve(renderer)).href);
 const triangles = Array.from({length: view.geometry.triangles}, (_, i) =>
  Array.from({length: 9}, (_, j) => raw.readDoubleLE((i * 9 + j) * 8)));
 const model = modelRendererMesh({triangles});
 const mesh = Buffer.from(model.vertices.buffer, model.vertices.byteOffset, model.vertices.byteLength);
 assert.equal(mesh.length, triangles.length * 3 * 24);
 assert.ok(get(output + '.mesh').equals(mesh), 'uploaded model geometry');
 const lines = get(output + '.txt').toString().replace(/\r?\n$/, '').split(/\r?\n/);
 assert.equal(lines.length, expected.length);
 const observations = run.states.map((state, i) => compare(state.state, lines[i], expected[i]));
 if (!probe) {
  const {PNG} = require(join(dirname(require.resolve('playwright-core/package.json')), 'lib/utilsBundle.js'));
  const shots = images(run, route, PNG);
  put(output + '.json', JSON.stringify({sha, crop, route, digests, stockHash, mesh: hash(mesh),
   packed: expectedPacked, unitsDigest, observations, shots, unitImages: unitImages(run, route, PNG)}, null, 2) + '\n');
 }
 assert.equal(observations.filter(row => row.differences.length).length, 0, 'classic tree states with divergences');
 console.log(output, observations.length, 'states');
}

main().catch(error => {
 console.error(error);
 process.exitCode = 1;
});
