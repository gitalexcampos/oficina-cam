// @ts-check
// REG-ZERO-40. Measure the real editor legend and the confirmed G54 on the disposable assembly.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const exitHash = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const originHash = '902f739aa7fef503bc63c87d9fa635a05bc11d6f0f47a502fc3d8a33177a7fea';
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const selectors = {
 main: 'main', viewport: '.viewport', canvas: '#view', legend: '.legend',
 row: '.legend > span:has(.model-color)', trigger: '.touch-legend', paths: '#showpath',
 pathsLabel: 'label:has(> #showpath)', limits: '#showlimits', limitsLabel: 'label:has(> #showlimits)',
 simPaths: '#sim-show-paths', inspector: '.app-inspector', close: '#close-inspector', side: '#sideview',
 timeline: '#sim-timeline', contact: '#sim-contact', picker: '#pick-zero', hint: '#zero-pick-message',
 footer: '.touch-picking', footerHint: '.touch-summary', summary: '#origin-summary', status: '#status',
 point: 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]',
 group: '#zero-handles', export: '#export', quality: '#sim-quality', generate: '#generate'
};
const controls = ['trigger', 'row', 'paths', 'pathsLabel', 'limits', 'limitsLabel', 'close', 'side', 'picker', 'point', 'canvas'];

