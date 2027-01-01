// @ts-check
// REG-ZERO-38. Exercise the origin picker from the restored editor, without a live playback.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const exitHash = '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e';
const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const selectors = {
 main: 'main', viewport: '.viewport', canvas: '#view', tree: '.project-tree', worktop: '.workspace-top',
 close: '#close-inspector', inspector: '.app-inspector', picker: '#pick-zero', hint: '#zero-pick-message',
 side: '#sideview', top: '#topview', cube: '.view-cube', legend: '.legend', limits: '#showlimits',
 paths: '#showpath', simPaths: '#sim-show-paths', open: '.ribbon [data-panel="simulation"]',
 group: '#zero-handles', footer: '.touch-picking', footerHint: '.touch-summary', footerCancel: '.touch-finish',
 point: 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]',
 timeline: '#sim-timeline', contact: '#sim-contact', progress: '#sim-progress', status: '#status',
 generate: '#generate', export: '#export', code: '#code', originRef: '#originRef', originPoint: '#originPoint',
 originZ: '#originZ', originAxis: '#originAxis', originX: '#originX', originY: '#originY',
 originZValue: '#originZValue', originSummary: '#origin-summary'
};
const controls = ['close', 'picker', 'footerCancel', 'side', 'top', 'point', 'progress'];

function linked(dir, mode, hash) {
 const raw = fs.readFileSync(join(dir, '..', '..', 'region-machine-exit', 'reference', 'report.json'));
 assert.equal(hash(raw), exitHash);
 const data = JSON.parse(raw);
 assert.equal(data.sha, sha);
 const script = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(data.script, script('region-machine-exit'));
 assert.equal(data.producer, script('assembly-reference'));
 const run = data.runs.find(row => row.mode === mode && row.route === 'close-button' && row.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length && !run.limits.length);
 return run;
}

