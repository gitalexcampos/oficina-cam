// @ts-check
// REG-ZERO-35. One illustrative XYZ display, never the separate interference check.
// Execute via node tests/parity/region-machine-display.cjs [--probe classic|landscape|portrait].
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {endianness} = require('node:os');
const reference = require('./assembly-reference.cjs');
const reports = {
 'region-classic-inspector': '55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca',
 'region-tablet-inspector': 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b',
};

function baseline({dir, mode, hasTouch, hash, record}) {
 const name = hasTouch ? 'region-tablet-inspector' : 'region-classic-inspector';
 const raw = fs.readFileSync(join(dir, '..', '..', name, 'reference', 'report.json'));
 const script = key => hash(fs.readFileSync(join(__dirname, key + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(hash(raw), reports[name]);
 const report = JSON.parse(raw);
 assert.equal(report.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(report.script, script(name));
 assert.equal(report.producer, script('assembly-reference'));
 const run = report.runs.find(r => r.mode === mode && r.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length && run.states[0].state === 'stop');
 record.reference = {name, report: reports[name], state: 'stop'};
 return run.states[0];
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

function observe(selectors) {
 const q = key => document.querySelector(selectors[key]);
 const owner = sim, stock = sim.stock, monitor = sim.safety, params = sim.currentParameters;
 const job = result, part = model, mount = assembly;
 const controls = ['machine', 'view', 'progress', 'machineRun', 'machineGo', 'machineRow', 'scroll'];
 const id = el => el?.id || el?.localName || null;
 const control = el => controls.find(key => q(key)?.contains(el)) ?? null;
 const events = [];
 let initialPixels;
 function restoredPixels(now, width, height) {
  let left = width, right = -1, top = height, bottom = -1, pixels = 0, maxChannelDelta = 0;
  if (now.length !== initialPixels.length) throw Error('Canvas dimensions changed');
  for (let i = 0; i < now.length; i += 4) {
   let delta = 0;
   for (let j = i; j < i + 4; j++) delta = Math.max(delta, Math.abs(now[j] - initialPixels[j]));
   if (!delta) continue;
   const x = (i / 4) % width, y = Math.floor(i / (4 * width));
   left = Math.min(left, x);
   right = Math.max(right, x);
   top = Math.min(top, y);
   bottom = Math.max(bottom, y);
   pixels++;
   maxChannelDelta = Math.max(maxChannelDelta, delta);
  }
  return {pixels, maxChannelDelta, inclusiveBounds: pixels ? [left, top, right, bottom] : null};
 }
 const on = e => events.push({type: e.type, phase: 'capture', trusted: e.isTrusted, target: id(e.target), control: control(e.target),
  point: typeof e.clientX === 'number' ? [e.clientX, e.clientY] : null, pointer: e.pointerType ?? null,
  key: e.key ?? null, shift: !!e.shiftKey, value: e.target.value ?? null, checked: e.target.checked ?? null,
  insideScroll: q('scroll').contains(e.target), delta: e.type === 'wheel' ? [e.deltaX, e.deltaY, e.deltaMode] : null,
  revision: projectRevision, focus: id(document.activeElement), time: sim.time, paused: monitor.paused});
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
 async function sample(state) {
  const canvas = q('canvas'), active = document.activeElement;
  const nodes = Object.fromEntries(Object.keys(selectors).map(k => [k, measure(k)]));
  const hit = monitor.event;
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  if (state === 'stop') initialPixels = pixels;
  const restored = state === 'machine-off' ? restoredPixels(pixels, canvas.width, canvas.height) : null;
  const xyz = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) xyz.set(triangle, 9 * i);
  const {nx, ny, dx, dy, x0, y0, bottom, top, quality, revision, removed} = stock;
  const data = async a => ({type: a.constructor.name, bytes: a.byteLength, length: a.length, hash: await digest(a)});
  const heights = await data(stock.heights);
  const initial = await data(stock.initialHeights);
  return {nodes, screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   canvas: nodes.canvas.box, frame: [canvas.width, canvas.height, await digest(pixels)], restored,
   mesh: {hash: await digest(xyz), bytes: xyz.byteLength, triangles: xyz.length / 9},
   rendered: {stock: stats(stockRenderer), model: stats(modelRenderer)}, appearance: stockAppearance(),
   focus: {target: id(active), control: control(active), ring: active.matches(':focus-visible')},
   view: choice('view'), quality: choice('quality'), lightingOpen: q('lighting').parentElement.open,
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
   identity: [sim === owner, sim.stock === stock, sim.safety === monitor, sim.currentParameters === params,
    job === result, model === part, mount === assembly],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty], offset: activeWorkOffset(), selection: assembly.selectedId,
    paths: await paths(job.paths)},
   events: events.splice(0)};
 }
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, on, true);
 }};
}