function refs(dir, mode, hash, name, wanted) {
 const raw = fs.readFileSync(join(dir, '..', '..', name, 'reference', 'report.json'));
 assert.equal(hash(raw), wanted, name);
 const report = JSON.parse(raw);
 const script = key => hash(fs.readFileSync(join(__dirname, key + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.deepEqual([report.sha, report.script, report.producer], [sha, script(name), script('assembly-reference')]);
 const run = report.runs.find(row => row.mode === mode && row.op === 'parallel' &&
  (name !== 'region-machine-exit' || row.route === 'close-button'));
 assert.ok(run?.passed && !run.errors.length && !run.limits.length);
 return run;
}

function observe({selectors, controls}) {
 const q = key => document.querySelector(selectors[key]);
 const old = sim, material = sim.stock, monitor = sim.safety, saved = result, part = model, mount = assembly;
 const events = [];
 const name = node => node?.id || node?.dataset?.panel || node?.localName || null;
 const control = node => controls.find(key => q(key)?.contains(node)) ?? null;
 const on = event => events.push({event, type: event.type, control: control(event.target), target: name(event.target),
  trusted: event.isTrusted, key: event.key ?? null, pointer: event.pointerType ?? null,
  point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null, checked: event.target.checked ?? null,
  focus: name(document.activeElement), revision: projectRevision, picking: pickingZero, owner: !!sim});
 const kinds = ['pointerdown', 'pointerup', 'click', 'input', 'change', 'focusin', 'focusout', 'keydown', 'keyup'];
 for (const type of kinds) window.addEventListener(type, on, true);
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
 const rect = element => {
  const {x, y, width, height} = element.getBoundingClientRect();
  return [x, y, width, height];
 };
 function measure(element, text = true) {
  if (!element) return null;
  const box = rect(element);
  const [x, y, w, h] = box;
  const center = w && h ? [x + w / 2, y + h / 2] : null;
  const visible = !!center && element.checkVisibility({visibilityProperty: true});
  const target = visible ? document.elementFromPoint(...center) : null;
  const css = getComputedStyle(element);
  return {tag: element.localName, id: name(element), box, center, visible, hit: !!target && element.contains(target),
   hitTarget: name(target), text: text ? element.textContent.trim() : null, value: element.value ?? null,
   aria: element.getAttribute('aria-label'), pressed: element.getAttribute('aria-pressed'), expanded: element.getAttribute('aria-expanded'),
   hidden: element.hidden, checked: element.checked ?? null, disabled: element.disabled ?? null, tabIndex: element.tabIndex,
   scroll: [element.scrollLeft, element.scrollTop, element.scrollWidth, element.scrollHeight],
   css: {font: css.font, color: css.color, background: css.backgroundColor, display: css.display, z: css.zIndex,
    pointer: css.pointerEvents, visibility: css.visibility, padding: css.padding, gap: css.gap,
    borderColor: css.borderColor, borderRadius: css.borderRadius}};
 }
 // Canvas evidence for the marker and adjacent label of the currently projected G54.
 function originRaster(pixels, point, canvas, layers) {
  const [cx, cy] = rect(canvas);
  const x = Math.floor(point[0]), y = Math.floor(point[1]);
  const area = [Math.max(0, x + 8), Math.max(0, y - 8), Math.min(pixels.width, x + 95), Math.min(pixels.height, y + 18)];
  let gold = 0;
  for (let j = area[1]; j < area[3]; j++) for (let i = area[0]; i < area[2]; i++) {
   const k = (j * pixels.width + i) * 4;
   if (pixels.data[k] === 245 && pixels.data[k + 1] === 219 && pixels.data[k + 2] === 137) gold++;
  }
  const label = [cx + area[0], cy + area[1], Math.max(0, area[2] - area[0]), Math.max(0, area[3] - area[1])];
  const marker = [cx + point[0], cy + point[1]];
  const overlap = (a, b) => {
   if (!a?.visible || !b?.visible) return null;
   const [x, y, w, h] = a.box, [xx, yy, ww, hh] = b.box;
   const left = Math.max(x, xx), top = Math.max(y, yy);
   const right = Math.min(x + w, xx + ww), bottom = Math.min(y + h, yy + hh);
   if (right <= left || bottom <= top) return null;
   const center = [(left + right) / 2, (top + bottom) / 2];
   return {box: [left, top, right - left, bottom - top], hit: name(document.elementFromPoint(...center)),
    inLegend: q('legend').contains(document.elementFromPoint(...center)), stack: document.elementsFromPoint(...center).map(name)};
  };
  const labelArea = {box: label, visible: true};
  return {marker, label, gold, markerHit: name(document.elementFromPoint(...marker)),
   legendLabel: overlap(layers.legend, labelArea), hintLabel: overlap(layers.hint, labelArea),
   legendHint: overlap(layers.legend, layers.hint), triggerHint: overlap(layers.trigger, layers.hint),
   pathsHint: overlap(layers.pathsLabel, layers.hint), limitsHint: overlap(layers.limitsLabel, layers.hint)};
 }
 async function sample() {
  const nodes = Object.fromEntries(Object.keys(selectors).map(key => [key,
   measure(q(key), !['main', 'viewport', 'canvas', 'inspector', 'group'].includes(key))]));
  const entries = [...q('legend').children].map(element => {
   const marker = element.querySelector('i');
   return {...measure(element), marker: measure(marker, false),
    interactive: element.matches('label,button,a,[role=button]'),
    controls: [...element.querySelectorAll('input,button,a,[role=button]')].map(name)};
  });
  const canvas = q('canvas'), active = document.activeElement;
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  const chosen = currentOrigin(), point = faceProjection(chosen.position);
  const fmt = value => digest(new TextEncoder().encode(JSON.stringify(value)));
  const shown = visibleToolpathResults();
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) mesh.set(triangle, i * 9);
  const target = nodes.point.visible ? nodes.point.center : null;
  const bounds = rect(canvas);
  const setup = captureSharedSetup();
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   nodes, entries, focus: {target: name(active), control: control(active), ring: active.matches(':focus-visible')},
   legend: {classOpen: q('viewport').classList.contains('show-legend'), visible: nodes.legend.visible,
    paths: nodes.paths.checked, simPaths: nodes.simPaths.checked, limits: nodes.limits.checked,
    visibleResultPaths: shown.map(row => row.paths.length)},
   origin: {position: chosen.position, axes: chosen.axes, zLabel: chosen.zLabel, ref: setup.originRef,
    point: setup.originPoint, z: setup.originZ, geometry: setup.originGeometry ?? null,
    workOffset: activeWorkOffset(), raster: originRaster(pixels, point, canvas, nodes)},
   picker: {active: pickingZero, candidates: zeroPick?.points.length ?? null, rims: zeroPick?.rims.length ?? null,
    targetHits: target && zeroPick ? zeroRimHits(target[0] - bounds[0], target[1] - bounds[1]).length : null},
   owner: {present: !!sim, active: simActive, open: simulationPanelOpen, playing: simPlaying, pending: !!simFrame,
    modal: !!document.getElementById('modal').open, pack: !!document.getElementById('asm-pack-dialog')?.open},
   retired: {time: old.time, revision: material.revision, paused: monitor.paused, acknowledged: !!monitor.checkpoint().acknowledged,
    heights: await digest(material.heights)},
   identity: {result: saved === result, model: part === model, assembly: mount === assembly},
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, offset: activeWorkOffset(),
    selection: assembly.selectedId, entries: entries.length, draft: [draftPending, editingId, editingDirty, selectedOperationId],
    modelHash: await digest(mesh), resultPaths: result ? await fmt(result.paths) : null},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    samples: [[0, 0, 0], [72, 0, 0], [0, 72, 0], [72, 72, 0], [36, 36, material.bottom], chosen.position].map(p => faceProjection(p))},
   frame: [canvas.width, canvas.height, await digest(pixels.data)],
   events: events.splice(0).map(({event, ...data}) => ({...data, prevented: event.defaultPrevented}))
  };
 }
 return {sample, close() { for (const type of kinds) window.removeEventListener(type, on, true); }};
}