function observe({selectors, controls}) {
 const by = key => document.querySelector(selectors[key]);
 const owner = sim, material = sim.stock, monitor = sim.safety, job = result, part = model, group = assembly;
 const events = [];
 const targetId = node => node?.id || node?.dataset?.panel || node?.localName || null;
 const identity = node => node?.matches?.('.zero-handle') ? node.dataset.zeroPlane + ':' + node.dataset.zeroPoint : targetId(node);
 const control = node => controls.find(key => by(key)?.contains(node)) ?? null;
 const rect = element => {
  const {x, y, width, height} = element.getBoundingClientRect();
  return [x, y, width, height];
 };
 function measure(element) {
  if (!element) return null;
  const box = rect(element);
  const [x, y, width, height] = box;
  const center = width && height ? [x + width / 2, y + height / 2] : null;
  const visible = element.checkVisibility({visibilityProperty: true}) && !!center;
  const target = visible ? document.elementFromPoint(...center) : null;
  const style = getComputedStyle(element);
  return {box, center, visible, hit: !!target && element.contains(target), hitTarget: identity(target),
   hidden: element.hidden, checked: element.checked ?? null, disabled: element.disabled ?? null, value: element.value ?? null,
   pressed: element.getAttribute('aria-pressed'), expanded: element.getAttribute('aria-expanded'),
   title: element.title, aria: element.getAttribute('aria-label'), text: element.textContent.trim(),
   css: {display: style.display, visibility: style.visibility, font: style.font, color: style.color, outline: style.outline}};
 }
 const on = event => events.push({event, type: event.type, target: identity(event.target), control: control(event.target),
  trusted: event.isTrusted, key: event.key ?? null, pointer: event.pointerType ?? null,
  point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
  focus: identity(document.activeElement), picking: pickingZero, owner: !!sim,
  beforeDefault: event.defaultPrevented, version, revision: projectRevision});
 const types = ['pointerdown', 'pointerup', 'pointercancel', 'click', 'keydown', 'keyup', 'focusin', 'focusout', 'input', 'change'];
 for (const type of types) document.addEventListener(type, on, true);
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
 const points = items => items.map(({kind, key, instance, center, z, support, radius}) =>
  ({kind, key, instance, center, z, support, radius}));
 async function sample() {
  const canvas = by('canvas'), active = document.activeElement, chosen = currentOrigin();
  const setup = captureSharedSetup();
  const {marginX, marginY, top, bottomMargin} = setup;
  const [width, depth, height] = model.size;
  const blockTop = Number(top) || 0, blockBottom = -height - (Number(bottomMargin) || 0);
  const mx = Number(marginX) || 0, my = Number(marginY) || 0;
  const handles = [...by('group').querySelectorAll('.zero-handle')].map(button => {
   const {zeroPoint, zeroPlane} = button.dataset;
   const i = Number(zeroPoint);
   const xyz = [-mx + (width + 2 * mx) * (i % 3) / 2, -my + (depth + 2 * my) * Math.floor(i / 3) / 2,
    zeroPlane === 'stock-top' ? blockTop : blockBottom];
   const projection = faceProjection(xyz);
   const measurement = measure(button);
   return {id: zeroPlane + ':' + zeroPoint, plane: zeroPlane, index: i, xyz, projection,
    anchor: [parseFloat(button.style.left), parseFloat(button.style.top)].map(n => Number.isFinite(n) ? n : null),
    ...measurement};
  });
  const features = zeroPick ? {points: points(zeroPick.points), holes: points(zeroPick.holes),
   rims: zeroPick.rims.map(({hole, radius, center, points: line}) => ({hole: points([hole])[0], radius, center, line})),
   markers: (zeroPick.markers ?? []).map(({p, q}) => ({point: points([p])[0], projected: q})),
   preview: zeroPick.preview ? points([zeroPick.preview])[0] : null, hint: zeroPick.hint,
   model: zeroPick.model === model, instance: zeroPick.instance ?? null} : null;
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) mesh.set(triangle, i * 9);
  const hits = key => {
   const element = by(key);
   if (!element || !zeroPick) return null;
   const [x, y, w, h] = rect(element), [cx, cy] = rect(canvas);
   return points(zeroRimHits(x + w / 2 - cx, y + h / 2 - cy));
  };
  const nodes = {};
  for (const [key, selector] of Object.entries(selectors)) {
   const el = document.querySelector(selector);
   if (!el) { nodes[key] = null; continue; }
   const node = measure(el);
   if (['main', 'tree', 'viewport', 'canvas', 'inspector', 'group', 'cube'].includes(key)) node.text = null;
   nodes[key] = node;
  }
  const displayPaths = visibleToolpathResults();
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   panel: camWorkspace.getViewState(), nodes, handles, targetHits: hits('point'), features,
   focus: {target: identity(active), control: control(active), ring: active.matches(':focus-visible')},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    samples: [[0, 0, 0], [width, 0, 0], [0, depth, 0], [width, depth, 0], [width / 2, depth / 2, blockBottom],
     chosen.position].map(p => faceProjection(p))},
   frame: [canvas.width, canvas.height, await digest(pixels.data)],
   setup: {ref: by('originRef').value, point: by('originPoint').value, z: by('originZ').value,
    axis: by('originAxis').value, custom: [by('originX').value, by('originY').value, by('originZValue').value],
    geometry: setup.originGeometry ?? null, block: {size: model.size, margins: [mx, my], top: blockTop, bottom: blockBottom},
    origin: {position: chosen.position, axes: chosen.axes, zLabel: chosen.zLabel}},
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty, selectedOperationId], offset: activeWorkOffset(), selected: assembly.selectedId},
   identity: {sim: owner === sim, material: material === sim?.stock, result: job === result, assembly: group === assembly,
    model: model === part, modelHash: await digest(mesh)},
   owner: {present: !!sim, active: simActive, open: simulationPanelOpen, playing: simPlaying, pendingFrame: !!simFrame,
    prior: !!simulationViewBefore},
   activity: {picking: pickingZero, result: !!result, worker: !!worker, recalculation: !!recalculationRun, busy: projectIOBusy,
    modal: !!document.getElementById('modal').open, packDialog: !!document.getElementById('asm-pack-dialog')?.open,
    resultPaths: result ? await digest(new TextEncoder().encode(JSON.stringify(result.paths))) : null,
    availablePaths: displayPaths.map(item => item.paths.length), drawnPathPolicy: !pickingZero && displayPaths.length > 0,
    retiredStock: await digest(material.heights), retiredPaused: monitor.paused,
    retiredAcknowledged: !!monitor.checkpoint().acknowledged},
   source: {format: projectSource?.format ?? null, step: !!projectSource?.step, drawing: !!model.dxf,
    parts: model.assemblyParts?.map(({id, start, count, step}) => ({id, start, count, step: !!step})) ?? []},
   events: events.splice(0).map(({event, ...data}) => ({...data, prevented: event.defaultPrevented}))
  };
 }
 return {sample, close() { for (const type of types) document.removeEventListener(type, on, true); }};
}

