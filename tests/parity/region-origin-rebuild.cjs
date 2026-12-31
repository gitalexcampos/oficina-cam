// Exercise the restored cursor without driving the visible simulation or its worker.
'use strict';
const assert = require('node:assert/strict');

async function trial() {
 const live = sim;
 const stock = live.stock;
 const monitor = live.safety;
 const controls = id => document.getElementById(id);
 const picker = controls('pick-zero');
 const speed = Number(controls('sim-speed').value);
 const source = [live.result.p.operation, live.result.p.tool, live.result.p.diameter, live.result.p.step,
  controls('assembly-mode').value, activeWorkOffset(), stock.quality, stock.region?.id ?? '', speed];
 if (!pickingZero || !simActive || !simulationPanelOpen || !monitor.paused || simPlaying || simFrame ||
  live.index < 1 || !live.segment || live.displayStock || live.indexed || live.cylindrical || stock.formVoids?.size ||
  stock.undercut || stock.barrelBands || stock.voids) {
  throw Error('Only the paused first contact on the whole XYZ stock is supported');
 }
 const fixtures = fixtureManager?.getFixtures() ?? [];
 const owner = {cursor: live.cursor, segment: live.segment, rebuild: live.rebuild, result, revision: projectRevision};
 const collision = hit => hit ? {component: hit.component, obstacle: hit.obstacle,
  collision: hit.collision, fraction: hit.fraction, gap: hit.gap} : null;
 async function sample(play) {
  const safety = play.safety.checkpoint();
  const s = play.stock;
  const bytes = await crypto.subtle.digest('SHA-256', s.heights);
  return {time: play.time, index: play.index, path: play.pathIndex, operation: play.operationIndex,
   position: play.position.slice(), kind: play.kind, revision: s.revision, volume: s.removed,
   heights: Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join(''),
   paused: safety.paused, hit: collision(safety.event), recent: collision(safety.recent),
   acknowledged: collision(safety.acknowledged)};
 }
 const visible = () => ({target: simTarget, last: simLast, frame: simFrame, playing: simPlaying, picking: pickingZero,
  picker: picker.getAttribute('aria-pressed'), focus: document.activeElement.id,
  revision: projectRevision, camera: [yaw, pitch, roll, panX, panY, zoom],
  contact: controls('sim-contact').hidden ? null : controls('sim-contact').textContent});
 const cursor = play => ({installed: !!play.cursor, rebuilding: play.rebuild?.index ?? null});
 const before = {frame: await sample(live), visible: visible(), cursor: cursor(live)};

 // Read the already materialized segment directly. Calling frameState on the
 // visible instance could evaluate its currentSegment getter.
 const frame = {time: live.time, position: live.position, index: live.index, kind: live.kind,
  pathIndex: live.pathIndex, operationIndex: live.operationIndex, currentSegment: live.segment,
  removed: stock.removed, revision: stock.revision, monitor: monitor.checkpoint()};
 const initialStock = stock.heights.slice();
 const dt = .1;
 async function route(name, maxSegments, budgetMs) {
  const play = new Simulation(live.result, live.options);
  monitorSimulation(play, selectedMachine, fixtures, monitor.margin);
  if (play.stock.heights.length !== initialStock.length || play.stock === stock || play.safety === monitor || play.background) {
   throw Error('Independent simulation must use the same stock grid and its own safety monitor without playback');
  }
  // Match stock-playback.js: apply the grid before restoring the frame data.
  play.stock.heights.set(initialStock);
  play.restoreFrame(structuredClone(frame));
  const restored = await sample(play);
  const restoredCursor = cursor(play);
  play.safety.resume();
  play.safety.beginFrame();
  const resumed = await sample(play);
  const target = playbackTarget(play, play.time, true, dt, speed);
  const reached = play.advance(target, maxSegments, budgetMs);
  const first = {state: await sample(play), cursor: cursor(play), reached};
  const retained = playbackTarget(play, target, true, dt, speed);
  let terminal = first;
  if (name !== 'immediate') {
   play.safety.beginFrame();
   const reached = play.advance(retained, Infinity, Infinity);
   terminal = {state: await sample(play), cursor: cursor(play), reached};
  }
  const stoppedTarget = playbackTarget(play, play.time, false, dt, speed);
  return {name, limits: [Number.isFinite(maxSegments) ? maxSegments : null, Number.isFinite(budgetMs) ? budgetMs : null],
   restored, restoredCursor, resumed, target, first, retained, terminal, stoppedTarget};
 }
 const routes = [];
 routes.push(await route('immediate', Infinity, Infinity));
 routes.push(await route('max-segments', 1, Infinity));
 routes.push(await route('zero-budget', Infinity, 0));
 const after = {frame: await sample(live), visible: visible(), cursor: cursor(live)};
 const same = [sim === live, live.stock === stock, live.safety === monitor, live.cursor === owner.cursor,
  live.segment === owner.segment, live.rebuild === owner.rebuild, result === owner.result, projectRevision === owner.revision];
 return {source, dt, before, after, routes, same};
}

