// Mouse navigation on the real scene while choosing the stock origin.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

function reference(name, digest, record, hash) {
 const raw = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(raw), digest);
 const ref = JSON.parse(raw);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(ref.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
 assert.equal(ref.producer, script('assembly-reference'));
 assert.equal(ref.script, script(name));
 const run = ref.runs.find(run => run.mode === record.mode && run.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states;
}

function observe() {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const group = by('zero-handles');
 const picker = by('pick-zero');
 const viewport = canvas.parentElement;
 const inspector = document.querySelector('.app-inspector');
 const owner = sim;
 const stock = sim.stock;
 const safety = sim.safety;
 const params = sim.currentParameters;
 const part = model;
 const job = result;
 const events = [];
 const types = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'wheel', 'contextmenu'];
 const handleId = node => {
  const h = node?.closest('button.zero-handle');
  return h ? h.dataset.zeroPlane + ':' + h.dataset.zeroPoint : null;
 };
 const identify = node => handleId(node) || node?.closest('#viewport-dimensions')?.id ||
  (node?.closest('.touch-size') ? 'touch-size' : node?.closest('.touch-picking') ? 'touch-picking' : node?.id || node?.localName || null);
 function log(event) {
  const rect = canvas.getBoundingClientRect();
  events.push({event, type: event.type, target: identify(event.target), trusted: event.isTrusted,
   pointer: event.pointerType ?? null, button: event.button ?? null, buttons: event.buttons ?? null,
   point: [event.clientX, event.clientY], local: [event.clientX - rect.x, event.clientY - rect.y],
   wheel: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null});
 }
 for (const type of types) document.addEventListener(type, log, true);
 function rect(el, relative = false) {
  if (!el?.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return null;
  const r = el.getBoundingClientRect();
  const b = canvas.getBoundingClientRect();
  return r.width && r.height ? [r.x - (relative ? b.x : 0), r.y - (relative ? b.y : 0), r.width, r.height] : null;
 }
 function at(point) {
  return document.elementFromPoint(...point);
 }
 function free(offsets) {
  const [x, y, w, h] = rect(canvas);
  for (const [u, v] of [[.5, .5], [.4, .4], [.6, .4], [.55, .44], [.4, .3], [.7, .3], [.3, .65], [.65, .6]]) {
   const origin = [Math.round(x + w * u), Math.round(y + h * v)];
   const points = offsets.map(([dx, dy]) => [origin[0] + dx, origin[1] + dy]);
   if (points.every(point => at(point) === canvas)) return points;
  }
  throw Error('No unobstructed segment on the scene');
 }
 function overlay(selector) {
  const nodes = [...viewport.querySelectorAll(selector)];
  const candidates = [];
  for (const node of nodes) {
   const box = rect(node);
   if (!box) continue;
   const [x, y, w, h] = box;
   for (const [u, v] of [[.5, .5], [.2, .5], [.25, .25], [.75, .75]]) {
    const point = [Math.round(x + w * u), Math.round(y + h * v)];
    const element = at(point);
    candidates.push({point, target: identify(element)});
    if (node.contains(element)) return {point, target: identify(element), box};
   }
  }
  return {point: null, reason: candidates.length ? 'covered' : 'hidden-or-missing', candidates};
 }
 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const bits = await crypto.subtle.digest('SHA-256', stock.heights);
  const focus = document.activeElement;
  const collision = safety.event;
  const [w, d, h] = model.size;
  const num = id => Number(by(id).value) || 0;
  const mx = num('marginX');
  const my = num('marginY');
  const handles = [...group.querySelectorAll('button.zero-handle')].map(button => {
   const plane = button.dataset.zeroPlane;
   const point = Number(button.dataset.zeroPoint);
   const z = plane === 'stock-top' ? num('top') : -h - Math.max(0, num('bottomMargin'));
   const xyz = [-mx + (w + 2 * mx) * (point % 3) / 2, -my + (d + 2 * my) * Math.floor(point / 3) / 2, z];
   const box = rect(button, true);
   const center = box && [box[0] + box[2] / 2, box[1] + box[3] / 2];
   const view = canvas.getBoundingClientRect();
   return {id: handleId(button), hidden: button.hidden, disabled: button.disabled,
    pressed: button.getAttribute('aria-pressed'), box, center,
    target: center && identify(at([view.x + center[0], view.y + center[1]])), projection: faceProjection(xyz)};
  });
  return {events: events.splice(0).map(({event, ...row}) => ({...row, prevented: event.defaultPrevented})),
   view: [yaw, pitch, roll, panX, panY, zoom], saved: ['yaw', 'pitch', 'roll', 'panX', 'panY', 'zoom'].map(k => simulationViewBefore[k]),
   camera: cameraFrame, screen: rect(canvas), viewport: rect(viewport), handles, group: rect(group),
   dimensions: rect(by('viewport-dimensions'), true), bar: rect(viewport.querySelector('.touch-picking'), true),
   timeline: rect(by('sim-timeline'), true), contactBox: rect(by('sim-contact'), true),
   inspector: [inspector.hidden, camWorkspace.getViewState().panel], focus: focus.id || focus.tagName,
   ring: focus.matches(':focus-visible'), flags: [pickingZero, simActive, simulationPanelOpen, simPlaying, !!simFrame,
    by('showlimits').checked, by('showpath').checked, by('sim-show-paths').checked, viewport.classList.contains('picking-zero')],
   picker: [picker.getAttribute('aria-pressed'), picker.disabled, zeroPick?.hint, zeroPick?.points.length, !!zeroPick?.preview],
   clock: [sim.time, simTarget, simLast], position: sim.position.slice(), index: sim.index,
   paused: safety.paused, acknowledged: !!safety.checkpoint().acknowledged,
   hit: collision && {component: collision.component, obstacle: collision.obstacle, collision: collision.collision,
    fraction: collision.fraction, gap: collision.gap},
   level: by('sim-safety').dataset.level, contact: by('sim-contact').textContent,
   timeText: by('sim-time').textContent, speed: num('sim-speed'),
   stock: [stock.revision, stock.removed, Array.from(new Uint8Array(bits), x => x.toString(16).padStart(2, '0')).join('')],
   identity: [owner === sim, stock === sim.stock, safety === sim.safety, params === sim.currentParameters, part === model, job === result],
   revision: projectRevision, edits: cameraEdits,
   project: [projectDirty, version, by('originRef').value, by('originPoint').value, by('originZ').value,
    activeWorkOffset(), entries.length, draftPending, editingDirty]};
 }
 return {sample, free, overlay, sawWheel: () => events.some(row => row.type === 'wheel'),
  clear: () => { events.length = 0; },
  close() { for (const type of types) document.removeEventListener(type, log, true); }};
}