reference({name: 'region-editor-legend', file: __filename, ops: ['parallel'],
 async check({page, by, mode, record, dir, hash, probe, hasTouch, region, progress}) {
  const prior = refs(dir, mode, hash, 'region-machine-exit', exitHash);
  const picked = refs(dir, mode, hash, 'region-editor-origin', originHash).states.at(-1);
  record.references = {'region-machine-exit': exitHash, 'region-editor-origin': originHash};
  record.tape = [];
  record.limits = [];
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const watch = await page.evaluateHandle(observe, {selectors, controls});
  try {
   async function sample(state) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(observer => observer.sample())};
    assert.deepEqual(row.screen, [record.width, record.height, 1]);
    assert.ok(row.identity.model && row.identity.assembly && row.retired.paused && !row.retired.acknowledged);
    assert.ok(!row.owner.modal && !row.owner.pack, state);
    if (state !== 'stop') assert.ok(!row.owner.present && !row.owner.active && !row.owner.open && !row.owner.pending, state);
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const bytes = await page.screenshot();
     fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
     const [x, y, w, h] = row.nodes.main.box;
     row.shot = {file, hash: hash(bytes), crop: [Math.floor(x), Math.floor(y),
      Math.ceil(x + w) - Math.floor(x), Math.ceil(y + h) - Math.floor(y)]};
    }
    record.states.push(row);
    console.log(mode, state, row.legend.visible, row.legend.paths, row.legend.limits, row.focus.target,
     row.project.revision, row.project.version, row.origin.raster.gold, row.origin.raster.legendHint?.box ?? null);
    return row;
   }

   async function pointer(state, control, settle = async () => {}) {
    const center = await by(selectors[control]).evaluate((element, control) => {
     const b = element.getBoundingClientRect();
     if (control === 'canvas') {
      const outside = [[0.45, 0.36], [0.56, 0.43], [0.64, 0.54]].map(([x, y]) =>
       [b.x + b.width * x, b.y + b.height * y]).find(point => document.elementFromPoint(...point) === element);
      if (!outside) throw Error('No unobstructed canvas point');
      return outside;
     }
     const center = [b.x + b.width / 2, b.y + b.height / 2];
     if (!element.checkVisibility({visibilityProperty: true}) || !element.contains(document.elementFromPoint(...center)) ||
      element.disabled) throw Error('Control centre unavailable: ' + control);
     return center;
    }, control);
    record.tape.push({state, type: hasTouch ? 'tap' : 'click', control, selector: selectors[control], center});
    if (hasTouch) await page.touchscreen.tap(...center);
    else await page.mouse.click(...center);
    await settle();
    const row = await sample(state);
    assert.ok(row.events.some(event => event.trusted && event.control === control &&
     event.type === (control === 'canvas' ? 'pointerdown' : 'click') &&
     event.point?.every((p, i) => Math.abs(p - center[i]) < 1)), state);
    return row;
   }

   async function key(state, press, control) {
    record.tape.push({state, type: 'key', key: press, control});
    await page.keyboard.press(press);
    const row = await sample(state);
    assert.ok(row.events.some(event => event.trusted && event.type === 'keydown' && event.control === control &&
     event.key === (press === 'Space' ? ' ' : press)), state);
    return row;
   }
   function unchanged(row, before) {
    assert.deepEqual(row.project, before.project, row.state);
    assert.deepEqual(row.camera, before.camera, row.state);
    assert.deepEqual(row.origin.position, before.origin.position, row.state);
    assert.deepEqual(row.legend, before.legend, row.state);
   }
   function checkChange(row, before, which, checked) {
    assert.equal(row.legend[which], checked, row.state);
    assert.equal(row.legend[which === 'paths' ? 'limits' : 'paths'], before.legend[which === 'paths' ? 'limits' : 'paths'], row.state);
    assert.equal(row.legend.classOpen, before.legend.classOpen, row.state);
    assert.deepEqual(row.project, {...before.project, revision: before.project.revision + 1}, row.state);
    assert.deepEqual(row.camera.view, before.camera.view, row.state);
    assert.deepEqual(row.origin.position, before.origin.position, row.state);
    assert.notEqual(row.frame.at(-1), before.frame.at(-1), row.state);
    assert.ok(row.events.some(event => event.type === 'input' && event.control === which && event.checked === checked && event.trusted));
   }

   const stop = await sample('stop');
   assert.equal(stop.nodes.trigger?.visible ?? false, false);
   assert.deepEqual(stop.legend.visibleResultPaths, []);
   const alt = by(selectors.side);
   await (hasTouch ? alt.tap() : alt.click());
   const closed = await pointer('closed', 'close', () => page.waitForFunction(() => !sim && !simulationPanelOpen));
   const oldClosed = prior.states.find(row => row.state === 'closed');
   assert.deepEqual(closed.camera.view, oldClosed.camera.view);
   assert.deepEqual([closed.focus.target, closed.focus.ring], [oldClosed.focus.target, oldClosed.focus.ring]);
   assert.equal(closed.project.resultPaths, oldClosed.project.resultPaths);
   assert.deepEqual(closed.legend.visibleResultPaths, [68]);
   assert.deepEqual(closed.origin.position, [0, 0, 0]);
   assert.equal(closed.origin.workOffset, 'G54');
   assert.ok(closed.origin.raster.gold > 0);
   const opened = hasTouch ? await pointer('legend-open', 'trigger') : closed;
   assert.ok(opened.legend.visible && opened.nodes.legend.visible);
   assert.equal(opened.legend.classOpen, hasTouch);
   for (const key of ['position', 'axes', 'workOffset', 'ref', 'point', 'z', 'geometry']) {
    assert.deepEqual(opened.origin[key], closed.origin[key], 'opening legend preserves G54 ' + key);
   }
   assert.deepEqual([opened.origin.raster.marker, opened.origin.raster.gold],
    [closed.origin.raster.marker, closed.origin.raster.gold]);
   assert.deepEqual(opened.project, closed.project);
   assert.deepEqual(opened.frame, closed.frame);
   assert.deepEqual(opened.entries.filter(entry => entry.visible).map(entry => [entry.text, entry.interactive]), [
    ['Modelo STL', false], ['Entrada · hélice / rampa', false], ['Corte programado', false],
    ['Deslocamento / fora do bloco', false], ['Mostrar percurso', true], ['Mostrar limites', true]
   ]);
   const row = await pointer('passive-row', 'row');
   unchanged(row, opened);
   assert.ok(!row.events.some(event => event.type === 'input' || event.type === 'change'));
   const off = await pointer('limits-off', hasTouch ? 'limitsLabel' : 'limits');
   checkChange(off, row, 'limits', false);

   let ready;
   if (hasTouch) {
    const paths = await pointer('paths-off', 'paths');
    checkChange(paths, off, 'paths', false);
    const outside = await pointer('outside', 'canvas');
    unchanged(outside, paths);
    assert.ok(outside.legend.visible);
    const escape = await key('escape', 'Escape', 'canvas');
    unchanged(escape, outside);
    assert.ok(escape.legend.visible);
    const collapsed = await pointer('legend-close', 'trigger');
    assert.ok(!collapsed.legend.visible && !collapsed.legend.classOpen && !collapsed.legend.paths && !collapsed.legend.limits);
    assert.deepEqual(collapsed.project, escape.project);
    assert.deepEqual(collapsed.frame, escape.frame);
    const again = await pointer('legend-reopen', 'trigger');
    assert.ok(again.legend.visible && again.legend.classOpen && !again.legend.paths && !again.legend.limits);
    assert.deepEqual(again.frame, collapsed.frame);
    const on = await pointer('paths-on', 'pathsLabel');
    checkChange(on, again, 'paths', true);
    ready = await pointer('limits-on', 'limits');
    checkChange(ready, on, 'limits', true);
   } else {
    const enter = await key('limits-enter', 'Enter', 'limits');
    unchanged(enter, off);
    const on = await key('limits-on', 'Space', 'limits');
    checkChange(on, enter, 'limits', true);
    const paths = await pointer('paths-off', 'pathsLabel');
    checkChange(paths, on, 'paths', false);
    const noop = await key('paths-enter', 'Enter', 'paths');
    unchanged(noop, paths);
    ready = await key('paths-on', 'Space', 'paths');
    checkChange(ready, noop, 'paths', true);
   }
   assert.deepEqual(ready.origin.position, closed.origin.position);
   const pick = await pointer('open-zero', 'picker', () => page.waitForFunction(() => pickingZero));
   assert.ok(pick.identity.result && pick.picker.active && !pick.owner.present);
   assert.deepEqual(pick.project, ready.project);
   assert.equal(pick.legend.classOpen, ready.legend.classOpen);
   if (!pick.nodes.point.visible || !pick.nodes.point.hit || pick.picker.targetHits) {
    record.limits.push({state: 'confirmed', reason: 'O centro de base não é alvo exclusivo com a legenda neste estado',
     visible: pick.nodes.point.visible, hit: pick.nodes.point.hit, targetHits: pick.picker.targetHits});
    return;
   }
   const confirmed = await pointer('confirmed', 'point', () => page.waitForFunction(() => !pickingZero));
   assert.deepEqual(confirmed.origin.position, picked.setup.origin.position);
   assert.deepEqual(confirmed.origin.axes, picked.setup.origin.axes);
   assert.deepEqual(confirmed.nodes.hint.text, picked.nodes.hint.text);
   assert.equal(confirmed.origin.workOffset, 'G54');
   assert.equal(confirmed.legend.classOpen, ready.legend.classOpen);
   assert.ok(!confirmed.identity.result && !confirmed.project.resultPaths && !confirmed.legend.visibleResultPaths.length &&
    confirmed.nodes.export.disabled && !confirmed.nodes.generate.disabled);
   assert.deepEqual([confirmed.project.revision, confirmed.project.version], [pick.project.revision + 1, pick.project.version + 1]);
   assert.deepEqual(confirmed.retired, stop.retired);
   if (hasTouch) {
    const afterClose = await pointer('confirmed-legend-close', 'trigger');
    assert.ok(!afterClose.legend.visible && !afterClose.legend.classOpen);
    const afterOpen = await pointer('confirmed-legend-open', 'trigger');
    assert.ok(afterOpen.legend.visible && afterOpen.legend.classOpen);
    assert.deepEqual(afterOpen.project, confirmed.project);
    assert.deepEqual(afterOpen.origin.position, confirmed.origin.position);
    assert.deepEqual(afterOpen.frame, confirmed.frame);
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
