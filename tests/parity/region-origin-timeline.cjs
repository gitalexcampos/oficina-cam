// Reset and replay the first safety stop with the stock-origin picker still open.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const collisionFields = ['time', 'target', 'last', 'frame', 'playing', 'position', 'index', 'kind', 'progress',
 'paused', 'acknowledged', 'hit', 'volume', 'heights', 'level', 'alertTitle', 'alertHit', 'contact', 'contactBox', 'texts'];
const initialFields = ['time', 'position', 'index', 'progress', 'volume', 'heights', 'texts'];

function readReference(name, digest, record, hash) {
 const raw = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(raw), digest);
 const ref = JSON.parse(raw);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(ref.sha, sha);
 assert.equal(ref.producer, script('assembly-reference'));
 assert.equal(ref.script, script(name));
 const run = ref.runs.find(run => run.mode === record.mode && run.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states;
}

function observe() {
 const by = id => document.getElementById(id);
 const el = key => by('sim-' + key);
 const canvas = by('view');
 const picker = by('pick-zero');
 const group = by('zero-handles');
 const bar = document.querySelector('.touch-picking');
 const owner = sim;
 const material = owner.stock;
 const monitor = owner.safety;
 const parameters = owner.currentParameters;
 const part = model;
 const job = result;
 const events = [];
 const types = ['pointerdown', 'click', 'focusin', 'keydown', 'input'];
 function control(node) {
  return node?.closest('.touch-picking') ? 'touch-picking' : node?.closest('button')?.id || node?.id || node?.localName || null;
 }
 function log(event) {
  events.push({kind: event.type, target: control(event.target), key: event.key ?? null,
   trusted: event.isTrusted, pointer: event.pointerType ?? null, active: pickingZero,
   value: event.type === 'input' && event.target === el('progress') ? Number(event.target.value) : null});
 }
 for (const type of types) document.addEventListener(type, log, true);

 function rect(node, relative = false) {
  if (!node?.getClientRects().length || getComputedStyle(node).visibility !== 'visible') return null;
  const {x, y, width, height} = node.getBoundingClientRect();
  const view = canvas.getBoundingClientRect();
  return width && height ? [x - (relative ? view.x : 0), y - (relative ? view.y : 0), width, height] : null;
 }

 function hits(node) {
  const box = rect(node);
  if (!box) return null;
  const [x, y, width, height] = box;
  function at(u, v) {
   const point = [Math.round(x + width * u), Math.round(y + height * v)];
   const target = document.elementFromPoint(...point);
   return {point, hit: control(target), reaches: node.contains(target), covered: !!bar?.contains(target)};
  }
  return {box, disabled: node.disabled, center: at(.5, .5), left: at(.1, .5), right: at(.9, .5)};
 }

 function describeHit(e) {
  return e ? {component: e.component, obstacle: e.obstacle, collision: e.collision, fraction: e.fraction, gap: e.gap} : null;
 }

 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const focus = document.activeElement;
  const heights = await crypto.subtle.digest('SHA-256', material.heights);
  const c = monitor.checkpoint();
  const s = sim.stock;
  const keys = ['timeline', 'timeline-handle', 'timeline-reset', 'reset', 'time', 'position', 'volume', 'progress', 'percent'];
  return {events: events.splice(0), view: [yaw, pitch, roll, panX, panY, zoom], camera: cameraFrame,
   rect: rect(canvas), group: rect(group, true), touch: rect(bar, true), timeline: keys.map(key => rect(el(key), true)),
   picking: pickingZero, picker: {pressed: picker.getAttribute('aria-pressed'), disabled: picker.disabled,
    text: picker.textContent, box: rect(picker, true)}, hint: zeroPick?.hint ?? null,
   points: zeroPick?.points.length ?? 0, preview: !!zeroPick?.preview,
   handles: [...group.querySelectorAll('button.zero-handle')].map(button => ({
    id: button.dataset.zeroPlane + ':' + button.dataset.zeroPoint, hidden: button.hidden,
    disabled: button.disabled, pressed: button.getAttribute('aria-pressed'), box: rect(button, true)
   })),
   reset: hits(el('reset')), progressHit: hits(el('progress')),
   focus: focus.id || focus.tagName, ring: focus.matches(':focus-visible'),
   time: sim.time, target: simTarget, last: simLast, frame: simFrame, playing: simPlaying, position: sim.position.slice(),
   index: sim.index, kind: sim.kind, progress: Number(el('progress').value), speed: Number(el('speed').value),
   paused: monitor.paused, acknowledged: !!c.acknowledged, recent: describeHit(c.recent), hit: describeHit(monitor.event),
   active: simActive, open: simulationPanelOpen, revision: s.revision, volume: s.removed,
   heights: Array.from(new Uint8Array(heights), x => x.toString(16).padStart(2, '0')).join(''),
   quality: el('quality').value, selected: el('region').value, region: s.region?.id ?? '', stockQuality: s.quality,
   size: [s.nx, s.ny], level: el('safety').dataset.level, alertTitle: el('alert-title').textContent,
   alertHit: el('alert-hit').textContent, contact: el('contact').hidden ? '' : el('contact').textContent,
   contactBox: rect(el('contact'), true),
   texts: ['time', 'position', 'volume', 'state', 'play', 'percent'].map(key => el(key).textContent),
   identity: [sim === owner, s === material, sim.safety === monitor, sim.currentParameters === parameters,
    result === job, model === part],
   project: [projectRevision, cameraEdits, projectDirty, version, by('originRef').value, by('originPoint').value,
    by('originZ').value, activeWorkOffset(), entries.length, draftPending, editingDirty]
  };
 }
 return {sample, close() {
  for (const type of types) document.removeEventListener(type, log, true);
 }};
}

