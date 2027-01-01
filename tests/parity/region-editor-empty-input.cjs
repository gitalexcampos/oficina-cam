// REG-ZERO-42. Physical input in the empty inspector after invalidating G54.
// Reuse the sealed REG-ZERO-41 approach and verify its actual state before any new input.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const sha = 'fe9df17bdc9875d3366f924650b79fb10d4da0c5';
const source = 'region-editor-empty';
const baseline = '5e83cfda85c75fcdb8a46acd5912c55b313e99d4414fdee8db2d4d56b9155e5e';
const selectors = {
 main: 'main', ribbon: '.ribbon', viewport: '.viewport', canvas: '#view', cube: '.view-cube', legend: '.legend',
 inspector: '.app-inspector', scroll: '.inspector-content', heading: '.inspector-heading', tab: '#tab-simulation',
 trigger: '.touch-sim>.touch-trigger', split: 'button[aria-controls="ribbon-actions-menu"]',
 command: '.ribbon [data-panel="simulation"]', close: '#close-inspector', side: '#sideview', picker: '#pick-zero',
 point: 'button.zero-handle[data-zero-plane="stock-bottom"][data-zero-point="4"]', handles: '#zero-handles',
 lighting: '.sim-lighting', lightingSummary: '.sim-lighting > summary', surface: '#sim-dovetail + .sim-inspection',
 pathsLabel: 'label:has(> #sim-show-paths)', machineLabel: 'label:has(> #sim-machine)',
 fold: '.touch-fold', restore: '.touch-restore', footer: '.touch-picking',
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

function priorRun(dir, hash, mode) {
 const bytes = fs.readFileSync(join(dir, '..', '..', source, 'reference', 'report.json'));
 const signature = name => hash(fs.readFileSync(join(__dirname, name + '.cjs'), 'utf8').replaceAll('\r\n', '\n'));
 assert.equal(hash(bytes), baseline);
 const report = JSON.parse(bytes);
 assert.deepEqual([report.sha, report.script, report.producer], [sha, signature(source), signature('assembly-reference')]);
 const run = report.runs.find(row => row.mode === mode && row.op === 'parallel');
 assert.ok(run?.passed && !run.errors.length && !run.limits.length);
 return run;
}

function observe(selectors) {
 const q = name => document.querySelector(selectors[name]);
 const identify = node => node?.id || node?.dataset?.panel || node?.localName || null;
 const controls = ['side', 'close', 'picker', 'point', 'trigger', 'split', 'command', 'fold', 'restore',
  'sim-speed', 'sim-progress', 'sim-play', 'sim-reset', 'sim-timeline-reset', 'sim-show-paths', 'sim-view',
  'sim-machine', 'sim-inspect', 'sim-material', 'sim-quality', 'sim-end', 'canvas'];
 const control = node => controls.find(key => q(key)?.contains(node)) ?? null;
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  n => n.toString(16).padStart(2, '0')).join('');
 const fmt = value => digest(new TextEncoder().encode(JSON.stringify(value)));
 const old = sim, stock = sim.stock, safety = sim.safety, job = result, geometry = model, mount = assembly;
 const types = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup', 'focusin', 'focusout', 'input', 'change'];
 const events = [];
 const on = event => events.push({event, type: event.type, target: identify(event.target), control: control(event.target),
  trusted: event.isTrusted, shift: event.shiftKey ?? false, key: event.key ?? null, pointer: event.pointerType ?? null,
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
   hidden: element.hidden, value: element.value ?? null, checked: element.checked ?? null,
   options: element.options ? Array.from(element.options, o => [o.value, o.textContent, o.disabled]) : null,
   selectedIndex: element.selectedIndex ?? null, tabIndex: element.tabIndex,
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
   flags: {owner: !!sim, dragging: !!drag, active: simActive, open: simulationPanelOpen, playing: simPlaying,
    target: simTarget, raf: simFrame, lastDraw: simLastDraw, picking: pickingZero,
    saved: pose(simulationViewBefore), savedLimits: simulationViewBefore?.showLimits ?? null,
    worker: !!worker, cavityWorker: !!cavityWorker, calculation: !!recalculationRun,
    modal: !!document.getElementById('modal').open, pack: !!document.getElementById('asm-pack-dialog')?.open},
   identity: {result: job === result, model: geometry === model, assembly: mount === assembly},
   retired: {time: old.time, revision: stock.revision, paused: safety.paused,
    acknowledged: !!safety.checkpoint().acknowledged, heights: await digest(stock.heights)},
   preferences: {speed: q('sim-speed').value, quality: q('sim-quality').value, material: q('sim-material').value,
    paths: q('sim-show-paths').checked, view: q('sim-view').value, tool: q('sim-show-tool').checked},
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

reference({name: 'region-editor-empty-input', file: __filename, ops: ['parallel'],
 async check({page, by, mode, dir, hash, record, probe, hasTouch, region, progress}) {
  const prior = priorRun(dir, hash, mode);
  const before = state => prior.states.find(row => row.state === state);
  record.references = {[source]: baseline};
  record.tape = [];
  record.limits = [];
  page.on('console', event => { if (event.type() === 'error') record.errors.push('console: ' + event.text()); });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const watch = await page.evaluateHandle(observe, selectors);
  try {
   let referenceEmpty;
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
    if (referenceEmpty) {
     const base = referenceEmpty;
     assert.deepEqual(row.retired, base.retired, state);
     assert.deepEqual(row.origin, base.origin, state);
     assert.deepEqual(row.identity, base.identity, state);
     assert.deepEqual({...row.project, revision: base.project.revision}, base.project, state);
     assert.deepEqual(row.camera.view, base.camera.view, state);
     assert.ok(!row.flags.dragging && !row.flags.picking && row.flags.target === 0 && row.flags.lastDraw === 0, state);
     assert.deepEqual(row.visiblePaths, [], state);
     assert.equal(row.flags.open, row.nodes['sim-timeline'].visible, state);
     assert.equal(row.nodes.status.text, base.nodes.status.text, state);
     assert.equal(row.nodes['calculation-status'].kind, 'error', state);
     assert.ok(row.nodes.export.disabled && row.nodes.code.disabled && !row.nodes.generate.disabled, state);
     for (const id of ['sim-time','sim-state','sim-position','sim-percent','sim-volume','sim-note','sim-detail']) {
      assert.equal(row.nodes[id].text, base.nodes[id].text, state+' '+id);
     }
     for (const id of ['sim-play','sim-reset','sim-end','sim-progress','sim-view','sim-machine','sim-inspect']) {
      assert.equal(row.nodes[id].disabled, true, state+' '+id);
     }
     for (const id of ['sim-safety','sim-contact','sim-region-field']) assert.ok(!row.nodes[id].visible, state+' '+id);
     assert.equal(row.nodes['sim-progress'].value, '0', state);
    }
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
    console.log(mode, state, row.focus.target, row.focus.ring, row.project.revision, Object.values(row.preferences).join('/'),
     row.nodes.scroll.scroll[1], row.events.filter(e=>e.type==='input'||e.type==='change').map(e=>e.type).join(','));
    return row;
   }

   async function pointer(state, control, disabled = false) {
    // Prove the real hit at input time, including the inert controls for which
    // Chromium suppresses the native click. Never dispatch a synthetic click.
    const target = await by(selectors[control]).evaluate(element => {
     const {x,y,width,height} = element.getBoundingClientRect();
     const center = [x + width / 2, y + height / 2];
     const at = document.elementFromPoint(...center);
     return {center, hit: !!width && !!height && element.contains(at) && element.checkVisibility({visibilityProperty:true}),
      hitTarget: at?.id || at?.dataset?.panel || at?.localName, disabled: !!element.disabled};
    });
    assert.ok(target.hit, state+' covered '+target.hitTarget);
    assert.equal(target.disabled, disabled, state);
    if (disabled) assert.equal(target.hitTarget, control, state);
    const entry = {state, type: hasTouch ? 'tap' : 'click', control, selector: selectors[control], ...target};
    record.tape.push(entry);
    const previous = record.states.at(-1);
    if (hasTouch) await page.touchscreen.tap(...target.center);
    else await page.mouse.click(...target.center);
    const row = await sample(state);
    const trusted = row.events.filter(e => e.trusted && e.control === control);
    const hit = type => trusted.some(e => e.type === type && e.point?.every((v,i)=>Math.abs(v-target.center[i])<1));
    if (disabled) {
     assert.ok(hit('pointerdown') && hit('pointerup'), state+' missing trusted contact');
     assert.ok(!row.events.some(e => ['click','input','change'].includes(e.type)), state+' unexpected activation');
     assert.deepEqual(row.project, previous.project, state);
     assert.deepEqual(row.preferences, previous.preferences, state);
     assert.deepEqual(row.camera, previous.camera, state);
     assert.deepEqual(row.frame, previous.frame, state);
     assert.deepEqual(row.flags, previous.flags, state);
    } else {
     assert.ok(hit('click'), state+' missing trusted click');
    }
    return row;
   }

   async function key(state, control, key, target = control) {
    const active = await by(selectors[control]).evaluate(e=>e===document.activeElement);
    assert.ok(active, state+' expected focus on '+control);
    record.tape.push({state, type:'key', control, key, target});
    await page.keyboard.press(key);
    const row = await sample(state);
    const name = key.split('+').at(-1);
    assert.ok(row.events.some(e=>e.trusted && e.type==='keydown' && e.key===name && e.control===control), state);
    assert.equal(row.focus.control, target, state);
    return row;
   }

   async function open(menu, state) {
    if (hasTouch || !await by(selectors.command).isVisible()) {
     const row = await pointer(menu, hasTouch ? 'trigger' : 'split');
     assert.ok(row.nodes.command.visible && row.nodes.command.hit && !row.flags.open, menu);
    }
    const row = await pointer(state, 'command');
    assert.ok(row.flags.open && row.nodes.inspector.visible && row.nodes['sim-timeline'].visible, state);
    assert.ok(row.flags.saved && row.flags.savedLimits, state);
    return row;
   }

   // Re-establish the reference in the disposable profile; read no external project.
   await sample('stop');
   await pointer('side', 'side');
   await pointer('closed', 'close');
   const pick = await pointer('open-zero', 'picker');
   assert.ok(pick.flags.picking && pick.identity.result && pick.nodes.point.hit && !pick.origin.rimHits);
   await pointer('confirmed', 'point');
   referenceEmpty = await open('menu-open', 'empty');
   for (const row of record.states) {
    const expected = before(row.state);
    for (const key of ['project','identity','retired','origin','visiblePaths','camera','panel']) {
     assert.deepEqual(JSON.parse(JSON.stringify(row[key])), expected[key], row.state+' '+key);
    }
    assert.equal(row.focus.target, expected.focus.target, row.state);
    for (const id of ['sim-time','sim-progress','sim-view','sim-quality','sim-material','sim-speed','status']) {
     for (const key of ['text','box','value','disabled']) {
      assert.deepEqual(row.nodes[id][key], expected.nodes[id][key], row.state+' '+id+' '+key);
     }
    }
   }
   assert.equal(referenceEmpty.project.paths, null);
   assert.deepEqual(referenceEmpty.preferences, {speed:'1',quality:'detail',material:'default',paths:false,view:'stock',tool:true});

   await pointer('no-play', 'sim-play', true);
   await pointer('no-reset', 'sim-reset', true);
   await pointer('no-progress', 'sim-progress', true);
   await pointer('reposition', 'sim-timeline-reset');
   await key('speed-focus', 'sim-timeline-reset', 'Shift+Tab', 'sim-speed');
   const speed = await key('speed-up', 'sim-speed', 'ArrowDown');
   assert.equal(speed.preferences.speed, '10');
   await pointer('no-view', 'sim-view', true);
   await pointer('no-machine', 'sim-machine', true);
   const paths = await pointer('paths-on', 'sim-show-paths');
   assert.ok(paths.preferences.paths && paths.nodes.showpath.checked);
   await key('material-focus', 'sim-show-paths', 'Tab', 'sim-material');
   const wood = await key('material-next', 'sim-material', 'ArrowDown');
   assert.notEqual(wood.preferences.material, paths.preferences.material);
   await key('quality-focus', 'sim-material', 'Tab', 'sim-quality');
   const quality = await key('quality-next', 'sim-quality', 'ArrowDown');
   assert.equal(quality.preferences.quality, 'finish');
   await pointer('no-inspect', 'sim-inspect', true);
   if (hasTouch) {
    const folded = await pointer('folded', 'fold');
    assert.ok(folded.flags.open && folded.nodes.restore.visible && !folded.nodes.inspector.visible);
    const restored = await pointer('restored', 'restore');
    assert.ok(restored.flags.open && restored.nodes.inspector.visible && !restored.nodes.restore.visible);
    assert.deepEqual(restored.preferences, quality.preferences);
   }
   const close = await pointer('empty-close','close');
   assert.ok(!close.flags.open && !close.flags.saved);
   const reopened = await open('menu-reopen','empty-reopen');
   assert.deepEqual(reopened.preferences, {...quality.preferences,paths:false});
   record.tape.push({state:'empty-escape', type:'key', key:'Escape'});
   await page.keyboard.press('Escape');
   const escaped = await sample('empty-escape');
   assert.ok(escaped.events.some(e=>e.trusted && e.type==='keydown' && e.key==='Escape'));
   assert.ok(!escaped.flags.open && !escaped.flags.saved);
   assert.deepEqual(escaped.preferences, reopened.preferences);
  } finally {
   await watch.evaluate(observer => observer.close());
   await watch.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
