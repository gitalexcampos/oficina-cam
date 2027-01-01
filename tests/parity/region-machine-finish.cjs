// @ts-check
// REG-ZERO-36. Illustrative XYZ display across two rebuilds and an unacknowledged second contact.
// Execute via node tests/parity/region-machine-finish.cjs [--probe classic|landscape|portrait].
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {endianness} = require('node:os');
const reference = require('./assembly-reference.cjs');
const reports = {
 'region-machine-display': '5dca656a777dd17dab973c783e0f3e6a51937f75a8bb706f05d9c6e9f97f8b22',
 'region-tablet-end': '3f8e31b7dc9f6bd328c686cef8529de9df075192acb44d3c9193fbdb6c37568e'
};

// JSON archives lose the sign of zero. Record origin sign bits separately; binary buffers are always hashed as-is.
const archived = value => JSON.parse(JSON.stringify(value));

function prior({dir, hash}, name, mode) {
 const raw = fs.readFileSync(join(dir, '..', '..', name, 'reference', 'report.json'));
 assert.equal(hash(raw), reports[name]);
 const data = JSON.parse(raw.toString());
 const script = key => hash(fs.readFileSync(join(__dirname, key + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(data.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(data.script, script(name));
 assert.equal(data.producer, script('assembly-reference'));
 const run = data.runs.find(r => r.mode === mode && r.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length);
 return run;
}

const selectors = {
 machine: '#sim-machine', machineLabel: '#sim-machine-label', machineRow: 'label:has(> #sim-machine)',
 machineInfo: '#sim-machine-info', machineRun: '#sim-machine-run', machineResult: '#sim-machine-result', machineGo: '#sim-machine-go',
 main: 'main', viewport: '.viewport', canvas: '#view', inspector: '.app-inspector', scroll: '.inspector-content',
 view: '#sim-view', paths: '#sim-show-paths', pathsLabel: 'label:has(> #sim-show-paths)',
 transparent: '#sim-transparent', transparentLabel: 'label:has(> #sim-transparent)', material: '#sim-material',
 tool: '#sim-show-tool', toolLabel: 'label:has(> #sim-show-tool)', lighting: '.sim-lighting > summary',
 lightingSelect: '#sim-lighting', angle: '#sim-light-angle', contrast: '#sim-contrast', simulateSelected: '#simulate-program',
 warning: '#sim-safety', alert: '.sim-alert-message', contact: '#sim-contact', timeline: '#sim-timeline', progress: '#sim-progress',
 play: '#sim-play', speed: '#sim-speed', time: '#sim-time', position: '#sim-position', volume: '#sim-volume', state: '#sim-state',
 percent: '#sim-percent', detail: '#sim-detail', inspect: '#sim-inspect', quality: '#sim-quality', region: '#sim-region',
 end: '#sim-end', note: '#sim-note', limits: '#showlimits', globalPaths: '#showpath', cube: '.view-cube',
};

// Keep setup inputs distinct from all observed outputs; no machine library or file contents.
function setup() {
 if (selectedMachine.name !== 'CNC XYZ + A' || machineLibraryUI?.modelId() ||
  stockRenderer.machine.table?.saved() || fixtureManager.getFixtures().length ||
  sim.indexed || sim.cylindrical || sim.displayStock || sim.stock.region || !sim.safety.paused ||
  document.getElementById('assembly-mode').value !== 'fixed') throw Error('Expected the unregistered example only');
 const {name, maxFeed, acceleration, rapidFeed, junctionDeviation, toolChangeSeconds, holderDiameter, holderLength} = selectedMachine;
 const {operation, tool, diameter, step, marginX, marginY, resolution, top, safe, reach} = sim.currentParameters;
 const {components, mounted, missing} = sim.safety.tool(sim.currentParameters);
 const {parts, guide} = toolShape(mounted);
 const shape = {parts: parts.map(({name, radius, rings}) => ({name, radius, rings})), guide};
 const {bottom, x0, y0, nx, ny, dx, dy} = sim.stock;
 const {height, radius, top: highest} = sim.safety.bounds;
 const {position, axes} = sim.result.origin;
 const capabilities = {};
 for (const context of ['webgl2', 'webgl']) {
  const gl = document.createElement('canvas').getContext(context, {depth: true, antialias: true});
  capabilities[context] = gl && {depth: gl.getParameter(gl.DEPTH_BITS), samples: gl.getParameter(gl.SAMPLES),
   attributes: gl.getContextAttributes()};
 }
 return {shape, machine: {name, maxFeed, acceleration, rapidFeed, junctionDeviation, toolChangeSeconds, holderDiameter, holderLength},
  capabilities, libraryId: machineLibraryUI?.modelId() ?? null, assembly: document.getElementById('assembly-mode').value,
  operation, tool, diameter, step, marginX, marginY, resolution, top, safe, reach, offset: activeWorkOffset(),
  origin: {position, axes}, size: sim.result.modelSize, initial: sim.plan.start.slice(), duration: sim.plan.duration,
  grid: {bottom, x0, y0, nx, ny, dx, dy}, safety: {height, radius, highest, margin: sim.safety.margin, missing},
  mounted: {diameter: mounted.diameter, reach: mounted.reach, holderLength: mounted.holderLength, holderDiameter: mounted.holderDiameter},
  components: components.map(({name, low, high, radius}) => ({name, low, high, radius})),
  instances: model.assemblyParts?.map(({id, start, count, min, max}) => ({id, start, count, min, max}))};
}

// Only on the isolated page, after the first stock stop. Pass the original draw
// through unchanged, then read actual uniforms. No framebuffer writes, timing
// oracle or changes to handlers. Restore each prototype before closing the page.
function observe(selectors) {
 const undo = [], seen = new Set(), draws = [];
 let serial = 0;
 for (const ctor of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
  if (!ctor) continue;
  const proto = ctor.prototype, original = proto.drawArrays;
  proto.drawArrays = function(mode, first, count) {
   const result = Reflect.apply(original, this, arguments);
   if (mode !== this.TRIANGLES) return result;
   const program = this.getParameter(this.CURRENT_PROGRAM);
   if (program && first === 0 && count === 0 && this.getUniformLocation(program, 'tint')) {
    seen.add(program);
    draws.length = 0;
    serial++;
   }
   if (!seen.has(program)) return result;
   const read = key => this.getUniform(program, this.getUniformLocation(program, key));
   draws.push({first, count, matrix: [...read('part')], tint: [...read('tint')], opacity: read('opacity'),
    rowX: [...read('rowX')], rowY: [...read('rowY')], rowZ: [...read('rowZ')]});
   return result;
  };
  undo.push(() => { proto.drawArrays = original; });
 }
 const q = key => document.querySelector(selectors[key]);
 const job = result, part = model, mount = assembly, outcome = sim.result;
 let previous = sim;
 const controls = ['machine', 'view', 'progress', 'machineRun', 'machineGo', 'inspect', 'quality', 'end', 'play', 'scroll'];
 const id = el => el?.id || el?.localName || null;
 const control = el => controls.find(key => q(key)?.contains(el)) ?? null;
 const events = [];
 const event = (e, phase) => events.push({type: e.type, phase, trusted: e.isTrusted, target: id(e.target), control: control(e.target),
  point: typeof e.clientX === 'number' ? [e.clientX, e.clientY] : null, pointer: e.pointerType ?? null,
  key: e.key ?? null, shift: !!e.shiftKey, value: e.target.value ?? null, checked: e.target.checked ?? null,
  insideScroll: q('scroll').contains(e.target), delta: e.type === 'wheel' ? [e.deltaX, e.deltaY, e.deltaMode] : null,
  revision: projectRevision, focus: id(document.activeElement), time: sim.time, targetTime: simTarget, paused: sim.safety.paused,
  acknowledged: !!sim.safety.checkpoint().acknowledged, playing: simPlaying, tool: q('tool').checked, stockQuality: sim.stock.quality});
 const on = e => event(e, 'capture');
 const bubble = e => event(e, 'bubble');
 for (const type of ['click', 'change']) document.addEventListener(type, bubble);
 const types = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'focusin', 'focusout', 'input', 'change', 'wheel', 'scroll'];
 for (const type of types) document.addEventListener(type, on, true);
 const digest = async input => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', input)),
  n => n.toString(16).padStart(2, '0')).join('');
 const paths = array => digest(new TextEncoder().encode(JSON.stringify(array)));
 function measure(key) {
  const el = q(key);
  const {x, y, width, height} = el.getBoundingClientRect();
  const visible = el.checkVisibility({visibilityProperty: true});
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const css = getComputedStyle(el);
  const parts = [.1, .5, .9];
  const hit = visible && center ? parts.flatMap(v => parts.map(u => {
   const target = document.elementFromPoint(x + width * u, y + height * v);
   return [el.contains(target), id(target)];
  })) : null;
  const style = ['color', 'backgroundColor', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'padding', 'margin', 'outline'];
  return {box: [x, y, width, height], center, visible, hidden: el.hidden, disabled: el.disabled ?? null, hit,
   client: [el.clientWidth, el.clientHeight], scroll: [el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight],
   checked: el.checked ?? null, value: el.value ?? null,
   text: ['main', 'inspector', 'scroll', 'viewport'].includes(key) ? null : el.textContent.trim(),
   focus: el === document.activeElement, ring: el.matches(':focus-visible'), title: el.title,
   describedBy: el.getAttribute('aria-describedby'), role: el.getAttribute('role'), tabIndex: el.tabIndex,
   css: Object.fromEntries(style.map(key => [key, css[key]]))};
 }
 const choice = key => ({choice: q(key).value, text: q(key).selectedOptions[0].textContent});
 const stats = renderer => {
  const {draws, triangles, vertices, reason} = renderer.getStats();
  return {draws, triangles, vertices, reason};
 };
 async function readScene() {
  const scene = stockRenderer.machine.frame(sim);
  if (!scene) return null;
  if (scene.frame.machine || scene.frame.hardware || !scene.tool) throw Error('Expected illustrative XYZ with visible tool');
  const {bounds, world, style} = scene;
  const layers = [];
  for (const name of ['frame', 'tool']) {
   const {vertices, ranges} = scene[name];
   layers.push({name, ranges, triangles: vertices.length / 27,
    vertices: {hash: await digest(vertices), bytes: vertices.byteLength}});
  }
  const ranges = layers.flatMap(l => l.ranges);
  if (draws.length !== ranges.length) throw Error('Incomplete machine draw list: ' + draws.length);
  return {serial, bounds, projectedBounds: bounds.map(p => faceProjection(p)), world: Object.fromEntries(world), style, layers,
   draws: draws.map((draw, i) => ({id: ranges[i].id, part: ranges[i].part, ...draw}))};
 }
 async function sample() {
  const owner = previous, stock = sim.stock, monitor = sim.safety;
  previous = sim;
  if (sim.displayStock || sim.stock.region || sim.indexed || sim.cylindrical || sim.kind !== 'cut') throw Error('Unexpected scope');
  const canvas = q('canvas'), active = document.activeElement;
  const nodes = Object.fromEntries(Object.keys(selectors).map(k => [k, measure(k)]));
  const hit = monitor.event;
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const xyz = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) xyz.set(triangle, 9 * i);
  const {nx, ny, dx, dy, x0, y0, bottom, top, quality, revision, removed} = stock;
  const data = async a => ({type: a.constructor.name, bytes: a.byteLength, length: a.length, hash: await digest(a)});
  const heights = await data(stock.heights);
  const initial = await data(stock.initialHeights);
  return {nodes, screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   canvas: nodes.canvas.box, frame: [canvas.width, canvas.height, await digest(pixels)], scene: await readScene(),
   mesh: {hash: await digest(xyz), bytes: xyz.byteLength, triangles: xyz.length / 9},
   rendered: {stock: stats(stockRenderer), model: stats(modelRenderer)}, appearance: stockAppearance(),
   focus: {target: id(active), control: control(active), ring: active.matches(':focus-visible')},
   view: choice('view'), quality: {...choice('quality'),
    options: [...q('quality').options].map(o => [o.value, o.textContent, o.disabled, o.hidden])},
   lightingOpen: q('lighting').parentElement.open,
   machine: {enabled: !nodes.machine.disabled, checked: nodes.machine.checked, saved: stockRenderer.machine.saved()},
   visibility: {paths: nodes.paths.checked, tool: nodes.tool.checked, limits: nodes.limits.checked, general: nodes.globalPaths.checked,
    transparent: nodes.transparent.checked, transparencyDisabled: nodes.transparent.disabled},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])],
    basis: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(p => faceProjection(p))},
   clock: {time: sim.time, target: simTarget, duration: sim.plan.duration, playing: simPlaying,
    raf: simFrame, last: simLast, paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    active: simActive, panel: simulationPanelOpen},
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: hit && [hit.component, hit.obstacle, hit.collision, hit.fraction, hit.gap],
    warning: [q('warning').dataset.level, ...['alert-title', 'alert-hit', 'alert-missing', 'alert-scope', 'state', 'contact']
     .map(k => document.getElementById('sim-' + k).textContent)], panel: camWorkspace.getViewState(), savedView: simulationViewBefore},
   grid: {size: [nx, ny], pitch: [dx, dy], origin: [x0, y0], boundsZ: [bottom, top], quality, revision, removed,
    region: stock.region?.id ?? '', heights, initial},
   stock: [revision, removed, quality, stock.region?.id ?? '', heights.hash], motion: await paths(sim.result.paths),
   identity: [sim === owner, stock === owner.stock, monitor === owner.safety, sim.currentParameters === owner.currentParameters,
    job === result, model === part, mount === assembly, sim.result === outcome],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty], offset: activeWorkOffset(), selection: assembly.selectedId,
    paths: await paths(job.paths)},
   events: events.splice(0)};
 }
 return {sample, bytes(kind) {
  const a = kind === 'initial' ? sim.stock.initialHeights : sim.stock.heights;
  if (!(a instanceof Float64Array)) throw Error('Expected Float64 stock');
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
 }, close() {
  for (const restore of undo) restore();
  for (const type of types) document.removeEventListener(type, on, true);
  for (const type of ['click', 'change']) document.removeEventListener(type, bubble);
 }};
}

