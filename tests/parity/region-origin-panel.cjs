// Observe the frozen viewport dimensions during zero selection and after leaving simulation.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const sizeSelector = '.viewport .touch-size';
const same = (row, reference, keys) => {
 for (const key of keys) assert.deepEqual(row[key], reference[key], key);
};

function readReference(name, digest, record, hash) {
 const raw = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(raw), digest, name);
 const report = JSON.parse(raw);
 const script = file => hash(fs.readFileSync(join(__dirname, file + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(report.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(report.producer, script('assembly-reference'));
 assert.equal(report.script, script(name));
 const run = report.runs.find(run => run.mode === record.mode && run.op === record.op);
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states;
}

function observe() {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const viewport = canvas.parentElement;
 const size = viewport.querySelector('.touch-size');
 const panel = by('viewport-dimensions');
 const picker = by('pick-zero');
 const owner = sim;
 const material = owner.stock;
 const safety = owner.safety;
 const job = result;
 const part = model;
 const events = [];

 function identify(node) {
  const button = node?.closest?.('button');
  if (button === size && size) return 'touch-size';
  return button?.id || button?.dataset.panel || node?.id || node?.localName || null;
 }

 function log(event) {
  events.push({event, type: event.type, target: identify(event.target), key: event.key ?? null,
   trusted: event.isTrusted, pointer: event.pointerType ?? null, picking: pickingZero, simulation: !!sim});
 }
 const types = ['pointerdown', 'click', 'keydown', 'keyup', 'focusin', 'input', 'change'];
 for (const type of types) document.addEventListener(type, log, true);

 function box(node) {
  if (!node?.getClientRects().length || getComputedStyle(node).visibility !== 'visible') return null;
  const {x, y, width, height} = node.getBoundingClientRect();
  return width && height ? [x, y, width, height] : null;
 }

 function describe(node) {
  const bounds = box(node);
  const hit = bounds && document.elementFromPoint(bounds[0] + bounds[2] / 2, bounds[1] + bounds[3] / 2);
  const style = node && getComputedStyle(node);
  return {box: bounds, centerHit: identify(hit), centerReaches: !!hit && node.contains(hit),
   text: node?.textContent.trim() ?? null, label: node?.getAttribute('aria-label') ?? null,
   outline: style ? [style.outlineStyle, style.outlineWidth, style.outlineColor, style.outlineOffset] : null};
 }

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const hash = await crypto.subtle.digest('SHA-256', material.heights);
  const focus = document.activeElement;
  const contact = by('sim-contact');
  const alert = by('sim-safety');
  const event = safety.event;
  return {events: events.splice(0).map(({event, ...row}) => ({...row, prevented: event.defaultPrevented})),
   screen: box(canvas), view: [yaw, pitch, roll, panX, panY, zoom].map(n => n === 0 ? 0 : n), camera: cameraFrame,
   focus: identify(focus), ring: focus.matches(':focus-visible'), focusOutline: describe(focus).outline,
   tablet: document.body.classList.contains('tablet'), dock: document.body.dataset.dock ?? null,
   expanded: size?.getAttribute('aria-expanded') ?? null, showSize: viewport.classList.contains('show-size'),
   size: describe(size), dimensions: {...describe(panel), role: panel.getAttribute('role'), tabIndex: panel.tabIndex},
   values: ['viewport-model-kind', 'viewport-stl-dimensions', 'viewport-stock-dimensions']
    .map(id => by(id).textContent.trim()), order: panel.querySelector('.dimensions-order').textContent.trim(),
   mouse: describe(viewport.querySelector('.mouse-hint')), touch: describe(viewport.querySelector('.touch-hint')),
   picking: pickingZero, picker: {...describe(picker), pressed: picker.getAttribute('aria-pressed'), disabled: picker.disabled},
   pickNote: describe(by('zero-pick-message')), pickBar: describe(viewport.querySelector('.touch-picking')),
   handleGroup: box(by('zero-handles')), pointCount: zeroPick?.points.length ?? 0, preview: !!zeroPick?.preview,
   visibleHandles: [...by('zero-handles').querySelectorAll('button.zero-handle')].filter(button => box(button)).length,
   overlays: {paths: by('showpath').checked, limits: by('showlimits').checked, simPaths: by('sim-show-paths').checked,
    legend: box(viewport.querySelector('.legend')), timeline: box(by('sim-timeline'))},
   alert: {level: alert.dataset.level, box: box(alert), title: by('sim-alert-title').textContent,
    hit: by('sim-alert-hit').textContent, contact: contact.hidden ? '' : contact.textContent, contactBox: box(contact)},
   stock: {time: owner.time, revision: material.revision, volume: material.removed, paused: safety.paused,
    acknowledged: !!safety.checkpoint().acknowledged,
    hit: event ? [event.component, event.obstacle, event.collision, event.fraction, event.gap] : null,
    heights: Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('')},
   clock: sim ? [sim.time, simTarget, simLast, simPlaying, simFrame] : null,
   identity: [owner === sim, material === sim?.stock, safety === sim?.safety, job === result, part === model],
   project: [projectRevision, cameraEdits, projectDirty, version, by('originRef').value, by('originPoint').value,
    by('originZ').value, activeWorkOffset()], inspectorHidden: document.querySelector('.app-inspector').hidden,
   simulation: [!!sim, simActive, simulationPanelOpen]
  };
 }
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-origin-panel',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const sideRef = readReference('region-origin-view',
   'c185636b6df9c9094074e7907e472bf913cd837b43008585ea386712dfa3735e', record, hash).find(row => row.state === 'side');
  const exitRef = readReference('region-origin-exit',
   '53576cec2ed1c3b750a55835ed0c103010a3436c912f54b8a749ca8ca32e5993', record, hash).find(row => row.state === 'escape');
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe);
  try {
   async function capture(state, screenshot = false) {
    const row = await watch.evaluate(w => w.sample());
    assert.equal(row.tablet, hasTouch);
    assert.equal(row.stock.heights, exitRef.heights);
    assert.equal(row.dimensions.role, 'group');
    assert.equal(row.dimensions.tabIndex, 0);
    assert.deepEqual(row.picker.disabled, false);
    record.states.push({state, ...row});
    if (!probe && screenshot) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     record.states.at(-1).shot = {file, hash: hash(png)};
    }
    console.log(mode, state, JSON.stringify({focus: row.focus, ring: row.ring, expanded: row.expanded,
     size: row.size.box, dimensions: row.dimensions.box, mouse: row.mouse.box, contact: row.alert.contactBox,
     picking: row.picking, overlays: row.overlays, heights: row.stock.heights}));
    return row;
   }

   function pointer(row, target, picking) {
    const actions = row.events.filter(e => ['pointerdown', 'click'].includes(e.type));
    assert.deepEqual(actions.map(e => [e.type, e.target, e.trusted, e.picking]),
     ['pointerdown', 'click'].map(type => [type, target, true, picking]));
    assert.equal(actions[0].pointer, hasTouch ? 'touch' : 'mouse');
   }

   const stop = await capture('stop');
   assert.ok(stop.stock.paused && !stop.stock.acknowledged && stop.stock.hit?.[2] && stop.alert.contactBox);
   assert.equal(!!stop.dimensions.box, !hasTouch);
   assert.equal(!!stop.size.box, hasTouch);
   assert.equal(stop.showSize, false);
   await hit('#pick-zero');
   const pick = await capture('pick');
   pointer(pick, 'pick-zero', false);
   same(pick, stop, ['stock', 'project', 'values', 'order']);
   assert.deepEqual([pick.focus, pick.ring, pick.picker.pressed, pick.picking], ['pick-zero', false, 'true', true]);

   await hit('#sideview');
   const side = await capture('side', true);
   pointer(side, 'sideview', true);
   same(side, sideRef, ['view', 'screen', 'focus', 'ring']);
   same(side, pick, ['stock', 'values', 'order']);
   assert.deepEqual([side.picker.pressed, side.picking, side.pointCount, side.preview], ['true', true, 0, false]);
   assert.ok(side.handleGroup && side.visibleHandles && side.alert.contactBox && side.identity.every(Boolean));

   if (hasTouch) {
    assert.ok(side.size.centerReaches && !side.dimensions.box);
    await hit(sizeSelector);
    const opened = await capture('touch-open', true);
    pointer(opened, 'touch-size', true);
    assert.deepEqual([opened.focus, opened.ring], ['touch-size', false]);

    await page.keyboard.press('Tab');
    const tab = await capture('tab-away');
    assert.notEqual(tab.focus, 'touch-size');
    await page.keyboard.press('Shift+Tab');
    const keyboard = await capture('tab-return', true);
    assert.deepEqual([keyboard.focus, keyboard.ring], ['touch-size', true]);

    async function keyToggle(key, eventKey, state) {
     await page.keyboard.press(key);
     const row = await capture(state, true);
     const click = row.events.filter(e => ['pointerdown', 'click'].includes(e.type));
     assert.deepEqual(click.map(e => [e.type, e.target, e.trusted, e.picking]), [['click', 'touch-size', true, true]]);
     assert.ok(row.events.some(e => e.type === 'keydown' && e.key === eventKey && e.trusted && e.target === 'touch-size'));
     assert.deepEqual([row.focus, row.ring], ['touch-size', true]);
     return row;
    }
    const collapsed = await keyToggle('Space', ' ', 'space-close');
    const reopened = await keyToggle('Enter', 'Enter', 'enter-open');
    for (const row of [opened, tab, keyboard, collapsed, reopened]) {
     const visible = row !== collapsed;
     assert.deepEqual([row.expanded, row.showSize, !!row.dimensions.box], [String(visible), visible, visible]);
     same(row, side, ['screen', 'view', 'stock', 'clock', 'identity', 'project', 'values', 'order', 'alert', 'overlays',
      'picking', 'handleGroup', 'visibleHandles']);
    }
    assert.deepEqual(opened.dimensions.box, reopened.dimensions.box);
   } else {
    for (const row of [stop, pick, side]) {
     assert.ok(row.dimensions.box && row.mouse.box && !row.touch.box && !row.size.box);
     assert.equal(row.expanded, null);
     assert.deepEqual(row.dimensions.box, stop.dimensions.box);
    }
   }

   await page.keyboard.press('Escape');
   const closed = await capture('escape', true);
   same(closed, exitRef, ['focus', 'ring', 'view', 'screen']);
   same(closed, side, ['stock', 'project', 'values', 'order']);
   assert.deepEqual(closed.simulation, [false, false, false]);
   assert.deepEqual(closed.identity, [false, false, false, true, true]);
   assert.deepEqual([closed.picker.pressed, closed.picking, closed.handleGroup, closed.visibleHandles], ['false', false, null, 0]);
   assert.ok(closed.inspectorHidden && !closed.overlays.timeline && !closed.alert.contactBox && !closed.alert.contact);
   assert.deepEqual([closed.overlays.paths, closed.overlays.limits, closed.overlays.simPaths], [exitRef.paths, exitRef.limits, false]);
   assert.ok(closed.dimensions.box);
   assert.deepEqual([closed.expanded, closed.showSize], hasTouch ? ['true', true] : [null, false]);
   assert.ok(closed.events.some(e => e.type === 'keydown' && e.key === 'Escape' && e.trusted &&
    e.target === (hasTouch ? 'touch-size' : 'sideview') && e.picking));

   if (hasTouch) {
    await hit(sizeSelector);
    const restored = await capture('touch-close-after-escape', true);
    pointer(restored, 'touch-size', false);
    assert.deepEqual([restored.expanded, restored.showSize, restored.dimensions.box], ['false', false, null]);
    assert.deepEqual([restored.focus, restored.ring], ['touch-size', false]);
    same(restored, closed, ['stock', 'project', 'values', 'order', 'view', 'overlays', 'alert']);
   } else {
    assert.ok(closed.mouse.box && !closed.touch.box);
    assert.deepEqual(closed.dimensions.box, stop.dimensions.box);
   }
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
