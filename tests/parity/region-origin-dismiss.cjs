// Escape after selecting Lateral with the stock-origin picker active.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

function observe() {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const picker = by('pick-zero');
 const group = by('zero-handles');
 const inspector = document.querySelector('.app-inspector');
 const owner = sim;
 const material = sim.stock;
 const safety = sim.safety;
 const source = result;
 const part = model;
 const prior = simulationViewBefore;
 const oldProject = {revision: projectRevision, edits: cameraEdits};
 const normalize = values => values.map(value => value === 0 ? 0 : value);
 const restoreView = normalize([prior.yaw, prior.pitch, prior.roll, prior.panX, prior.panY, prior.zoom]);
 const events = [];
 const types = ['pointerdown', 'click', 'keydown', 'keyup', 'focusin'];
 const target = node => node?.closest?.('button')?.id || node?.dataset?.panel || node?.id || node?.tagName || null;

 function log(event) {
  if ((event.type === 'keydown' || event.type === 'keyup') && event.key !== 'Escape') return;
  events.push({event, type: event.type, key: event.key ?? null, target: target(event.target),
   trusted: event.isTrusted, pointer: event.pointerType ?? null, picking: pickingZero,
   simulation: !!sim, preventedAtCapture: event.defaultPrevented});
 }

 for (const type of types) document.addEventListener(type, log, true);
 function box(element) {
  if (!element?.getClientRects().length || getComputedStyle(element).visibility !== 'visible') return null;
  const {x, y, width, height} = element.getBoundingClientRect();
  return width && height ? [x, y, width, height] : null;
 }

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const bits = await crypto.subtle.digest('SHA-256', material.heights);
  const focus = document.activeElement;
  const contact = by('sim-contact');
  const timeline = by('sim-timeline');
  const oldContact = safety.event;
  return {events: events.splice(0).map(({event, ...row}) => ({...row, prevented: event.defaultPrevented})),
   view: normalize([yaw, pitch, roll, panX, panY, zoom]), restoreView, priorLimits: prior.showLimits,
   priorSame: simulationViewBefore === prior, priorCleared: !simulationViewBefore, camera: cameraFrame,
   active: simActive, open: simulationPanelOpen, hasOwner: !!sim,
   clock: sim ? [sim.time, simTarget, simLast, +simPlaying, +!!simFrame] : null,
   screen: box(canvas), visibility: {group: box(group), picker: box(picker), note: box(by('zero-pick-message')),
    finish: box(document.querySelector('.touch-finish')), touch: box(document.querySelector('.touch-picking')),
    timeline: box(timeline), contact: box(contact), legend: box(canvas.parentElement.querySelector('.legend')),
    cube: box(canvas.parentElement.querySelector('.view-cube'))},
   contact: {hidden: contact.hidden, text: contact.hidden ? '' : contact.textContent},
   hidden: timeline.hidden, inspector: {hidden: inspector.hidden, box: box(inspector), panel: camWorkspace.getViewState().panel},
   paths: by('showpath').checked, limits: by('showlimits').checked, simulationPaths: by('sim-show-paths').checked,
   picking: pickingZero, pressed: picker.getAttribute('aria-pressed'), label: picker.textContent,
   hint: zeroPick?.hint ?? null, geometry: zeroPick?.points.length ?? 0, preview: !!zeroPick?.preview,
   handles: [...group.querySelectorAll('button.zero-handle')].map(button => ({
    id: button.dataset.zeroPlane + ':' + button.dataset.zeroPoint, visibility: box(button),
    hidden: button.hidden, pressed: button.getAttribute('aria-pressed')
   })),
   focus: target(focus), ring: focus.matches(':focus-visible'),
   simulationControls: ['play', 'reset', 'end', 'progress', 'view', 'inspect'].map(key => by('sim-' + key).disabled),
   project: {revision: projectRevision, delta: projectRevision - oldProject.revision, cameraEdits,
    cameraDelta: cameraEdits - oldProject.edits, dirty: projectDirty, version},
   identity: {owner: owner === sim, material: material === sim?.stock, safety: safety === sim?.safety,
    result: source === result, model: part === model},
   stock: {time: owner.time, revision: material.revision, volume: material.removed, paused: safety.paused,
    acknowledged: !!safety.checkpoint().acknowledged,
    hit: oldContact ? [oldContact.component, oldContact.obstacle, oldContact.collision, oldContact.fraction, oldContact.gap] : null,
    heights: Array.from(new Uint8Array(bits), x => x.toString(16).padStart(2, '0')).join('')}
  };
 }
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-origin-dismiss',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const raw = fs.readFileSync('artifacts/131/region-origin-exit/reference/report.json');
  assert.equal(hash(raw), '53576cec2ed1c3b750a55835ed0c103010a3436c912f54b8a749ca8ca32e5993');
  const source = JSON.parse(raw);
  const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(source.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  assert.equal(source.producer, script('assembly-reference'));
  assert.equal(source.script, script('region-origin-exit'));
  const fixture = source.runs.find(run => run.mode === mode && run.op === 'parallel');
  assert.ok(fixture?.passed && !fixture.errors.length);
  assert.deepEqual([record.width, record.height, hasTouch], [fixture.width, fixture.height, fixture.hasTouch]);
  const reference = fixture.states.find(state => state.state === 'escape');

  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe);
  try {
   async function capture(state, screenshot = false) {
    const row = await watch.evaluate(w => w.sample());
    record.states.push({state, ...row});
    console.log(mode, state, JSON.stringify({view: row.view, focus: row.focus, ring: row.ring,
     active: row.active, open: row.open, inspector: row.inspector, events: row.events}));
    if (!probe && screenshot) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     record.states.at(-1).shot = {file, hash: hash(png)};
    }
    return row;
   }
   function click(row, target, picking) {
    const input = row.events.filter(event => ['pointerdown', 'click'].includes(event.type));
    assert.deepEqual(input.map(event => [event.type, event.target, event.trusted, event.picking]),
     [['pointerdown', target, true, picking], ['click', target, true, picking]]);
    assert.equal(input[0].pointer, hasTouch ? 'touch' : 'mouse');
   }
   const stop = await capture('stop');
   assert.deepEqual(stop.restoreView, reference.restored);
   assert.ok(stop.hasOwner && stop.active && stop.open && !stop.picking && !stop.inspector.hidden && stop.priorSame);
   assert.deepEqual([stop.stock.paused, stop.stock.acknowledged, stop.stock.heights], [true, false, reference.heights]);
   await hit('#pick-zero');
   const pick = await capture('pick');
   click(pick, 'pick-zero', false);
   assert.deepEqual(pick.project, stop.project);
   assert.deepEqual(pick.stock, stop.stock);
   assert.deepEqual([pick.focus, pick.ring], ['pick-zero', false]);

   await hit('#sideview');
   const side = await capture('side', true);
   click(side, 'sideview', true);
   assert.ok(side.hasOwner && side.active && side.open && side.picking && side.priorSame && !side.inspector.hidden);
   assert.ok(side.identity.result && side.identity.owner && side.identity.material && side.identity.safety && side.identity.model);
   assert.deepEqual(side.view, [0, 0, 0, ...pick.view.slice(3)]);
   assert.notDeepEqual(side.view, stop.restoreView, 'Lateral must differ from the saved pre-simulation view');
   assert.deepEqual([side.focus, side.ring], ['sideview', false]);
   assert.deepEqual([side.pressed, side.geometry, side.preview], ['true', 0, false]);
   assert.ok(side.visibility.group && side.visibility.timeline && side.visibility.contact);
   assert.equal(side.handles.length, 18);
   assert.ok(side.handles.some(handle => handle.visibility));
   assert.deepEqual(side.stock, stop.stock);
   assert.deepEqual(side.project, {...stop.project, revision: stop.project.revision + 1, delta: 1,
    cameraEdits: stop.project.cameraEdits + 1, cameraDelta: 1, dirty: true});

   await page.keyboard.press('Escape');
   const closed = await capture('escape', true);
   assert.deepEqual(closed.view, stop.restoreView);
   assert.notDeepEqual(closed.view, side.view);
   assert.deepEqual([closed.hasOwner, closed.active, closed.open, closed.picking, closed.priorCleared], [false, false, false, false, true]);
   assert.deepEqual(closed.identity, {owner: false, material: false, safety: false, result: true, model: true});
   assert.equal(closed.clock, null);
   assert.deepEqual(closed.project, side.project);
   assert.deepEqual(closed.stock, side.stock);
   assert.deepEqual([closed.focus, closed.ring, closed.screen], [reference.focus, reference.ring, reference.screen]);
   assert.ok(closed.hidden && closed.inspector.hidden && !closed.inspector.box);
   assert.deepEqual([closed.contact.hidden, closed.contact.text, closed.visibility.contact], [true, '', null]);
   assert.deepEqual([closed.paths, closed.limits, closed.simulationPaths], [reference.paths, stop.priorLimits, false]);
   assert.deepEqual([closed.pressed, closed.label, closed.hint, closed.geometry, closed.preview],
    ['false', reference.label, null, 0, false]);
   for (const key of ['group', 'note', 'finish', 'touch', 'timeline']) assert.equal(closed.visibility[key], null, key);
   assert.ok(closed.handles.every(handle => !handle.visibility));
   assert.ok(closed.simulationControls.every(Boolean));

   const keys = closed.events.filter(event => event.key === 'Escape');
   assert.deepEqual(keys.map(event => [event.type, event.target, event.trusted, event.picking, event.simulation,
    event.preventedAtCapture, event.prevented]),
   [['keydown', 'sideview', true, true, true, false, false],
    ['keyup', reference.focus, true, false, false, false, false]]);
   assert.ok(!closed.events.some(event => event.type === 'click'));
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
