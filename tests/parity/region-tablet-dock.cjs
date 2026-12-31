// Reference for the tablet drawers on the first automatic stop of a fixed XYZ assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const selectors = {
 project: '.touch-project', restore: '.touch-restore', collapse: '.touch-collapse', fold: '.touch-fold',
 close: '#close-inspector', pick: '#pick-zero', cancel: '.touch-finish',
 main: 'main', viewport: '.viewport', canvas: '#view',
 tree: '.project-tree', treeTitle: '.touch-tree-title', treeFiles: '.touch-files',
 treeScroll: '.tree-scroll', treeFooter: '.tree-footer',
 inspector: '.app-inspector', heading: '.inspector-heading', title: '#inspector-title',
 tabs: '.inspector-tabs', panel: '#panel-simulation', content: '.inspector-content',
 quality: '#sim-quality', region: '#sim-region', warning: '#sim-safety', contact: '#sim-contact',
 timeline: '#sim-timeline', timelineDrag: '#sim-timeline-handle', timelineDock: '#sim-timeline-reset',
 progress: '#sim-progress', time: '#sim-time', position: '#sim-position', volume: '#sim-volume',
 play: '#sim-play', reset: '#sim-reset', speed: '#sim-speed',
 picker: '.touch-picking', handles: '#zero-handles'
};
const controls = ['project', 'restore', 'collapse', 'fold', 'close', 'pick', 'cancel'];
const phases = [
 ['folded', 'fold', '', false],
 ['project', 'project', 'tree', false],
 ['restored', 'restore', 'edit', false],
 ['picking', 'pick', '', true],
 ['picking-project', 'project', 'tree', true],
 ['picking-collapsed', 'collapse', '', true],
 ['picking-restored', 'restore', 'edit', true],
 ['picking-folded', 'fold', '', true],
 ['cancelled', 'cancel', 'edit', false]
];