function verifyScene(row, baseline, previous) {
 const {scene, machine, nodes, camera, state} = row;
 assert.ok(machine.enabled && nodes.machineRun.hidden && nodes.machineResult.hidden && nodes.machineGo.hidden);
 assert.equal(nodes.machineLabel.text, 'Mostrar máquina');
 assert.equal(nodes.machineInfo.text, 'Exibir a máquina não inicia a verificação.');
 assert.equal(nodes.machineInfo.visible, !!scene);
 assert.equal(machine.checked, !!scene);
 assert.equal(camera.frame.anchorY, scene ? -55 : 0);
 assert.ok(row.rendered.stock.draws && !row.rendered.stock.reason);
 if (!scene) {
  assert.equal(machine.saved, null);
  assert.deepEqual(camera.view, baseline.states[0].camera.view);
  return;
 }
 const on = baseline.states.find(s => s.state === 'machine-on');
 assert.deepEqual(machine.saved, on.machine.saved);
 assert.deepEqual(camera.frame, on.camera.frame);
 assert.deepEqual(camera.view, on.camera.view);
 assert.deepEqual(scene.bounds, baseline.scene.bounds);
 assert.deepEqual(scene.projectedBounds, baseline.scene.projectedBounds);
 assert.deepEqual(scene.layers, baseline.scene.layers.map(({name, ranges, triangles, vertices}) =>
  ({name, ranges, triangles, vertices: {hash: vertices.hash, bytes: vertices.bytes}})));
 if (state === 'machine-on') assert.deepEqual(archived(scene.world), baseline.scene.world);
 if (['inspect-finish', 'return-detailed', 'near-end'].includes(state)) assert.ok(scene.serial > previous.scene.serial, state);
 const [component, , collision] = row.sim.collision;
 assert.equal(component, 'shank');
 assert.deepEqual(scene.style, {component, level: collision ? 'collision' : 'near', transparent: false});
 const ranges = scene.layers.flatMap(l => l.ranges);
 for (const [i, {id, part, first, count, matrix, tint, opacity, rowX, rowY, rowZ}] of scene.draws.entries()) {
  assert.deepEqual({id, part, first, count}, ranges[i]);
  assert.deepEqual(matrix, scene.world[id].map(Math.fround), state + ' ' + id);
  const color = part === component ? [1, collision ? .21 : .67, collision ? .25 : .16] : [-1, -1, -1];
  assert.deepEqual(tint, color.map(Math.fround), state + ' ' + part);
  assert.equal(opacity, 1);
  assert.ok([rowX, rowY, rowZ].every(r => r.length === 4 && r.every(Number.isFinite)));
 }
}

