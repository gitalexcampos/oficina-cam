// @ts-check
// REG-ZERO-37. Close the real inspector and interact with the restored XYZ editor.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const stops = {
 'region-classic-inspector': '55ceff72124de06ccdb3a57ca5f48762fcddfcb736e74fae358335010c5b52ca',
 'region-tablet-inspector': 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b'
};
const selectors = {
 main: 'main', viewport: '.viewport', canvas: '#view', tree: '.project-tree', worktop: '.workspace-top',
 inspector: '.app-inspector', heading: '.inspector-heading', scroll: '.inspector-content',
 close: '#close-inspector', fold: '.touch-fold', restore: '.touch-restore', project: '.touch-project',
 open: '.ribbon [data-panel="simulation"]', simulationMenu: '.touch-sim>.touch-trigger',
 machine: '#sim-machine', machineInfo: '#sim-machine-info', timeline: '#sim-timeline',
 contact: '#sim-contact', warning: '#sim-safety', state: '#sim-state', play: '#sim-play',
 reset: '#sim-reset', end: '#sim-end', progress: '#sim-progress', time: '#sim-time', speed: '#sim-speed',
 position: '#sim-position', volume: '#sim-volume', simView: '#sim-view', inspect: '#sim-inspect',
 paths: '#showpath', simPaths: '#sim-show-paths', limits: '#showlimits', picker: '#pick-zero',
 side: '#sideview', top: '#topview', cube: '.view-cube', legend: '.legend', status: '#status'
};
const controls = ['close', 'fold', 'restore', 'open', 'simulationMenu', 'machine', 'progress', 'side', 'top'];
function tapeReport(dir, mode, hasTouch, hash) {
 const name = hasTouch ? 'region-tablet-inspector' : 'region-classic-inspector';
 const raw = fs.readFileSync(join(dir, '..', '..', name, 'reference', 'report.json'));
 const script = key => hash(fs.readFileSync(join(__dirname, key + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(hash(raw), stops[name]);
 const report = JSON.parse(raw);
 assert.deepEqual([report.sha, report.producer, report.script], [sha, script('assembly-reference'), script(name)]);
 const run = report.runs.find(row => row.mode === mode && row.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length && run.states[0].state === 'stop');
 return {metadata: {name, report: stops[name], state: 'stop'}, stop: run.states[0]};
}

function observe({selectors, controls}) {
 const by = key => document.querySelector(selectors[key]);
 const owner = sim, material = sim.stock, monitor = sim.safety;
 const viewBefore = simulationViewBefore;
 const job = result, simulationResult = sim.result, mounted = model, group = assembly;
 const activeParameters = owner.currentParameters;
 const events = [];
 const elementId = el => el?.id || el?.dataset?.panel || el?.localName || null;
 const control = el => controls.find(key => by(key)?.contains(el)) ?? null;
 const pose = saved => saved && [saved.yaw, saved.pitch, saved.roll, saved.panX, saved.panY, saved.zoom];
 const timeline = () => sim && {
  time: sim.time, target: simTarget, last: simLast, raf: simFrame, playing: simPlaying,
  index: sim.index, position: sim.position.slice(), paused: sim.safety.paused,
  acknowledged: !!sim.safety.checkpoint().acknowledged
 };
 const on = event => {
  events.push({
   type: event.type, event, trusted: event.isTrusted, target: elementId(event.target),
   control: control(event.target), pointer: event.pointerType ?? null, key: event.key ?? null,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
   focus: elementId(document.activeElement), beforeDefault: event.defaultPrevented,
   owner: !!sim, open: simulationPanelOpen, picking: pickingZero, playing: simPlaying
  });
 };
 const kinds = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'focusin', 'focusout', 'input', 'change'];
 for (const type of kinds) document.addEventListener(type, on, true);
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
 const jsonDigest = value => digest(new TextEncoder().encode(JSON.stringify(value)));
 const rect = el => {
  const {x, y, width, height} = el.getBoundingClientRect();
  return [x, y, width, height];
 };
 const measure = key => {
  const el = by(key);
  if (!el) return null;
  const box = rect(el);
  const [x, y, width, height] = box;
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const visible = el.checkVisibility({visibilityProperty: true}) && !!center;
  const target = visible ? document.elementFromPoint(...center) : null;
  const css = getComputedStyle(el);
  const containers = ['main', 'viewport', 'canvas', 'tree', 'inspector', 'scroll', 'cube'];
  return {
   box, center, visible, hit: !!target && el.contains(target), hitTarget: elementId(target),
   hidden: el.hidden, disabled: el.disabled ?? null, checked: el.checked ?? null, value: el.value ?? null,
   client: [el.clientWidth, el.clientHeight], scroll: [el.scrollLeft, el.scrollTop, el.scrollWidth, el.scrollHeight],
   expanded: el.getAttribute('aria-expanded'), pressed: el.getAttribute('aria-pressed'), aria: el.getAttribute('aria-label'),
   text: containers.includes(key) ? null : el.textContent.trim(),
   css: {display: css.display, visibility: css.visibility, font: css.font, color: css.color, overflow: css.overflow}
  };
 };
 const stats = renderer => {
  const {draws, triangles, vertices, reason} = renderer.getStats();
  return {draws, triangles, vertices, reason};
 };
 async function sample() {
  const position = owner.position.slice();
  const hit = monitor.event;
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) mesh.set(triangle, i * 9);
  const active = document.activeElement;
  const canvas = by('canvas');
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  // This selector is the same one consumed by paintPaths during the real draw.
  const visible = visibleToolpathResults();
  const currentMachine = sim ? stockRenderer.machine.frame(sim) : null;
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   panel: camWorkspace.getViewState(), focus: {target: elementId(active), control: control(active),
    ring: active.matches(':focus-visible'), visible: active.checkVisibility({visibilityProperty: true})},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    samples: [[0, 0, 0], [72, 0, 0], [0, 72, 0], [72, 72, 0], [36, 36, material.bottom], position].map(p => faceProjection(p))},
   restore: {view: pose(viewBefore), limits: viewBefore.showLimits, same: viewBefore === simulationViewBefore,
    cleared: simulationViewBefore === null},
   owner: {present: !!sim, active: simActive, open: simulationPanelOpen, playing: simPlaying,
    pendingFrame: !!simFrame, target: simTarget, clock: timeline(), picking: pickingZero},
   identity: {owner: owner === sim, material: material === sim?.stock, monitor: monitor === sim?.safety,
    parameters: activeParameters === sim?.currentParameters, result: job === result, model: mounted === model,
    assembly: group === assembly, simulationResult: simulationResult === sim?.result},
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty, selectedOperationId], offset: activeWorkOffset(), selected: assembly.selectedId,
    model: {triangles: mesh.length / 9, bytes: mesh.byteLength, hash: await digest(mesh)},
    resultPaths: await jsonDigest(result.paths),
    visiblePaths: await Promise.all(visible.map(async item => ({sameResult: item === result, count: item.paths.length,
     hash: await jsonDigest(item.paths)})))},
   retired: {time: owner.time, index: owner.index, position, revision: material.revision, removed: material.removed,
    heights: await digest(material.heights), paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    hit: hit && [hit.component, hit.obstacle, hit.collision, hit.fraction, hit.gap]},
   renderer: {stock: stats(stockRenderer), model: stats(modelRenderer), machine: !!currentMachine,
    machineBounds: currentMachine?.bounds ?? null, canvas: [canvas.width, canvas.height, await digest(pixels.data)]},
   nodes: Object.fromEntries(Object.keys(selectors).map(key => [key, measure(key)])),
   events: events.splice(0).map(({event, ...data}) => ({...data, prevented: event.defaultPrevented}))
  };
 }
 return {sample, close() { for (const type of kinds) document.removeEventListener(type, on, true); }};
}