function observe({selectors, controls}) {
 const nodes = Object.fromEntries(Object.entries(selectors).map(([key, selector]) => [key, document.querySelector(selector)]));
 const by = id => document.getElementById(id);
 const original = sim;
 const stock = sim.stock;
 const monitor = sim.safety;
 const parameters = sim.currentParameters;
 const job = result;
 const part = model;
 const events = [];
 const box = element => {
  if (!element) return null;
  const {x, y, width, height} = element.getBoundingClientRect();
  return [x, y, width, height];
 };
 const tokens = node => node?.classList?.length ? [...node.classList].join('.') : null;
 const identify = node => node?.id || tokens(node) || node?.localName || null;
 const logs = ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'click', 'focusin', 'focusout'];
 function log(event) {
  const control = controls.find(key => nodes[key]?.contains(event.target)) ?? null;
  const target = event.changedTouches?.[0] ?? event;
  events.push({event, type: event.type, target: identify(event.target), control,
   trusted: event.isTrusted, pointer: event.pointerType ?? null,
   point: target.clientX === undefined ? null : [target.clientX, target.clientY],
   center: boundsCenter(control ? nodes[control] : event.target?.getBoundingClientRect ? event.target : null),
   focus: identify(document.activeElement), dock: document.body.dataset.dock ?? null, picking: pickingZero});
 }
 function boundsCenter(element) {
  const rect = box(element);
  return rect && rect[2] && rect[3] ? [rect[0] + rect[2] / 2, rect[1] + rect[3] / 2] : null;
 }
 for (const type of logs) document.addEventListener(type, log, true);

 function describe(node, key) {
  if (!node) return null;
  const style = getComputedStyle(node);
  const visible = node.checkVisibility({visibilityProperty: true});
  const rect = box(node);
  const base = {
   box: rect, visible, hidden: node.hidden, display: style.display, visibility: style.visibility,
   pointerEvents: style.pointerEvents, position: style.position, zIndex: style.zIndex,
   client: [node.clientWidth, node.clientHeight],
   scroll: [node.scrollLeft, node.scrollTop, node.scrollWidth, node.scrollHeight]
  };
  if (!controls.includes(key) && !['title', 'quality', 'region', 'warning', 'contact', 'play', 'reset', 'speed',
   'progress', 'time', 'position', 'volume', 'timelineDrag', 'timelineDock'].includes(key)) return base;
  const cssKeys = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'writingMode', 'textOrientation',
   'transform', 'color', 'backgroundColor', 'padding', 'border', 'borderRadius', 'outline', 'outlineOffset'];
  const center = boundsCenter(node);
  const hits = visible && center ? [.1, .5, .9].flatMap(v => [.1, .5, .9].map(u => {
   const target = document.elementFromPoint(rect[0] + rect[2] * u, rect[1] + rect[3] * v);
   return [identify(target), node.contains(target)];
  })) : null;
  return {...base, center, hits, text: node.textContent.trim(), value: node.value ?? null,
   label: node.getAttribute('aria-label'), expanded: node.getAttribute('aria-expanded'),
   pressed: node.getAttribute('aria-pressed'), tabIndex: node.tabIndex, disabled: node.disabled ?? null, title: node.title,
   focused: document.activeElement === node, ring: node.matches(':focus-visible'),
   css: Object.fromEntries(cssKeys.map(key => [key, style[key]])),
   icon: node.querySelector('svg')?.outerHTML ?? null,
   pseudo: ['::before', '::after'].map(name => getComputedStyle(node, name).content)};
 }

 async function sample() {
  await document.fonts.ready;
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const digest = bytes => crypto.subtle.digest('SHA-256', bytes).then(bits =>
   Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join(''));
  const heights = await digest(stock.heights);
  const paths = await digest(new TextEncoder().encode(JSON.stringify(job?.paths ?? original.result.paths)));
  const current = document.activeElement;
  const collision = monitor.event;
  const viewport = window.visualViewport;
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], visualViewport: [viewport.width, viewport.height, viewport.scale,
    viewport.offsetLeft, viewport.offsetTop],
   dock: document.body.dataset.dock ?? null, panel: camWorkspace.getViewState(),
   nodes: Object.fromEntries(Object.entries(nodes).map(([key, node]) => [key, describe(node, key)])),
   canvasBuffer: [nodes.canvas.width, nodes.canvas.height],
   focus: {target: identify(current), ring: current.matches(':focus-visible')},
   view: [yaw, pitch, roll, panX, panY, zoom], camera: cameraFrame,
   savedView: simulationViewBefore, projected: [faceProjection(sim.position), faceProjection([0, 0, 0])],
   picker: {active: pickingZero, pressed: nodes.pick.getAttribute('aria-pressed'),
    hint: zeroPick?.hint ?? null, points: zeroPick?.points.length ?? 0, preview: !!zeroPick?.preview,
    handles: [...nodes.handles.querySelectorAll('button.zero-handle')].map(button => ({
     id: [button.dataset.zeroPlane, button.dataset.zeroPoint], hidden: button.hidden,
     disabled: button.disabled, pressed: button.getAttribute('aria-pressed'), zIndex: getComputedStyle(button).zIndex,
     box: box(button), visible: button.checkVisibility({visibilityProperty: true})
    }))},
   clock: [sim.time, simTarget, simLast, simPlaying, simFrame, simActive, simulationPanelOpen],
   placement: [sim.index, sim.position.slice()], paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
   collision: collision && [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap],
   warning: [by('sim-safety').dataset.level,
    ...['sim-alert-title', 'sim-alert-hit', 'sim-alert-missing', 'sim-alert-scope', 'sim-state'].map(id => by(id).textContent)],
   overlays: [by('showlimits').checked, by('showpath').checked, by('sim-show-paths').checked, by('sim-show-tool').checked],
   stock: [stock.revision, stock.removed, stock.region?.id ?? '', stock.quality, stock.nx, stock.ny, heights],
   identity: [sim === original, sim.stock === stock, sim.safety === monitor, sim.currentParameters === parameters,
    result === job, model === part],
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, paths, entries: entries.length,
    origin: [by('originRef').value, by('originPoint').value, by('originZ').value, currentOrigin().position, activeWorkOffset()],
    draft: [draftPending, editingDirty]},
   events: events.splice(0).map(({event, ...row}) => ({...row, prevented: event.defaultPrevented}))
  };
 }
 return {sample, close() {
  for (const type of logs) document.removeEventListener(type, log, true);
 }};
}