require('./assembly-reference.cjs')({
 name: 'region-origin-rebuild',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, hit, mode, record, region, progress}) {
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  await hit('#pick-zero');
  const run = record.rebuild = await page.evaluate(trial);
  const {before, after, routes} = run;
  const [immediate, maxSegments, zeroBudget] = routes;
  console.log(mode, JSON.stringify({start: before.frame.time, target: immediate.target,
   routes: routes.map(route => ({name: route.name, interrupted: route.first.cursor.rebuilding, retained: route.retained,
    time: route.terminal.state.time, paused: route.terminal.state.paused, revision: route.terminal.state.revision,
    heights: route.terminal.state.heights}))}));
  assert.deepEqual(run.source, ['parallel', 'ball', 4, 1, 'fixed', 'G54', 'detail', '', 1]);
  assert.ok(run.same.every(Boolean));
  assert.deepEqual(before, after, 'the visible playhead, camera and stock are untouched');
  assert.ok(before.visible.picking && before.visible.picker === 'true' && before.visible.focus === 'pick-zero');
  assert.deepEqual([before.visible.target, before.visible.last, before.visible.frame, before.visible.playing],
   [before.frame.time, 0, 0, false]);
  assert.deepEqual([before.frame.paused, before.frame.hit?.component, before.frame.hit?.obstacle, before.frame.hit?.collision],
   [true, 'shank', 'stock', true]);
  assert.equal(before.frame.acknowledged, null);
  for (const route of routes) {
   assert.deepEqual(route.restored, before.frame, route.name + ' restored frame');
   assert.deepEqual(route.restoredCursor, {installed: false, rebuilding: null});
   assert.deepEqual(route.resumed, {...before.frame, paused: false, acknowledged: before.frame.hit, recent: null});
   assert.equal(route.target, before.frame.time + run.dt);
  }

  for (const route of [maxSegments, zeroBudget]) {
   assert.equal(route.first.reached, false);
   assert.deepEqual(route.first.cursor, {installed: false, rebuilding: 1});
   assert.deepEqual(route.first.state, route.resumed, route.name + ' did not advance the clock or material');
   assert.equal(route.retained, route.target, route.name + ' retained the outstanding target');
   assert.deepEqual(route.terminal, immediate.terminal, route.name + ' converges to the uninterrupted advance');
  }
  const end = immediate.terminal;
  assert.deepEqual(end.cursor, {installed: true, rebuilding: null});
  assert.equal(end.reached, false, 'the second collision interrupts the requested advance');
  assert.ok(end.state.paused && end.state.hit?.collision && !end.state.acknowledged);
  assert.ok(end.state.time > before.frame.time && end.state.time < immediate.target);
  assert.ok(end.state.revision > before.frame.revision && end.state.volume > before.frame.volume);
  assert.notEqual(end.state.heights, before.frame.heights);
  for (const route of routes) assert.equal(route.stoppedTarget, end.state.time);
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