const count = new Map();
// A second occurrence of Paralelo asks the unmodified helper for a fresh browser context.
reference({name: 'region-machine-exit', file: __filename, ops: ['parallel', 'parallel'],
 async check({page, by, mode, record, dir, hash, probe, hasTouch, progress, region}) {
  const pass = count.get(mode) ?? 0;
  count.set(mode, pass + 1);
  assert.ok(pass < 2);
  const route = pass === 0 ? 'close-button' : 'escape';
  record.route = route;
  record.tape = [];
  record.limits = [];
  const base = tapeReport(dir, mode, hasTouch, hash);
  record.reference = base.metadata;
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  record.preparation = [{control: 'speed', key: 'Home'}, {control: 'region', type: 'scrollIntoView'},
   {control: 'progress', key: 'End'}];
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const watcher = await page.evaluateHandle(observe, {selectors, controls});
  try {
   async function capture(state) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watcher.evaluate(w => w.sample())};
    assert.deepEqual(row.screen, [record.width, record.height, 1], state);
    assert.ok(!row.owner.picking && row.identity.result && row.identity.model && row.identity.assembly, state);
    if (!probe) {
     const name = [mode, route, state].join('-');
     const file = name + '.png';
     const bytes = await page.screenshot();
     fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
     row.shot = {file, hash: hash(bytes)};
     const [x, y, w, h] = row.nodes.main.box;
     const clip = {x: Math.floor(x), y: Math.floor(y),
      width: Math.ceil(x + w) - Math.floor(x), height: Math.ceil(y + h) - Math.floor(y)};
     const workspace = await page.screenshot({clip});
     const clipFile = name + '-workspace.png';
     fs.writeFileSync(join(dir, clipFile), workspace, {flag: 'wx'});
     row.workspace = {file: clipFile, hash: hash(workspace), clip};
    }
    record.states.push(row);
    console.log(mode, route, state, row.owner.present, row.renderer.machine, row.focus, row.nodes.canvas.box);
    return row;
   }
   function verifyHeld(row, stop, options = {}) {
    assert.deepEqual(row.retired, stop.retired, row.state + ' old safety/stock');
    assert.ok(Object.values(row.identity).every(Boolean) && row.owner.open && row.owner.active &&
     row.owner.present && !row.owner.playing && !row.owner.pendingFrame, row.state);
    assert.deepEqual(row.owner.clock, stop.owner.clock, row.state);
    assert.ok(row.restore.same && !row.restore.cleared, row.state);
    assert.deepEqual(row.project.draft, stop.project.draft, row.state);
    assert.equal(row.project.version, stop.project.version, row.state);
    if (options.navigation) assert.equal(row.project.edits, stop.project.edits + 1, row.state);
   }
   const stop = await capture('stop');
   record.beforeSimulation = {view: stop.restore.view, limits: stop.restore.limits,
    source: 'simulationViewBefore', screenshot: null};
   assert.deepEqual(stop.retired.hit.slice(0, 3), ['shank', 'stock', true]);
   assert.ok(stop.retired.paused && !stop.retired.acknowledged);
   const heightHash = hasTouch ? base.stop.stock.at(-1) : base.stop.grid.heights.hash;
   assert.equal(stop.retired.heights, heightHash);
   assert.equal(stop.retired.time, hasTouch ? base.stop.sim.clock[0] : base.stop.clock.time);
   assert.deepEqual(stop.camera.view, base.stop.camera.view);
   const readControl = control => page.locator(selectors[control]).first().evaluate(el => {
    const box = el.getBoundingClientRect();
    const center = [box.left + box.width / 2, box.top + box.height / 2];
    const hit = document.elementFromPoint(...center);
    return {center, visible: el.checkVisibility({visibilityProperty: true}),
     eligible: !!hit && el.contains(hit) && !el.disabled, disabled: el.disabled ?? null};
   });

   async function pointer(state, control, settle = async () => {}, optional = false) {
    if (!await by(selectors[control]).count()) {
     assert.ok(optional, control);
     record.limits.push({state, control, reason: 'Controle ausente neste perfil'});
     return null;
    }
    const target = await readControl(control);
    if (!target.visible || !target.eligible) {
     assert.ok(optional, state + ' ' + JSON.stringify(target));
     record.limits.push({state, control, reason: 'Centro do controle indisponível', ...target});
     return null;
    }
    const type = hasTouch ? 'tap' : 'click';
    record.tape.push({state, type, control, selector: selectors[control], center: target.center});
    if (hasTouch) await page.touchscreen.tap(...target.center);
    else await page.mouse.click(...target.center);
    await settle();
    const row = await capture(state);
    const clicks = row.events.filter(event => event.type === 'click' && event.trusted && event.control === control);
    assert.ok(clicks.some(event => event.point.every((p, i) => Math.abs(p - target.center[i]) < 1)), state);
    return row;
   }

   if (hasTouch && route === 'close-button') {
    const fold = await pointer('folded', 'fold', () => page.waitForFunction(() => document.body.dataset.dock === ''));
    verifyHeld(fold, stop);
    assert.deepEqual([fold.nodes.inspector.visible, fold.nodes.inspector.hidden, fold.nodes.restore.visible],
     [false, false, true]);
    const restored = await pointer('restored', 'restore', () => page.waitForFunction(() => document.body.dataset.dock === 'edit'));
    verifyHeld(restored, stop);
    assert.ok(restored.nodes.inspector.visible && !restored.nodes.restore.visible);
   }
   const lateral = await pointer('lateral', 'side');
   verifyHeld(lateral, stop, {navigation: true});
   assert.notDeepEqual(lateral.camera.view, stop.restore.view);
   let previous = lateral;
   if (route === 'escape') {
    const machineLocator = by(selectors.machine);
    if (await machineLocator.count() && await machineLocator.isEnabled()) {
     await machineLocator.scrollIntoViewIfNeeded();
    }
    const machine = await pointer('machine-on', 'machine',
     () => page.waitForFunction(() => document.getElementById('sim-machine').checked && !!stockRenderer.machine.frame(sim)),
     true);
    if (machine) {
     verifyHeld(machine, stop, {navigation: true});
     assert.ok(machine.renderer.machine && machine.nodes.machine.checked);
     previous = machine;
    }
   }

   const closed = () => page.waitForFunction(() => !sim && !simActive && !simulationPanelOpen && !simFrame &&
    document.querySelector('.app-inspector').hidden && document.getElementById('sim-timeline').hidden);
   let exit;
   if (route === 'close-button') {
    exit = await pointer('closed', 'close', closed, true);
    if (!exit) return;
   } else {
    record.tape.push({state: 'closed', type: 'key', key: 'Escape', control: previous.focus.control,
     focus: previous.focus.target});
    await page.keyboard.press('Escape');
    await closed();
    exit = await capture('closed');
    assert.ok(exit.events.some(event => event.type === 'keydown' && event.key === 'Escape' &&
     event.trusted && !event.beforeDefault && !event.prevented && !event.picking));
   }
   assert.deepEqual(exit.camera.view, stop.restore.view);
   assert.equal(exit.nodes.limits.checked, stop.restore.limits);
   assert.deepEqual(exit.project, {...previous.project, visiblePaths: exit.project.visiblePaths});
   assert.deepEqual(exit.retired, stop.retired);
   assert.deepEqual(exit.identity, {owner: false, material: false, monitor: false, parameters: false,
    result: true, model: true, assembly: true, simulationResult: false});
   assert.deepEqual(exit.owner, {present: false, active: false, open: false, playing: false, pendingFrame: false,
    target: 0, clock: null, picking: false});
   assert.equal(exit.panel.panel, null);
   assert.deepEqual([exit.focus.target, exit.focus.ring, exit.focus.visible],
    hasTouch ? ['body', false, true] : ['simulation', route === 'escape', true]);
   assert.ok(exit.restore.cleared && exit.nodes.open.expanded === 'false' && !exit.renderer.machine &&
    !exit.nodes.machine.checked && !exit.nodes.inspector.visible && !exit.nodes.timeline.visible &&
    !exit.nodes.contact.visible && exit.nodes.paths.checked && !exit.nodes.simPaths.checked);
   assert.ok(['play', 'reset', 'end', 'progress', 'simView', 'inspect'].every(key => exit.nodes[key].disabled));
   assert.ok(exit.project.visiblePaths.some(item => item.sameResult && item.count > 0 && item.hash === exit.project.resultPaths));
   assert.notEqual(exit.renderer.canvas.at(-1), previous.renderer.canvas.at(-1));

   const editor = await pointer('editor-top', 'top');
   // Superior uses -0 yaw under the stored preset; JSON reports it as zero.
   assert.deepEqual(editor.camera.view.slice(0, 3).map(value => value || 0), [0, Math.PI / 2, 0]);
   assert.notEqual(editor.renderer.canvas.at(-1), exit.renderer.canvas.at(-1));
   assert.deepEqual(editor.owner, exit.owner);
   assert.deepEqual(editor.retired, exit.retired);
   assert.deepEqual(editor.identity, exit.identity);
   assert.deepEqual(editor.project, {...exit.project, revision: exit.project.revision + 1, edits: exit.project.edits + 1});
   assert.ok(editor.focus.target && !editor.renderer.machine);
  } finally {
   await watcher.evaluate(w => w.close());
   await watcher.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