// Ask the active scene for the same frame that the portable renderer consumes.
// No replacement of draw calls, event handlers, graphics contexts or clock.
function readScene() {
 const scene = stockRenderer.machine.frame(sim);
 if (!scene || scene.frame.machine || scene.frame.hardware || !scene.tool) throw Error('Not the illustrative XYZ scene');
 const {bounds, world, style} = scene;
 const layers = ['frame', 'tool'].map(name => {
  const {vertices, ranges} = scene[name];
  if (!(vertices instanceof Float32Array) || vertices.length % 27) throw Error('Wrong mesh type');
  const bytes = new Uint8Array(vertices.buffer, vertices.byteOffset, vertices.byteLength);
  let raw = '';
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return {name, ranges, triangles: vertices.length / 27, data: btoa(raw)};
 });
 return {bounds, projectedBounds: bounds.map(p => faceProjection(p)), world: Object.fromEntries(world), style, layers};
}

async function geometry(page, {record, dir, mode, hash, probe}) {
 const {point, relative} = await import('../../src/simulation/machine-chain.js');
 const scene = await page.evaluate(readScene);
 assert.equal(scene.style.component, 'shank');
 assert.equal(scene.style.level, 'collision');
 const save = (file, bytes) => {
  if (!probe) fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
  return {file, hash: hash(bytes), bytes: bytes.length};
 };
 for (const layer of scene.layers) {
  const bytes = Buffer.from(layer.data, 'base64');
  delete layer.data;
  assert.equal(bytes.length, layer.triangles * 27 * 4);
  const vertices = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4);
  assert.ok(vertices.every(Number.isFinite));
  const positions = [];
  for (const {id, first, count} of layer.ranges) {
   assert.ok(scene.world[id]?.length === 16 && count % 3 === 0 && first === positions.length);
   for (let i = first; i < first + count; i++) {
    const v = vertices.subarray(i * 9, i * 9 + 3);
    positions.push(relative(scene.world.piece, point(scene.world[id], v)));
   }
  }
  assert.equal(positions.length, layer.triangles * 3);
  // Continuous canvas-local x, y and raw depth, before rasterization and clipping.
  const projected = await page.evaluate(ps => ps.flatMap(p => faceProjection(p)), positions);
  assert.ok(projected.every(Number.isFinite) && projected.length === positions.length * 3);
  const stem = mode + '-' + layer.name;
  layer.vertices = save(stem + '.f32', bytes);
  layer.projected = save(stem + '-projected.f64', Buffer.from(new Float64Array(projected).buffer));
 }
 record.scene = scene;
 if (probe) console.log(JSON.stringify({bounds: scene.bounds, neutral: scene.world.piece, layers: scene.layers}));
}