function equals(row, base, keys, state) {
 for (const key of keys) assert.deepEqual(row[key], base[key], state + ' ' + key);
}

require('./assembly-reference.cjs')({
 name: 'region-origin-timeline-touch',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const [, picked] = readReference('region-origin-handles',
   '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754', record, hash);
  const initial = readReference('region-live',
   '75c8fcf8386eae4c6710cc01a870fdb0b9e19ef2b0372059c4186d410b1b978c', record, hash).find(row => row.state === 'reset');
  const paused = () => page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await paused();

  const watch = await page.evaluateHandle(observe);
  async function capture(state, shot = false) {
   const row = await watch.evaluate(w => w.sample());
   console.log(mode, state, JSON.stringify({focus: row.focus, ring: row.ring, contact: row.contact,
    time: row.time, revision: row.revision, progressHit: row.progressHit, events: row.events}));
   record.states.push({state, ...row});
   assert.ok(row.identity.every(Boolean) && row.active && row.open);
   assert.deepEqual([row.speed, row.frame, row.last, row.acknowledged, row.playing], [1, 0, 0, false, false]);
   if (!probe && shot) {
    const file = mode + '-' + state + '.png';
    const png = await page.screenshot();
    fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
    record.states.at(-1).shot = {file, hash: hash(png)};
   }
   return row;
  }
  const actions = row => row.events.filter(e => ['pointerdown', 'click'].includes(e.kind));
  try {
   const stop = await capture('stop');
   assert.ok(stop.paused && stop.hit?.collision && !stop.picking);
   await hit('#pick-zero');
   const pick = await capture('pick');
   equals(pick, picked, collisionFields, 'pick');
   equals(pick, stop, ['project', 'revision'], 'pick');
   equals(pick, picked, ['view', 'camera', 'rect', 'group', 'touch', 'timeline', 'focus', 'ring'], 'pick');
   assert.deepEqual(pick.handles, picked.handles.map(({id, hidden, disabled, pressed, box}) => ({id, hidden, disabled, pressed, box})));
   assert.ok(pick.picking && !pick.points && !pick.preview && !pick.picker.disabled);
   assert.equal(pick.picker.pressed, 'true');
   assert.ok(!pick.reset.disabled && pick.reset.center.reaches && !pick.reset.center.covered);
   const point = pick.reset.center.point;
   if (hasTouch) await page.touchscreen.tap(...point);
   else await page.mouse.click(...point);

   const reset = await capture('reset', true);
   const common = ['project', 'picking', 'picker', 'hint', 'points', 'preview', 'handles',
    'view', 'camera', 'rect', 'group', 'touch', 'quality', 'selected', 'region', 'stockQuality', 'size'];
   equals(reset, pick, common, 'reset');
   equals(reset, initial, initialFields, 'reset');
   assert.equal(reset.timeline[0][3], initial.timeline[0][3], 'Reset restores the ready timeline height');
   assert.deepEqual(reset.timeline[7], pick.timeline[7], 'The range stays anchored at the bottom');
   assert.deepEqual([reset.paused, reset.hit, reset.recent, reset.level, reset.contact, reset.contactBox],
    [false, null, null, 'normal', '', null]);
   assert.deepEqual([reset.time, reset.target, reset.kind, reset.revision], [0, 0, 'ready', pick.revision + 1]);
   assert.deepEqual([reset.focus, reset.ring], ['sim-reset', false]);
   assert.deepEqual(actions(reset).map(e => [e.kind, e.target, e.trusted, e.active]),
    ['pointerdown', 'click'].map(type => [type, 'sim-reset', true, true]));
   assert.equal(actions(reset)[0].pointer, hasTouch ? 'touch' : 'mouse');
   assert.ok(!reset.progressHit.disabled);
   assert.equal(reset.progressHit.center.covered, hasTouch);
   assert.equal(reset.progressHit.center.reaches, !hasTouch);

   const route = [];
   for (let i = 0; i < 8 && route.at(-1) !== 'sim-progress'; i++) {
    await page.keyboard.press('Tab');
    route.push(await page.evaluate(() => document.activeElement.id || document.activeElement.tagName));
   }
   record.keyboardRoute = route;
   assert.equal(route.at(-1), 'sim-progress', 'Tab route from Reset must reach the range');
   const focused = await capture('progress-focus');
   assert.deepEqual([focused.focus, focused.ring], ['sim-progress', true]);
   equals(focused, reset, [...common, ...collisionFields, 'timeline', 'revision'], 'progress-focus');
   assert.deepEqual(actions(focused), []);
   assert.equal(focused.events.filter(e => e.kind === 'keydown' && e.key === 'Tab' && e.trusted).length, route.length);

   await page.keyboard.press('End');
   await paused();
   const again = await capture('again', true);
   // app.js:5525 marks every sim-* input, even while already dirty.
   // Only End emits an input in this sequence. Reset and focus do not.
   const expected = {...pick, project: [pick.project[0] + 1, ...pick.project.slice(1)]};
   equals(again, expected, [...common, ...collisionFields, 'timeline'], 'again');
   assert.equal(again.revision, reset.revision + 2);
   assert.deepEqual([again.focus, again.ring], ['sim-progress', true]);
   assert.deepEqual(actions(again), []);
   assert.deepEqual(again.events.filter(e => ['keydown', 'input'].includes(e.kind)).map(e => [
    e.kind, e.target, e.key, e.trusted, e.active, e.value
   ]), [['keydown', 'sim-progress', 'End', true, true, null], ['input', 'sim-progress', null, true, true, 1000]]);
   if (hasTouch) {
    assert.equal(again.progressHit.center.covered, true);
    await page.touchscreen.tap(...again.progressHit.center.point);
    const covered = await capture('covered');
    equals(covered, again, [...common, ...collisionFields, 'timeline', 'revision'], 'covered');
    assert.deepEqual(actions(covered).map(e => [e.kind, e.target, e.pointer, e.trusted]),
     ['pointerdown', 'click'].map(type => [type, 'touch-picking', 'touch', true]));
    assert.ok(!covered.events.some(e => e.kind === 'input'));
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
