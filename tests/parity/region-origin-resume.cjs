// One real Continue while the stock-origin picker remains open at the first safety stop.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');

function observe() {
 const by = id => document.getElementById(id);
 const el = key => by('sim-' + key);
 const play = el('play');
 const canvas = by('view');
 const group = by('zero-handles');
 const picker = by('pick-zero');
 const owner = sim;
 const stock = sim.stock;
 const safety = sim.safety;
 const params = sim.currentParameters;
 const job = result;
 const part = model;
 const frames = [];
 const clicks = [];
 const pending = [];
 let done = null;
 const limit = owner.time + .35;

 function contact(event) {
  return event ? {component: event.component, obstacle: event.obstacle, collision: event.collision,
   fraction: event.fraction, gap: event.gap} : null;
 }
 function box(element, relative = true) {
  if (!element?.getClientRects().length || getComputedStyle(element).visibility !== 'visible') return null;
  const rect = element.getBoundingClientRect();
  const base = canvas.getBoundingClientRect();
  return rect.width && rect.height ?
   [rect.x - (relative ? base.x : 0), rect.y - (relative ? base.y : 0), rect.width, rect.height] : null;
 }
 function sample() {
  const state = safety.checkpoint();
  const focus = document.activeElement;
  const row = {time: sim.time, target: simTarget, last: simLast, lastDraw: simLastDraw, frame: simFrame,
   playing: simPlaying, paused: safety.paused, acknowledged: !!state.acknowledged, ack: contact(state.acknowledged),
   recent: contact(state.recent), hit: contact(safety.event), position: sim.position.slice(), index: sim.index,
   kind: sim.kind, path: sim.pathIndex, operation: sim.operationIndex, revision: stock.revision, volume: stock.removed,
   same: owner === sim && stock === sim.stock && safety === sim.safety && params === sim.currentParameters &&
    job === result && part === model,
   selected: el('region').value, quality: el('quality').value, region: stock.region?.id ?? '', stockQuality: stock.quality,
   size: [stock.nx, stock.ny], speed: Number(el('speed').value), progress: Number(el('progress').value),
   focus: focus.id || focus.tagName, ring: focus.matches(':focus-visible'), level: el('safety').dataset.level,
   alertTitle: el('alert-title').textContent, alertHit: el('alert-hit').textContent,
   contact: el('contact').hidden ? '' : el('contact').textContent,
   texts: ['time', 'position', 'volume', 'state', 'play', 'percent'].map(key => el(key).textContent),
   active: simActive, open: simulationPanelOpen, picking: pickingZero,
   picker: [picker.getAttribute('aria-pressed'), picker.disabled, picker.textContent],
   hint: zeroPick?.hint ?? null, points: zeroPick?.points.length ?? 0, preview: !!zeroPick?.preview,
   view: [yaw, pitch, roll, panX, panY, zoom], camera: cameraFrame, rect: box(canvas, false),
   group: box(group), touch: box(document.querySelector('.touch-picking')),
   timeline: box(el('timeline')), playBox: box(play), contactBox: box(el('contact')),
   handles: [...group.querySelectorAll('button.zero-handle')].map(button => ({
    id: button.dataset.zeroPlane + ':' + button.dataset.zeroPoint, hidden: button.hidden,
    disabled: button.disabled, pressed: button.getAttribute('aria-pressed'), box: box(button)
   })),
   project: [projectRevision, projectDirty, cameraEdits, version, by('originRef').value, by('originPoint').value,
    by('originZ').value, activeWorkOffset(), entries.length, draftPending, editingDirty]};
  const digest = crypto.subtle.digest('SHA-256', stock.heights).then(bytes => {
   row.heights = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
  });
  pending.push(digest);
  return row;
 }
 async function stable() {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
  const row = sample();
  await Promise.all(pending);
  return row;
 }
 function clicked(event) {
  clicks.push({trusted: event.isTrusted, pointer: event.pointerType ?? null, target: event.target.closest('button')?.id,
   picking: pickingZero, paused: safety.paused, playing: simPlaying, time: sim.time});
 }
 const observer = new MutationObserver(() => {
  const row = sample();
  frames.push(row);
  if (row.paused) done = 'second-stop';
  else if (!row.playing) done = 'stopped-without-safety-pause';
  else if (row.time >= limit) done = 'window';
  if (done) observer.disconnect();
 });
 function point() {
  const [x, y, w, h] = box(play, false);
  const point = [Math.round(x + w / 2), Math.round(y + h / 2)];
  const target = document.elementFromPoint(...point);
  if (!play.contains(target) || play.disabled) throw Error('Continue center is obstructed or disabled');
  return {point, target: target.closest('button').id, text: play.textContent};
 }
 function motion() {
  const segments = [];
  for (const segment of simulationMotionSegments(owner.result, owner.timingProfile)) {
   const {kind, a, b, start, end, arc, motion} = segment;
   segments.push({kind, a, b, start, end, arc: !!arc, profile: motion});
   if (end >= limit + .1) break;
  }
  return {previewDuration: owner.plan.duration, limit, count: owner.plan.segmentCount, segments};
 }
 function close() {
  observer.disconnect();
  play.removeEventListener('click', clicked, true);
 }
 return {stable, point, motion, close, done: () => done, arm() {
  play.addEventListener('click', clicked, true);
  observer.observe(play, {attributes: true, attributeFilter: ['data-playing']});
 }, async finish() {
  close();
  await Promise.all(pending);
  const [start, ...publications] = frames;
  return {reason: done, limit, clicks, start, frames: publications};
 }};
}

function equal(row, ref, keys, state) {
 for (const key of keys) assert.deepEqual(row[key], ref[key], state + ' ' + key);
}