async function fonts(session) {
 const {root} = await session.send('DOM.getDocument');
 const result = {};
 for (const key of [...controls, 'title']) {
  const {nodeId} = await session.send('DOM.querySelector', {nodeId: root.nodeId, selector: selectors[key]});
  result[key] = nodeId ? (await session.send('CSS.getPlatformFontsForNode', {nodeId})).fonts : null;
 }
 return result;
}

require('./assembly-reference.cjs')({
 name: 'region-tablet-dock',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, {selectors, controls});
  const session = await page.context().newCDPSession(page);
  try {
   await session.send('DOM.enable');
   await session.send('CSS.enable');
   async function capture(state, dock, picking) {
    await page.waitForFunction(({dock, picking}) => {
     const rect = document.getElementById('view').getBoundingClientRect();
     return (document.body.dataset.dock ?? null) === dock && pickingZero === picking &&
      cameraFrame?.width === rect.width && cameraFrame?.height === rect.height;
    }, {dock, picking});
    const row = {state, ...await watch.evaluate(w => w.sample()), fonts: await fonts(session)};
    record.states.push(row);
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    console.log(mode, state, row.dock, row.nodes.canvas.box, row.nodes.content.scroll.slice(0, 2),
     row.focus.target, row.nodes.restore?.text ?? null);
    return row;
   }

   const base = await capture('stop', hasTouch ? 'edit' : null, false);
   assert.ok(base.paused && !base.acknowledged && base.collision?.[2]);
   assert.deepEqual(base.clock.slice(3), [false, 0, true, true]);
   assert.equal(base.nodes.speed.value, '1');
   assert.ok(base.nodes.contact.visible && base.identity.every(Boolean) && base.nodes.timeline.visible);
   if (!hasTouch) {
    for (const key of ['project', 'restore', 'collapse', 'fold', 'cancel']) assert.equal(base.nodes[key], null, key);
    return;
   }
   assert.equal(base.nodes.fold.text, '›');
   assert.equal(base.nodes.collapse.text, '‹');
   assert.equal(base.nodes.project.label, 'Projeto');
   assert.equal(base.nodes.restore.text, 'Simulação de usinagem');

   record.tape = [];
   for (const [state, control, dock, picking] of phases) {
    const before = record.states.at(-1);
    const start = before.nodes[control];
    assert.ok(start.visible && start.hits[4][1], control);
    const [x, y] = start.center;
    record.tape.push({state, control, selector: selectors[control], center: [x, y]});
    await page.touchscreen.tap(x, y);
    const row = await capture(state, dock, picking);
    for (const key of ['panel', 'clock', 'placement', 'paused', 'acknowledged', 'collision', 'warning',
     'overlays', 'stock', 'identity', 'project', 'savedView', 'view']) assert.deepEqual(row[key], base[key], state + ' ' + key);
    assert.deepEqual(row.nodes.content.scroll.slice(0, 2), base.nodes.content.scroll.slice(0, 2), state + ' scroll');
    assert.equal(row.nodes.timeline.visible, true, state);
    assert.equal(row.nodes.tree.visible, dock === 'tree', state);
    assert.equal(row.nodes.inspector.visible, dock === 'edit', state);
    assert.equal(row.nodes.project.visible, dock !== 'tree', state);
    assert.equal(row.nodes.restore.visible, dock !== 'edit', state);
    assert.equal(row.nodes.picker.visible, picking, state);
    const click = row.events.find(event => event.type === 'click' && event.control === control && event.trusted);
    assert.ok(click, state + ' trusted click');
    assert.deepEqual(click.center, start.center, state + ' click center');
    assert.ok(Math.abs(click.point[0] - x) <= 1 && Math.abs(click.point[1] - y) <= 1, state + ' click coordinates');
   }
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
   await session.detach();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
