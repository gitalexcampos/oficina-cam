// The portrait tablet picker ignores a two-finger release and a cancelled touch.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const probe = process.argv.includes('--probe');
const referenceSha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const selector = 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]';
const handle = 'stock-bottom:4';
const settleMs = 400;

function observe(selector) {
 const by = id => document.getElementById(id);
 const button = document.querySelector(selector);
 const canvas = by('view');
 const owner = sim;
 const stock = owner.stock;
 const safety = owner.safety;
 const resultBefore = result;
 const part = model;
 const events = [];
 const types = ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'click'];
 function log(event) {
  const handle = event.target.closest?.('button.zero-handle');
  const target = handle ? handle.dataset.zeroPlane + ':' + handle.dataset.zeroPoint : event.target.id || null;
  events.push({kind: event.type, target, trusted: event.isTrusted, pointer: event.pointerId ?? null,
   pointerType: event.pointerType ?? null, primary: event.isPrimary ?? null,
   touches: event.touches ? Array.from(event.touches, t => t.identifier) : null,
   changed: event.changedTouches ? Array.from(event.changedTouches, t => t.identifier) : null});
 }
 for (const type of types) document.addEventListener(type, log, true);

 function points() {
  const box = button.getBoundingClientRect();
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + box.height / 2);
  const hits = (x, y) => document.elementFromPoint(x, y);
  if (!pickingZero || button.hidden || button.disabled || !box.width || !box.height || hits(x, y) !== button) {
   throw Error('Center of the bottom handle is not reachable');
  }
  const rect = canvas.getBoundingClientRect();
  for (const [dx, dy] of [[64, 0], [-64, 0], [0, 64], [0, -64], [96, 0], [-96, 0], [0, 96], [0, -96]]) {
   const u = x + dx;
   const v = y + dy;
   if (u > rect.left && u < rect.right && v > rect.top && v < rect.bottom && hits(u, v) === canvas) {
    return [{x, y, id: 1}, {x: u, y: v, id: 2}];
   }
  }
  throw Error('No visible scene point for the second finger');
 }

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const bits = await crypto.subtle.digest('SHA-256', stock.heights);
  const collision = safety.event;
  return {
   picker: [pickingZero, by('pick-zero').getAttribute('aria-pressed'), by('zero-handles').hidden],
   origin: ['originRef', 'originPoint', 'originZ', 'originX', 'originY', 'originZValue'].map(id => by(id).value),
   position: currentOrigin().position,
   offset: activeWorkOffset(),
   project: [projectRevision, projectDirty, version, draftPending, editingDirty, entries.length, cameraEdits],
   camera: [yaw, pitch, roll, panX, panY, zoom],
   same: [sim === owner, sim?.stock === stock, sim?.safety === safety, result === resultBefore, model === part],
   simulation: [!!sim, simActive, simulationPanelOpen, sim?.time ?? null, simTarget, simLast, simPlaying, !!simFrame,
    sim?.index ?? null, sim?.position ?? null, safety.paused, !!safety.checkpoint().acknowledged],
   collision: collision ? [collision.component, collision.obstacle, collision.collision, collision.fraction, collision.gap] : null,
   stock: [stock.revision, stock.removed, Array.from(new Uint8Array(bits), n => n.toString(16).padStart(2, '0')).join('')],
   status: by('calculation-status').textContent,
   events: events.splice(0)
  };
 }
 return {points, sample, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

function event(events, kind, match = () => true) {
 const found = events.filter(entry => entry.kind === kind && match(entry));
 assert.equal(found.length, 1, 'Expected exactly one ' + kind + ' in ' + JSON.stringify(events));
 assert.ok(found[0].trusted, kind + ' must be browser dispatched');
 return found[0];
}

// The shared fixture filters by mode only in probe mode. Keep that fixture
// read-only and write this portrait report after it verifies zero page errors.
process.argv.splice(2, Infinity, '--probe', 'portrait');
let report;
require('./assembly-reference.cjs')({
 name: 'region-origin-gesture',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, region, progress, record, mode, hasTouch, hash}) {
  assert.deepEqual([mode, record.width, record.height, hasTouch], ['portrait', 768, 1024, true]);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  await hit('#pick-zero');
  await by(selector).waitFor();
  const watch = await page.evaluateHandle(observe, selector);
  const session = await page.context().newCDPSession(page);
  const dispatch = (type, touchPoints = []) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
  const sample = () => watch.evaluate(w => w.sample());
  const points = () => watch.evaluate(w => w.points());
  try {
   const baseline = await sample();
   assert.deepEqual(baseline.picker, [true, 'true', false]);
   assert.ok(baseline.collision?.[2] && baseline.simulation[10] && !baseline.simulation[11]);
   assert.ok(baseline.same.every(Boolean));
   assert.equal(baseline.offset, 'G54');
   assert.notEqual(baseline.origin[2], 'stock-bottom');
   const unchanged = async state => {
    const row = await sample();
    const {events, ...snapshot} = row;
    const {events: ignored, ...expected} = baseline;
    assert.deepEqual(snapshot, expected, state + ' changed picker, project, collision or stock');
    record.states.push({state, ...row});
    return events;
   };
   const [first, second] = await points();
   record.states.push({state: 'pick', ...baseline, points: [first, second]});
   await dispatch('touchStart', [first]);
   await dispatch('touchStart', [second]);
   // A nonempty end identifies the released contact in Chromium's CDP touch path.
   await dispatch('touchEnd', [second]);
   const partial = await unchanged('second-released');
   const firstDown = event(partial, 'pointerdown', e => e.target === handle && e.primary);
   const secondDown = event(partial, 'pointerdown', e => e.target === 'view' && !e.primary);
   const secondUp = event(partial, 'pointerup', e => e.pointer === secondDown.pointer);
   assert.ok(partial.indexOf(firstDown) < partial.indexOf(secondDown));
   assert.ok(partial.indexOf(secondDown) < partial.indexOf(secondUp));
   assert.equal(firstDown.pointerType, 'touch');
   assert.equal(secondDown.pointerType, 'touch');
   assert.ok(!partial.some(e => e.kind === 'pointerup' && e.pointer === firstDown.pointer));
   assert.deepEqual(event(partial, 'touchend').touches, [first.id]);

   await dispatch('touchEnd', [first]);
   await page.waitForTimeout(settleMs);
   const released = await unchanged('both-released');
   event(released, 'pointerup', e => e.pointer === firstDown.pointer);
   assert.deepEqual(event(released, 'touchend').touches, []);

   const [cancelPoint] = await points();
   await dispatch('touchStart', [cancelPoint]);
   await dispatch('touchCancel');
   await page.waitForTimeout(settleMs);
   const cancelled = await unchanged('touch-cancelled');
   const cancelDown = event(cancelled, 'pointerdown', e => e.target === handle);
   const cancel = event(cancelled, 'pointercancel', e => e.pointer === cancelDown.pointer);
   assert.ok(cancelled.indexOf(cancelDown) < cancelled.indexOf(cancel));
   assert.deepEqual(event(cancelled, 'touchcancel').touches, []);
   assert.ok(!cancelled.some(e => e.kind === 'pointerup'));

   const [tap] = await points();
   await dispatch('touchStart', [tap]);
   await dispatch('touchEnd');
   await page.waitForFunction(() => !pickingZero && !sim && !result && !simFrame);
   const applied = await sample();
   const click = event(applied.events, 'click', e => e.target === handle);
   assert.equal(click.pointerType, 'touch');
   assert.deepEqual(applied.picker, [false, 'false', true]);
   assert.deepEqual(applied.origin.slice(0, 3), ['stock', '4', 'stock-bottom']);
   assert.equal(applied.offset, 'G54');
   assert.ok(applied.project[0] > baseline.project[0] && applied.project[2] > baseline.project[2]);
   assert.deepEqual(applied.stock, baseline.stock);
   record.states.push({state: 'single-touch-applied', ...applied});
   report = {sha: referenceSha, browser: page.context().browser().version(), run: record, settleMs,
    bundle: hash(fs.readFileSync('portable-output/Oficina-CAM.html')), script: hash(fs.readFileSync(__filename, 'utf8').replaceAll('\r\n', '\n')),
    producer: hash(fs.readFileSync(require.resolve('./assembly-reference.cjs'), 'utf8').replaceAll('\r\n', '\n'))};
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
   await session.detach();
  }
 }
}).then(() => {
 console.log(JSON.stringify(report, null, 2));
 if (probe) return;
 const dir = path.resolve('artifacts/131/region-origin-gesture/reference');
 fs.mkdirSync(dir, {recursive: true});
 fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