reference({name: 'region-editor-origin', file: __filename, ops: ['parallel'],
 async check({page, by, mode, record, dir, hash, probe, hasTouch, progress, region}) {
  const prior = linked(dir, mode, hash);
  record.reference = {name: 'region-machine-exit', report: exitHash, route: 'close-button'};
  record.tape = [];
  record.limits = [];
  page.on('console', event => {
   if (event.type() === 'error') record.errors.push('console: ' + event.text());
  });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const watcher = await page.evaluateHandle(observe, {selectors, controls});
  try {
   async function capture(state) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watcher.evaluate(w => w.sample())};
    assert.deepEqual(row.screen, [record.width, record.height, 1]);
    assert.ok(!row.owner.present && !row.owner.active && !row.owner.open && !row.owner.playing && !row.owner.pendingFrame &&
     !row.owner.prior && row.panel.panel === null, state);
    assert.ok(row.identity.model && row.identity.assembly && !row.identity.sim && !row.identity.material, state);
    assert.ok(!row.activity.modal && !row.activity.packDialog && !row.activity.worker && !row.activity.busy, state);
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const image = await page.screenshot();
     fs.writeFileSync(join(dir, file), image, {flag: 'wx'});
     row.shot = {file, hash: hash(image)};
     const [x, y, w, h] = row.nodes.main.box;
     row.crop = [Math.floor(x), Math.floor(y), Math.ceil(x + w) - Math.floor(x), Math.ceil(y + h) - Math.floor(y)];
    }
    record.states.push(row);
    console.log(mode, state, row.activity.picking, row.focus.target, row.features?.points.length ?? null,
     row.project.revision, row.project.version, row.setup.origin.position, row.nodes.canvas.box);
    return row;
   }
   function sameResult(row, referenceRow) {
    assert.deepEqual(row.setup, referenceRow.setup, row.state);
    assert.ok(row.activity.result && row.identity.result, row.state);
    assert.equal(row.activity.resultPaths, referenceRow.activity.resultPaths, row.state);
    assert.equal(row.activity.retiredStock, referenceRow.activity.retiredStock, row.state);
    assert.deepEqual(row.project, referenceRow.project, row.state);
   }
   async function press(state, control, settle = async () => {}) {
    const node = by(selectors[control]);
    const center = await node.evaluate(element => {
     const box = element.getBoundingClientRect();
     const center = [box.left + box.width / 2, box.top + box.height / 2];
     if (!element.checkVisibility({visibilityProperty: true}) || !element.contains(document.elementFromPoint(...center))) {
      throw Error('Control centre unavailable: ' + element.id);
     }
     return center;
    });
    const type = hasTouch ? 'tap' : 'click';
    record.tape.push({state, type, control, selector: selectors[control], center});
    if (hasTouch) await page.touchscreen.tap(...center);
    else await page.mouse.click(...center);
    await settle();
    const row = await capture(state);
    assert.ok(row.events.some(event => event.type === 'click' && event.control === control && event.trusted &&
     event.point.every((p, i) => Math.abs(p - center[i]) < 1)), state);
    return row;
   }

   // The same input route as the X branch of REG-ZERO-37. Its pre-exit evidence is already sealed there.
   await (hasTouch ? by(selectors.side).tap() : by(selectors.side).click());
   const closed = await press('closed', 'close', () => page.waitForFunction(() => !sim && !simulationPanelOpen && !simFrame));
   const top = await press('editor-top', 'top');
   for (const row of [closed, top]) {
    const original = prior.states.find(entry => entry.state === row.state);
    assert.deepEqual(row.camera.view.map(value => value === 0 ? 0 : value), original.camera.view, row.state);
    assert.deepEqual(row.nodes.canvas.box, original.nodes.canvas.box, row.state);
    assert.equal(row.identity.modelHash, original.project.model.hash, row.state);
    assert.equal(row.activity.resultPaths, original.project.resultPaths, row.state);
    const {model: priorModel, resultPaths: priorPaths, visiblePaths: priorVisible, ...project} = original.project;
    assert.deepEqual(row.project, project, row.state);
   }
   const opened = await press('open-toggle', 'picker', () => page.waitForFunction(() => pickingZero));
   sameResult(opened, top);
   assert.ok(opened.features?.model && opened.features.instance === opened.project.selected);
   assert.ok(opened.nodes.group.visible && opened.handles.length === 18);
   assert.ok(opened.nodes.limits.checked && opened.nodes.paths.checked && !opened.activity.drawnPathPolicy);
   assert.deepEqual(opened.camera.view.slice(0, 3), [-0.65, 0.8, 0]);
   assert.equal(opened.camera.frame.anchorY, -10);
   assert.equal(opened.nodes.canvas.box[3], top.nodes.canvas.box[3] - (hasTouch ? 84 : 0));
   record.features = {points: opened.features.points.length, holes: opened.features.holes.length,
    rims: opened.features.rims.length, source: opened.source, sample: opened.features.points};
   const canceled = await press('cancel-toggle', 'picker', () => page.waitForFunction(() => !pickingZero));
   sameResult(canceled, top);
   assert.deepEqual(canceled.camera.view, opened.camera.view);
   assert.ok(!canceled.nodes.group.visible && !canceled.features && canceled.activity.drawnPathPolicy);
   assert.equal(canceled.focus.control, 'picker');

   const again = await press('open-escape', 'picker', () => page.waitForFunction(() => pickingZero));
   sameResult(again, top);
   record.tape.push({state: 'cancel-escape', type: 'key', key: 'Escape', focus: again.focus.target});
   await page.keyboard.press('Escape');
   await page.waitForFunction(() => !pickingZero);
   const escape = await capture('cancel-escape');
   sameResult(escape, top);
   assert.ok(escape.events.some(event => event.type === 'keydown' && event.key === 'Escape' && event.trusted && event.picking));
   assert.deepEqual([escape.focus.control, escape.focus.ring], ['picker', true]);
   assert.deepEqual(escape.camera.view, opened.camera.view);

   if (hasTouch) {
    const footerOpen = await press('open-footer', 'picker', () => page.waitForFunction(() => pickingZero));
    sameResult(footerOpen, top);
    assert.ok(footerOpen.nodes.footer.visible && footerOpen.nodes.footerCancel.visible && !footerOpen.nodes.hint.visible);
    const footer = await press('cancel-footer', 'footerCancel', () => page.waitForFunction(() => !pickingZero));
    sameResult(footer, top);
    assert.equal(footer.focus.target, 'body');
    assert.ok(!footer.nodes.footer.visible && footer.events.some(event => event.type === 'click' && event.control === 'picker' && !event.trusted));
   }

   const apply = await press('open-choose', 'picker', () => page.waitForFunction(() => pickingZero));
   sameResult(apply, top);
   const pick = apply.handles.find(handle => handle.id === 'stock-bottom:4');
   const alreadySelected = apply.setup.ref === 'stock' && Number(apply.setup.point) === 4 && apply.setup.z === 'stock-bottom';
   if (!pick?.visible || !pick.hit || apply.targetHits?.length || alreadySelected) {
    record.limits.push({state: 'applied', reason: 'Base/centro sem alvo exclusivo diferente do zero atual',
     visible: pick?.visible ?? false, hit: pick?.hit ?? false, hits: apply.targetHits, alreadySelected});
    return;
   }
   const applied = await press('applied', 'point', () => page.waitForFunction(() => !pickingZero));
   assert.deepEqual([applied.setup.ref, applied.setup.point, applied.setup.z, applied.setup.geometry],
    ['stock', '4', 'stock-bottom', null]);
   assert.deepEqual(applied.setup.origin.position, pick.xyz);
   assert.deepEqual([applied.setup.axis, applied.setup.custom, applied.project.offset],
    [apply.setup.axis, apply.setup.custom, apply.project.offset]);
   assert.ok(!applied.activity.result && !applied.identity.result && !applied.activity.drawnPathPolicy &&
    applied.nodes.export.disabled && applied.nodes.code.disabled && !applied.nodes.generate.disabled);
   assert.equal(applied.activity.retiredStock, top.activity.retiredStock);
   assert.ok(applied.activity.retiredPaused && !applied.activity.retiredAcknowledged && !applied.features);
   assert.deepEqual([applied.project.revision, applied.project.version],
    [apply.project.revision + 1, apply.project.version + 1]);
   assert.deepEqual(applied.project.draft, apply.project.draft);
   assert.equal(applied.focus.control, 'picker');
   assert.ok(applied.nodes.hint.text.includes('Recalcule o percurso.') && applied.nodes.status.text.includes('Zero definido'));
  } finally {
   await watcher.evaluate(w => w.close());
   await watcher.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
