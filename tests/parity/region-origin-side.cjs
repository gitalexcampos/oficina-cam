// Choose one genuinely overlapping stock handle in the lateral view.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

function reference(name, digest, record, hash) {
 const raw = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(raw), digest, name);
 const ref = JSON.parse(raw);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(ref.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(ref.producer, script('assembly-reference'));
 assert.equal(ref.script, script(name));
 const run = ref.runs.find(entry => entry.mode === record.mode && entry.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states;
}

function observe() {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const group = by('zero-handles');
 const picker = by('pick-zero');
 const buttons = [...group.querySelectorAll('button.zero-handle')];
 const owner = sim;
 const material = sim.stock;
 const monitor = sim.safety;
 const params = sim.currentParameters;
 const part = model;
 const job = result;
 const events = [];
 const activeHandle = node => node?.closest('button.zero-handle');
 const id = node => node && node.dataset.zeroPlane + ':' + node.dataset.zeroPoint;
 const identify = node => id(activeHandle(node)) || node?.closest('.touch-picking')?.classList[0] ||
  node?.id || node?.localName || null;

 function log(event) {
  events.push({kind: event.type, target: identify(event.target), trusted: event.isTrusted,
   pointer: event.pointerType ?? null, x: event.clientX, y: event.clientY, picking: pickingZero});
 }
 for (const type of ['pointerdown', 'click']) document.addEventListener(type, log, true);

 function at(point) {
  const top = document.elementFromPoint(...point);
  return {point, target: identify(top), winner: id(activeHandle(top)),
   stack: [...new Set(document.elementsFromPoint(...point).map(activeHandle).filter(Boolean).map(id))]};
 }

 function box(node, relative = false) {
  if (!node?.getClientRects().length || getComputedStyle(node).visibility !== 'visible') return null;
  const rect = node.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const view = canvas.getBoundingClientRect();
  return [rect.x - (relative ? view.x : 0), rect.y - (relative ? view.y : 0), rect.width, rect.height];
 }

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const screen = box(canvas);
  const num = key => Number(by(key).value) || 0;
  const [w, d, h] = model.size;
  const mx = num('marginX');
  const my = num('marginY');
  const handles = buttons.map((button, order) => {
   const plane = button.dataset.zeroPlane;
   const point = Number(button.dataset.zeroPoint);
   const xyz = [-mx + (w + 2 * mx) * (point % 3) / 2, -my + (d + 2 * my) * Math.floor(point / 3) / 2,
    plane === 'stock-top' ? num('top') : -h - Math.max(0, num('bottomMargin'))];
   const bounds = box(button, true);
   const center = bounds && [bounds[0] + bounds[2] / 2, bounds[1] + bounds[3] / 2];
   const page = center && center.map((n, axis) => n + screen[axis]);
   return {id: id(button), order, plane, point, xyz, hidden: button.hidden, disabled: button.disabled,
    pressed: button.getAttribute('aria-pressed'), z: getComputedStyle(button).zIndex, box: bounds, center,
    exactHit: page && at(page), roundedHit: page && at(page.map(Math.round))};
  });

  const hash = await crypto.subtle.digest('SHA-256', material.heights);
  const collision = monitor.event;
  const origin = currentOrigin();
  const focus = document.activeElement;
  return {events: events.splice(0), view: [yaw, pitch, roll, panX, panY, zoom].map(x => x === 0 ? 0 : x),
   camera: cameraFrame, screen, group: box(group), handles, timeline: box(by('sim-timeline'), true),
   touch: box(document.querySelector('.touch-picking'), true), contactBox: box(by('sim-contact'), true),
   picking: pickingZero, picker: picker.getAttribute('aria-pressed'), points: zeroPick?.points.length ?? 0,
   preview: !!zeroPick?.preview, focus: identify(focus), ring: focus.matches(':focus-visible'),
   hasSimulation: !!sim, active: simActive, open: simulationPanelOpen, hasResult: !!result,
   identity: [owner === sim, material === sim?.stock, monitor === sim?.safety, params === sim?.currentParameters,
    job === result, part === model],
   clock: [owner.time, simTarget, simLast, simPlaying, simFrame], speed: num('sim-speed'), progress: num('sim-progress'),
   paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
   hit: collision ? {component: collision.component, obstacle: collision.obstacle,
    collision: collision.collision, fraction: collision.fraction, gap: collision.gap} : null,
   stock: {revision: material.revision, volume: material.removed, time: owner.time,
    heights: Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('')},
   origin: {ref: by('originRef').value, point: num('originPoint'), plane: by('originZ').value,
    geometry: !!by('originRef').geometry, xyz: origin.position, axes: origin.axes, offset: activeWorkOffset()},
   form: {fields: Object.fromEntries(['originRef', 'originPoint', 'originZ', 'originAxis', 'originX', 'originY',
    'originZValue', 'marginX', 'marginY', 'top', 'bottomMargin', 'safe'].map(key => [key, by(key).value])),
    revision: projectRevision, dirty: projectDirty, cameraEdits, version, entries: entries.length, draftPending, editingDirty},
   controls: Object.fromEntries(['generate','export','code','sim-play','sim-reset','sim-end','sim-progress','sim-view','sim-inspect']
    .map(key => [key, by(key).disabled])),
   publication: {worker: !!worker, recalculation: !!recalculationRun, passes: by('passes').textContent,
    points: by('points').textContent, status: by('calculation-status').dataset.kind, message: by('status').textContent,
    pickMessage: by('zero-pick-message').textContent}
  };
 }

 return {sample, at, close() {
  for (const type of ['pointerdown', 'click']) document.removeEventListener(type, log, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-origin-side',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const [, pick] = reference('region-origin-handles',
   '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754', record, hash);
  const sideRef = reference('region-origin-view',
   'c185636b6df9c9094074e7907e472bf913cd837b43008585ea386712dfa3735e', record, hash).find(state => state.state === 'side');
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe);
  async function capture(state) {
   const row = await watch.evaluate(w => w.sample());
   record.states.push({state, ...row});
   return row;
  }
  async function screenshot(state) {
   if (probe) return;
   const file = mode + '-' + state + '.png';
   const png = await page.screenshot();
   fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
   record.states.at(-1).shot = {file, hash: hash(png)};
  }
  function trustedClick(row, target) {
   assert.deepEqual(row.events.map(event => [event.kind, event.target, event.trusted]),
    [['pointerdown', target, true], ['click', target, true]]);
   assert.equal(row.events[0].pointer, hasTouch ? 'touch' : 'mouse');
  }
  try {
   const stop = await capture('stop');
   await hit('#pick-zero');
   const opened = await capture('pick');
   trustedClick(opened, 'pick-zero');
   assert.deepEqual(opened.view, pick.view);
   assert.deepEqual(opened.form, stop.form);
   await hit('#sideview');
   const side = await capture('side');
   trustedClick(side, 'sideview');
   assert.ok(side.picking && side.picker === 'true' && !side.points && !side.preview);
   assert.ok(side.active && side.open && side.paused && !side.acknowledged && side.identity.every(Boolean));
   assert.equal(side.focus, 'sideview');
   assert.equal(side.ring, false);
   assert.deepEqual(side.view, sideRef.view);
   assert.deepEqual(side.camera, sideRef.camera);
   assert.deepEqual(side.screen, sideRef.screen);
   assert.deepEqual(side.group, sideRef.group);
   assert.deepEqual(side.clock, [pick.time, pick.target, pick.last, false, 0]);
   assert.deepEqual(side.hit, pick.hit);
   assert.deepEqual(side.stock, {revision: pick.revision, volume: pick.volume, time: pick.time, heights: pick.heights});
   assert.deepEqual(side.origin, opened.origin);
   assert.deepEqual(side.form, {...opened.form, revision: opened.form.revision + 1, cameraEdits: opened.form.cameraEdits + 1});
   const geometry = ({id, point, plane, hidden, disabled, pressed, box}) => ({id, point, plane, hidden, disabled, pressed, box});
   assert.equal(side.handles.length, 18);
   assert.deepEqual(side.handles.map(geometry), sideRef.handles.map(geometry));
   assert.deepEqual(side.handles.map(handle => handle.order), Array.from({length: 18}, (_, index) => index));
   assert.ok(side.handles.some(handle => handle.roundedHit?.stack.length > 1), 'No overlapping handles found');

   const choices = side.handles.filter(handle => {
    const {exactHit, roundedHit} = handle;
    return exactHit?.winner && roundedHit?.winner === exactHit.winner && roundedHit.stack.length >= 2;
   }).sort((a, b) => Number(b.roundedHit.winner.startsWith('stock-bottom:')) - Number(a.roundedHit.winner.startsWith('stock-bottom:'))
    || Math.abs(side.screen[2] / 2 - a.center[0]) - Math.abs(side.screen[2] / 2 - b.center[0]));
   assert.ok(choices.length, 'No rounded overlap center reaches a visible stock handle');
   const point = choices[0].roundedHit.point;
   if (!hasTouch) await page.mouse.move(...point);
   const actual = await watch.evaluate((w, point) => w.at(point), point);
   const target = side.handles.find(handle => handle.id === actual.winner);
   assert.ok(target && actual.stack.length >= 2 && !target.hidden && !target.disabled);
   record.selection = {centerOf: choices[0].id, beforeHover: choices[0].roundedHit, actual, resolved: target.id};
   console.log(mode, 'side', JSON.stringify(record.selection));
   await screenshot('side');

   if (hasTouch) await page.touchscreen.tap(...point);
   else await page.mouse.click(...point);
   await page.waitForFunction(() => !pickingZero && !sim && !result && !simFrame);
   const applied = await capture('applied');
   trustedClick(applied, target.id);
   assert.deepEqual(applied.origin, {ref: 'stock', point: target.point, plane: target.plane,
    geometry: false, xyz: target.xyz, axes: side.origin.axes, offset: 'G54'});
   assert.deepEqual(applied.form.fields, {...side.form.fields, originPoint: String(target.point), originZ: target.plane});
   assert.ok(applied.form.dirty && applied.form.revision > side.form.revision && applied.form.version > side.form.version);
   assert.deepEqual([applied.form.cameraEdits, applied.form.entries, applied.form.draftPending, applied.form.editingDirty],
    [side.form.cameraEdits, side.form.entries, side.form.draftPending, side.form.editingDirty]);
   assert.ok(!applied.hasResult && !applied.hasSimulation && !applied.active && !applied.contactBox);
   assert.ok(!applied.publication.worker && !applied.publication.recalculation && !applied.controls.generate);
   assert.ok(applied.controls.export && applied.controls.code);
   assert.ok(Object.entries(applied.controls).filter(([key]) => key.startsWith('sim-')).every(([, value]) => value));
   assert.deepEqual([applied.publication.passes, applied.publication.points, applied.publication.status], ['—', '—', 'info']);
   assert.deepEqual(applied.stock, side.stock);
   assert.equal(applied.focus, 'pick-zero');
   assert.equal(applied.picker, 'false');
   assert.ok(applied.handles.every(handle => !handle.box));
   console.log(mode, 'applied', JSON.stringify({origin: applied.origin, revision: applied.form.revision, events: applied.events}));
   await screenshot('applied');
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