require('./assembly-reference.cjs')({
 name: 'region-origin-resume',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress, hasTouch, probe, dir, hash}) {
  const raw = fs.readFileSync('artifacts/131/region-origin-handles/reference/report.json');
  assert.equal(hash(raw), '261fca1d9099f9c8ecfdd6c92f1502279644bdf8323c685b26a6f52636ff6754');
  const source = JSON.parse(raw);
  const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
  assert.equal(source.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  assert.equal(source.producer, script('assembly-reference'));
  assert.equal(source.script, script('region-origin-handles'));
  const fixture = source.runs.find(run => run.mode === mode && run.op === 'parallel');
  assert.ok(fixture?.passed && !fixture.errors.length);
  assert.deepEqual([record.width, record.height, hasTouch], [fixture.width, fixture.height, fixture.hasTouch]);
  const [, reference] = fixture.states;

  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  assert.deepEqual(await page.evaluate(() => {
   const {operation, tool, diameter, step} = result.p;
   return [operation, tool, diameter, step, document.getElementById('assembly-mode').value, activeWorkOffset(),
    sim.time, simTarget, simPlaying, !!sim.safety.event, !!sim.stock.region];
  }), ['parallel', 'ball', 4, 1, 'fixed', 'G54', 0, 0, false, false, false]);
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  await hit('#pick-zero');
  const watch = await page.evaluateHandle(observe);
  try {
   async function capture(state, shot) {
    const row = await watch.evaluate(w => w.stable());
    record.states.push({state, ...row});
    if (!probe && shot) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     record.states.at(-1).shot = {file, hash: hash(png)};
    }
    return row;
   }
   const stop = await capture('pick', true);
   const cut = ['time', 'target', 'position', 'index', 'kind', 'revision', 'volume', 'heights', 'progress',
    'hit', 'paused', 'playing', 'acknowledged', 'contact', 'level', 'alertTitle', 'alertHit', 'texts'];
   equal(stop, reference, [...cut, 'view', 'camera', 'rect', 'group', 'touch', 'focus', 'ring'], 'pick');
   assert.ok(stop.same && stop.active && stop.open && stop.picking && stop.paused && !stop.frame && !stop.last);
   assert.deepEqual([stop.speed, stop.selected, stop.quality, stop.region, stop.stockQuality], [1, '', 'detail', '', 'detail']);
   assert.equal(stop.picker[0], 'true');
   assert.ok(!stop.picker[1] && !stop.points && !stop.preview);
   record.motion = await watch.evaluate(w => w.motion());
   assert.ok(record.motion.segments.at(-1).end >= record.motion.limit + .1);
   const target = record.target = await watch.evaluate(w => w.point());
   await watch.evaluate(w => w.arm());
   if (hasTouch) await page.touchscreen.tap(...target.point);
   else await page.mouse.click(...target.point);
   await page.waitForFunction(w => w.done(), watch, {timeout: 15000});
   const trace = record.trace = await watch.evaluate(w => w.finish());
   assert.deepEqual(trace.clicks, [{trusted: true, pointer: hasTouch ? 'touch' : 'mouse', target: 'sim-play',
    picking: true, paused: true, playing: false, time: stop.time}]);

   const {start, frames} = trace;
   assert.ok(start?.playing && !start.paused && start.acknowledged && start.last === 0 && frames.length > 0);
   equal(start, stop, ['time', 'target', 'position', 'index', 'revision', 'volume', 'heights', 'hit'], 'start');
   assert.deepEqual(start.ack, stop.hit);
   const invariant = ['active', 'open', 'picking', 'picker', 'hint', 'points', 'preview', 'view', 'camera',
    'rect', 'group', 'touch', 'handles', 'project', 'speed', 'selected', 'quality', 'region', 'stockQuality', 'size'];
   let previous = start;
   trace.ticks = [];
   for (const row of [start, ...frames]) {
    equal(row, stop, invariant, 'publication');
    assert.ok(row.same);
    if (row === start) continue;
    const tick = row.paused ? row.lastDraw : row.last;
    assert.ok(previous.playing && tick > previous.last);
    const dt = previous.last ? Math.min(.1, (tick - previous.last) / 1000) : 0;
    const wanted = Math.abs(previous.target - previous.time) >= 1e-7 ? previous.target : previous.target + dt;
    trace.ticks.push(tick);
    row.requestedTarget = wanted;
    assert.ok(row.time >= previous.time && row.time <= wanted && row.revision >= previous.revision && row.volume >= previous.volume);
    assert.equal(row.target, row.paused ? row.time : wanted);
    previous = row;
   }
   record.secondPause = trace.reason === 'second-stop';
   console.log(mode, trace.reason, JSON.stringify({click: trace.clicks[0], ticks: trace.ticks,
    time: previous.time, position: previous.position, volume: previous.volume, revision: previous.revision, hit: previous.hit}));
   if (record.secondPause) {
    assert.ok(!previous.playing && !previous.acknowledged && !previous.frame && !previous.last && previous.hit?.collision);
    const stopped = await capture('second-stop', true);
    equal(stopped, previous, [...cut, ...invariant, 'contactBox'], 'second stop');
    // simulation-timeline.js:65. MutationObserver sees the new height
    // before ResizeObserver places the panel. Keep both sets of boxes.
    equal(stopped, stop, ['timeline', 'playBox'], 'settled stop layout');
    record.reflow = {published: [previous.timeline, previous.playBox], settled: [stopped.timeline, stopped.playBox]};
    assert.deepEqual([stopped.focus, stopped.ring], ['sim-play', false]);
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
