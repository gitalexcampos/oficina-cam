// REG-ZERO-41. Open the real simulation inspector after changing the draft G54.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const hashes = {
 'region-machine-exit': '7e7feeb3b787e8836b468e448e6506cfaf819ceb53532923ca15408a07413e8e',
 'region-editor-origin': '902f739aa7fef503bc63c87d9fa635a05bc11d6f0f47a502fc3d8a33177a7fea',
};
const selectors = {
 main: 'main', ribbon: '.ribbon', viewport: '.viewport', canvas: '#view', cube: '.view-cube', legend: '.legend',
 inspector: '.app-inspector', scroll: '.inspector-content', heading: '.inspector-heading', tab: '#tab-simulation',
 trigger: '.touch-sim>.touch-trigger', split: 'button[aria-controls="ribbon-actions-menu"]',
 command: '.ribbon [data-panel="simulation"]', close: '#close-inspector', side: '#sideview', picker: '#pick-zero',
 point: 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]', handles: '#zero-handles',
 lighting: '.sim-lighting', lightingSummary: '.sim-lighting > summary', surface: '#sim-dovetail + .sim-inspection',
 pathsLabel: 'label:has(> #sim-show-paths)', machineLabel: 'label:has(> #sim-machine)',
 restore: '.touch-restore', footer: '.touch-picking',
};
const ids = [
 'status', 'calculation-status', 'estimate', 'origin-summary', 'zero-pick-message', 'generate', 'export', 'code',
 'simulate-program', 'showpath', 'showlimits', 'sim-timeline', 'sim-timeline-handle', 'sim-timeline-reset',
 'sim-play', 'sim-reset', 'sim-end', 'sim-progress', 'sim-speed', 'sim-percent', 'sim-time', 'sim-position',
 'sim-volume', 'sim-state', 'sim-contact', 'sim-safety', 'sim-view', 'sim-inspect', 'sim-detail', 'sim-scope',
 'sim-quality', 'sim-region', 'sim-region-field', 'sim-material', 'sim-machine', 'sim-show-paths', 'sim-show-tool',
 'sim-machine-info', 'sim-quality-field', 'sim-transparent', 'sim-lighting', 'sim-light-angle', 'sim-contrast', 'sim-note', 'passes', 'points',
];
for (const id of ids) selectors[id] = '#' + id;

