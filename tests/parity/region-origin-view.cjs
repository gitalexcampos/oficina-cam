// Explicit camera presets during the stock-origin picker at the first shank stop.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const commands = ['topview', 'sideview', 'fit', 'iso'];
const flow = [
 ['top-before', 'topview'], ['pick', 'pick-zero'], ['top', 'topview'], ['side', 'sideview'],
 ['fit', 'fit'], ['iso', 'iso'], ['cancel', 'pick-zero'],
 ['top-again', 'topview'], ['reopen', 'pick-zero'], ['top-active', 'topview'],
 ['close-top', 'pick-zero'], ['reopen-top', 'pick-zero']
];
const screenshots = new Set(['pick', 'top', 'side', 'iso']);

function reference(name, digest, mode, record, hash) {
 const bytes = fs.readFileSync(join('artifacts', '131', name, 'reference', 'report.json'));
 assert.equal(hash(bytes), digest, name + ' report hash');
 const source = JSON.parse(bytes);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(source.sha, sha);
 assert.equal(source.producer, script('assembly-reference'));
 assert.equal(source.script, script(name));
 const run = source.runs.find(run => run.mode === mode && run.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length);
 assert.deepEqual([run.width, run.height, run.hasTouch], [record.width, record.height, record.hasTouch]);
 return run.states;
}

function observe(commands) {
 const by = id => document.getElementById(id);
 const canvas = by('view');
 const group = by('zero-handles');
 const picker = by('pick-zero');
 const owner = sim;
 const stock = owner.stock;
 const safety = owner.safety;
 const parameters = owner.currentParameters;
 const part = model;
 const job = result;
 const revision = projectRevision;
 const edits = cameraEdits;
 const events = [];
 function log(event) {
  const button = event.target.closest?.('button')?.id;
  events.push({kind: event.type, button: button || null, trusted: event.isTrusted,
   pointer: event.pointerType || null, touch: !!event.sourceCapabilities?.firesTouchEvents, active: pickingZero});
 }
 for (const type of ['pointerdown', 'click']) document.addEventListener(type, log, true);
 const rect = el => {
  if (!el?.getClientRects().length || getComputedStyle(el).visibility !== 'visible') return null;
  const {x, y, width, height} = el.getBoundingClientRect();
  return width && height ? [x, y, width, height] : null;
 };
 async function sample() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const screen = rect(canvas);
  const relative = el => {
   const box = rect(el);
   return box && [box[0] - screen[0], box[1] - screen[1], box[2], box[3]];
  };
  const focus = document.activeElement;
  const hash = await crypto.subtle.digest('SHA-256', stock.heights);
  const collision = safety.event;
  const origin = currentOrigin();
  const num = id => Number(by(id).value) || 0;
  const [w, d, h] = model.size;
  const mx = num('marginX');
  const my = num('marginY');
  const boxes = Object.fromEntries(commands.map(id => [id, relative(by(id))]));
  const buttons = [...group.querySelectorAll('button.zero-handle')];
  const handles = buttons.map(button => {
   const plane = button.dataset.zeroPlane;
   const point = Number(button.dataset.zeroPoint);
   const z = plane === 'stock-top' ? num('top') : -h - Math.max(0, num('bottomMargin'));
   const xyz = [-mx + (w + 2 * mx) * (point % 3) / 2, -my + (d + 2 * my) * Math.floor(point / 3) / 2, z];
   return {id: plane + ':' + point, plane, point, hidden: button.hidden, box: relative(button),
    disabled: button.disabled, pressed: button.getAttribute('aria-pressed'), projection: faceProjection(xyz)};
  });
  return {
   events: events.splice(0), screen, group: rect(group), boxes, handles, view: [yaw, pitch, roll, panX, panY, zoom],
   camera: cameraFrame, picking: pickingZero, picker: {box: relative(picker), disabled: picker.disabled,
    pressed: picker.getAttribute('aria-pressed'), text: picker.textContent},
   hint: zeroPick?.hint ?? null, points: zeroPick?.points.length ?? 0, preview: !!zeroPick?.preview,
   focus: focus.id || focus.tagName, ring: focus.matches(':focus-visible'),
   active: simActive, open: simulationPanelOpen, timeline: relative(by('sim-timeline')),
   time: sim?.time ?? null, target: simTarget, last: simLast, frame: simFrame, playing: simPlaying,
   position: sim?.position ?? null, index: sim?.index ?? null, kind: sim?.kind ?? null,
   paused: safety.paused, acknowledged: !!safety.checkpoint().acknowledged,
   hit: collision && {component: collision.component, obstacle: collision.obstacle,
    collision: collision.collision, fraction: collision.fraction, gap: collision.gap},
   revision: stock.revision, volume: stock.removed,
   heights: Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join(''),
   level: by('sim-safety').dataset.level, alertTitle: by('sim-alert-title').textContent,
   alertHit: by('sim-alert-hit').textContent, contact: by('sim-contact').hidden ? '' : by('sim-contact').textContent,
   contactBox: relative(by('sim-contact')),
   texts: ['time', 'position', 'volume', 'state', 'play', 'percent'].map(key => by('sim-' + key).textContent),
   progress: num('sim-progress'), speed: num('sim-speed'),
   identity: {simulation: owner === sim, stock: stock === sim?.stock, safety: safety === sim?.safety,
    parameters: parameters === sim?.currentParameters, model: part === model, result: job === result},
   publication: {version, status: by('calculation-status').dataset.kind, codeDisabled: by('code').disabled,
    exportDisabled: by('export').disabled, origin: [by('originRef').value, num('originPoint'), by('originZ').value,
     origin.position, origin.axes, activeWorkOffset()], entries: entries.length, draftPending, editingDirty},
   project: {revision: projectRevision, delta: projectRevision - revision,
    cameraEdits, cameraDelta: cameraEdits - edits, dirty: projectDirty}
  };
 }
 return {sample, close() {
  for (const type of ['pointerdown', 'click']) document.removeEventListener(type, log, true);
 }};
}

