// @ts-check
// Run finish inspection on a real paused assembly and preserve its full stock buffers.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {endianness} = require('node:os');

const inspectorHash = 'a267ed0e482ed0cdca20b16ed4a05519d4e763e59a62d2557b7faf539f48612b';
const nodes = {
 main: 'main', viewport: '.viewport', canvas: '#view', inspector: '.app-inspector', scroll: '.inspector-content',
 inspect: '#sim-inspect', quality: '#sim-quality', region: '#sim-region', view: '#sim-view', lighting: '#sim-lighting',
 tool: '#sim-show-tool', paths: '#sim-show-paths', limits: '#showlimits', generalPaths: '#showpath', holder: '#sim-transparent',
 warning: '#sim-safety', title: '#sim-alert-title', alertHit: '#sim-alert-hit', scope: '#sim-alert-scope',
 contact: '#sim-contact', state: '#sim-state', detail: '#sim-detail', status: '#status', timeline: '#sim-timeline',
 play: '#sim-play', time: '#sim-time', position: '#sim-position', volume: '#sim-volume', progress: '#sim-progress',
 speed: '#sim-speed', contrast: '#sim-contrast', angle: '#sim-light-angle'
};

function observe(nodes) {
 const at = key => document.querySelector(nodes[key]);
 const original = {owner: sim, stock: sim.stock, monitor: sim.safety, result: result, model, assembly};
 let last = sim;
 const identify = node => node?.id || [...(node?.classList ?? [])].join('.') || node?.localName || null;
 const events = [];
 const types = ['focusin', 'focusout', 'keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'input', 'change'];
 const hit = event => event && [event.component, event.obstacle, event.collision, event.fraction, event.gap];
 function clock() {
  return {time: sim.time, target: simTarget, duration: sim.plan.duration, playing: simPlaying,
   raf: simFrame, last: simLast, paused: sim.safety.paused, acknowledged: !!sim.safety.checkpoint().acknowledged,
   active: simActive, panel: simulationPanelOpen};
 }
 function recordEvent(phase, event) {
  events.push({phase, type: event.type, target: identify(event.target), key: event.key ?? null,
   shift: event.shiftKey ?? null, trusted: event.isTrusted, pointer: event.pointerType ?? null,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
   quality: at('quality').value, stockQuality: sim.stock.quality, value: event.target?.value ?? null,
   revision: projectRevision, cameraEdits, focus: identify(document.activeElement), clock: clock(),
   owner: sim === original.owner, event: hit(sim.safety.event)});
 }
 const before = event => recordEvent('capture', event);
 const after = event => {
  if (['click', 'input', 'change'].includes(event.type)) recordEvent('bubble', event);
 };
 for (const type of types) {
  document.addEventListener(type, before, true);
  window.addEventListener(type, after);
 }

 function measure(el) {
  const {x, y, width, height} = el.getBoundingClientRect();
  const visible = el.checkVisibility({visibilityProperty: true});
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  return {box: [x, y, width, height], visible, center,
   hit: visible && center ? el.contains(document.elementFromPoint(...center)) : false,
   text: el.textContent.trim(), title: el.title, value: el.value ?? null, checked: el.checked ?? null,
   disabled: el.disabled ?? null, scroll: [el.scrollTop, el.scrollHeight, el.clientHeight], hidden: el.hidden};
 }

 const toBytes = view => new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
 async function digest(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
   value => value.toString(16).padStart(2, '0')).join('');
 }
 async function stockRecord(stock, exportBuffers) {
  if (!stock) return null;
  const entry = {size: [stock.nx, stock.ny], pitch: [stock.dx, stock.dy], origin: [stock.x0, stock.y0],
   boundsZ: [stock.bottom, stock.top], quality: stock.quality, region: stock.region?.id ?? '',
   revision: stock.revision, removed: stock.removed};
  for (const [key, values] of [['heights', stock.heights], ['initial', stock.initialHeights]]) {
   if (!ArrayBuffer.isView(values)) continue;
   const bytes = toBytes(values);
   const data = {type: values.constructor.name, length: values.length, bytes: bytes.length, hash: await digest(bytes)};
   if (exportBuffers) {
    let string = '';
    for (let at = 0; at < bytes.length; at += 8192) string += String.fromCharCode(...bytes.subarray(at, at + 8192));
    data.encoded = btoa(string);
   }
   entry[key] = data;
  }
  return entry;
 }

 async function sample(exportBuffers) {
  const canvas = at('canvas');
  const raw = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const quality = at('quality');
  const focus = document.activeElement;
  const previous = last;
  last = sim;
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock,
   nodes: Object.fromEntries(Object.entries(nodes).map(([key, selector]) => [key, measure(document.querySelector(selector))])),
   focus: {target: identify(focus), ring: focus.matches(':focus-visible')},
   quality: {choice: quality.value, text: quality.selectedOptions[0].textContent,
    options: [...quality.options].map(option => [option.value, option.textContent, option.disabled, option.hidden])},
   appearance: stockAppearance(),
   flags: {tool: at('tool').checked, paths: at('paths').checked, limits: at('limits').checked,
    generalPaths: at('generalPaths').checked, holder: at('holder').checked, holderDisabled: at('holder').disabled},
   clock: clock(), position: sim.position.slice(), index: sim.index, kind: sim.kind,
   hit: hit(sim.safety.event), recent: hit(sim.safety.recent),
   alert: {level: at('warning').dataset.level, title: at('title').textContent,
    hit: at('alertHit').textContent, scope: at('scope').textContent, contact: at('contact').textContent},
   status: {kind: at('status').dataset.kind, text: at('status').dataset.sourceText ?? at('status').textContent},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    projected: [faceProjection(sim.position), faceProjection([0, 0, 0])]},
   frame: [canvas.width, canvas.height, await digest(raw)], stock: await stockRecord(sim.stock, exportBuffers),
   display: await stockRecord(sim.displayStock, exportBuffers),
   identity: {owner: sim === original.owner, stock: sim.stock === original.stock, monitor: sim.safety === original.monitor,
    result: result === original.result, model: model === original.model, mount: assembly === original.assembly,
    previous: [sim === previous, sim.stock === previous.stock, sim.safety === previous.safety]},
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, offset: activeWorkOffset(),
    paths: await digest(new TextEncoder().encode(JSON.stringify(sim.result.paths)))},
   events: events.splice(0)
  };
 }
 return {sample, close() {
  for (const type of types) {
   document.removeEventListener(type, before, true);
   window.removeEventListener(type, after);
  }
 }};
}

