// @ts-check
// REG-ZERO-39. Reopen simulation through the real ribbon after a complete close.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const exitHash = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const selectors = {
 ribbon: '.ribbon', actions: '.touch-sim', splitMenu: '#ribbon-actions-menu',
 trigger: '.touch-sim>.touch-trigger', split: 'button[aria-controls="ribbon-actions-menu"]',
 command: '.ribbon [data-panel="simulation"]', inspector: '.app-inspector', close: '#close-inspector',
 heading: '.inspector-heading', tab: '#tab-simulation', scroll: '.inspector-content', tree: '.project-tree',
 main: 'main', viewport: '.viewport', canvas: '#view', side: '#sideview', cube: '.view-cube', legend: '.legend',
 play: '#sim-play', reset: '#sim-reset', end: '#sim-end', progress: '#sim-progress', speed: '#sim-speed',
 elapsed: '#sim-time', percent: '#sim-percent', position: '#sim-position', volume: '#sim-volume',
 state: '#sim-state', timeline: '#sim-timeline', contact: '#sim-contact', warning: '#sim-safety',
 simView: '#sim-view', machine: '#sim-machine', inspect: '#sim-inspect', quality: '#sim-quality', region: '#sim-region',
 scope: '#sim-scope', paths: '#showpath', simPaths: '#sim-show-paths', limits: '#showlimits', picker: '#pick-zero',
 project: '.touch-project', restore: '.touch-restore', status: '#status',
};
const actions = ['trigger', 'split', 'command', 'close', 'side', 'progress'];

function linked(dir, mode, hash) {
 const raw = fs.readFileSync(join(dir, '..', '..', 'region-machine-exit', 'reference', 'report.json'));
 assert.equal(hash(raw), exitHash);
 const report = JSON.parse(raw);
 assert.equal(report.sha, sha);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(report.producer, script('assembly-reference'));
 assert.equal(report.script, script('region-machine-exit'));
 const run = report.runs.find(row => row.mode === mode && row.op === 'parallel' && row.route === 'close-button');
 assert.ok(run?.passed && !run.errors.length && !run.limits.length);
 return run;
}