function priorRun(dir, hash, mode, name) {
 const bytes = fs.readFileSync(join(dir, '..', '..', name, 'reference', 'report.json'));
 const signature = script => hash(fs.readFileSync(join(__dirname, script + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(hash(bytes), hashes[name]);
 const report = JSON.parse(bytes);
 assert.deepEqual([report.sha, report.script, report.producer], [sha, signature(name), signature('assembly-reference')]);
 const run = report.runs.find(row => row.mode === mode && row.op === 'parallel' &&
  (name !== 'region-machine-exit' || row.route === 'close-button'));
 assert.ok(run?.passed && !run.errors.length && !run.limits.length);
 return run;
}

function observe(selectors) {
 const q = name => document.querySelector(selectors[name]);
 const identify = node => node?.id || node?.dataset?.panel || node?.localName || null;
 const controls = ['side', 'close', 'picker', 'point', 'trigger', 'split', 'command'];
 const control = node => controls.find(key => q(key)?.contains(node)) ?? null;
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
 const fmt = value => digest(new TextEncoder().encode(JSON.stringify(value)));
 const old = sim, stock = sim.stock, safety = sim.safety, job = result, geometry = model, mount = assembly;
 const types = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'focusin', 'focusout', 'input', 'change'];
 const events = [];
 const on = event => events.push({event, type: event.type, target: identify(event.target), control: control(event.target),
  trusted: event.isTrusted, key: event.key ?? null, pointer: event.pointerType ?? null,
  point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null,
  focus: identify(document.activeElement), revision: projectRevision, owner: !!sim, open: simulationPanelOpen});
 for (const type of types) window.addEventListener(type, on, true);

 function rect(element) {
  const {x, y, width, height} = element.getBoundingClientRect();
  return [x, y, width, height];
 }

 function measure(element, text = true) {
  if (!element) return null;
  const box = rect(element);
  const [x, y, w, h] = box;
  const center = w && h ? [x + w / 2, y + h / 2] : null;
  const css = getComputedStyle(element);
  const visible = !!center && element.checkVisibility({visibilityProperty: true});
  const target = visible && document.elementFromPoint(...center);
  return {id: identify(element), text: text ? element.textContent.trim() : null, box, center, visible,
   hit: !!target && element.contains(target), hitTarget: identify(target), disabled: element.disabled ?? null,
   hidden: element.hidden, value: element.value ?? null, checked: element.checked ?? null, tabIndex: element.tabIndex,
   label: element.getAttribute('aria-label'), expanded: element.getAttribute('aria-expanded'),
   kind: element.dataset.kind ?? null, sourceText: element.dataset.sourceText ?? null,
   scroll: [element.scrollLeft, element.scrollTop, element.scrollWidth, element.scrollHeight, element.clientWidth, element.clientHeight],
   css: {display: css.display, visibility: css.visibility, font: css.font, color: css.color,
    background: css.backgroundColor, overflow: css.overflow}};
 }

 const pose = view => view && [view.yaw, view.pitch, view.roll, view.panX, view.panY, view.zoom];
 async function sample() {
  const active = document.activeElement, canvas = q('canvas'), chosen = currentOrigin(), setup = captureSharedSetup();
  const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) mesh.set(triangle, i * 9);
  return {
   screen: [innerWidth, innerHeight, devicePixelRatio], dock: document.body.dataset.dock ?? null,
   nodes: Object.fromEntries(Object.entries(selectors).map(([key, selector]) => [key, measure(document.querySelector(selector),
    !['main', 'ribbon', 'viewport', 'canvas', 'scroll', 'inspector', 'handles'].includes(key))])),
   menu: {expanded: q('trigger')?.getAttribute('aria-expanded') === 'true',
    items: [...document.querySelectorAll('.touch-sim button, #ribbon-actions-menu button')]
     .map(element => measure(element)).filter(item => item.visible)},
   focus: {target: identify(active), control: control(active), box: rect(active), ring: active.matches(':focus-visible')},
   panel: camWorkspace.getViewState(),
   flags: {owner: !!sim, active: simActive, open: simulationPanelOpen, playing: simPlaying,
    target: simTarget, raf: simFrame, lastDraw: simLastDraw, picking: pickingZero,
    saved: pose(simulationViewBefore), savedLimits: simulationViewBefore?.showLimits ?? null,
    worker: !!worker, cavityWorker: !!cavityWorker, calculation: !!recalculationRun,
    modal: !!document.getElementById('modal').open, pack: !!document.getElementById('asm-pack-dialog')?.open},
   identity: {result: job === result, model: geometry === model, assembly: mount === assembly},
   retired: {time: old.time, revision: stock.revision, paused: safety.paused,
    acknowledged: !!safety.checkpoint().acknowledged, heights: await digest(stock.heights)},
   project: {revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version, entries: entries.length,
    draft: [draftPending, editingId, editingDirty, selectedOperationId], offset: activeWorkOffset(),
    selected: assembly.selectedId, mesh: await digest(mesh), paths: result ? await fmt(result.paths) : null,
    pathCount: result?.paths.length ?? null},
   origin: {position: chosen.position, axes: chosen.axes, zLabel: chosen.zLabel, ref: setup.originRef,
    point: setup.originPoint, z: setup.originZ, geometry: setup.originGeometry ?? null,
    candidates: zeroPick?.points.length ?? null, rims: zeroPick?.rims.length ?? null,
    rimHits: pickingZero && q('point') ? (() => {
     const b = rect(q('point')), [x, y] = rect(canvas);
     return zeroRimHits(b[0] + b[2] / 2 - x, b[1] + b[3] / 2 - y).length;
    })() : null},
   camera: {view: [yaw, pitch, roll, panX, panY, zoom], frame: cameraFrame,
    samples: [[0, 0, 0], [72, 0, 0], [0, 72, 0], [72, 72, 0], [36, 36, stock.bottom], chosen.position]
     .map(point => faceProjection(point))},
   visiblePaths: visibleToolpathResults().map(row => row.paths.length),
   frame: [canvas.width, canvas.height, await digest(pixels.data)],
   events: events.splice(0).map(({event, ...entry}) => ({...entry, prevented: event.defaultPrevented})),
  };
 }
 return {sample, close() { for (const type of types) window.removeEventListener(type, on, true); }};
}

reference({name: 'region-editor-empty', file: __filename, ops: ['parallel'],
 async check({page, by, mode, dir, hash, record, probe, hasTouch, region, progress}) {
  const prior = priorRun(dir, hash, mode, 'region-machine-exit').states.find(row => row.state === 'closed');
  const applied = priorRun(dir, hash, mode, 'region-editor-origin').states.at(-1);
  record.references = hashes;
  record.tape = [];
  record.limits = [];
  page.on('console', event => { if (event.type() === 'error') record.errors.push('console: ' + event.text()); });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const watch = await page.evaluateHandle(observe, selectors);
  try {
   async function sample(state) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await watch.evaluate(observer => observer.sample())};
    assert.deepEqual(row.screen, [record.width, record.height, 1], state);
    assert.ok(row.identity.model && row.identity.assembly, state);
    assert.ok(row.retired.paused && !row.retired.acknowledged, state);
    assert.ok(!row.flags.worker && !row.flags.cavityWorker && !row.flags.calculation, state);
    assert.ok(!row.flags.playing && !row.flags.raf && !row.flags.modal && !row.flags.pack, state);
    if (!['stop', 'side'].includes(state)) assert.ok(!row.flags.owner && !row.flags.active, state);
    const [x, , w] = row.nodes.main.box;
    const top = Math.floor(row.nodes.ribbon.box[1]);
    const [sx, sy, sw, sh] = row.nodes.status.box;
    const bottom = record.height;
    assert.ok(row.nodes.status.visible && sx >= 0 && sx + sw <= Math.ceil(x + w) && sy + sh <= bottom, state);
    if (!probe) {
     const file = mode + '-' + state + '.png';
     const bytes = await page.screenshot();
     fs.writeFileSync(join(dir, file), bytes, {flag: 'wx'});
     row.shot = {file, hash: hash(bytes), crop: [Math.floor(x), top, Math.ceil(x + w) - Math.floor(x), bottom - top]};
    }
    record.states.push(row);
    console.log(mode, state, row.flags.open, row.nodes['sim-timeline'].visible,
     row.nodes['calculation-status'].kind, row.focus.target, row.project.revision, row.project.version, row.nodes.status.text);
    return row;
   }

   async function pointer(state, control) {
    const center = await by(selectors[control]).evaluate(element => {
     const {x, y, width, height} = element.getBoundingClientRect();
     const center = [x + width / 2, y + height / 2];
     if (!width || !height || !element.checkVisibility({visibilityProperty: true}) ||
      !element.contains(document.elementFromPoint(...center)) || element.disabled) throw Error('Unavailable ' + element.outerHTML);
     return center;
    });
    record.tape.push({state, type: hasTouch ? 'tap' : 'click', control, selector: selectors[control], center});
    if (hasTouch) await page.touchscreen.tap(...center);
    else await page.mouse.click(...center);
    const row = await sample(state);
    assert.ok(row.events.some(event => event.trusted && event.control === control && event.type === 'click' &&
     event.point?.every((point, i) => Math.abs(point - center[i]) < 1)), state);
    return row;
   }

   async function open(menu, state) {
    if (hasTouch || !await by(selectors.command).isVisible()) {
     const row = await pointer(menu, hasTouch ? 'trigger' : 'split');
     assert.ok(row.nodes.command.visible && row.nodes.command.hit && !row.flags.open, menu);
     unchanged(row);
    }
    const row = await pointer(state, 'command');
    unchanged(row);
    assert.ok(row.flags.open && row.nodes.inspector.visible && row.nodes['sim-timeline'].visible, state);
    assert.equal(row.flags.target, 0, state);
    assert.ok(row.flags.saved, state);
    assert.equal(row.flags.savedLimits, true, state);
    assert.equal(row.nodes['calculation-status'].kind, 'error', state);
    assert.equal(row.nodes.status.text, 'Calcule uma operação ou adicione operações à sequência.', state);
    assert.equal(row.nodes['sim-state'].text, 'Calcule um percurso para simular.', state);
    for (const id of ['sim-play', 'sim-reset', 'sim-end', 'sim-progress', 'sim-view', 'sim-inspect']) {
     assert.equal(row.nodes[id].disabled, true, id);
    }
    for (const id of ['sim-contact', 'sim-safety', 'sim-region-field']) assert.equal(row.nodes[id].visible, false, id);
    assert.deepEqual(row.visiblePaths, [], state);
    return row;
   }

   function unchanged(row) {
    assert.deepEqual(row.project, confirmed.project, row.state);
    assert.deepEqual(row.origin, confirmed.origin, row.state);
    assert.deepEqual(row.retired, stop.retired, row.state);
    assert.ok(!row.flags.picking && !row.identity.result, row.state);
    assert.deepEqual(row.visiblePaths, [], row.state);
   }

   function returned(row, opened) {
    unchanged(row);
    assert.ok(!row.flags.open && !row.nodes['sim-timeline'].visible && !row.nodes.inspector.visible, row.state);
    assert.equal(row.flags.saved, null, row.state);
    assert.equal(row.nodes.showlimits.checked, opened.flags.savedLimits, row.state);
    assert.deepEqual(row.camera.view, opened.flags.saved, row.state);
    assert.equal(row.nodes.status.text, opened.nodes.status.text, row.state);
   }

   const stop = await sample('stop');
   await pointer('side', 'side');
   const closed = await pointer('closed', 'close');
   assert.deepEqual(closed.camera.view, prior.camera.view);
   assert.equal(closed.project.paths, prior.project.resultPaths);
   assert.equal(closed.project.pathCount, 68);
   const pick = await pointer('open-zero', 'picker');
   assert.ok(pick.flags.picking && pick.identity.result && pick.nodes.point.visible && pick.nodes.point.hit);
   assert.equal(pick.origin.rimHits, 0, 'pick target is not a hole rim');
   const confirmed = await pointer('confirmed', 'point');
   assert.deepEqual(confirmed.origin.position, applied.setup.origin.position);
   assert.deepEqual(confirmed.origin.axes, applied.setup.origin.axes);
   assert.equal(confirmed.origin.geometry, null);
   assert.equal(confirmed.project.offset, 'G54');
   assert.deepEqual(confirmed.project.draft, [true, null, false, null]);
   assert.equal(confirmed.project.entries, 0);
   assert.equal(confirmed.project.paths, null);
   assert.ok(!confirmed.nodes.generate.disabled && confirmed.nodes.export.disabled && confirmed.nodes.code.disabled);
   assert.deepEqual([confirmed.project.revision, confirmed.project.version], [pick.project.revision + 1, pick.project.version + 1]);
   unchanged(confirmed);
   const empty = await open('menu-open', 'empty');
   returned(await pointer('empty-close', 'close'), empty);
   const reopened = await open('menu-reopen', 'empty-reopen');
   record.tape.push({state: 'empty-escape', type: 'key', key: 'Escape'});
   await page.keyboard.press('Escape');
   const escaped = await sample('empty-escape');
   assert.ok(escaped.events.some(event => event.trusted && event.type === 'keydown' && event.key === 'Escape'));
   if (escaped.flags.open) {
    unchanged(escaped);
    record.limits.push({state: 'empty-escape', reason: 'Escape manteve o inspetor vazio aberto'});
   } else returned(escaped, reopened);
  } finally {
   await watch.evaluate(observer => observer.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