function verifyStock(row, oracle) {
 const {state, clock, sim, appearance, visibility, grid} = row;
 assert.ok(clock.active && clock.panel && !clock.playing && !clock.raf && !clock.acknowledged);
 for (const key of ['time', 'target', 'duration', 'paused']) assert.equal(clock[key], oracle.clock[key], state + ' ' + key);
 assert.deepEqual(sim.cursor, [oracle.index, oracle.position], state);
 assert.deepEqual(sim.collision, oracle.hit, state);
 assert.deepEqual([sim.warning[0], sim.warning[1], sim.warning[2], sim.warning[4], sim.warning[6]],
  [oracle.alert.level, oracle.alert.title, oracle.alert.hit, oracle.alert.scope, oracle.alert.contact], state);
 assert.deepEqual(appearance, oracle.appearance, state);
 assert.deepEqual(row.quality, oracle.quality);
 assert.equal(row.view.choice, 'stock');
 assert.ok(visibility.tool && !visibility.paths && visibility.limits === oracle.flags.limits);
 assert.ok(!visibility.transparent && !visibility.transparencyDisabled && visibility.general);
 for (const [key, item] of Object.entries(oracle.stock)) {
  if (key !== 'heights' && key !== 'initial') assert.deepEqual(archived(grid[key]), item, state + ' ' + key);
  else {
   const {file, ...sealed} = item;
   assert.deepEqual(grid[key], sealed, state + ' ' + key);
  }
 }
}

