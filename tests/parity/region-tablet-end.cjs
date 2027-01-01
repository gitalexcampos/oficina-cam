// @ts-check
// End seeks from a collision and from proximity. The monitor stays in control.
// Uses the same paused XYZ setup as region-tablet-finish.cjs, with no resume.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const {endianness} = require('node:os');

const finishHash = '376921e6275a56734a2a6191a33056905da78d054f0be3e6f292b2bf82ac34ed';
const nodes = {
 main: 'main', viewport: '.viewport', canvas: '#view', inspector: '.app-inspector', scroll: '.inspector-content',
 inspect: '#sim-inspect', quality: '#sim-quality', region: '#sim-region', view: '#sim-view', lighting: '#sim-lighting',
 tool: '#sim-show-tool', paths: '#sim-show-paths', limits: '#showlimits', generalPaths: '#showpath', holder: '#sim-transparent',
 warning: '#sim-safety', title: '#sim-alert-title', alertHit: '#sim-alert-hit', scope: '#sim-alert-scope',
 contact: '#sim-contact', state: '#sim-state', detail: '#sim-detail', status: '#status', timeline: '#sim-timeline',
 play: '#sim-play', time: '#sim-time', position: '#sim-position', volume: '#sim-volume', progress: '#sim-progress',
 controls: '.simulation-panel .sim-controls', end: '#sim-end', simulateSelected: '#simulate-program', note: '#sim-note',
 regionWrap: '#sim-region-field', regionHint: '#sim-region-hint', qualityField: '#sim-quality-field',
 lightingDetails: 'details.sim-lighting', summary: 'details.sim-lighting > summary', material: '#sim-material',
 alert: '.sim-alert-message', missing: '#sim-alert-missing', operation: '#sim-scope', simulation: '.simulation-panel',
 heading: '.sim-heading', tapNote: '#tap-sim-note', surface: '.sim-inspection-heading', reset: '#sim-reset',
 speed: '#sim-speed', contrast: '#sim-contrast', angle: '#sim-light-angle'
};

