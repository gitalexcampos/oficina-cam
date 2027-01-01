// REG-ZERO. Measure the genuine XYZ draft recalculation after confirming the G54 at block base.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {join} = require('node:path');
const reference = require('./assembly-reference.cjs');

const baselineHash = '5e83cfda85c75fcdb8a46acd5912c55b313e99d4414fdee8db2d4d56b9155e5e';
const initialPathsHash = 'af92c706f412c3376f20090a9b0d2c9ef49cacd6a6901eae8b2ec0bbec3e9b23';
const eventsFrom = 'pointerdown pointerup click keydown keyup focusin focusout input change'.split(' ');
const selectors = {
 main: 'main', ribbon: '.ribbon', inspector: '.app-inspector', canvas: '#view', status: '#status',
 calculation: '#calculation-status', operationMenu: '.touch-ops .touch-trigger',
 operation: '#workbench-operations [data-cam-help="parallel"]', generate: '#generate', cancel: '#cancel-calc',
 passes: '#passes', points: '#points', limits: '#limits-result', export: '#export', code: '#code',
 timeline: '#sim-timeline', hint: '#zero-pick-message', picker: '#pick-zero', close: '#close-inspector',
};

function watch({selectors, types}) {
 const q = key => document.querySelector(selectors[key]);
 const id = el => el?.id || el?.dataset?.panel || el?.dataset?.camHelp || el?.localName || null;
 const state = () => ({revision: projectRevision, edits: cameraEdits, dirty: projectDirty, version,
  offset: activeWorkOffset(), entries: entries.length, selected: assembly.selectedId,
  draft: [draftPending, editingId, editingDirty, selectedOperationId]});
 const part = model, mount = assembly, job = result, owner = sim, stock = sim.stock, safety = sim.safety;
 const events = [], updates = [], messages = [], workers = [];
 let changes, started;
 function trace() {
  const element = q('calculation');
  return {at: performance.now(), kind: element.dataset.kind, text: q('status').textContent.trim(),
   source: q('status').dataset.sourceText, labels: [q('generate').textContent.trim(), q('passes').textContent, q('points').textContent],
   worker: !!worker, disabled: q('generate').disabled, cancel: !q('cancel').hidden, revision: projectRevision, version};
 }
 function message(event) {
  const data = event.data;
  messages.push({at: performance.now(), trusted: event.isTrusted, name: data?.error ? 'error' :
   data?.progress ? 'progress' : data?.result ? 'result' : 'unknown',
   progress: data?.progress ?? null, timing: data?.timing ?? null, estimate: data?.estimate ?? null,
   generation: data?.workerGeneration ?? null, keys: Object.keys(data ?? {}),
   resultKeys: data?.result ? Object.keys(data.result) : null,
   preview: data?.preview ? {keys: Object.keys(data.preview), coordinates: data.preview.coordinates?.length,
    categories: data.preview.categories?.length, motions: data.preview.motions?.length} : null});
 }
 function captureChange() {
  const update = trace();
  const last = updates.at(-1);
  if (!last || JSON.stringify(Object.values(update).slice(1)) !== JSON.stringify(Object.values(last).slice(1))) updates.push(update);
  if (worker && !workers.includes(worker)) {
   workers.push(worker);
   worker.addEventListener('message', message);
  }
 }
 function record(event) {
  const target = event.target;
  events.push({type: event.type, at: event.timeStamp, target: id(target), trusted: event.isTrusted,
   key: event.key ?? null, pointer: event.pointerType ?? null,
   point: typeof event.clientX === 'number' ? [event.clientX, event.clientY] : null, focus: id(document.activeElement)});
  if (event.type === 'click' && target === q('generate')) {
   started = event.timeStamp;
   updates.push(trace());
   changes = new MutationObserver(captureChange);
   for (const key of ['status', 'calculation', 'generate', 'cancel']) {
    changes.observe(q(key), {attributes: true, childList: true, characterData: true, subtree: true});
   }
  }
 }
 for (const type of types) window.addEventListener(type, record, true);
 const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
  x => x.toString(16).padStart(2, '0')).join('');
 const json = value => digest(new TextEncoder().encode(JSON.stringify(value)));

 function node(element) {
  if (!element) return null;
  const {x, y, width, height} = element.getBoundingClientRect(), active = document.activeElement;
  return {id: id(element), text: element.textContent.trim(), box: [x, y, width, height],
   focused: active === element, ring: active === element && element.matches(':focus-visible'),
   visible: !!width && !!height && element.checkVisibility({visibilityProperty: true}),
   disabled: element.disabled ?? null, hidden: element.hidden, value: element.value ?? null,
   label: element.getAttribute('aria-label'), expanded: element.getAttribute('aria-expanded')};
 }

 async function summary() {
  const mesh = new Float64Array(model.triangles.length * 9);
  for (const [i, triangle] of model.triangles.entries()) mesh.set(triangle, i * 9);
  const sample = currentOrigin();
  const frame = q('canvas');
  const {x, y, width, height} = frame.getBoundingClientRect();
  const params = readParameters();
  const missingNumbers = Object.keys(params).filter(key => typeof params[key] === 'number' && !Number.isFinite(params[key]));
  return {screen: [innerWidth, innerHeight, devicePixelRatio], project: state(), view: camWorkspace.getViewState(),
   focus: id(document.activeElement), ring: document.activeElement.matches(':focus-visible'),
   nodes: Object.fromEntries(Object.keys(selectors).map(key => [key, node(q(key))])),
   origin: {position: sample.position, axes: sample.axes, label: sample.zLabel},
   camera: [yaw, pitch, roll, panX, panY, zoom], viewport: [x, y, width, height],
   params, missingNumbers, post: selectedPostProcessor,
   model: {size: model.size, triangles: model.triangles.length, hash: await digest(mesh)},
   fixtures: fixtureManager.getFixtures(),
   flags: {sameModel: part === model, sameAssembly: mount === assembly, sameResult: result === job,
    picking: pickingZero, owner: !!sim, active: simActive, open: simulationPanelOpen, playing: simPlaying,
    raf: simFrame, worker: !!worker, modal: !!document.getElementById('modal').open},
   result: result ? {paths: await json(result.paths), lines: result.paths.length,
    points: result.paths.reduce((n, path) => n + path.length, 0)} : null,
   oldStock: {heightHash: await digest(stock.heights), revision: stock.revision, time: owner.time,
    paused: safety.paused, acknowledged: !!safety.checkpoint().acknowledged}, events: events.splice(0)};
 }

 function inputs() {
  const p = readParameters(), mesh = model.triangles;
  return {parameters: p, invalidNumbers: Object.keys(p).filter(key => typeof p[key] === 'number' && !Number.isFinite(p[key])),
   machine: selectedMachine, fixtures: fixtureManager.getFixtures(), post: selectedPostProcessor,
   model: {size: model.size, triangles: mesh, orientation: model.orientation ?? null,
    assemblyParts: model.assemblyParts, assemblyIssues: model.assemblyIssues}};
 }

 async function output() {
  const {paths, ...metadata} = result;
  const motions = Array.from(simulationMotionSegments(result));
  const preview = pathDisplayCache.get(result);
  const accepted = updates.find(update => update.kind === 'busy');
  const ended = updates.find(update => ['success', 'error', 'warning'].includes(update.kind) && update.at > (accepted?.at ?? Infinity));
  const firstProgress = messages.find(message => message.name === 'progress');
  const workerResult = messages.find(message => message.name === 'result');
  const elapsed = (a, b) => Number.isFinite(a) && Number.isFinite(b) ? b - a : null;
  const phases = {
   clickToBusy: elapsed(started, accepted?.at),
   busyToFirstWorkerProgress: elapsed(accepted?.at, firstProgress?.at),
   firstProgressToWorkerResult: elapsed(firstProgress?.at, workerResult?.at),
   workerResultToPublishedStatus: elapsed(workerResult?.at, ended?.at),
   clickToPublishedStatus: elapsed(started, ended?.at),
  };
  return {paths, metadata, motions, preview: preview ? {count: preview.count, segments: preview.segments?.length,
   simplified: preview.simplified, hash: await json(preview.segments)} : null,
   sim: sim ? {matchesResult: sim.result === result, time: sim.time, duration: sim.plan.duration,
    revision: sim.stock.revision, heights: await digest(sim.stock.heights), paused: sim.safety.paused,
    acknowledged: !!sim.safety.checkpoint().acknowledged, index: sim.index, position: sim.position} : null,
   timing: {clock: 'page.performance.now milliseconds', started, phases, updates, workerMessages: messages,
    afterSample: performance.now(), captures: {workerObjectsObserved: workers.length,
     workerResultObserved: messages.some(message => message.name === 'result')}}};
 }
 return {summary, inputs, output, close() {
  changes?.disconnect();
  for (const handle of workers) handle.removeEventListener('message', message);
  for (const type of types) window.removeEventListener(type, record, true);
 }};
}