async function check(context) {
 const {page, by, mode, region, progress, hasTouch, record, probe, dir, hash} = context;
 assert.equal(endianness(), 'LE');
 const prior = baseline(context);
 await by('#sim-speed').press('Home');
 await region.scrollIntoViewIfNeeded();
 if (!hasTouch) {
  const [x, y, width, height] = prior.canvas;
  await page.mouse.move(x + width / 2, y + height / 2);
 }
 await progress.press('End');
 await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame && simTarget === sim.time, null, {timeout: 45000});
 record.setup = await page.evaluate(setup);
 if (probe) console.log('Fixture', record.setup.machine.name, record.setup.safety);
 record.tape = [];
 const watch = await page.evaluateHandle(observe, selectors);
 const current = () => record.states.at(-1);
 const input = hasTouch ? 'tap' : 'click';
 let revision = prior.project.revision;
 async function capture(state, enabled, view = 'stock') {
  await page.evaluate(async () => {
   await document.fonts.ready;
   await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  const row = {state, profile: 'stop', ...await watch.evaluate((w, key) => w.sample(key), state)};
  const {nodes, machine, camera, events} = row;
  console.log(mode, state, machine.checked, nodes.machineInfo.hidden, row.focus, camera.frame.anchorY,
   row.project.revision, nodes.scroll.scroll);
  for (const key of ['sim', 'screen', 'canvas', 'visibility', 'stock', 'identity']) {
   // Serialize as in the prior report: e.g. an undefined pluginWorkbench is omitted by JSON.
   assert.deepEqual(JSON.parse(JSON.stringify(row[key])), prior[key], state + ' ' + key);
  }
  assert.deepEqual(row.project, {...prior.project, revision}, state + ' project');
  assert.equal(row.motion, prior.project.paths);
  assert.equal(row.mesh.hash, '3f3ca05f75a18b743f983ad99a3c4abc49dd3e9edc2bbd26f44ae732a954e5b5');
  assert.ok(row.sim.paused && !row.sim.acknowledged && row.sim.collision[2] && row.identity.every(Boolean));
  assert.ok(machine.enabled && nodes.machineRun.hidden && nodes.machineResult.hidden && nodes.machineGo.hidden);
  assert.equal(nodes.machineLabel.text, 'Mostrar máquina');
  assert.equal(nodes.machineInfo.text, 'Exibir a máquina não inicia a verificação.');
  assert.equal(nodes.machineInfo.hidden, !enabled);
  assert.equal(machine.checked, enabled);
  assert.equal(row.view.choice, view);
  assert.ok(events.every(e => e.type !== 'click' || e.control === 'machine'));
  if (enabled) {
   assert.equal(camera.frame.anchorY, -55);
   assert.ok(machine.saved && row.rendered[view].draws > 0 && !row.rendered[view].reason);
  } else {
   assert.equal(machine.saved, null);
   for (const key of ['frame', 'view', 'projected']) assert.deepEqual(camera[key], prior.camera[key], state + ' ' + key);
  }
  if (!probe) {
   const png = await page.screenshot();
   const file = mode + '-' + state + '.png';
   fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
   row.shot = {file, hash: hash(png)};
   if (['stop', 'machine-on', 'model', 'stock-return', 'machine-off'].includes(state)) {
    const uri = await by('#view').evaluate(canvas => canvas.toDataURL('image/png'));
    const image = Buffer.from(uri.split(',')[1], 'base64');
    const name = mode + '-' + state + '-canvas.png';
    fs.writeFileSync(join(dir, name), image, {flag: 'wx'});
    row.canvasShot = {file: name, hash: hash(image)};
   }
  }
  record.states.push(row);
  return row;
 }
 async function step(state, control, type, enabled, key, view = 'stock') {
  const before = current();
  const target = before.nodes[control];
  const center = target.center;
  const delta = type === 'wheel' ? [0, -3000] : null;
  record.tape.push({state, control, selector: selectors[control], type, center, ...(key && {key}), ...(delta && {delta})});
  if (type === 'wheel') {
   await page.mouse.move(...center);
   await page.mouse.wheel(...delta);
   await page.waitForFunction(() => document.querySelector('.inspector-content').scrollTop === 0);
  } else if (type === 'key') {
   assert.equal(before.focus.control, control);
   await page.keyboard.press(key);
  } else {
   assert.ok(control === 'machine' && target.visible && !target.disabled && target.hit[4][0]);
   if (hasTouch) await page.touchscreen.tap(...center);
   else await page.mouse.click(...center);
   await page.waitForFunction(() => cameraFrame.anchorY === -55 || !document.getElementById('sim-machine').checked);
  }
  const changed = type === input || ['ArrowUp', 'ArrowDown', 'Space'].includes(key);
  if (changed) revision++;
  const row = await capture(state, enabled, view);
  const events = row.events.filter(e => e.trusted);
  if (type === 'key') {
   const domKey = {'Shift+Tab': 'Tab', Space: ' '}[key] ?? key;
   assert.ok(events.some(e => e.type === 'keydown' && e.control === control && e.key === domKey && e.shift === (key === 'Shift+Tab')));
  } else if (delta) {
   assert.ok(events.some(e => e.insideScroll && e.delta?.[1] === delta[1]));
  } else {
   assert.ok(events.some(e => e.type === 'click' && e.control === control && e.pointer === (hasTouch ? 'touch' : 'mouse')));
  }
  assert.equal(events.filter(e => e.type === 'input' && e.control === control).length, Number(changed));
  return row;
 }
 try {
  const stop = await capture('stop', false);
  if (!stop.nodes.machine.hit?.[4]?.[0]) await step('scroll-top', 'scroll', 'wheel', false);
  const on = await step('machine-on', 'machine', input, true);
  assert.notEqual(on.frame[2], stop.frame[2]);
  await geometry(page, context);
  assert.deepEqual(on.machine.saved, {yaw: stop.camera.view[0], pitch: stop.camera.view[1], roll: stop.camera.view[2],
   panX: stop.camera.view[3], panY: stop.camera.view[4], zoom: stop.camera.view[5]});
  await step('view-focus', 'machine', 'key', true, 'Shift+Tab');
  const model = await step('model', 'view', 'key', true, 'ArrowDown', 'model');
  assert.notEqual(model.frame[2], on.frame[2]);
  assert.deepEqual(model.camera, on.camera);
  const restored = await step('stock-return', 'view', 'key', true, 'ArrowUp');
  assert.deepEqual(restored.camera, on.camera);
  await step('machine-focus', 'view', 'key', true, 'Tab');
  const off = await step('machine-off', 'machine', 'key', false, 'Space');
  assert.deepEqual(off.camera, stop.camera);
  record.restoration = {stock: restored.frame[2] === on.frame[2], original: off.frame[2] === stop.frame[2]};
  console.log(mode, record.restoration, off.restored);
 } finally {
  await watch.evaluate(w => w.close());
  await watch.dispose();
 }
}

reference({name: 'region-machine-display', file: __filename, ops: ['parallel'], check}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