async function check(context) {
 const {page, by, mode, region, progress, hasTouch, record, probe, dir, hash} = context;
 assert.equal(endianness(), 'LE');
 const baseline = prior(context, 'region-machine-display', mode);
 const end = prior(context, 'region-tablet-end', hasTouch ? mode : 'landscape');
 const [stop] = baseline.states;
 record.reference = reports;
 await by('#sim-speed').press('Home');
 await region.scrollIntoViewIfNeeded();
 if (!hasTouch) {
  const [x, y, width, height] = stop.canvas;
  await page.mouse.move(x + width / 2, y + height / 2);
 }
 await progress.press('End');
 await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame && sim.time === simTarget, null, {timeout: 45000});
 record.setup = await page.evaluate(setup);
 assert.deepEqual(archived(record.setup), baseline.setup);
 record.originNegativeZero = [record.setup.grid.x0, record.setup.grid.y0].map(v => Object.is(v, -0));
 const watch = await page.evaluateHandle(observe, selectors);
 const input = hasTouch ? 'tap' : 'click';
 const current = () => record.states.at(-1);
 const reachable = key => current().nodes[key].hit?.[4]?.[0];
 const saved = new Map();
 record.tape = [];
 let profile = 'stop', enabled = false;
 let {revision, edits} = stop.project;
 async function capture(state) {
  const rebuilt = ['inspect-finish', 'return-detailed'].includes(state);
  if (rebuilt || state === 'near-end') profile = state;
  if (rebuilt || state.startsWith('machine-')) revision++;
  if (state === 'inspect-finish') edits++;
  await page.waitForFunction(on => !simPlaying && !simFrame && sim.time === simTarget && cameraFrame.anchorY === (on ? -55 : 0),
   enabled, {timeout: 45000});
  await page.evaluate(async () => {
   await document.fonts.ready;
   await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const row = {state, profile, ...await watch.evaluate(w => w.sample())};
  console.log(mode, state, row.clock.time, row.focus.control, row.machine.checked, row.scene?.serial, row.sim.warning[0],
   row.nodes.scroll.scroll[1], row.project.revision, row.project.edits, row.identity.slice(0, 4));
  assert.deepEqual(row.identity.slice(0, 3), Array(3).fill(!rebuilt), state);
  assert.ok(row.identity.slice(4).every(Boolean), state);
  assert.deepEqual(row.project, {...stop.project, revision, edits}, state);
  assert.equal(row.motion, stop.motion);
  for (const key of ['canvas', 'screen', 'mesh', 'dock']) assert.deepEqual(row[key], stop[key], key);
  assert.ok(row.events.every(e => !e.playing && !e.acknowledged && (e.type !== 'click' ||
   ['sim-inspect', 'sim-machine', 'sim-end'].includes(e.target))), state);
  assert.equal(!!row.scene, enabled, state);
  row.originNegativeZero = row.grid.origin.map(v => Object.is(v, -0));
  verifyScene(row, baseline, current());
  verifyStock(row, end.states.find(s => s.state === profile));
  if (!probe) {
   for (const kind of ['heights', 'initial']) {
    const item = row.grid[kind];
    if (!saved.has(item.hash)) {
     const bytes = Buffer.from(await watch.evaluate((w, key) => w.bytes(key), kind), 'base64');
     assert.equal(hash(bytes), item.hash);
     assert.equal(bytes.length, item.bytes);
     const file = mode + '-' + state + '-' + kind + '.f64';
     fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
     saved.set(item.hash, file);
    }
    item.file = saved.get(item.hash);
   }
   const png = await page.screenshot();
   const file = mode + '-' + state + '.png';
   fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
   row.shot = {file, hash: hash(png)};
  }
  record.states.push(row);
  return row;
 }
 async function step(state, control, key, dy) {
  const before = current(), node = before.nodes[control];
  const center = node.center;
  const type = key ? 'key' : dy ? 'wheel' : input;
  record.tape.push({state, type, control, selector: selectors[control], center, ...(key && {key}), ...(dy && {delta: [0, dy]})});
  if (control === 'machine') enabled = !enabled;
  if (dy) {
   await page.mouse.move(...center);
   await page.mouse.wheel(0, dy);
   await page.waitForFunction(down => {
    const scroll = document.querySelector('.inspector-content');
    return scroll.scrollTop === (down ? scroll.scrollHeight - scroll.clientHeight : 0);
   }, dy > 0);
  } else if (key) {
   assert.equal(before.focus.control, control, state);
   await page.keyboard.press(key);
  } else {
   assert.ok(!node.disabled && reachable(control), state + ' center');
   if (hasTouch) await page.touchscreen.tap(...center);
   else await page.mouse.click(...center);
  }
  const row = await capture(state);
  const trusted = row.events.filter(e => e.trusted && e.control === control);
  if (dy) {
   assert.ok(row.events.some(e => e.trusted && e.insideScroll && e.delta?.[1] === dy), state);
  } else if (key) {
   assert.ok(trusted.some(e => e.type === 'keydown' && e.key === (key === 'Shift+Tab' ? 'Tab' : key) && e.shift === (key === 'Shift+Tab')));
   assert.ok(row.focus.control === 'quality' && row.focus.ring);
  } else {
   assert.ok(trusted.some(e => e.type === 'click' && e.pointer === (hasTouch ? 'touch' : 'mouse')));
   assert.equal(row.focus.control, control, state);
  }
  if (['inspect-finish', 'return-detailed', 'near-end'].includes(state)) {
   const pair = trusted.filter(e => e.type === (key ? 'change' : 'click'));
   assert.deepEqual(pair.map(e => e.phase), ['capture', 'bubble']);
   assert.equal(pair[0].time, before.clock.time);
   assert.equal(pair[1].time, state === 'near-end' ? before.clock.time : 0);
   assert.equal(pair[1].targetTime, state === 'return-detailed' ? before.clock.time : stop.clock.duration);
   if (state === 'inspect-finish') assert.ok(!pair[1].tool && row.visibility.tool);
  }
 }
 try {
  await capture('stop');
  if (!reachable('machine')) await step('scroll-top', 'scroll', null, -3000);
  await step('machine-on', 'machine');
  if (!reachable('inspect')) await step('inspect-bottom', 'scroll', null, 3000);
  await step('inspect-finish', 'inspect');
  await step('quality-focus', 'inspect', 'Shift+Tab');
  await step('return-detailed', 'quality', 'ArrowUp');
  if (!reachable('end')) await step('near-bottom', 'scroll', null, 3000);
  await step('near-end', 'end');
  if (!reachable('machine')) await step('return-top', 'scroll', null, -3000);
  await step('machine-off', 'machine');
  assert.deepEqual(current().camera.frame, stop.camera.frame);
 } finally {
  await watch.evaluate(w => w.close());
  await watch.dispose();
 }
}

reference({name: 'region-machine-finish', file: __filename, ops: ['parallel'], check}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