require('./assembly-reference.cjs')({
 name: 'region-origin-motion',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const [, fixture] = reference('region-origin-handles',
   '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754', record, hash);
  const dragReference = reference('region-drag',
   '30b6382babdd6a9cd48e03557572317ac9cd3883d957625b038d24badde23fc6', record, hash);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  await hit('#pick-zero');
  const watch = await page.evaluateHandle(observe);
  try {
   const base = await watch.evaluate(w => w.sample());
   record.states.push({state: 'pick', ...base});
   assert.deepEqual(base.view, fixture.view);
   assert.deepEqual(base.view, base.saved);
   assert.deepEqual(base.camera, fixture.camera);
   assert.deepEqual(base.stock, [fixture.revision, fixture.volume, fixture.heights]);
   assert.deepEqual(base.clock, [fixture.time, fixture.target, fixture.last]);
   assert.equal(base.speed, 1);
   assert.ok(base.flags[0] && base.flags[1] && base.flags[2] && !base.flags[3] && !base.flags[4] && base.flags[8]);
   assert.ok(base.paused && !base.acknowledged && base.hit?.collision && base.contactBox && base.handles.length === 18);
   const stable = ['saved', 'screen', 'viewport', 'group', 'inspector', 'flags', 'picker', 'clock', 'position', 'index',
    'paused', 'acknowledged', 'hit', 'level', 'contact', 'timeText', 'speed', 'stock', 'identity', 'project'];
   let changes = 0;
   let expected = base.view;
   async function capture(state, shot = false) {
    const row = await watch.evaluate(w => w.sample());
    record.states.push({state, ...row});
    for (const key of stable) assert.deepEqual(row[key], base[key], state + ' ' + key);
    assert.ok(row.identity.every(Boolean));
    assert.deepEqual([row.revision - base.revision, row.edits - base.edits], [changes, changes], state + ' edits');
    assert.deepEqual(row.view, expected, state + ' orientation');
    assert.deepEqual([row.camera.width, row.camera.height], row.screen.slice(2));
    assert.deepEqual(row.handles.map(h => h.id), base.handles.map(h => h.id));
    for (const [i, handle] of row.handles.entries()) {
     const [x, y] = handle.projection;
     const [u, v] = row.handles[(i + 9) % 18].projection;
     const sx = x + (Math.hypot(x - u, y - v) < 34 ? (i < 9 ? -19 : 19) : 0);
     const [, , width, height] = row.screen;
     assert.equal(handle.hidden, sx < 16 || sx > width - 16 || y < 16 || y > height - 16, handle.id);
     assert.equal(!!handle.box, !handle.hidden);
     if (handle.center) assert.ok(Math.hypot(handle.center[0] - sx, handle.center[1] - y) <= Math.SQRT2 / 64);
    }
    console.log(mode, state, JSON.stringify({view: row.view, focus: row.focus, ring: row.ring,
     changes, events: row.events}));
    if (!probe && shot) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     record.states.at(-1).shot = {file, hash: hash(png)};
    }
    return row;
   }
   async function drag(state, button, deltas, shots = false) {
    const points = await watch.evaluate((w, offsets) => w.free(offsets), [[0, 0], ...deltas]);
    await page.mouse.move(...points[0]);
    await watch.evaluate(w => w.clear());
    await page.mouse.down({button});
    for (const point of points.slice(1)) await page.mouse.move(...point);
    await page.mouse.up({button});
    const row = await capture(state, shots);
    const input = row.events.filter(e => e.type.startsWith('pointer'));
    assert.deepEqual(input.map(e => e.type), ['pointerdown', ...deltas.map(() => 'pointermove'), 'pointerup']);
    assert.ok(input.every(e => e.trusted && e.pointer === 'mouse' && e.target === 'view'));
    const mask = button === 'left' ? 1 : 2;
    assert.deepEqual(input.map(e => e.buttons), [...points.map(() => mask), 0]);
    const first = input[0].local;
    assert.deepEqual(input.slice(1, -1).map(e => [e.local[0] - first[0], e.local[1] - first[1]]), deltas);
    assert.deepEqual([row.focus, row.ring], ['view', false]);
   }
   await drag('below-threshold', 'left', [[3, 2]]);
   expected = [base.view[0] + 6 * .006 + 24 * .006, base.view[1] + 3 * .006 + 9 * .006, ...base.view.slice(2)];
   changes += 2;
   await drag('rotate', 'left', [[3, 2], [6, 3], [30, 12]], true);
   const [yaw, pitch, roll] = expected;
   expected = [yaw, pitch, roll, -18, 9, base.view[5]];
   changes++;
   await drag('pan', 'right', [[-18, 9]], true);
   const dragPan = dragReference.find(row => row.state === 'pan').view;
   assert.ok(expected.every((value, index) => Math.abs(value - dragPan[index]) <= 1e-12));

   async function wheel(state, point, target, changesView) {
    await page.mouse.move(...point);
    await watch.evaluate(w => w.clear());
    await page.mouse.wheel(0, -120);
    await page.waitForFunction(w => w.sawWheel(), watch);
    const row = await capture(state);
    const input = row.events.filter(event => event.type === 'wheel');
    assert.equal(input.length, 1);
    assert.deepEqual([input[0].target, input[0].trusted, input[0].wheel], [target, true, [0, -120, 0]]);
    if (changesView) assert.equal(input[0].prevented, true);
   }
   const [wheelPoint] = await watch.evaluate(w => w.free([[0, 0]]));
   expected = [...expected.slice(0, 5), expected[5] * Math.exp(.12)];
   changes++;
   await wheel('scene-wheel', wheelPoint, 'view', true);
   record.overlaySkips = [];
   async function blocked(state, selector) {
    const hit = await watch.evaluate((w, selector) => w.overlay(selector), selector);
    if (!hit.point) {
     record.overlaySkips.push({state, ...hit});
     return;
    }
    await wheel(state, hit.point, hit.target, false);
   }
   if (hasTouch) {
    await blocked('block-button-wheel', '.touch-size');
    if (await by('.touch-size').isVisible()) await by('.touch-size').click();
   }
   await blocked('dimensions-wheel', '#viewport-dimensions');
   await blocked('handle-wheel', 'button.zero-handle');
   await blocked('bar-wheel', '.touch-picking');
   await capture('final', true);
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