require('./assembly-reference.cjs')({
 name: 'region-tablet-finish',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.finish = {applicable: false, reason: 'tablet finish inspection'};
   return;
  }
  assert.equal(endianness(), 'LE');
  const raw = fs.readFileSync(join(dir, '..', '..', 'region-tablet-inspector', 'reference', 'report.json'));
  assert.equal(hash(raw), inspectorHash);
  const prior = JSON.parse(raw).runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(prior?.passed && !prior.errors.length);
  record.reference = {report: inspectorHash, state: 'stop'};
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, nodes);
  try {
   async function capture(state, shot = false) {
    await page.waitForFunction(() => !sim || (!simPlaying && !simFrame && sim.time === simTarget), null, {timeout: 45000});
    assert.deepEqual(record.errors, [], state);
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate((w, keep) => w.sample(keep), shot && !probe)};
    for (const key of ['stock', 'display']) {
     if (!row[key]) continue;
     for (const kind of ['heights', 'initial']) {
      const data = row[key][kind];
      if (!data) continue;
      const word = {Float32Array: 4, Float64Array: 8}[data.type];
      assert.ok(word, data.type);
      assert.equal(data.length, row[key].size[0] * row[key].size[1]);
      assert.equal(data.length * word, data.bytes);
      if (!data.encoded) continue;
      const bytes = Buffer.from(data.encoded, 'base64');
      delete data.encoded;
      assert.equal(bytes.length, data.bytes);
      assert.equal(hash(bytes), data.hash);
      const file = [mode, state, key, kind].join('-') + '.f' + word * 8;
      fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
      data.file = file;
     }
    }
    if (shot && !probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    console.log(mode, state, row.quality.choice, row.clock.time, row.clock.paused,
     row.stock.revision, row.stock.heights.hash.slice(0, 12), row.focus.target, row.project.revision);
    return row;
   }

   const stop = await capture('stop', true);
   const before = prior.states[0];
   assert.deepEqual([stop.nodes.canvas.box, stop.clock.time, stop.stock.heights.hash, stop.project.paths],
    [before.canvas, before.sim.clock[0], before.stock.at(-1), prior.paths.hash]);
   assert.ok(stop.clock.paused && !stop.clock.acknowledged && stop.nodes.inspect.hit && !stop.nodes.inspect.disabled);
   assert.deepEqual(stop.hit.slice(0, 3), ['shank', 'stock', true]);
   assert.equal(stop.quality.choice, 'detail');
   record.tape = [];

   async function step(state, control, type, key, shot = false) {
    const previous = record.states.at(-1);
    const start = previous.nodes[control];
    const center = start.center;
    record.tape.push({state, type, control, selector: nodes[control], center, ...(key && {key})});
    if (type === 'tap') {
     assert.ok(start.hit && !start.disabled);
     await page.touchscreen.tap(...center);
    } else await page.keyboard.press(key);
    const row = await capture(state, shot);
    assert.equal(row.dock, 'edit');
    assert.ok(row.clock.active && row.clock.panel && !row.clock.playing && !row.clock.acknowledged);
    assert.ok(row.identity.result && row.identity.model && row.identity.mount);
    for (const field of ['dirty', 'version', 'offset', 'paths']) assert.equal(row.project[field], stop.project[field]);
    assert.deepEqual(row.camera.view, stop.camera.view);
    return row;
   }

   const finish = await step('inspect-finish', 'inspect', 'tap', undefined, true);
   if (finish.quality.choice !== 'finish' || finish.stock.quality !== 'finish' || !finish.clock.time ||
    finish.status.text.startsWith('Não foi possível refinar')) throw Error('Finish inspection refused: ' + finish.status.text);

   const click = finish.events.filter(e => e.type === 'click' && e.trusted && e.target === 'sim-inspect');
   assert.deepEqual(click.map(e => [e.phase, e.pointer, e.stockQuality]), [['capture', 'touch', 'detail'], ['bubble', 'touch', 'finish']]);
   assert.equal(click[0].clock.time, stop.clock.time);
   assert.equal(click[1].clock.time, 0);
   assert.equal(click[1].clock.target, stop.clock.duration);
   assert.deepEqual(finish.identity.previous, [false, false, false]);
   assert.equal(finish.focus.target, 'sim-inspect');
   assert.equal(finish.project.revision, stop.project.revision + 1);
   assert.equal(finish.project.edits, stop.project.edits + 1);
   assert.equal(finish.flags.limits, false);
   assert.equal(finish.flags.paths, false);
   assert.equal(finish.nodes.view.value, 'stock');
   assert.equal(finish.appearance.lighting, 'raking');
   assert.notEqual(finish.stock.heights.hash, stop.stock.heights.hash);

   const focused = await step('quality-focus', 'inspect', 'key', 'Shift+Tab');
   assert.equal(focused.focus.target, 'sim-quality');
   assert.equal(focused.focus.ring, true);
   assert.deepEqual(focused.identity.previous, [true, true, true]);
   assert.equal(focused.project.revision, finish.project.revision);
   const detailed = await step('return-detailed', 'quality', 'key', 'ArrowUp', true);
   if (detailed.quality.choice !== 'detail' || detailed.stock.quality !== 'detail' ||
    detailed.status.text.startsWith('Não foi possível refinar')) throw Error('Detailed quality refused: ' + detailed.status.text);

   const change = detailed.events.filter(e => e.trusted && e.type === 'change' && e.target === 'sim-quality');
   assert.deepEqual(change.map(e => [e.phase, e.stockQuality]), [['capture', 'finish'], ['bubble', 'detail']]);
   assert.equal(change[0].clock.time, finish.clock.time);
   assert.equal(change[1].clock.time, 0);
   assert.equal(change[1].clock.target, finish.clock.time);
   assert.deepEqual(detailed.identity.previous, [false, false, false]);
   assert.equal(detailed.focus.target, 'sim-quality');
   assert.equal(detailed.project.revision, finish.project.revision + 1);
   assert.equal(detailed.project.edits, finish.project.edits);
   assert.equal(detailed.flags.limits, false);
   assert.equal(detailed.appearance.lighting, 'raking');
   record.transitions = {finishTarget: click[1].clock.target, detailedTarget: change[1].clock.target,
    finishStop: [finish.clock.time, finish.clock.paused], detailedStop: [detailed.clock.time, detailed.clock.paused]};
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
