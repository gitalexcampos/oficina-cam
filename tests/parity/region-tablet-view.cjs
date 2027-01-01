// @ts-check
// Record the natural stock/STL selector and the mounted model used by the real canvas.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {endianness} = require('node:os');

const inspectorHash = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
const nodes = {
 main: 'main', viewport: '.viewport', canvas: '#view', inspector: '.app-inspector', scroll: '.inspector-content',
 tab: '#tab-simulation', fold: '.touch-fold', restore: '.touch-restore', view: '#sim-view',
 viewLabel: 'label:has(> #sim-view)', paths: '#sim-show-paths', pathsLabel: 'label:has(> #sim-show-paths)',
 tool: '#sim-show-tool', holder: '#sim-transparent', limits: '#showlimits', region: '#sim-region',
 quality: '#sim-quality', material: '#sim-material', lighting: '#sim-lighting', detail: '#sim-detail',
 warning: '#sim-safety', contact: '#sim-contact', alertTitle: '#sim-alert-title', alertHit: '#sim-alert-hit',
 timeline: '#sim-timeline', time: '#sim-time', position: '#sim-position', progress: '#sim-progress',
 volume: '#sim-volume', state: '#sim-state', play: '#sim-play'
};

function observe(nodes) {
 const at = key => document.querySelector(nodes[key]);
 const owner = sim;
 const stock = sim.stock;
 const monitor = sim.safety;
 const job = result;
 const part = model;
 const triangles = model.triangles;
 const assemblyOwner = assembly;
 const parameters = sim.currentParameters;
 const identify = el => el?.id || [...(el?.classList ?? [])].join('.') || el?.localName || null;
 const events = [];
 const kinds = ['focusin', 'focusout', 'keydown', 'keyup', 'input', 'change', 'pointerdown', 'pointerup', 'click', 'wheel'];
 function log(event) {
  events.push({type: event.type, target: identify(event.target), key: event.key ?? null, shift: event.shiftKey ?? null,
   pointer: event.pointerType ?? null, trusted: event.isTrusted, value: event.target?.value ?? null,
   checked: event.target?.checked ?? null, revision: projectRevision,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
   delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null,
   insideScroll: at('scroll').contains(event.target)});
 }
 for (const kind of kinds) document.addEventListener(kind, log, true);

 function measure(el) {
  const {x, y, width, height} = el.getBoundingClientRect();
  const visible = el.checkVisibility({visibilityProperty: true});
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const style = getComputedStyle(el);
  return {box: [x, y, width, height], center, visible,
   hit: visible && center ? el.contains(document.elementFromPoint(...center)) : false,
   text: el.textContent.trim(), title: el.title, label: el.getAttribute('aria-label'), value: el.value ?? null,
   hidden: el.hidden, disabled: el.disabled ?? null, checked: el.checked ?? null,
   scroll: [el.scrollTop, el.scrollHeight, el.clientHeight],
   css: [style.fontFamily, style.fontSize, style.fontWeight, style.visibility, style.pointerEvents,
    style.outline, style.outlineOffset, style.color, style.backgroundColor, style.border]};
 }

 const bytes = data => new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
 const digest = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
  n => n.toString(16).padStart(2, '0')).join('');
 function encode(data) {
  let raw = '';
  for (let i = 0; i < data.length; i += 8192) raw += String.fromCharCode(...data.subarray(i, i + 8192));
  return btoa(raw);
 }
 function renderStats(render) {
  const {draws, triangles, vertices, reason} = render.getStats();
  return {draws, triangles, vertices, reason};
 }

 async function sample() {
  const canvas = at('canvas');
  const selector = at('view');
  const focus = document.activeElement;
  const collision = monitor.event;
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock,
   focus: {target: identify(focus), control: Object.keys(nodes).find(key => at(key) === focus) ?? null,
    ring: focus.matches(':focus-visible')},
   nodes: Object.fromEntries(Object.entries(nodes).map(([key, selector]) => [key, measure(document.querySelector(selector))])),
   view: {choice: selector.value, text: selector.selectedOptions[0].textContent,
    options: [...selector.options].map(option => [option.value, option.textContent, option.disabled, option.hidden])},
   flags: {paths: at('paths').checked, tool: at('tool').checked, holder: at('holder').checked,
    holderDisabled: at('holder').disabled, limits: at('limits').checked},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])],
    basis: [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]].map(p => faceProjection(p))},
   frame: [canvas.width, canvas.height, await digest(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data)],
   rendered: {model: renderStats(modelRenderer), stock: renderStats(stockRenderer)},
   appearance: stockAppearance(),
   sim: {clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
    cursor: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
    alert: [at('warning').dataset.level, at('alertTitle').textContent, at('alertHit').textContent, at('contact').textContent],
    panel: camWorkspace.getViewState(), region: at('region').value, quality: at('quality').value},
   stock: {size: [stock.nx, stock.ny], pitch: [stock.dx, stock.dy], origin: [stock.x0, stock.y0],
    revision: stock.revision, removed: stock.removed, type: stock.heights.constructor.name,
    count: stock.heights.length, hash: await digest(bytes(stock.heights))},
   identity: [sim === owner, sim.stock === stock, sim.safety === monitor, sim.currentParameters === parameters,
    result === job, model === part, model.triangles === triangles, assembly === assemblyOwner],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, offset: activeWorkOffset(),
    paths: await digest(new TextEncoder().encode(JSON.stringify(sim.result.paths)))},
   events: events.splice(0)
  };
 }

 async function geometry(includeBytes) {
  const view = at('view').value;
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  const scalars = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) {
   if (triangle.length !== 9 || !triangle.every(Number.isFinite)) throw Error('invalid mounted mesh');
   scalars.set(triangle, i * 9);
   for (let j = 0; j < 9; j++) {
    const axis = j % 3;
    low[axis] = Math.min(low[axis], triangle[j]);
    high[axis] = Math.max(high[axis], triangle[j]);
   }
  }
  const xyz = bytes(scalars);
  const heights = bytes(sim.stock.heights);
  return {
   view, size: model.size, bounds: [low, high], triangles: model.triangles.length,
   instances: model.assemblyParts?.map(({id, start, count, min, max}) => ({id, start, count, min, max})) ?? [],
   selection: {mode: sim.currentParameters.areaMode, areaFaces: sim.currentParameters.areaFaces ?? [],
    cadFaces: sim.currentParameters.cadFaces ?? []},
   mesh: {type: 'Float64Array', bytes: xyz.length, hash: await digest(xyz), data: includeBytes ? encode(xyz) : null},
   stock: {type: sim.stock.heights.constructor.name, count: sim.stock.heights.length,
    bytes: heights.length, hash: await digest(heights), data: includeBytes ? encode(heights) : null}
  };
 }
 return {sample, geometry, close() {
  for (const kind of kinds) document.removeEventListener(kind, log, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-tablet-view',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.view = {applicable: false, reason: 'tablet simulation display'};
   return;
  }
  assert.equal(endianness(), 'LE');
  const raw = fs.readFileSync(join(dir, '..', '..', 'region-tablet-inspector', 'reference', 'report.json'));
  assert.equal(hash(raw), inspectorHash);
  const prior = JSON.parse(raw).runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(prior?.passed && !prior.errors.length);
  record.reference = {report: inspectorHash, state: 'stop'};
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, nodes);
  try {
   async function capture(state, options = {}) {
    const {dock = 'edit', view, scroll, shot = false} = options;
    await page.waitForFunction(({dock, view, scroll}) => {
     const canvas = document.getElementById('view').getBoundingClientRect();
     return document.body.dataset.dock === dock && cameraFrame.width === canvas.width && cameraFrame.height === canvas.height &&
      (view === undefined || document.getElementById('sim-view').value === view) &&
      (scroll === undefined || document.querySelector('.inspector-content').scrollTop === scroll);
    }, {dock, view, scroll});
    assert.deepEqual(record.errors, [], state);
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(w => w.sample())};
    if (shot && !probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    console.log(mode, state, row.focus.target, row.view.choice, row.project.revision,
     row.nodes.scroll.scroll[0], row.rendered.model.draws, row.rendered.stock.draws, row.frame[2].slice(0, 12));
    return row;
   }

   const stop = await capture('stop', {shot: true});
   const earlier = prior.states[0];
   assert.deepEqual([stop.nodes.canvas.box, stop.sim.clock, stop.stock.hash, stop.project.paths],
    [earlier.canvas, earlier.sim.clock, earlier.stock.at(-1), prior.paths.hash]);
   assert.ok(stop.sim.paused && !stop.sim.acknowledged && stop.identity.every(Boolean));
   assert.deepEqual(stop.sim.collision.slice(0, 3), ['shank', 'stock', true]);
   assert.deepEqual(stop.view.options, [['stock', 'Material simulado', false, false], ['model', 'Modelo STL', false, false]]);
   assert.equal(stop.view.choice, 'stock');
   assert.equal(stop.flags.paths, false);
   record.tape = [];
   let revision = stop.project.revision;
   const last = () => record.states.at(-1);
   async function step(state, type, control, options = {}) {
    const before = last();
    const start = before.nodes[control];
    const {key, delta, input, paths, focus} = options;
    const center = start.center;
    record.tape.push({state, type, control, selector: nodes[control], center, ...(key && {key}), ...(delta && {delta})});
    if (type === 'key') {
     assert.equal(before.focus.control, control, state);
     await page.keyboard.press(key);
    } else {
     assert.ok(start.visible && start.hit, state);
     if (type === 'tap') await page.touchscreen.tap(...center);
     else {
      await page.mouse.move(...center);
      await page.mouse.wheel(...delta);
     }
    }
    const row = await capture(state, options);
    const events = row.events.filter(event => event.trusted);
    const changes = events.filter(event => event.type === 'input' || event.type === 'change');
    assert.deepEqual(changes.map(e => [e.type, e.target, e.revision]),
     input ? [['input', input, revision], ['change', input, revision + 1]] : [], state);
    if (input) revision++;
    assert.deepEqual(row.project, {...stop.project, revision}, state);
    for (const field of ['sim', 'stock', 'identity', 'appearance']) assert.deepEqual(row[field], stop[field], state + ' ' + field);
    assert.deepEqual(row.flags, {...stop.flags, paths: paths ?? before.flags.paths}, state);
    assert.deepEqual(row.camera.view, stop.camera.view, state);
    if (row.dock === 'edit') assert.deepEqual(row.camera, stop.camera, state);
    if (focus !== undefined) assert.equal(row.focus.control, focus, state);
    if (type === 'tap') {
     assert.ok(events.some(event => event.type === 'pointerdown' && event.pointer === 'touch'), state);
     assert.ok(events.some(event => event.type === 'click' && event.pointer === 'touch'), state);
    } else if (type === 'key') {
     const domKey = key === 'Space' ? ' ' : key === 'Shift+Tab' ? 'Tab' : key;
     assert.ok(events.some(event => event.type === 'keydown' && event.key === domKey &&
      event.target === before.focus.target && !!event.shift === (key === 'Shift+Tab')), state);
    } else {
     assert.ok(events.some(event => event.type === 'wheel' && event.insideScroll && event.delta[1] === delta[1]), state);
    }
    return row;
   }

   if (!stop.nodes.paths.hit) await step('scroll-top', 'wheel', 'scroll', {delta: [0, -3000], scroll: 0});
   await step('paths-on', 'tap', 'paths', {input: 'sim-show-paths', paths: true, focus: 'paths'});
   const stock = await step('focus-view', 'key', 'paths', {key: 'Tab', focus: 'view'});
   assert.equal(stock.focus.ring, true);
   const stl = await step('model', 'key', 'view', {key: 'ArrowDown', view: 'model', input: 'sim-view', focus: 'view', shot: true});
   assert.notEqual(stl.frame[2], stock.frame[2]);
   assert.equal(stl.rendered.stock.draws, stock.rendered.stock.draws);
   assert.ok(stl.rendered.model.draws > stock.rendered.model.draws || stl.rendered.model.reason);
   const geometry = await watch.evaluate((observer, keep) => observer.geometry(keep), !probe);
   assert.equal(geometry.view, 'model');
   assert.ok(geometry.triangles > 0 && geometry.instances.length === 1);
   assert.equal(geometry.mesh.bytes, geometry.triangles * 9 * 8);
   assert.equal(geometry.stock.type, 'Float64Array');
   assert.equal(geometry.stock.bytes, geometry.stock.count * 8);
   assert.equal(geometry.stock.hash, stop.stock.hash);
   for (const key of ['mesh', 'stock']) {
    const artifact = geometry[key];
    if (artifact.data) {
     const bytes = Buffer.from(artifact.data, 'base64');
     assert.equal(hash(bytes), artifact.hash);
     assert.equal(bytes.length, artifact.bytes);
     artifact.file = mode + '-' + key + '.f64';
     fs.writeFileSync(join(dir, artifact.file), bytes, {flag: 'wx'});
    }
    delete artifact.data;
   }
   record.geometry = geometry;

   await step('folded', 'tap', 'fold', {dock: '', view: 'model', shot: true});
   const restored = await step('restored', 'tap', 'restore', {view: 'model'});
   assert.equal(restored.nodes.scroll.scroll[0], stl.nodes.scroll.scroll[0]);
   await step('model-paths-off', 'tap', 'paths', {input: 'sim-show-paths', paths: false, focus: 'paths', shot: true});
   await step('model-paths-on', 'key', 'paths', {key: 'Space', input: 'sim-show-paths', paths: true, focus: 'paths'});
   const beforeReturn = await step('focus-view-return', 'key', 'paths', {key: 'Tab', focus: 'view'});
   const returned = await step('stock-return', 'key', 'view',
    {key: 'ArrowUp', view: 'stock', input: 'sim-view', focus: 'view', shot: true});
   assert.notEqual(returned.frame[2], beforeReturn.frame[2]);
   assert.equal(returned.rendered.model.draws, beforeReturn.rendered.model.draws);
   assert.ok(returned.rendered.stock.draws > beforeReturn.rendered.stock.draws || returned.rendered.stock.reason);
   await step('focus-paths', 'key', 'view', {key: 'Shift+Tab', focus: 'paths'});
   await step('paths-off', 'key', 'paths', {key: 'Space', input: 'sim-show-paths', paths: false, focus: 'paths'});
   const initialScroll = stop.nodes.scroll.scroll[0];
   const delta = initialScroll - last().nodes.scroll.scroll[0];
   if (delta) await step('scroll-return', 'wheel', 'scroll', {delta: [0, delta], scroll: initialScroll});
   assert.deepEqual(last().view, stop.view);
   assert.deepEqual(last().flags, stop.flags);
   record.effects = {
    stockToModel: [stock.frame[2], stl.frame[2]], modelToStock: [beforeReturn.frame[2], returned.frame[2]],
    stockRestored: [stock.frame[2], returned.frame[2]]
   };
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