function observe({selectors, actions}) {
 const by = key => document.querySelector(selectors[key]);
 const old = sim, material = sim.stock, safety = sim.safety, job = result, modelBefore = model, assemblyBefore = assembly;
 const events = [];
 const id = element => element?.id || element?.dataset?.panel || element?.localName || null;
 const control = element => actions.find(key => by(key)?.contains(element)) ?? null;
 const pose = view => view && [view.yaw, view.pitch, view.roll, view.panX, view.panY, view.zoom];
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
 const encode = value => new TextEncoder().encode(JSON.stringify(value));
 const on = event => events.push({event, type: event.type, target: id(event.target), control: control(event.target),
  trusted: event.isTrusted, key: event.key ?? null, pointer: event.pointerType ?? null,
  point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
  defaultAtCapture: event.defaultPrevented, focus: id(document.activeElement), owner: !!sim, open: simulationPanelOpen});
 const types = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'focusin', 'focusout', 'input', 'change'];
 // Tablet Escape stops propagation on document capture. Observe from window first.
 for (const type of types) window.addEventListener(type, on, true);
 let opened = null;
 function rect(element) {
  const {x, y, width, height} = element.getBoundingClientRect();
  return [x, y, width, height];
 }
 function measure(element, text = true) {
  if (!element) return null;
  const box = rect(element);
  const [x, y, w, h] = box;
  const center = w && h ? [x + w / 2, y + h / 2] : null;
  const visible = !!center && element.checkVisibility({visibilityProperty: true});
  const target = visible ? document.elementFromPoint(...center) : null;
  const css = getComputedStyle(element);
  return {id: id(element), role: element.getAttribute('role'), label: element.getAttribute('aria-label'),
   title: element.title, text: text ? element.textContent.trim() : null,
   tabIndex: element.tabIndex, box, center, visible, hit: !!target && element.contains(target), hitTarget: id(target),
   className: typeof element.className === 'string' ? element.className : null,
   hidden: element.hidden, disabled: element.disabled ?? null, value: element.value ?? null,
   checked: element.checked ?? null, expanded: element.getAttribute('aria-expanded'),
   controls: element.getAttribute('aria-controls'), help: element.dataset.camHelp ?? null,
   scroll: [element.scrollLeft, element.scrollTop, element.scrollWidth, element.scrollHeight],
   css: {font: css.font, display: css.display, visibility: css.visibility, color: css.color, background: css.backgroundColor,
    position: css.position, overflow: css.overflow, zIndex: css.zIndex}};
 }
 async function stockOf(play) {
  const stock = play.stock, monitor = play.safety, hit = monitor.event;
  return {time: play.time, duration: play.plan.duration, index: play.index, position: play.position.slice(),
   kind: play.kind, revision: stock.revision, removed: stock.removed, size: [stock.nx, stock.ny],
   pitch: [stock.dx, stock.dy], origin: [stock.x0, stock.y0], bottom: stock.bottom, top: stock.top,
   quality: stock.quality, region: stock.region?.id ?? '', heights: await digest(stock.heights),
   paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
   hit: hit && [hit.component, hit.obstacle, hit.collision, hit.fraction, hit.gap]};
 }
 async function sample() {
  const active = document.activeElement, canvas = by('canvas');
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  if (sim && sim !== old) opened ??= {owner: sim, material: sim.stock, monitor: sim.safety};
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) mesh.set(triangle, i * 9);
  const scopes = [by('actions'), by('splitMenu')].filter(Boolean);
  // Separate group visibility from interactivity; restore focus and clipping can differ.
  const available = [...new Set(scopes.flatMap(scope =>
   [...scope.querySelectorAll('button, a[href], [role="button"], [role="menuitem"]')]))]
   .map(element => ({...measure(element), control: control(element), inSplit: !!by('splitMenu')?.contains(element)}));
  const nodes = Object.fromEntries(Object.keys(selectors).map(key => [key,
   measure(by(key), !['ribbon', 'actions', 'inspector', 'main', 'viewport', 'tree', 'canvas', 'scroll', 'cube'].includes(key))]));
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   focus: {target: id(active), control: control(active), ring: active.matches(':focus-visible'),
    visible: active.checkVisibility({visibilityProperty: true}), box: rect(active)},
   panel: camWorkspace.getViewState(), menu: {expanded: by('trigger')?.getAttribute('aria-expanded') === 'true',
    splitExpanded: by('split')?.getAttribute('aria-expanded') === 'true', all: available,
    visible: available.filter(item => item.visible)},
   nodes,
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    samples: [[0, 0, 0], [72, 0, 0], [0, 72, 0], [72, 72, 0], [36, 36, material.bottom], old.position].map(p => faceProjection(p))},
   frame: [canvas.width, canvas.height, await digest(pixels.data)],
   flags: {owner: !!sim, active: simActive, open: simulationPanelOpen, playing: simPlaying,
    target: simTarget, raf: simFrame, last: simLast, picking: pickingZero, saved: pose(simulationViewBefore),
    savedLimits: simulationViewBefore?.showLimits ?? null},
   identity: {oldOwner: old === sim, oldMaterial: material === sim?.stock, oldMonitor: safety === sim?.safety,
    freshOwner: !!opened && opened.owner === sim, freshMaterial: !!opened && opened.material === sim?.stock,
    freshMonitor: !!opened && opened.monitor === sim?.safety, projectResult: job === result,
    simulationResult: !!sim && job === sim.result, model: modelBefore === model, assembly: assemblyBefore === assembly},
   retired: await stockOf(old), live: sim ? await stockOf(sim) : null,
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty, selectedOperationId], offset: activeWorkOffset(), selected: assembly.selectedId,
    mesh: await digest(mesh), paths: await digest(encode(result.paths)), pathCount: result.paths.length},
   events: events.splice(0).map(({event, ...entry}) => ({...entry, prevented: event.defaultPrevented}))
  };
 }
 return {sample, close() { for (const type of types) window.removeEventListener(type, on, true); }};
}