reference({name: 'region-editor-recalculate', file: __filename, ops: ['parallel'],
 async check({page, by, mode, record, dir, hash, probe, hasTouch, region, progress}) {
  const bytes = fs.readFileSync(join(dir, '..', '..', 'region-editor-empty', 'reference', 'report.json'));
  assert.equal(hash(bytes), baselineHash);
  const old = JSON.parse(bytes);
  assert.equal(old.sha, 'fe9df17bdc9875d3366f924650b79fb10d4da0c5');
  assert.equal(old.producer, hash(fs.readFileSync(join(__dirname, 'assembly-reference.cjs'), 'utf8').replaceAll('\r\n', '\n')));
  const run = old.runs.find(entry => entry.mode === mode);
  assert.ok(run.passed && !run.errors.length && !run.limits.length);
  record.reference = {flow: 'region-editor-empty', hash: baselineHash};
  record.tape = [];
  record.limits = [];
  page.on('console', message => { if (message.type() === 'error') record.errors.push('console: ' + message.text()); });
  await by('#sim-speed').press('Home');
  await region.scrollIntoViewIfNeeded();
  await progress.press('End');
  await page.waitForFunction(() => sim.safety.paused && !simPlaying && !simFrame);
  const observer = await page.evaluateHandle(watch, {selectors, types: eventsFrom});
  try {
   const save = (name, content) => {
    const file = mode + '-' + name + '.json';
    const data = JSON.stringify(content);
    if (!probe) fs.writeFileSync(join(dir, file), data, {flag: 'wx'});
    return {file, hash: hash(data), bytes: Buffer.byteLength(data)};
   };

   async function sample(state, screenshot = false) {
    await page.evaluate(async () => {
     await document.fonts.ready;
     await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const row = {state, ...await observer.evaluate(o => o.summary())};
    assert.deepEqual(row.screen, [record.width, record.height, 1], state);
    assert.ok(row.flags.sameModel && row.flags.sameAssembly && row.oldStock.paused && !row.oldStock.acknowledged, state);
    assert.ok(!row.flags.modal && !row.flags.playing && !row.flags.raf, state);
    if (!probe && screenshot) {
     const image = await page.screenshot();
     const file = mode + '-' + state + '.png';
     fs.writeFileSync(join(dir, file), image, {flag: 'wx'});
     row.shot = {file, hash: hash(image), crop: run.states.at(-1).shot.crop};
    }
    record.states.push(row);
    return row;
   }

   async function pointer(state, selector, expectedCenter = null, settle = async () => {}, shot = false) {
    const element = by(selector);
    if (!expectedCenter) await element.scrollIntoViewIfNeeded();
    const center = await element.evaluate(element => {
     const {x, y, width, height} = element.getBoundingClientRect(), center = [x + width / 2, y + height / 2];
     if (!width || !height || !element.contains(document.elementFromPoint(...center)) || element.disabled) {
      throw Error('Unreachable: ' + element.outerHTML);
     }
     return center;
    });
    if (expectedCenter) assert.deepEqual(center, expectedCenter, state);
    record.tape.push({state, selector, type: hasTouch ? 'tap' : 'click', center});
    if (hasTouch) await page.touchscreen.tap(...center);
    else await page.mouse.click(...center);
    await settle();
    const row = await sample(state, shot);
    assert.ok(row.events.some(event => event.trusted && event.type === 'click' &&
     event.point?.every((at, i) => Math.abs(at - center[i]) < 1)), state);
    return row;
   }

   const stop = await sample('stop');
   assert.equal(stop.result.paths, initialPathsHash);
   for (const step of run.tape) {
    if (step.type === 'key') break;
    const row = await pointer(step.state, step.selector, step.center, undefined, step.state === 'empty-close');
    const prior = run.states.find(entry => entry.state === step.state);
    assert.deepEqual([row.project.revision, row.project.version, row.flags.owner, row.flags.open, row.flags.picking,
     row.origin.position, row.camera.map(value => value === 0 ? 0 : value), row.result?.paths ?? null],
    [prior.project.revision, prior.project.version, prior.flags.owner, prior.flags.open, prior.flags.picking,
     prior.origin.position, prior.camera.view, prior.project.paths], step.state);
    if (step.state === 'empty-close') break;
   }
   const base = record.states.at(-1);
   assert.equal(base.state, 'empty-close');
   assert.deepEqual(base.oldStock, stop.oldStock);
   assert.ok(!base.flags.owner && !base.flags.open && !base.flags.sameResult && !base.result);
   if (hasTouch && !await by(selectors.operation).isVisible()) await pointer('menu-operation', selectors.operationMenu);
   const draft = await pointer('draft-resumed', selectors.operation, null,
    () => page.waitForFunction(() => camWorkspace.getViewState().panel === 'operation'), true);
   assert.deepEqual(draft.project, base.project);
   assert.deepEqual(draft.params, base.params);
   assert.deepEqual(draft.origin, base.origin);
   assert.ok(!draft.nodes.generate.disabled && !draft.result);
   const input = await observer.evaluate(o => o.inputs());
   assert.equal(input.parameters.operation, 'parallel');
   assert.equal(input.parameters.meshMode, 'adaptive');
   assert.equal(input.model.assemblyParts.length, 1);
   assert.deepEqual(input.fixtures, []);
   record.input = save('input', input);

   const calculated = await pointer('calculated', selectors.generate, null,
    () => page.waitForFunction(versionBefore => version !== versionBefore && !worker &&
     ['success', 'error', 'warning'].includes(document.getElementById('calculation-status').dataset.kind), draft.project.version,
    {timeout: 120000}), true);
   assert.equal(calculated.project.version, draft.project.version + 1);
   assert.deepEqual(calculated.origin, draft.origin);
   assert.deepEqual(calculated.model, draft.model);
   assert.deepEqual(calculated.oldStock, stop.oldStock);
   if (!calculated.result) {
    record.limits.push({state: calculated.state, reason: calculated.nodes.status.text});
    console.log(mode, 'calculation did not publish:', calculated.nodes.status.text);
    return;
   }
   assert.ok(!calculated.flags.sameResult && !calculated.flags.open && !calculated.flags.worker);
   assert.ok(!calculated.nodes.export.disabled && !calculated.nodes.code.disabled && !calculated.nodes.generate.disabled);
   const result = await observer.evaluate(o => o.output());
   assert.deepEqual(result.metadata.origin.position, calculated.origin.position);
   assert.equal(hash(JSON.stringify(result.paths)), calculated.result.paths);
   assert.equal(result.paths.reduce((n, line) => n + line.length, 0), calculated.result.points);
   assert.ok(result.motions.length > 0);
   record.output = {
    paths: save('paths', result.paths), metadata: save('result', result.metadata), motions: save('motions', result.motions),
    preview: result.preview, simulation: result.sim, timing: result.timing,
   };
   console.log(mode, calculated.result.lines, calculated.result.points, calculated.result.paths,
    result.metadata.mesh?.arcOptimization?.arcs, result.metadata.links?.directLinks,
    result.timing.phases, result.timing.captures);
  } finally {
   await observer.evaluate(o => o.close());
   await observer.dispose();
  }
 }
}).catch(error => {
 console.error(error);
 process.exitCode = 1;
});