function observe(nodes) {
 const at = key => document.querySelector(nodes[key]);
 const original = {owner: sim, stock: sim.stock, monitor: sim.safety, result: result, model, assembly};
 let last = sim;
 const identify = node => node?.id || [...(node?.classList ?? [])].join('.') || node?.localName || null;
 const events = [];
 const types = ['focusin', 'focusout', 'keydown', 'keyup', 'pointerdown', 'pointerup', 'click', 'input', 'change', 'wheel', 'scroll'];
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
   delta: event.type === 'wheel' ? [event.deltaX, event.deltaY, event.deltaMode] : null,
   scroll: at('scroll').scrollTop, ring: document.activeElement.matches(':focus-visible'),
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
  const css = getComputedStyle(el);
  const style = Object.fromEntries(['display', 'visibility', 'pointerEvents', 'fontFamily', 'fontSize', 'fontWeight',
   'lineHeight', 'whiteSpace', 'color', 'backgroundColor', 'border', 'borderRadius', 'padding', 'margin', 'gap',
   'outline', 'outlineOffset', 'opacity'].map(k => [k, css[k]]));
  const range = document.createRange();
  range.selectNodeContents(el);
  const textBoxes = el.children.length ? [] : [...range.getClientRects()].map(r => [r.x, r.y, r.width, r.height]);
  return {box: [x, y, width, height], visible, center, style, textBoxes, tabIndex: el.tabIndex,
   focus: el === document.activeElement, ring: el.matches(':focus-visible'), open: el.open ?? null,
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
 name: 'region-tablet-end',
 file: __filename,
 ops: ['parallel'],
 async check({page, by, mode, region, progress, hasTouch, record, probe, dir, hash}) {
  if (!hasTouch) {
   record.end = {applicable: false, reason: 'tablet final result button'};
   return;
  }
  assert.equal(endianness(), 'LE');
  const raw = fs.readFileSync(join(dir, '..', '..', 'region-tablet-finish', 'reference', 'report.json'));
  assert.equal(hash(raw), finishHash);
  const prior = JSON.parse(raw).runs.find(run => run.mode === mode && run.op === record.op);
  assert.ok(prior?.passed && !prior.errors.length);
  record.reference = {report: finishHash, states: prior.states.map(s => s.state)};
  record.selectors = nodes;
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame, null, {timeout: 45000});
  const watch = await page.evaluateHandle(observe, nodes);
  try {
   async function capture(state, saveStock = false) {
    await page.waitForFunction(() => !sim || (!simPlaying && !simFrame && sim.time === simTarget), null, {timeout: 45000});
    assert.deepEqual(record.errors, [], state);
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate((w, keep) => w.sample(keep), saveStock && !probe)};
    for (const key of ['stock', 'display']) {
     if (!row[key]) continue;
     for (const kind of ['heights', 'initial']) {
      const data = row[key][kind];
      if (!data) continue;
      assert.equal(data.type, 'Float64Array');
      const word = 8;
      assert.equal(data.length, row[key].size[0] * row[key].size[1]);
      assert.equal(data.length * word, data.bytes);
      if (probe) continue;
      if (!data.encoded) {
       const source = record.states.map(s => s[key]?.[kind]).find(d => d?.hash === data.hash && d.file);
       assert.ok(source, state + ' has no saved buffer for ' + kind);
       data.file = source.file;
       continue;
      }
      const bytes = Buffer.from(data.encoded, 'base64');
      delete data.encoded;
      assert.equal(bytes.length, data.bytes);
      assert.equal(hash(bytes), data.hash);
      const file = [mode, state, key, kind].join('-') + '.f' + word * 8;
      fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
      data.file = file;
     }
    }
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const png = await page.screenshot();
     fs.writeFileSync(join(dir, file), png, {flag: 'wx'});
     row.shot = {file, hash: hash(png)};
    }
    record.states.push(row);
    console.log(mode, state, row.quality.choice, row.clock.time, row.clock.paused,
     row.stock.revision, row.stock.heights.hash.slice(0, 12), row.focus.target, row.focus.ring, row.project.revision,
     row.nodes.scroll.scroll[0], row.nodes.end.hit, row.nodes.inspect.hit, row.hit?.slice(2));
    return row;
   }

   const stop = await capture('stop', true);
   record.tape = [];
   function verify(row) {
    const state = row.state;
    assert.equal(row.dock, 'edit', state);
    assert.ok(row.clock.active && row.clock.panel && !row.clock.playing && !row.clock.acknowledged, state);
    assert.equal(row.clock.time, row.clock.target, state);
    assert.ok(row.identity.result && row.identity.model && row.identity.mount, state);
    assert.ok(row.nodes.simulateSelected.disabled && !row.nodes.end.disabled, state);
    assert.ok(!row.events.some(e => e.type === 'click' && ['simulate-program', 'sim-play'].includes(e.target)), state);
    for (const field of ['dirty', 'version', 'offset', 'paths']) assert.equal(row.project[field], stop.project[field], state);
    assert.deepEqual(row.camera.view, stop.camera.view, state);
    assert.deepEqual(row.nodes.canvas.box, stop.nodes.canvas.box, state);
    assert.equal(row.display, null, state);
    assert.equal(row.kind, 'cut', state);
    assert.equal(row.index, 2, state);
    assert.deepEqual(row.hit.slice(0, 3), ['shank', 'stock', row.clock.paused], state);
    assert.equal(row.alert.level, row.clock.paused ? 'collision' : 'near', state);
    const ref = prior.states.find(s => s.state === state);
    if (ref) {
     for (const key of ['time', 'target', 'paused', 'duration']) assert.equal(row.clock[key], ref.clock[key], state + ' ' + key);
     for (const key of ['project', 'hit', 'appearance', 'position', 'flags', 'alert', 'camera', 'quality']) {
      assert.deepEqual(row[key], ref[key], state + ' ' + key);
     }
     assert.equal(row.stock.heights.hash, ref.stock.heights.hash, state);
    }
   }
   verify(stop);
   assert.ok(stop.clock.paused && !stop.nodes.end.hit);
   const current = () => record.states.at(-1);

   async function step(state, control, type, key, saveStock = false) {
    const prev = current();
    const start = prev.nodes[control];
    const center = start.center;
    const delta = type === 'wheel' ? [0, 800] : null;
    record.tape.push({state, control, selector: nodes[control], type, center, ...(key && {key}), ...(delta && {delta})});
    if (type === 'wheel') {
     await page.mouse.move(...center);
     await page.mouse.wheel(...delta);
     await page.waitForFunction(() => {
      const el = document.querySelector('.inspector-content');
      return el.scrollTop === el.scrollHeight - el.clientHeight;
     });
    } else if (type === 'tap') {
     assert.ok(start.hit && !start.disabled, state + ' tap target');
     await page.touchscreen.tap(...center);
    } else {
     assert.equal(prev.focus.target, nodes[control].slice(1), state + ' keyboard target');
     await page.keyboard.press(key);
    }
    const row = await capture(state, saveStock);
    verify(row);
    const events = row.events.filter(e => e.trusted);
    const id = nodes[control].slice(1);
    if (type === 'wheel') {
     assert.ok(events.some(e => e.type === 'wheel' && e.delta[1] === delta[1]));
     assert.ok(row.nodes.end.hit && row.nodes.note.hit);
    } else if (type === 'key') {
     assert.ok(events.some(e => e.type === 'keydown' && e.target === id &&
      e.key === (key === 'Shift+Tab' ? 'Tab' : key) && !!e.shift === (key === 'Shift+Tab')), state);
    } else assert.ok(events.some(e => e.type === 'click' && e.target === id && e.pointer === 'touch'), state);
    const rebuilt = state === 'inspect-finish' || state === 'return-detailed';
    assert.deepEqual(row.identity.previous, Array(3).fill(!rebuilt), state);
    if (!rebuilt) assert.deepEqual(row.project, prev.project, state);
    if (!rebuilt && state !== 'near-end') {
     assert.equal(row.clock.time, prev.clock.time, state);
     assert.deepEqual(row.hit, prev.hit, state);
     assert.equal(row.stock.heights.hash, prev.stock.heights.hash, state);
     assert.deepEqual(row.position, prev.position, state);
    }
    if (control === 'end') {
     const clicks = events.filter(e => e.type === 'click' && e.target === 'sim-end');
     assert.deepEqual(clicks.map(e => e.phase), ['capture', 'bubble']);
     assert.equal(clicks[0].clock.time, prev.clock.time);
     assert.equal(clicks[1].clock.target, stop.clock.duration);
     assert.ok(clicks.every(e => !e.clock.acknowledged && !e.clock.playing));
     assert.ok(row.clock.paused && row.nodes.warning.hit);
     assert.equal(row.focus.target, 'sim-end');
     assert.equal(row.focus.ring, type === 'key', state);
     assert.equal(row.nodes.scroll.scroll[0], 250, state + ' nearest warning');
     assert.equal(row.nodes.end.hit, mode === 'portrait', state + ' end center after scrolling');
     assert.deepEqual(row.flags, prev.flags, state);
     assert.deepEqual(row.appearance, prev.appearance, state);
    }
    return row;
   }

   await step('end-bottom', 'scroll', 'wheel');
   await step('end-tap', 'end', 'tap');
   await step('end-key-bottom', 'scroll', 'wheel');
   await step('end-key', 'end', 'key', 'Enter');
   const finish = await step('inspect-finish', 'inspect', 'tap', undefined, true);
   assert.equal(finish.focus.target, 'sim-inspect');
   const focused = await step('quality-focus', 'inspect', 'key', 'Shift+Tab');
   assert.ok(focused.focus.target === 'sim-quality' && focused.focus.ring);
   const detailed = await step('return-detailed', 'quality', 'key', 'ArrowUp', true);
   assert.ok(!detailed.clock.paused && detailed.hit[4] > 0);
   await step('near-bottom', 'scroll', 'wheel');
   const end = await step('near-end', 'end', 'tap', undefined, true);
   assert.ok(end.clock.time > detailed.clock.time && end.hit[2] && end.hit[4] === 0);
   assert.equal(end.stock.revision, detailed.stock.revision + 1);
   assert.equal(end.stock.heights.hash, stop.stock.heights.hash);
   assert.notEqual(end.hit[3], stop.hit[3], 'the new contact fraction is local to the remaining sweep');
   assert.ok(end.clock.time < 7.5366689552894925, 'stop within first feed of region-stop');
   record.transitions = {finish: finish.clock.time, near: detailed.clock.time, end: end.clock.time,
    endTarget: end.events.find(e => e.type === 'click' && e.phase === 'bubble').clock.target};
  } finally {
   await watch.evaluate(w => w.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
