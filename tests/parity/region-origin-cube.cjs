// Real hit-testing for the orientation cube while the stock-origin picker is open.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

function observe() {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const cube = document.querySelector('.view-cube');
 const upper = cube.querySelector('[aria-label="Cubo: vista superior"]');
 const right = cube.querySelector('[aria-label="Cubo: vista direita"]');
 const home = cube.querySelector('.cube-home');
 const picker = by('pick-zero');
 const group = by('zero-handles');
 const bar = document.querySelector('.touch-picking');
 const controls = {picker, upper, right, home};
 const simBefore = sim;
 const stock = sim.stock;
 const safety = sim.safety;
 const parameters = sim.currentParameters;
 const job = result;
 const part = model;
 const events = [];
 const types = ['pointerdown', 'pointerup', 'click'];
 function classify(node) {
  if (!node) return null;
  for (const [name, control] of Object.entries(controls)) {
   if (control.contains(node)) return name;
  }
  if (node.closest('.touch-finish')) return 'finish';
  if (bar?.contains(node)) return 'bar';
  return node.id || node.localName;
 }
 function log(event) {
  events.push({type: event.type, target: classify(event.target), element: event.target.localName,
   x: event.clientX, y: event.clientY, trusted: event.isTrusted, pointer: event.pointerType ?? null,
   picking: pickingZero});
 }
 for (const type of types) document.addEventListener(type, log, true);
 function rect(element, relative = false) {
  if (!element?.getClientRects().length || getComputedStyle(element).visibility !== 'visible') return null;
  const r = element.getBoundingClientRect();
  const base = canvas.getBoundingClientRect();
  return r.width && r.height ? [r.x - (relative ? base.x : 0), r.y - (relative ? base.y : 0), r.width, r.height] : null;
 }
 function point({name, covered}) {
  const target = controls[name];
  const box = rect(target);
  if (!box) throw Error('Cube or picker target has no visible box: ' + name);
  const [left, top, width, height] = box;
  const barBox = rect(bar);
  const text = target.querySelector('text');
  const center = text ? new DOMPoint(0, 0).matrixTransform(text.getScreenCTM()) :
   {x: left + width / 2, y: top + height / 2};
  const round = (x, y) => [Math.round(x), Math.round(y)];
  const at = ([x, y]) => classify(document.elementFromPoint(x, y));
  const midpoint = round(center.x, center.y);
  const centerHit = at(midpoint);
  const expected = covered ? 'bar' : name;
  const candidates = [midpoint];
  if (!covered && barBox) {
   if (name === 'home') candidates.push(round(center.x, top + 6));
   if (name === 'upper') {
    const [x, , w] = rect(cube);
    candidates.push(round(x + w / 2, barBox[1] - 15));
   }
  }
  const selected = candidates.find(point => at(point) === expected);
  if (!selected && !(covered && name === 'right')) {
   throw Error('Unexpected hit before ' + name + ': ' + JSON.stringify({midpoint, centerHit, candidates, barBox, box}));
  }
  return {name, covered, box, midpoint, centerHit, point: selected ?? null, hit: selected ? at(selected) : null};
 }
 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const bytes = await crypto.subtle.digest('SHA-256', stock.heights);
  const e = safety.event;
  const focus = document.activeElement;
  const attr = id => by(id).value;
  return {events: events.splice(0), view: [yaw, pitch, roll, panX, panY, zoom].map(x => x === 0 ? 0 : x),
   camera: cameraFrame, picking: pickingZero, picker: [picker.getAttribute('aria-pressed'), picker.disabled],
   selectedFace: upper.getAttribute('aria-pressed') === 'true' ? 'upper' : null,
   focus: {target: classify(focus), ring: focus.matches(':focus-visible')},
   rect: rect(canvas), group: rect(group, true), touch: rect(bar, true), cube: rect(cube, true), home: rect(home, true),
   z: [getComputedStyle(cube).zIndex, bar ? getComputedStyle(bar).zIndex : null],
   faces: [upper, right].map(face => ({name: classify(face), box: rect(face, true), hidden: face.getAttribute('aria-hidden')})),
   timeline: rect(by('sim-timeline'), true), contactBox: rect(by('sim-contact'), true),
   clock: [sim?.time, simTarget, simLast, simPlaying, simFrame],
   paused: safety.paused, acknowledged: !!safety.checkpoint().acknowledged, active: simActive, open: simulationPanelOpen,
   speed: Number(attr('sim-speed')), progress: Number(attr('sim-progress')),
   hit: e && {component: e.component, obstacle: e.obstacle, collision: e.collision, fraction: e.fraction, gap: e.gap},
   revision: stock.revision, volume: stock.removed,
   heights: Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join(''),
   identity: [sim === simBefore, sim?.stock === stock, sim?.safety === safety,
    sim?.currentParameters === parameters, model === part, result === job],
   publication: [version, attr('originRef'), attr('originPoint'), attr('originZ'), activeWorkOffset(),
    by('export').disabled, by('code').disabled, draftPending, editingDirty],
   project: {revision: projectRevision, cameraEdits, dirty: projectDirty}};
 }
 return {sample, point, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-origin-cube',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const raw = fs.readFileSync('artifacts/131/region-origin-handles/reference/report.json');
  assert.equal(hash(raw), '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
  const source = JSON.parse(raw);
  const digest = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(source.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  assert.equal(source.producer, digest('assembly-reference'));
  assert.equal(source.script, digest('region-origin-handles'));
  const fixture = source.runs.find(run => run.mode === mode && run.op === 'parallel');
  assert.ok(fixture?.passed && !fixture.errors.length);
  assert.deepEqual([record.width, record.height, hasTouch], [fixture.width, fixture.height, fixture.hasTouch]);
  const [stop, pick, cancel] = fixture.states;

  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe);
  try {
   const previous = () => record.states.at(-1);
   const sample = () => watch.evaluate(w => w.sample());
   const start = await sample();
   record.states.push({state: 'stop', ...start});
   assert.deepEqual(start.view, stop.view);
   assert.equal(start.speed, 1);
   async function act(state, name, expectedView, covered = false) {
    const hit = await watch.evaluate((w, input) => w.point(input), {name, covered});
    const before = previous();
    if (!hit.point) {
     record.skippedRight = hit;
     console.log(mode, 'right center not covered by tablet bar', JSON.stringify(hit));
     return;
    }
    if (hasTouch) await page.touchscreen.tap(...hit.point);
    else await page.mouse.click(...hit.point);
    const row = await sample();
    const delta = [row.project.revision - before.project.revision, row.project.cameraEdits - before.project.cameraEdits];
    record.states.push({state, target: hit, delta, ...row});
    console.log(mode, state, JSON.stringify({target: hit, view: row.view, focus: row.focus, delta, events: row.events}));
    assert.deepEqual(row.view, expectedView, state + ' camera orientation');
    assert.ok(row.identity.every(Boolean) && row.active && row.open && row.timeline && row.contactBox);
    assert.deepEqual(row.clock, [stop.time, stop.target, stop.last, false, 0]);
    assert.deepEqual(row.publication, start.publication);
    for (const key of ['paused', 'acknowledged', 'speed', 'progress', 'hit', 'revision', 'volume', 'heights']) {
     assert.deepEqual(row[key], stop[key], state + ' ' + key);
    }
    const on = state !== 'cancel';
    const layout = on ? pick : cancel;
    assert.equal(row.picking, on);
    assert.deepEqual(row.picker, [String(on), false]);
    for (const key of ['rect', 'group', 'cube', 'home', 'touch']) assert.deepEqual(row[key], layout[key], state + ' ' + key);
    if (on && hasTouch) assert.deepEqual(row.z, ['4', '12']);
    if (covered || state === 'pick' || state === 'cancel') assert.deepEqual(delta, [0, 0]);
    if (covered) assert.deepEqual(row.camera, before.camera);
    const input = row.events.map(event => [event.type, event.target, event.trusted, event.picking]);
    assert.deepEqual(input, ['pointerdown', 'pointerup', 'click'].map(event => [event, hit.hit, true, state !== 'pick']));
    assert.equal(row.events[0].pointer, hasTouch ? 'touch' : 'mouse');
    if (state === 'upper') assert.equal(row.selectedFace, 'upper');
    if (state === 'home') assert.equal(row.selectedFace, null);
    if (!probe && (state === 'upper' || state === 'home')) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     previous().shot = {file, hash: hash(png)};
    }
   }
   await act('pick', 'picker', pick.view);
   if (hasTouch) {
    await act('home-covered', 'home', pick.view, true);
    await act('right-covered', 'right', pick.view, true);
   }
   await act('upper', 'upper', [0, Math.PI / 2, 0, ...pick.view.slice(3)]);
   await act('home', 'home', pick.view);
   await act('cancel', 'picker', cancel.view);
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