reference({name: 'region-editor-reopen', file: __filename, ops: ['parallel'],
 async check({page, by, mode, dir, hash, record, probe, hasTouch, region, progress}) {
  const baseline = linked(dir, mode, hash);
  record.reference = {name: 'region-machine-exit', report: exitHash, route: 'close-button'};
  record.tape = [];
  record.limits = [];
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const watch = await page.evaluateHandle(observe, {selectors, actions});
  try {
   async function sample(state) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(w => w.sample())};
    assert.deepEqual(row.screen, [record.width, record.height, 1], state);
    assert.ok(row.identity.projectResult && row.identity.model && row.identity.assembly && !row.flags.picking, state);
    assert.ok(!row.flags.playing && !row.flags.raf, state);
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const bytes = await page.screenshot();
     fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
     const [x, y, w, h] = row.nodes.main.box;
     const [rx, ry, rw, rh] = row.nodes.ribbon.box;
     row.shot = {file, hash: hash(bytes), crop: [Math.floor(x), Math.floor(y),
      Math.ceil(x + w) - Math.floor(x), Math.ceil(y + h) - Math.floor(y)],
      ribbonCrop: [Math.floor(rx), Math.floor(ry), Math.ceil(rx + rw) - Math.floor(rx),
       Math.ceil(ry + rh) - Math.floor(ry)]};
    }
    record.states.push(row);
    console.log(mode, state, row.focus.control ?? row.focus.target, row.focus.ring, row.menu.visible.map(item => item.text),
     row.live?.time ?? null, row.live?.paused ?? null, row.nodes.canvas.box);
    return row;
   }

   async function pointer(state, control, settle = async () => {}) {
    const target = await by(selectors[control]).evaluate(element => {
     const {x, y, width, height} = element.getBoundingClientRect();
     const center = [x + width / 2, y + height / 2];
     const hit = document.elementFromPoint(...center);
     if (!element.checkVisibility({visibilityProperty: true}) || !element.contains(hit) || element.disabled) {
      throw Error('Control centre unavailable: ' + (element.id || element.className));
     }
     return center;
    });
    record.tape.push({state, type: hasTouch ? 'tap' : 'click', control, selector: selectors[control], center: target});
    if (hasTouch) await page.touchscreen.tap(...target);
    else await page.mouse.click(...target);
    await settle();
    const row = await sample(state);
    assert.ok(row.events.some(event => event.type === 'click' && event.trusted && event.control === control &&
     event.point?.every((coordinate, axis) => Math.abs(coordinate - target[axis]) < 1)), state);
    return row;
   }
   const stop = await sample('stop');
   const lateral = await pointer('lateral', 'side');
   assert.deepEqual(lateral.retired, stop.retired);
   assert.notDeepEqual(lateral.camera.view, stop.flags.saved);
   const closed = await pointer('closed', 'close',
    () => page.waitForFunction(() => !sim && !simulationPanelOpen && !simFrame && document.querySelector('.app-inspector').hidden));
   const original = baseline.states.find(row => row.state === 'closed');
   assert.deepEqual(closed.camera.view, original.camera.view);
   assert.deepEqual([closed.focus.target, closed.focus.ring], [original.focus.target, original.focus.ring]);
   assert.deepEqual(closed.nodes.canvas.box, original.nodes.canvas.box);
   assert.equal(closed.project.mesh, original.project.model.hash);
   assert.equal(closed.project.paths, original.project.resultPaths);
   assert.equal(closed.project.pathCount, 68);
   assert.ok(!closed.nodes.inspector.visible && !closed.nodes.timeline.visible && !closed.nodes.contact.visible);
   assert.deepEqual([closed.flags.owner, closed.flags.active, closed.flags.saved, closed.panel.panel], [false, false, null, null]);

   if (hasTouch) {
    assert.ok(closed.nodes.trigger.visible && !closed.nodes.command.visible);
    const opened = await pointer('menu-open', 'trigger',
     () => page.waitForFunction(() => document.querySelector('.touch-sim > .touch-trigger').getAttribute('aria-expanded') === 'true'));
    assert.ok(opened.menu.expanded && opened.nodes.command.visible && !opened.flags.owner && !opened.flags.open);
    assert.ok(opened.menu.visible.some(item => item.control === 'command' && item.hit));
    record.tape.push({state: 'menu-escape', type: 'key', key: 'Escape', focus: opened.focus.target});
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('.touch-sim > .touch-trigger').getAttribute('aria-expanded') === 'false');
    const escaped = await sample('menu-escape');
    assert.ok(escaped.events.some(event => event.key === 'Escape' && event.type === 'keydown' && event.trusted && event.prevented));
    assert.ok(!escaped.flags.owner && !escaped.flags.open && !escaped.nodes.command.visible);
    const again = await pointer('menu-reopen', 'trigger',
     () => page.waitForFunction(() => document.querySelector('.touch-sim > .touch-trigger').getAttribute('aria-expanded') === 'true'));
    assert.deepEqual(again.menu.visible, opened.menu.visible);
   }
   const reopen = await pointer('reopened', 'command', () => page.waitForFunction(() => simActive && simulationPanelOpen &&
    sim && !simPlaying && !simFrame && sim.time === 0 && document.querySelector('.app-inspector').checkVisibility({visibilityProperty: true})));
   assert.ok(reopen.identity.freshOwner && reopen.identity.freshMaterial && reopen.identity.freshMonitor &&
    reopen.identity.simulationResult && !reopen.identity.oldOwner && !reopen.identity.oldMaterial && !reopen.identity.oldMonitor);
   assert.deepEqual(reopen.retired, stop.retired);
   assert.deepEqual(reopen.project, closed.project, 'opening creates no project edit');
   assert.deepEqual(reopen.camera.view, closed.camera.view);
   assert.deepEqual([reopen.flags.saved, reopen.flags.savedLimits], [closed.camera.view, closed.nodes.limits.checked]);
   assert.ok(!reopen.menu.expanded && !reopen.menu.splitExpanded && reopen.nodes.timeline.visible &&
    reopen.nodes.inspector.visible && !reopen.nodes.contact.visible && !reopen.live.paused && !reopen.live.acknowledged);
   assert.deepEqual([reopen.live.time, reopen.flags.target, reopen.live.removed, reopen.live.hit], [0, 0, 0, null]);
   assert.notEqual(reopen.live.heights, reopen.retired.heights);
   assert.ok(['play', 'reset', 'end', 'progress', 'simView', 'inspect'].every(key => !reopen.nodes[key].disabled));
   record.tape.push({state: 'new-stop', type: 'key', control: 'progress', key: 'End',
    selector: selectors.progress, focusByControl: true});
   await progress.press('End');
   await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
   const fresh = await sample('new-stop');
   assert.ok(fresh.events.some(event => event.trusted && event.type === 'keydown' &&
    event.key === 'End' && event.control === 'progress'));
   assert.ok(fresh.identity.freshOwner && fresh.identity.freshMaterial && fresh.identity.freshMonitor &&
    !fresh.identity.oldOwner && fresh.nodes.contact.visible);
   assert.deepEqual(fresh.live, stop.retired);
   assert.deepEqual(fresh.retired, stop.retired);
   assert.deepEqual(fresh.project, {...closed.project, revision: closed.project.revision + 1});
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