function checkHandles(row, referenceHandles) {
 assert.equal(row.handles.length, 18);
 assert.deepEqual(row.handles.map(h => h.id), referenceHandles.map(h => h.id));
 for (const [i, h] of row.handles.entries()) {
  assert.ok(!h.disabled);
  assert.equal(h.pressed, referenceHandles[i].pressed);
  if (!row.picking) {
   assert.equal(h.box, null);
   continue;
  }
  const [x, y] = h.projection;
  const [u, v] = row.handles[(i + 9) % 18].projection;
  const sx = x + (Math.hypot(x - u, y - v) < 34 ? (i < 9 ? -19 : 19) : 0);
  const [, , width, height] = row.screen;
  assert.equal(h.hidden, sx < 16 || sx > width - 16 || y < 16 || y > height - 16, h.id);
  assert.equal(!!h.box, !h.hidden, h.id);
  if (h.box) {
   const [left, top, width, height] = h.box;
   assert.ok(Math.abs(left + width / 2 - sx) <= 1 / 64 && Math.abs(top + height / 2 - y) <= 1 / 64);
  }
 }
}

require('./assembly-reference.cjs')({
 name: 'region-origin-view',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const [stop, pick, cancel] = reference('region-origin-handles',
   '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754', mode, record, hash);
  const [exitTop, exitPick] = reference('region-origin-exit',
   '53576cec2ed1c3b750a55835ed0c103010a3436c912f54b8a749ca8ca32e5993', mode, record, hash);
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, commands);
  try {
   const baseline = await watch.evaluate(w => w.sample());
   assert.equal(baseline.speed, 1);
   assert.equal(baseline.project.revision, stop.setup.revision);
   assert.deepEqual(baseline.view, stop.view);
   assert.deepEqual(baseline.events, []);
   assert.deepEqual(baseline.publication.origin,
    [stop.setup.ref, stop.setup.point, stop.setup.z, stop.setup.position, stop.setup.axes, stop.setup.offset]);
   const side = [0, 0, 0, ...exitTop.view.slice(3)];
   const orientations = [exitTop.view, exitPick.view, exitTop.view, side, [0, 0, 0, 0, 0, 1], exitPick.view, exitPick.view,
    exitTop.view, exitPick.view, exitTop.view, exitTop.view, exitPick.view];
   const changed = [1, 1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 7];
   const stable = ['time', 'target', 'last', 'frame', 'playing', 'position', 'index', 'kind', 'paused', 'acknowledged',
    'hit', 'revision', 'volume', 'heights', 'level', 'alertTitle', 'alertHit', 'contact', 'texts', 'progress', 'speed'];
   let wasPicking = false;
   for (const [i, [state, id]] of flow.entries()) {
    await hit('#' + id);
    const row = await watch.evaluate(w => w.sample());
    record.states.push({state, ...row});
    console.log(mode, state, JSON.stringify({view: row.view, focus: row.focus, ring: row.ring,
     picking: row.picking, screen: row.screen, group: row.group, project: row.project, events: row.events}));
    assert.ok(Object.values(row.identity).every(Boolean), state + ' simulation and result identities');
    assert.ok(row.active && row.open && row.timeline && row.contactBox);
    for (const k of stable) assert.deepEqual(row[k], stop[k], state + ' ' + k);
    assert.deepEqual(row.publication, baseline.publication, state + ' publication/origin');
    assert.deepEqual([row.project.delta, row.project.cameraDelta, row.project.dirty], [changed[i], changed[i], true], state);
    assert.deepEqual(row.view.map(value => value === 0 ? 0 : value), orientations[i], state + ' camera');
    assert.deepEqual([row.focus, row.ring], [id, false], state + ' focus');
    const on = id === 'pick-zero' ? !wasPicking : wasPicking;
    assert.equal(row.picking, on);
    assert.deepEqual(row.screen, (on ? pick : state === 'cancel' ? cancel : stop).rect);
    assert.deepEqual(row.group, on ? exitPick.group : null);
    assert.ok(Object.values(row.boxes).every(Boolean), state + ' visible view commands');
    assert.ok(row.picker.box && !row.picker.disabled && !row.points && !row.preview);
    assert.equal(row.picker.pressed, String(on));
    assert.equal(row.picker.text, (on ? pick : stop).picker.text);
    assert.equal(row.hint, on ? pick.message.text : null);
    const types = row.events.map(e => [e.kind, e.button, e.trusted, e.active]);
    assert.deepEqual(types, ['pointerdown', 'click'].map(kind => [kind, id, true, wasPicking]), state + ' DOM action');
    assert.equal(row.events[0].pointer, hasTouch ? 'touch' : 'mouse');
    // Before the first entry there is no aria-pressed yet. Keep that state distinct.
    checkHandles(row, (state === 'top-before' ? stop : on ? pick : cancel).handles);
    wasPicking = on;
    if (!probe && screenshots.has(state)) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     record.states.at(-1).shot = {file, hash: hash(png)};
    }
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
